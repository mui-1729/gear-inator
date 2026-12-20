import type {
  AnswerRecord,
  AnswerValue,
  GameMode,
  GearItem,
  InferenceSnapshot,
  Question,
  QuestionEvaluation,
  RankedCandidate,
} from '../types';
import { QUESTION_MAP, QUESTIONS } from '../data/questions.ts';

/**
 * 回答値ごとの尤度モデル（ベイズ推論の核）
 * アイテムの特徴値 f ∈ [0, 1] とユーザーの回答 answer から P(answer | item) を算出する。
 * ソフトな確率モデル（ノイズ許容値あり）にすることで、
 * ユーザーの勘違いや曖昧な記憶があっても候補が即0にならず回復できる。
 */
export function computeLikelihood(featureValue: number, answer: AnswerValue): number {
  const f = Math.max(0, Math.min(1, featureValue));
  switch (answer) {
    case 'yes':
      // f=1 -> 0.93, f=0.5 -> 0.50, f=0 -> 0.07
      return 0.07 + 0.86 * f;
    case 'probably_yes':
      // f=1 -> 0.78, f=0.5 -> 0.52, f=0 -> 0.26
      return 0.26 + 0.52 * f;
    case 'unknown':
      // わからない場合は情報量ほぼ中立（わずかに曖昧特徴(0.5)を優遇）
      return 0.45 + 0.1 * (1 - Math.abs(f - 0.5) * 2);
    case 'probably_no':
      // f=0 -> 0.78, f=0.5 -> 0.52, f=1 -> 0.26
      return 0.26 + 0.52 * (1 - f);
    case 'no':
      // f=0 -> 0.93, f=0.5 -> 0.50, f=1 -> 0.07
      return 0.07 + 0.86 * (1 - f);
  }
}

export function getFeatureValue(item: GearItem, question: Question): number {
  if (Object.prototype.hasOwnProperty.call(item.features, question.id)) {
    return item.features[question.id];
  }
  return question.defaultValue;
}

export function filterItemsByMode(items: GearItem[], mode: GameMode): GearItem[] {
  if (mode === 'all') return items;
  return items.filter((item) => item.category === mode);
}

export function initializeProbabilities(
  items: GearItem[],
  excludedIds: string[] = [],
): Record<string, number> {
  const excluded = new Set(excludedIds);
  const active = items.filter((it) => !excluded.has(it.id));
  const probs: Record<string, number> = {};
  const uniform = active.length > 0 ? 1 / active.length : 0;
  for (const item of items) {
    probs[item.id] = excluded.has(item.id) ? 0 : uniform;
  }
  return probs;
}

export function normalizeProbabilities(probs: Record<string, number>): Record<string, number> {
  let total = 0;
  for (const k in probs) {
    total += probs[k];
  }
  const result: Record<string, number> = {};
  if (total <= 0) {
    const keys = Object.keys(probs);
    const u = keys.length > 0 ? 1 / keys.length : 0;
    for (const k of keys) result[k] = u;
    return result;
  }
  for (const k in probs) {
    result[k] = probs[k] / total;
  }
  return result;
}

/**
 * 1問の回答を受けて全アイテムの事後確率をベイズ更新する
 */
export function updateProbabilities(
  items: GearItem[],
  currentProbs: Record<string, number>,
  questionId: string,
  answer: AnswerValue,
  excludedIds: string[] = [],
): Record<string, number> {
  const question = QUESTION_MAP[questionId];
  if (!question) return currentProbs;

  const excluded = new Set(excludedIds);
  const nextProbs: Record<string, number> = {};
  let sum = 0;

  for (const item of items) {
    if (excluded.has(item.id)) {
      nextProbs[item.id] = 0;
      continue;
    }
    const prior = currentProbs[item.id] ?? 0;
    const f = getFeatureValue(item, question);
    const likelihood = computeLikelihood(f, answer);
    const posterior = prior * likelihood;
    nextProbs[item.id] = posterior;
    sum += posterior;
  }

  if (sum <= 1e-18) {
    // 極端な矛盾回答があった場合は一様分布にソフトリセットせず、少し戻す
    return initializeProbabilities(items, excludedIds);
  }

  for (const id in nextProbs) {
    nextProbs[id] /= sum;
  }
  return nextProbs;
}

export function excludeCandidate(
  currentProbs: Record<string, number>,
  candidateId: string,
): Record<string, number> {
  const next = { ...currentProbs, [candidateId]: 0 };
  return normalizeProbabilities(next);
}

export function calculateEntropy(probs: Record<string, number>): number {
  let h = 0;
  for (const id in probs) {
    const p = probs[id];
    if (p > 1e-12) {
      h -= p * Math.log2(p);
    }
  }
  return h;
}

