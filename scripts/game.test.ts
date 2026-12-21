// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import App from '../src/App';
import { act, cleanup, render, fireEvent, renderHook, waitFor } from '@testing-library/react';
import { useGame, type Game } from '../src/hooks/useGame';
import { BUILTIN_GEARS } from '../src/data';
import { requestAiOpenWorldStep } from '../src/engine/aiFallback';
import { fetchCommunityCustomGears, pushCommunityCustomGear } from '../src/engine/cloudSync';

vi.mock('../src/lib/supabase', () => ({ isSupabaseConfigured: true, supabase: null }));
vi.mock('../src/engine/cloudSync', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/engine/cloudSync')>()),
  fetchCommunityCustomGears: vi.fn(async () => []),
  pushCommunityCustomGear: vi.fn(async () => false),
  logPlaySession: vi.fn(async () => true),
}));
vi.mock('../src/engine/aiFallback', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/engine/aiFallback')>()),
  checkAiEngineStatus: async () => ({ available: true, provider: 'gemini' }),
  requestAiOpenWorldStep: vi.fn(),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

async function start() {
  const { result } = renderHook(useGame);
  await waitFor(() => expect(result.current.aiStatus.available).toBe(true));
  act(() => result.current.startGame('guitar'));
  return result;
}

function advance(game: { current: Game }, until: Game['phase']) {
  for (let i = 0; i < 35 && game.current.phase !== until; i++) {
    act(() => {
      if (game.current.phase === 'guessing') game.current.handleGuessWrong();
      else game.current.handleAnswer('no');
    });
  }
  expect(game.current.phase).toBe(until);
}

const response = {
  action: 'guess',
  provider: 'gemini',
  guess: {
    ...BUILTIN_GEARS[0],
    name: 'American Vintage II 1977 Telecaster Custom',
    confidence: 90,
  },
} as const;
it('counts one game across a missed and a successful bonus guess and retries uploads', async () => {
  const game = await start();
  advance(game, 'player_won');
  vi.mocked(requestAiOpenWorldStep).mockResolvedValue(response);
  await act(() => game.current.handleAskAi());
  expect(game.current.phase).toBe('guessing');
  act(() => game.current.handleGuessWrong());
  await act(() => game.current.handleAskAi());
  await act(async () => game.current.handleGuessCorrect());
  expect(game.current.stats).toMatchObject({ totalGames: 1, genieWins: 0, playerWins: 1 });
  expect(game.current.failedUploads).toHaveLength(1);
  expect(game.current.toast).not.toContain('クラウド');
  vi.mocked(pushCommunityCustomGear).mockResolvedValueOnce(true);
  await act(() => game.current.uploadGear(game.current.failedUploads[0]));
  expect(game.current.failedUploads).toHaveLength(0);
  expect(game.current.toast).toContain('クラウド');
});

it('aborts and ignores a late AI response after restart', async () => {
  const game = await start();
  advance(game, 'player_won');
  let resolve!: (value: typeof response) => void;
  vi.mocked(requestAiOpenWorldStep).mockImplementationOnce(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  let pending!: Promise<void>;
  act(() => {
    pending = game.current.handleAskAi();
  });
  act(() => game.current.startGame('effector'));
  expect(vi.mocked(requestAiOpenWorldStep).mock.calls[0][1]?.aborted).toBe(true);
  await act(async () => {
    resolve(response);
    await pending;
  });
  expect(game.current.phase).toBe('playing');
  expect(game.current.currentGuess).toBeNull();
  advance(game, 'guessing');
  await act(async () => game.current.handleGuessCorrect());
  expect(game.current.stats).toMatchObject({ totalGames: 2, genieWins: 1, playerWins: 1 });
});

it('restores exclusions on undo', async () => {
  const game = await start();
  advance(game, 'guessing');
  act(() => game.current.handleGuessWrong());
  expect(game.current.phase).toBe('playing');
  act(() => game.current.handleUndo());
  expect(game.current.guessAttempts).toBe(0);
  advance(game, 'player_won');
  vi.mocked(requestAiOpenWorldStep).mockResolvedValueOnce(null);
  await act(() => game.current.handleAskAi());
  const names = vi.mocked(requestAiOpenWorldStep).mock.calls[0][0].excludedNames;
  expect(names).toHaveLength(3);
});

it('opens a guitar game and accepts an answer', async () => {
  const ui = render(createElement(App));
  fireEvent.click(ui.getByText('ギターを当てる'));
  fireEvent.click(await ui.findByText('たぶんはい'));
  expect(ui.getByText('たぶんいいえ')).toBeTruthy();
});

it('does not mark a failed hydration as synced and can retry', async () => {
  vi.mocked(fetchCommunityCustomGears).mockRejectedValueOnce(new Error('offline'));
  const { result } = renderHook(useGame);
  await waitFor(() => expect(result.current.cloudStatus).toBe('offline'));
  act(() => result.current.setSyncVersion((v) => v + 1));
  await waitFor(() => expect(result.current.cloudStatus).toBe('synced'));
});

it('asks for evidence instead of accepting a family, including after 22 turns', async () => {
  const game = await start();
  advance(game, 'player_won');
  vi.mocked(requestAiOpenWorldStep)
    .mockResolvedValueOnce({ action: 'ask', provider: 'gemini', question: 'メキシコ製ですか？' })
    .mockResolvedValueOnce({ ...response, guess: { ...response.guess, name: 'Stratocaster' } });
  await act(() => game.current.handleAskAi());
  expect(game.current.followUp).toBe('メキシコ製ですか？');
  await act(() => game.current.handleAskAi('yes'));
  expect(vi.mocked(requestAiOpenWorldStep).mock.calls[1][0].history.at(-1)?.answer).toBe('yes');
  expect(game.current.unresolved).toBe(true);
  expect(game.current.phase).toBe('player_won');
  expect(pushCommunityCustomGear).not.toHaveBeenCalled();
});
