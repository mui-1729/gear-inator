import { expect, it } from 'vitest';
import worker from '../worker';
import { needsModelDetail } from '../src/engine/modelName';
import { BUILTIN_GEARS } from '../src/data';
import {
  decideTurn,
  filterItemsByMode,
  getFeatureValue,
  initializeProbabilities,
  updateProbabilities,
} from '../src/engine/inference';
import type { AnswerRecord, AnswerValue } from '../src/types';

it('blocks families and combinations but keeps genuine model numbers', () => {
  for (const [brand, name] of [
    ['Fender', 'Fender Stratocaster'],
    ['Fender', 'Stratocaster HSS'],
    ['Fender', 'Telecaster'],
    ['Fender', 'ストラトキャスター'],
    ['Ibanez', 'AZ Series'],
    ['Gibson', 'Les Paul'],
    ['Ibanez', 'Tube Screamer'],
    ['Kemper', 'Profiler'],
    ['Yamaha', 'FG5 / FS5'],
    ['Squier', 'Stratocaster (Affinity / Classic Vibe)'],
    ['Custom', 'クラシックギター'],
  ])
    expect(needsModelDetail(brand, name), name).toBe(true);
  for (const gear of BUILTIN_GEARS)
    expect(needsModelDetail(gear.brand, gear.name), gear.name).toBe(false);
});

it('asks for more evidence even when given a high turn count', async () => {
  for (const name of ['Fender Stratocaster', 'Fender Player II Stratocaster SSS']) {
    const request = new Request('https://example.org/api/ai-guess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        history: [
          { question: 'Fenderですか？', answer: 'yes' },
          { question: 'シングルコイル3基ですか？', answer: 'yes' },
        ],
        mode: 'guitar',
        turnCount: 25,
        excludedNames: [],
        topBayesCandidates: [],
      }),
    });
    const result = await worker.fetch(request, {
      AI: {
        run: async () => ({
          response: JSON.stringify({
            action: 'guess',
            guess: { brand: 'Fender', name, category: 'guitar', subCategory: 'electric_solid' },
          }),
        }),
      },
      ASSETS: { fetch: async () => new Response('unused') },
    });
    expect(await result.json()).toMatchObject({
      action: 'ask',
      question: expect.stringContaining('Mexico'),
    });
  }
});

it('distinguishes Player generations and pickup layouts with observable clues', () => {
  const items = filterItemsByMode(BUILTIN_GEARS, 'guitar');
  const players = items.filter((g) => /^Fender Player (II )?Stratocaster/.test(g.name));
  expect(players).toHaveLength(4);
  for (const target of players) {
    let probs = initializeProbabilities(items);
    const history: AnswerRecord[] = [];
    for (let i = 0; i < 20; i++) {
      const turn = decideTurn(items, probs, 'guitar', history, [], 0);
      if (turn.action !== 'ask') {
        expect(turn.action === 'guess' && turn.item.id).toBe(target.id);
        break;
      }
      const q = turn.question;
      const v = getFeatureValue(target, q);
      const answer: AnswerValue =
        v >= 0.85
          ? 'yes'
          : v >= 0.6
            ? 'probably_yes'
            : v > 0.4
              ? 'unknown'
              : v > 0.15
                ? 'probably_no'
                : 'no';
      history.push({ questionId: q.id, questionText: q.text, answer });
      probs = updateProbabilities(items, probs, q.id, answer, []);
    }
    const ids = history.map((h) => h.questionId);
    expect(ids.length).toBeLessThan(20);
    expect(ids).toContain('detail_rolled');
    expect(ids).toContain('detail_mexico');
    expect(ids.filter((id) => ['g_pu_humbucker', 'detail_bridge'].includes(id))).toHaveLength(1);
  }
});

it('uses visible Strat clues without calling the AI or repeating an unknown answer', async () => {
  const history = [
    { question: 'Fenderですか？', answer: 'yes' },
    { question: 'ストラトタイプですか？', answer: 'yes' },
  ];
  for (const clue of ['6本', 'Mexico']) {
    const response = await worker.fetch(
      new Request('https://example.org/api/ai-guess', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'guitar',
          turnCount: history.length,
          history,
          excludedNames: [],
          topBayesCandidates: [],
        }),
      }),
      { ASSETS: { fetch: async () => new Response('unused') } },
    );
    const data = (await response.json()) as { question: string };
    expect(data.question).toContain(clue);
    history.push({ question: data.question, answer: 'unknown' });
  }
});
it('narrows the original two clues to a single Player II', async () => {
  const history = [
    { question: 'Fenderですか？', answer: 'yes' },
    { question: 'シングルコイル3基のストラトタイプですか？', answer: 'yes' },
  ];
  for (const answer of ['no', 'yes', 'yes', null]) {
    const result = await worker.fetch(
      new Request('https://example.org/api/ai-guess', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'guitar',
          turnCount: history.length,
          history,
          excludedNames: [],
          topBayesCandidates: [],
        }),
      }),
      { ASSETS: { fetch: async () => new Response('unused') } },
    );
    const data = (await result.json()) as { question: string; guess: { name: string } };
    if (answer) history.push({ question: data.question, answer });
    else expect(data.guess.name).toBe('Fender Player II Stratocaster SSS');
  }
});