export function getRankedCandidates(
  items: GearItem[],
  probs: Record<string, number>,
): RankedCandidate[] {
  return items
    .map((item) => ({ item, probability: probs[item.id] ?? 0 }))
    .filter((c) => c.probability > 0)
    .sort((a, b) => b.probability - a.probability);
}

/**
 * 質問の前提条件（scope / requires / exclusiveGroup）が現在の確率分布・履歴と整合しているか確認
 */
function isQuestionEligible(
  question: Question,
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  askedIds: Set<string>,
  confirmedExclusiveGroups: Set<string>,
): boolean {
  if (askedIds.has(question.id)) return false;

  // 相互排他グループで既に「はい」と確定済みなら同グループの冗長質問をスキップ
  if (question.exclusiveGroup && confirmedExclusiveGroups.has(question.exclusiveGroup)) {
    return false;
  }

  // モード限定時は is_guitar を聞かない
  if (mode !== 'all' && question.id === 'is_guitar') return false;

  // スコープ判定：確率分布が guitar / effector に十分寄っている場合のみ専用質問を解禁
  let guitarProb = 0;
  for (const item of items) {
    if (item.category === 'guitar') {
      guitarProb += probs[item.id] ?? 0;
    }
  }
  if (question.scope === 'guitar' && guitarProb < 0.72) return false;
  if (question.scope === 'effector' && guitarProb > 0.28) return false;

  // requires 判定
  if (question.requires && question.requires.length > 0) {
    for (const req of question.requires) {
      const reqQ = QUESTION_MAP[req.featureId];
      if (!reqQ) continue;
      let expectedMass = 0;
      for (const item of items) {
        const p = probs[item.id] ?? 0;
        if (p <= 1e-6) continue;
        const val = getFeatureValue(item, reqQ);
        expectedMass += p * val;
      }
      if (req.expected === 'yes' && expectedMass < 0.62) return false;
      if (req.expected === 'no' && expectedMass > 0.38) return false;
    }
  }

  return true;
}

/**
 * 期待情報利得（Expected Information Gain = 現在のエントロピー - 回答後の期待エントロピー）
 * が最大となる最適な次の質問を選定する。
 */
export function evaluateCandidateQuestions(
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  history: AnswerRecord[],
  excludedIds: string[] = [],
  relaxExclusive = false,
): QuestionEvaluation[] {
  const askedIds = new Set(history.map((h) => h.questionId));
  const confirmedExclusiveGroups = new Set<string>();
  if (!relaxExclusive) {
    for (const rec of history) {
      if (rec.answer === 'yes') {
        const q = QUESTION_MAP[rec.questionId];
        if (q?.exclusiveGroup) {
          confirmedExclusiveGroups.add(q.exclusiveGroup);
        }
      }
    }
  }

  const currentEntropy = calculateEntropy(probs);
  const excluded = new Set(excludedIds);

  // 高速化のため確率が極小のアイテムは計算から省く
  const activeItems = items.filter((it) => !excluded.has(it.id) && (probs[it.id] ?? 0) > 1e-6);
  if (activeItems.length <= 1) return [];

  const evaluations: QuestionEvaluation[] = [];

  for (const question of QUESTIONS) {
    if (
      !isQuestionEligible(
        question,
        items,
        probs,
        mode,
        askedIds,
        confirmedExclusiveGroups,
      )
    ) {
      continue;
    }

    // 2値（yes / no）で期待事後エントロピーを高速・正確に評価
    let pYes = 0;
    let pNo = 0;

    for (const item of activeItems) {
      const p = probs[item.id] ?? 0;
      const f = getFeatureValue(item, question);
      pYes += p * computeLikelihood(f, 'yes');
      pNo += p * computeLikelihood(f, 'no');
    }

    const totalBranch = pYes + pNo;
    if (totalBranch <= 1e-12) continue;

    const normPYes = pYes / totalBranch;
    const normPNo = pNo / totalBranch;

    let hYes = 0;
    let hNo = 0;

    for (const item of activeItems) {
      const p = probs[item.id] ?? 0;
      const f = getFeatureValue(item, question);

      if (pYes > 1e-12) {
        const postYes = (p * computeLikelihood(f, 'yes')) / pYes;
        if (postYes > 1e-12) hYes -= postYes * Math.log2(postYes);
      }
      if (pNo > 1e-12) {
        const postNo = (p * computeLikelihood(f, 'no')) / pNo;
        if (postNo > 1e-12) hNo -= postNo * Math.log2(postNo);
      }
    }

    const expectedEntropy = normPYes * hYes + normPNo * hNo;
    const rawIG = Math.max(0, currentEntropy - expectedEntropy);

    // ほとんど候補を分けられない無意味な質問はスキップ
    if (rawIG < 0.002) continue;

    // 序盤（0〜4問目）のみ priority 係数を軽く掛け、客観的で答えやすい質問（ease）を優先する
    const earlyWeight =
      history.length < 4 && question.priority
        ? 1 + (question.priority - 1) * (1 - history.length / 4)
        : 1;
    const easeWeight = question.ease ?? 1.0;

    evaluations.push({
      question,
      informationGain: rawIG * earlyWeight * easeWeight,
      expectedYesProb: normPYes,
    });
  }

  evaluations.sort((a, b) => b.informationGain - a.informationGain);
  return evaluations;
}

