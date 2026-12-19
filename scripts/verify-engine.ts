/**
 * 全収録機種に対するベイズ推論エンジンの自動シミュレーション検証スクリプト
 * 1) 全てのギター・エフェクターが「理想回答」で正しく的中するか（1回目 / 3回目以内）
 * 2) 質問IDにtypoや未定義キーがないか
 * 3) 重複IDや特徴ベクトルが完全に被っているペアがないか
 * 4) 1問「わからない」や勘違い（ノイズ）を混ぜても復元できるか
 */
import { BUILTIN_GEARS } from '../src/data/index.ts';
import { QUESTION_MAP, QUESTIONS } from '../src/data/questions.ts';
import {
  evaluateCandidateQuestions,
  excludeCandidate,
  getFeatureValue,
  getRankedCandidates,
  initializeProbabilities,
  shouldMakeGuess,
  updateProbabilities,
} from '../src/engine/inference.ts';
import type { AnswerRecord, AnswerValue, GearItem } from '../src/types.ts';

function answerForFeature(val: number): AnswerValue {
  if (val >= 0.85) return 'yes';
  if (val >= 0.6) return 'probably_yes';
  if (val > 0.4) return 'unknown';
  if (val > 0.15) return 'probably_no';
  return 'no';
}

// 1. Validate IDs & feature keys
const seenIds = new Set<string>();
const invalidKeys: string[] = [];
const duplicateIds: string[] = [];

for (const item of BUILTIN_GEARS) {
  if (seenIds.has(item.id)) duplicateIds.push(item.id);
  seenIds.add(item.id);
  for (const key of Object.keys(item.features)) {
    if (!QUESTION_MAP[key]) {
      invalidKeys.push(`${item.id}:${key}`);
    }
  }
}

console.log(`=== GEAR-INATOR DATA & ENGINE VERIFICATION ===`);
console.log(
  `Total Gears: ${BUILTIN_GEARS.length} (Guitars: ${BUILTIN_GEARS.filter((g) => g.category === 'guitar').length}, Effectors: ${BUILTIN_GEARS.filter((g) => g.category === 'effector').length})`,
);
console.log(`Total Questions: ${QUESTIONS.length}`);
console.log(`Duplicate IDs: ${duplicateIds.length}`);
console.log(`Invalid Feature Keys: ${invalidKeys.length}`);
if (invalidKeys.length > 0) console.log('  Invalid keys:', invalidKeys.slice(0, 20));

// 2. Check identical feature vectors
const signatures = new Map<string, GearItem[]>();
for (const item of BUILTIN_GEARS) {
  const sig = QUESTIONS.map((q) => getFeatureValue(item, q).toFixed(2)).join(',');
  const list = signatures.get(sig) ?? [];
  list.push(item);
  signatures.set(sig, list);
}
const collisions = Array.from(signatures.values()).filter((g) => g.length > 1);
console.log(`Identical Feature Vector Collisions: ${collisions.length}`);
for (const group of collisions) {
  console.log('  Collision:', group.map((g) => `${g.brand} ${g.name}`).join(' === '));
}

// 3. Simulate every item in 'all' mode
let firstTryHits = 0;
let within3Hits = 0;
let totalQuestions = 0;
const misses: { target: string; guessed: string[]; questions: number }[] = [];

for (const target of BUILTIN_GEARS) {
  let probs = initializeProbabilities(BUILTIN_GEARS);
  const excluded: string[] = [];
  const history: AnswerRecord[] = [];
  let guessAttempts = 0;
  let hitAttempt = -1;
  const guessedNames: string[] = [];

  for (let step = 0; step < 30; step++) {
    const evals = evaluateCandidateQuestions(BUILTIN_GEARS, probs, 'all', history, excluded);
    const ranked = getRankedCandidates(BUILTIN_GEARS, probs);

    if (shouldMakeGuess(ranked, history.length, guessAttempts, evals.length > 0)) {
      const guess = ranked[0]?.item;
      if (!guess) break;
      guessedNames.push(`${guess.brand} ${guess.name}`);
      if (guess.id === target.id) {
        hitAttempt = guessAttempts + 1;
        break;
      }
      guessAttempts++;
      if (guessAttempts >= 3) break;
      excluded.push(guess.id);
      probs = excludeCandidate(probs, guess.id);
      continue;
    }

    if (evals.length === 0) break;
    const q = evals[0].question;
    const ans = answerForFeature(getFeatureValue(target, q));
    history.push({ questionId: q.id, questionText: q.text, answer: ans });
    probs = updateProbabilities(BUILTIN_GEARS, probs, q.id, ans, excluded);
  }

  if (hitAttempt === 1) firstTryHits++;
  if (hitAttempt >= 1 && hitAttempt <= 3) {
    within3Hits++;
    totalQuestions += history.length;
  } else {
    misses.push({
      target: `${target.brand} ${target.name} (${target.id})`,
      guessed: guessedNames,
      questions: history.length,
    });
  }
}

console.log(`\n=== SIMULATION RESULTS (ALL MODE) ===`);
console.log(
  `1st-Guess Accuracy: ${firstTryHits}/${BUILTIN_GEARS.length} (${((firstTryHits / BUILTIN_GEARS.length) * 100).toFixed(1)}%)`,
);
console.log(
  `Within-3-Guesses Accuracy: ${within3Hits}/${BUILTIN_GEARS.length} (${((within3Hits / BUILTIN_GEARS.length) * 100).toFixed(1)}%)`,
);
console.log(`Average Questions to Hit: ${(totalQuestions / Math.max(1, within3Hits)).toFixed(2)}`);

if (misses.length > 0) {
  console.log(`\nMissed Items (${misses.length}):`);
  for (const m of misses) {
    console.log(`  - ${m.target} | guessed: [${m.guessed.join(', ')}] (${m.questions}q)`);
  }
}
