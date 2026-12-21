import { needsModelDetail } from '../src/engine/modelName.ts';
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
  decideTurn,
  excludeCandidate,
  getFeatureValue,
  filterItemsByMode,
  initializeProbabilities,
  computeMatchDiagnostics,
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
  if (needsModelDetail(item.brand, item.name)) throw new Error('Ambiguous model: '+item.name);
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

if (duplicateIds.length || invalidKeys.length || collisions.length) process.exitCode = 1;

type Scenario =
  | 'ideal'
  | 'unknown'
  | 'mistake'
  | 'threeMistakes'
  | 'probable'
  | 'outside'
  | 'telemetry'
  | 'mixed';
const pools = {
  guitar: filterItemsByMode(BUILTIN_GEARS, 'guitar'),
  effector: filterItemsByMode(BUILTIN_GEARS, 'effector'),
  all: BUILTIN_GEARS,
};
const cache = new Map<string, ReturnType<typeof decideTurn>>();
function simulate(target: GearItem, scenario: Scenario) {
  const mode = scenario === 'mixed' ? 'all' : target.category;
  const outside = scenario === 'outside';
  const items = outside ? pools[mode].filter((g) => g.id !== target.id) : pools[mode];
  const telemetry = scenario === 'telemetry';
  const rates: Record<string, number> = telemetry ? { origin_usa: 0.4, g_electric: 0.2 } : {};
  let probs = initializeProbabilities(items, [], telemetry ? { [items[0].id]: 1.4 } : {});
  const excluded: string[] = [];
  const history: AnswerRecord[] = [];
  let afterMiss = false;
  let flagged = false;
  let key = telemetry ? 'boost-' + mode : mode;
  for (let step = 0; step < 35; step++) {
    let turn = outside ? undefined : cache.get(key);
    if (!turn) {
      turn = decideTurn(items, probs, mode, history, excluded, excluded.length, rates, afterMiss);
      if (!outside) cache.set(key, turn);
    }
    if (turn.action === 'end') break;
    if (turn.action === 'guess') {
      if (outside && !excluded.length) {
        flagged = computeMatchDiagnostics(items, probs, history, 0).isLikelyOutOfCatalog;
      }
      if (turn.item.id === target.id)
        return { hit: excluded.length + 1, questions: history.length, flagged };
      excluded.push(turn.item.id);
      probs = excludeCandidate(probs, turn.item.id);
      key += '/miss';
      afterMiss = true;
      continue;
    }
    const q = turn.question;
    let answer = answerForFeature(getFeatureValue(target, q));
    if (scenario === 'unknown' && history.length % 5 === 2) answer = 'unknown';
    if (
      (scenario === 'mistake' && history.length === 2) ||
      (scenario === 'threeMistakes' && [1, 2, 3].includes(history.length))
    )
      answer = answer.includes('yes') ? 'no' : 'yes';
    if (scenario === 'probable' && (answer === 'yes' || answer === 'no'))
      answer = answer === 'yes' ? 'probably_yes' : 'probably_no';
    history.push({ questionId: q.id, questionText: q.text, answer });
    probs = updateProbabilities(items, probs, q.id, answer, excluded);
    key += '/' + answer;
    afterMiss = false;
  }
  return { hit: 0, questions: history.length, flagged };
}

function run(scenario: Scenario, targets: GearItem[]) {
  const results = targets.map((t) => simulate(t, scenario));
  const first = results.filter((r) => r.hit === 1).length;
  const hits = results.filter((r) => r.hit).length;
  const mean = results.reduce((a, r) => a + r.questions, 0) / results.length;
  console.log(scenario, {
    count: targets.length,
    first,
    hits,
    mean: mean.toFixed(2),
    ...(scenario === 'outside' && {
      flaggedBeforeFirstGuess: results.filter((r) => r.flagged).length,
    }),
  });
  if (
    ['unknown', 'mistake', 'probable', 'telemetry'].includes(scenario) &&
    hits / targets.length < 0.9
  )
    process.exitCode = 1;
  if (scenario === 'ideal' && (mean > 12.5 || first / targets.length < 0.95)) process.exitCode = 1;
  if (scenario === 'ideal' || scenario === 'mixed') {
    console.log(
      'Missed:',
      targets.filter((_, i) => !results[i].hit).map((t) => t.id),
    );
    if (hits !== targets.length || first / targets.length < 0.94 || mean > 14) process.exitCode = 1;
  }
}
run('ideal', BUILTIN_GEARS);
if (process.argv.includes('--mixed')) run('mixed', BUILTIN_GEARS);
const sample = BUILTIN_GEARS.filter((g, i) => i % 24 === 0 || g.brand === 'Taylor');
for (const scenario of [
  'unknown',
  'mistake',
  'threeMistakes',
  'probable',
  'outside',
  'telemetry',
] as const)
  run(scenario, sample);