/**
 * 魔人がなぜこの機材だと推理したか、回答履歴と強く一致した特徴ラベルを抽出する
 */
export function extractInferenceReasons(gear: GearItem, history: AnswerRecord[]): string[] {
  const reasons: { label: string; score: number }[] = [];
  for (const rec of history) {
    if (rec.answer !== 'yes' && rec.answer !== 'probably_yes') continue;
    const q = QUESTION_MAP[rec.questionId];
    if (!q || !q.shortLabel || q.id === 'is_guitar') continue;
    const f = getFeatureValue(gear, q);
    if (f >= 0.6) {
      reasons.push({
        label: q.shortLabel,
        score: f * (rec.answer === 'yes' ? 1.2 : 0.9),
      });
    }
  }
  reasons.sort((a, b) => b.score - a.score);
  return reasons.slice(0, 5).map((r) => r.label);
}

export function selectNextQuestion(
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  history: AnswerRecord[],
  excludedIds: string[] = [],
): QuestionEvaluation | null {
  const evals = evaluateCandidateQuestions(items, probs, mode, history, excludedIds);
  return evals.length > 0 ? evals[0] : null;
}

/**
 * 魔人が「これだ！」と推測を提示すべきタイミングか判定
 */
export function shouldMakeGuess(
  ranked: RankedCandidate[],
  questionCount: number,
  guessAttempts: number,
  hasNextQuestion: boolean,
): boolean {
  if (ranked.length === 0) return false;
  if (!hasNextQuestion) return true;

  const top = ranked[0].probability;
  const second = ranked.length > 1 ? ranked[1].probability : 0;
  const ratio = second > 1e-9 ? top / second : 999;

  // 最小質問数の下限（すぐ当てすぎず、でも確信したらスパッと当てる）
  const minQuestions = guessAttempts === 0 ? 5 : 2;
  const maxQuestions = guessAttempts === 0 ? 18 : 25;

  if (questionCount >= maxQuestions) return true;
  if (questionCount < minQuestions && top < 0.92) return false;

  // 1位が圧倒的（確率78%以上 かつ 2位の3.2倍以上）
  if (top >= 0.78 && ratio >= 3.2) return true;
  // 10問以上聞いていて確率62%以上 かつ 2位の2.5倍以上
  if (questionCount >= 10 && top >= 0.62 && ratio >= 2.5) return true;
  // 14問以上聞いていて確率50%以上 かつ 2位の2倍以上
  if (questionCount >= 14 && top >= 0.5 && ratio >= 2.0) return true;

  return false;
}

/**
 * 魔人の確信度（0〜100%）を計算（UIのゲージ・表情連動用）
 */
export function computeConfidencePercent(ranked: RankedCandidate[], totalCount: number): number {
  if (ranked.length === 0 || totalCount <= 1) return 0;
  const top = ranked[0].probability;
  const base = 1 / totalCount;
  const normalized = Math.max(0, Math.min(1, (top - base) / (0.85 - base)));
  // 対数的に伸びると序盤からワクワク感がある
  return Math.round(Math.pow(normalized, 0.72) * 100);
}

/**
 * ユーザーの回答履歴から、新規登録する機材の初期特徴マップを自動推定する（学習機能）
 */
export function inferFeaturesFromHistory(
  category: 'guitar' | 'effector',
  history: AnswerRecord[],
): Record<string, number> {
  const features: Record<string, number> = {
    is_guitar: category === 'guitar' ? 1 : 0,
  };
  for (const rec of history) {
    switch (rec.answer) {
      case 'yes':
        features[rec.questionId] = 1;
        break;
      case 'probably_yes':
        features[rec.questionId] = 0.75;
        break;
      case 'unknown':
        features[rec.questionId] = 0.5;
        break;
      case 'probably_no':
        features[rec.questionId] = 0.25;
        break;
      case 'no':
        features[rec.questionId] = 0;
        break;
    }
  }
  return features;
}

export function createSnapshot(
  probabilities: Record<string, number>,
  excludedIds: string[],
  history: AnswerRecord[],
  guessAttempts: number,
): InferenceSnapshot {
  return {
    probabilities: { ...probabilities },
    excludedIds: [...excludedIds],
    history: [...history],
    guessAttempts,
  };
}
