import { afterEach, expect, it, vi } from 'vitest';
import { BUILTIN_GEARS } from '../src/data';
import { requestAiOpenWorldStep } from '../src/engine/aiFallback';
import { needsModelDetail } from '../src/engine/modelName';
import type { AiGuessRequest } from '../src/types';
import worker from '../worker';

afterEach(() => vi.unstubAllGlobals());

const input: AiGuessRequest = {
  mode: 'guitar',
  history: [],
  excludedNames: [],
  topBayesCandidates: [],
  turnCount: 0,
};
function request(data: AiGuessRequest) {
  return new Request('https://example.org/api/ai-guess', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}
const assets = { fetch: async () => new Response('unused') };

it('distinguishes Fender production country from brand origin', () => {
  const japan = BUILTIN_GEARS.filter((g) => g.features.detail_mij === 1);
  expect(japan).toHaveLength(12);
  expect(japan.every((g) => g.features.origin_usa === 1 && g.brand === 'Fender')).toBe(true);
  expect(needsModelDetail('Fender', 'Made in Japan')).toBe(true);
  expect(needsModelDetail('Fender', 'Made in Japan Stratocaster')).toBe(true);
});

it.each([
  ['Hybrid II Stratocaster SSS', ['no']],
  ['Traditional 70s Stratocaster', ['yes', 'yes']],
  ['Traditional 50s Stratocaster', ['yes', 'no', 'yes']],
  ['Traditional 60s Stratocaster', ['yes', 'no', 'no', 'no']],
  ['Heritage 60s Stratocaster', ['yes', 'no', 'no', 'yes']],
] as const)('resolves Japan %s with visible clues', async (model, answers) => {
  const history: AiGuessRequest['history'] = [
    { question: 'Fenderですか？', answer: 'yes' },
    { question: 'シングルコイル3基のストラトですか？', answer: 'yes' },
    { question: 'Made in Japanですか？', answer: 'yes' },
  ];
  for (const answer of [...answers, null]) {
    const res = await worker.fetch(request({ ...input, history, turnCount: history.length }), {
      ASSETS: assets,
    });
    const data = (await res.json()) as { question: string; guess?: { name: string } };
    if (answer) {
      expect(data.question).not.toContain('Mexico');
      history.push({ question: data.question, answer });
    } else expect(data.guess?.name).toBe('Fender Made in Japan ' + model);
  }
});

it('reports daily allocation separately and avoids a second call', async () => {
  const run = vi.fn(async () => {
    throw new Error('3036: daily free allocation exceeded');
  });
  const res = await worker.fetch(request(input), { ASSETS: assets, AI: { run } });
  expect(run).toHaveBeenCalledTimes(1);
  expect(res.status).toBe(429);
  vi.stubGlobal('fetch', async () => res);
  await expect(requestAiOpenWorldStep(input)).rejects.toThrow('本日分');
});

it('distinguishes a rejected AI answer from a usage limit', async () => {
  const res = await worker.fetch(request(input), {
    ASSETS: assets,
    AI: { run: async () => ({ response: 'invalid' }) },
  });
  expect(await res.clone().json()).toMatchObject({ error: 'AI_INVALID_OUTPUT' });
  vi.stubGlobal('fetch', async () => res);
  expect(await requestAiOpenWorldStep(input)).toBeNull();
});
