import { AiError } from '../engine/aiFallback';
import { needsModelDetail, modelKey } from '../engine/modelName';
import { useCloudSync } from './useCloudSync';
import { useRef, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AnswerRecord,
  AnswerValue,
  GameMode,
  GearItem,
  InferenceSnapshot,
  MatchDiagnostics,
} from '../types';
import { BUILTIN_GEARS } from '../data';
import {
  calculateEntropy,
  computeConfidencePercent,
  computeMatchDiagnostics,
  createSnapshot,
  evaluateCandidateQuestions,
  excludeCandidate,
  extractInferenceReasons,
  filterItemsByMode,
  getRankedCandidates,
  initializeProbabilities,
  decideTurn,
  updateProbabilities,
} from '../engine/inference';
import {
  applyLearnedAdjustments,
  deleteCustomGear,
  learnFromVerifiedSession,
  loadCustomGears,
  loadDiscoveredIds,
  loadStats,
  markDiscovered,
  recordGameResult,
  saveCustomGear,
  type PlayStats,
} from '../engine/storage';
import {
  applyCommunityVotes,
  fetchCommunityFeatureVotes,
  fetchGlobalStats,
  fetchTrendingGears,
  logPlaySession,
  submitCommunityFeatureVotes,
} from '../engine/cloudSync';
import { buildGearItemFromAiGuess, requestAiOpenWorldStep } from '../engine/aiFallback';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  isSoundMuted,
  playAnswerTone,
  playDefeatTone,
  playEurekaChord,
  playStompClick,
  setSoundMuted,
} from '../utils/soundFx';
import { type AmpMood } from '../components/AmpMascot';
import { formatGearDisplayName } from '../utils/shareCard';

type ScreenPhase = 'home' | 'playing' | 'guessing' | 'genie_won' | 'player_won';

export function useGame() {
  const toastTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const {
    cloudGears,
    cloudVotes,
    setCloudVotes,
    globalStats,
    setGlobalStats,
    trendingGears,
    setTrendingGears,
    telemetry,
    aiStatus,
    cloudStatus,
    setSyncVersion,
    markOffline,
    failedUploads,
    setFailedUploads,
    uploadGear,
  } = useCloudSync(showToast);
  // Persistent data (local + Supabase cloud sync)
  const [customGears, setCustomGears] = useState<GearItem[]>(() => loadCustomGears());
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(() => loadDiscoveredIds());
  const gameRecorded = useRef(false);
  const [stats, setStats] = useState<PlayStats>(() => loadStats());
  const finishGame = useCallback((won: boolean, count: number) => {
    if (gameRecorded.current) return;
    gameRecorded.current = true;
    setStats(recordGameResult(won, count));
  }, []);
  const [learnVersion, setLearnVersion] = useState(0);

  // Full active catalog with community votes + local learned adjustments applied
  const allGears = useMemo(() => {
    const mergedMap = new Map<string, GearItem>();
    for (const g of BUILTIN_GEARS) mergedMap.set(g.id, g);
    for (const g of cloudGears)
      if (!needsModelDetail(g.brand, g.name) && !mergedMap.has(g.id)) mergedMap.set(g.id, g);
    for (const g of customGears)
      if (!needsModelDetail(g.brand, g.name) && !mergedMap.has(g.id)) mergedMap.set(g.id, g);
    const combined = Array.from(mergedMap.values());
    const withCommunity = applyCommunityVotes(combined, cloudVotes);
    return applyLearnedAdjustments(withCommunity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customGears, cloudGears, cloudVotes, learnVersion]);

  const guitarCount = useMemo(
    () => allGears.filter((g) => g.category === 'guitar').length,
    [allGears],
  );
  const effectorCount = useMemo(
    () => allGears.filter((g) => g.category === 'effector').length,
    [allGears],
  );

  // Game states
  const [modeItems, setSessionPool] = useState<GearItem[]>([]);
  const [sessionRates, setSessionRates] = useState<Record<string, number>>({});
  const [phase, setPhase] = useState<ScreenPhase>('home');
  const [mode, setMode] = useState<GameMode>('guitar');
  const [probabilities, setProbabilities] = useState<Record<string, number>>({});
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [history, setHistory] = useState<AnswerRecord[]>([]);
  const [undoStack, setUndoStack] = useState<InferenceSnapshot[]>([]);
  const [guessAttempts, setGuessAttempts] = useState(0);
  const [currentGuess, setCurrentGuess] = useState<GearItem | null>(null);
  const [currentGuessFromAi, setCurrentGuessFromAi] = useState(false);
  const [taughtGearName, setTaughtGearName] = useState<string | null>(null);

  // On-demand AI follow-up states (only invoked from player_won screen)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProvider, setAiProvider] = useState<string | null>(null);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);
  const [aiExcludedNames, setAiExcludedNames] = useState<string[]>([]);

  // UI toggles
  const [showCatalog, setShowCatalog] = useState(false);
  const [catalogInitialGearId, setCatalogInitialGearId] = useState<string | null>(null);
  const [showBrain, setShowBrain] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [soundMuted, setSoundMutedState] = useState<boolean>(() => isSoundMuted());
  const [randomPromptGear, setRandomPromptGear] = useState<GearItem | null>(null);
  const [showRandomPrompt, setShowRandomPrompt] = useState(false);
  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    setSoundMutedState(next);
    if (!next) playStompClick();
  };

  const ranked = useMemo(
    () => getRankedCandidates(modeItems, probabilities),
    [modeItems, probabilities],
  );

  const entropy = useMemo(() => calculateEntropy(probabilities), [probabilities]);

  const questionEvaluations = useMemo(() => {
    if (phase !== 'playing') return [];
    return evaluateCandidateQuestions(
      modeItems,
      probabilities,
      mode,
      history,
      excludedIds,
      guessAttempts > 0,
      { unknownRates: sessionRates },
    );
  }, [phase, modeItems, probabilities, mode, history, excludedIds, guessAttempts, sessionRates]);

  const diagnostics: MatchDiagnostics = useMemo(
    () => computeMatchDiagnostics(modeItems, probabilities, history, guessAttempts),
    [modeItems, probabilities, history, guessAttempts],
  );

  const activeQuestion = questionEvaluations[0]?.question ?? null;

  const confidence = useMemo(
    () => computeConfidencePercent(ranked, modeItems.length),
    [ranked, modeItems.length],
  );

  const inferenceReasons = useMemo(
    () => (currentGuess ? extractInferenceReasons(currentGuess, history) : []),
    [currentGuess, history],
  );

  const [followUp, setFollowUp] = useState('');
  const [followUpHint, setFollowUpHint] = useState('');
  const [aiAnswers, setAiAnswers] = useState<{ question: string; answer: AnswerValue }[]>([]);
  const [unresolved, setUnresolved] = useState(false);
  const pendingAi = useRef<AbortController | null>(null);
  const cancelAi = useCallback(() => {
    pendingAi.current?.abort();
    pendingAi.current = null;
    setAiLoading(false);
  }, []);
  useEffect(() => () => pendingAi.current?.abort(), []);
  const goHome = () => {
    cancelAi();
    setPhase('home');
  };

  const resetAiState = useCallback(() => {
    cancelAi();
    setFollowUp('');
    setAiAnswers([]);
    setUnresolved(false);
    setAiProvider(null);
    setAiReasoning(null);
    setAiExcludedNames([]);
    setCurrentGuessFromAi(false);
  }, [cancelAi]);

  const handleAskAi = useCallback(
    async (answer?: AnswerValue) => {
      if (
        phase !== 'player_won' ||
        taughtGearName ||
        !aiStatus.available ||
        aiLoading ||
        pendingAi.current
      )
        return;
      const answers =
        followUp && answer ? [...aiAnswers, { question: followUp, answer }] : aiAnswers;
      setAiAnswers(answers);
      setFollowUp('');
      const request = new AbortController();
      pendingAi.current = request;
      setAiLoading(true);
      try {
        const res = await requestAiOpenWorldStep(
          {
            mode,
            history: [
              ...history.map((h) => ({ question: h.questionText, answer: h.answer })),
              ...answers,
            ],
            excludedNames: aiExcludedNames,
            topBayesCandidates: ranked.slice(0, 6).map((r) => ({
              name: r.item.name,
              brand: r.item.brand,
              score: Number(r.probability.toFixed(3)),
            })),
            turnCount: history.length + answers.length,
          },
          request.signal,
        );
        if (request.signal.aborted) return;
        if (res?.action === 'ask' && res.question) {
          if (
            answers.length >= 4 ||
            answers.some((a) => a.question === res.question) ||
            history.some((h) => h.questionText === res.question)
          ) {
            setUnresolved(true);
          } else {
            setFollowUp(res.question);
            setFollowUpHint(res.hint ?? '');
          }
        } else if (res?.action === 'guess' && res.guess) {
          if (needsModelDetail(res.guess.brand, res.guess.name)) {
            setUnresolved(true);
            return;
          }
          const item = buildGearItemFromAiGuess(res.guess, history);
          playEurekaChord();
          setAiProvider(res.provider);
          setAiReasoning(res.reasoning ?? null);
          const known = allGears.find(
            (g) => modelKey(formatGearDisplayName(g)) === modelKey(formatGearDisplayName(item)),
          );
          if (known && aiExcludedNames.includes(formatGearDisplayName(known))) {
            setUnresolved(true);
            return;
          }
          setCurrentGuess(known ?? item);
          setCurrentGuessFromAi(true);
          setPhase('guessing');
        } else {
          showToast('AIが有効な候補や次の質問を返せませんでした。再試行できます。');
        }
      } catch (error) {
        if (!request.signal.aborted)
          showToast(error instanceof AiError ? error.message : '追加推理を処理できませんでした。');
      } finally {
        if (pendingAi.current === request) {
          pendingAi.current = null;
          setAiLoading(false);
        }
      }
    },
    [
      followUp,
      aiAnswers,
      allGears,
      phase,
      taughtGearName,
      aiStatus.available,
      aiLoading,
      mode,
      history,
      aiExcludedNames,
      ranked,
      showToast,
    ],
  );

  // Start a new game
  const startGame = useCallback(
    (selectedMode: GameMode) => {
      playStompClick();
      const pool = filterItemsByMode(allGears, selectedMode);
      gameRecorded.current = false;
      setSessionPool(pool);
      setSessionRates(telemetry.unknownRates);
      setMode(selectedMode);
      setProbabilities(initializeProbabilities(pool, [], telemetry.popularityBoost));
      setExcludedIds([]);
      setHistory([]);
      setUndoStack([]);
      setGuessAttempts(0);
      setCurrentGuess(null);
      setTaughtGearName(null);
      setShowHistory(false);
      resetAiState();
      setPhase('playing');
    },
    [allGears, telemetry, resetAiState],
  );

  // Handle user answer (local Bayesian inference)
  const handleAnswer = useCallback(
    (answer: AnswerValue) => {
      if (phase !== 'playing' || !activeQuestion) return;

      const snapshot = createSnapshot(
        probabilities,
        excludedIds,
        history,
        guessAttempts,
        aiExcludedNames,
      );
      const nextHistory: AnswerRecord[] = [
        ...history,
        { questionId: activeQuestion.id, questionText: activeQuestion.text, answer },
      ];
      const nextProbs = updateProbabilities(
        modeItems,
        probabilities,
        activeQuestion.id,
        answer,
        excludedIds,
      );
      const turn = decideTurn(
        modeItems,
        nextProbs,
        mode,
        nextHistory,
        excludedIds,
        guessAttempts,
        sessionRates,
      );

      setUndoStack((prev) => [...prev, snapshot]);
      setProbabilities(nextProbs);
      setHistory(nextHistory);

      if (turn.action === 'guess') {
        playEurekaChord();
        setCurrentGuess(turn.item);
        setCurrentGuessFromAi(false);
        setPhase('guessing');
      } else if (turn.action === 'end') {
        playDefeatTone();
        finishGame(false, nextHistory.length);
        setPhase('player_won');
      } else {
        playAnswerTone(answer);
      }
    },
    [
      phase,
      activeQuestion,
      finishGame,
      aiExcludedNames,
      probabilities,
      excludedIds,
      history,
      guessAttempts,
      modeItems,
      mode,
      sessionRates,
    ],
  );

  // Undo last step
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    playStompClick();
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setProbabilities(prev.probabilities);
    setExcludedIds(prev.excludedIds);
    setAiExcludedNames(prev.aiExcludedNames);
    setHistory(prev.history);
    setGuessAttempts(prev.guessAttempts);
    setCurrentGuess(null);
    setCurrentGuessFromAi(false);
    setPhase('playing');
  }, [undoStack]);

  const registerGear = (gear: GearItem) => {
    const { items, saved } = saveCustomGear(gear);
    setCustomGears(items);
    showToast(saved ? 'この端末に機材を保存しました' : '端末に保存できませんでした');
    if (isSupabaseConfigured) void uploadGear(gear);
  };

  // Guess confirmation
  const handleGuessCorrect = () => {
    if (!currentGuess) return;
    playEurekaChord();
    const displayLabel = formatGearDisplayName(currentGuess);

    if (currentGuessFromAi && !allGears.some((g) => g.id === currentGuess.id)) {
      registerGear(currentGuess);
    } else {
      learnFromVerifiedSession(currentGuess, history);
      setLearnVersion((v) => v + 1);
      void submitCommunityFeatureVotes(currentGuess.id, history, cloudVotes)
        .then(() => fetchCommunityFeatureVotes().then(setCloudVotes))
        .catch(markOffline);
    }

    setDiscoveredIds(markDiscovered(currentGuess.id));
    if (!currentGuessFromAi) finishGame(true, history.length);
    setPhase('genie_won');

    void logPlaySession({
      mode,
      gearId: currentGuess.id,
      gearName: displayLabel,
      genieWon: !currentGuessFromAi,
      questionCount: history.length,
      answers: history,
    })
      .then((ok) => {
        if (!ok) return markOffline();
        void fetchGlobalStats()
          .then((s) => s && setGlobalStats(s))
          .catch(markOffline);
        void fetchTrendingGears().then(setTrendingGears).catch(markOffline);
      })
      .catch(markOffline);
  };

  const handleGuessWrong = () => {
    if (!currentGuess) return;
    if (currentGuessFromAi) {
      setAiExcludedNames([...aiExcludedNames, formatGearDisplayName(currentGuess)]);
      setCurrentGuess(null);
      setCurrentGuessFromAi(false);
      setPhase('player_won');
      return;
    }

    const nextAttempts = guessAttempts + 1;
    const wrongLabel = formatGearDisplayName(currentGuess);
    const nextAiExcluded = [...aiExcludedNames, wrongLabel];
    const nextExcluded = [...excludedIds, currentGuess.id];
    const nextProbs = excludeCandidate(probabilities, currentGuess.id);
    const turn = decideTurn(
      modeItems,
      nextProbs,
      mode,
      history,
      nextExcluded,
      nextAttempts,
      sessionRates,
      true,
    );

    if (turn.action === 'end') {
      playDefeatTone();
      setAiExcludedNames(nextAiExcluded);
      setExcludedIds(nextExcluded);
      setProbabilities(nextProbs);
      setGuessAttempts(nextAttempts);
      finishGame(false, history.length);
      setPhase('player_won');
      return;
    }

    setUndoStack((prev) => [
      ...prev,
      createSnapshot(probabilities, excludedIds, history, guessAttempts, aiExcludedNames),
    ]);
    setAiExcludedNames(nextAiExcluded);
    setExcludedIds(nextExcluded);
    setProbabilities(nextProbs);
    setGuessAttempts(nextAttempts);
    setCurrentGuess(null);
    setCurrentGuessFromAi(false);

    if (turn.action === 'guess') {
      setCurrentGuess(turn.item);
      setPhase('guessing');
    } else {
      setPhase('playing');
      showToast('おっと、違ったか！真空管を再チューニングしてもう少し絞るぞ！');
    }
  };

  // Keyboard shortcuts during playing phase (1-5 answers, Z/Backspace to undo)
  useEffect(() => {
    if (phase !== 'playing' || showCatalog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') handleAnswer('yes');
      else if (e.key === '2') handleAnswer('probably_yes');
      else if (e.key === '3') handleAnswer('unknown');
      else if (e.key === '4') handleAnswer('probably_no');
      else if (e.key === '5') handleAnswer('no');
      if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && undoStack.length > 0) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, showCatalog, handleAnswer, handleUndo, undoStack.length]);

  // Amp Mascot Mood & Dialogue
  const ampMood: AmpMood = useMemo(() => {
    if (phase === 'home') return 'idle';
    if (phase === 'guessing' || phase === 'genie_won') return 'eureka';
    if (phase === 'player_won') return 'defeated';
    if (guessAttempts > 0) return 'shocked';
    if (confidence >= 65) return 'confident';
    return 'thinking';
  }, [phase, guessAttempts, confidence]);

  const ampSpeech = useMemo(() => {
    if (phase === 'home') {
      return '頭の中にギターかエフェクターを1つ思い浮かべてくれ！俺の真空管回路でズバリ特定してみせるぜ！';
    }
    if (phase === 'guessing') {
      return guessAttempts === 0
        ? 'ビビッと来たぞ…！！ お前の脳内で鳴ってる機材はコイツだろ！？'
        : '再チューニング完了！ 今度こそ間違いない、コイツだろ！？';
    }
    if (phase === 'genie_won') {
      return `ナイスセッション！わずか ${history.length} 問でトーンを完全ロックオンしたぜ！`;
    }
    if (phase === 'player_won') {
      return 'ぐわっ…真空管オーバーロードだ！俺のデータベースを超えるとは、かなりの機材マニアだな…！';
    }
    if (guessAttempts > 0) {
      return 'くっ…外したか！だがまだ候補は残ってる。あと数問だけ付き合ってくれ！';
    }
    if (confidence >= 75) return 'おおっ、真空管越しにその音色とルックスがハッキリ見えてきたぜ…！';
    if (confidence >= 45) return 'なるほど…だんだんレンジが絞れてきたぞ！';
    if (history.length === 0) return 'プラグイン完了！まずは最初の手がかりを教えてくれ！';
    return 'ふむふむ…いい機材を思い浮かべてるな、解析中だぜ…';
  }, [phase, guessAttempts, history.length, confidence]);

  const rollRandomGear = () => {
    const picked = allGears[Math.floor(Math.random() * allGears.length)];
    setRandomPromptGear(picked);
    setShowRandomPrompt(true);
  };

  const handleSelectExistingTaught = (gear: GearItem) => {
    cancelAi();
    const label = formatGearDisplayName(gear);
    learnFromVerifiedSession(gear, history);
    setLearnVersion((v) => v + 1);
    setDiscoveredIds(markDiscovered(gear.id));
    setTaughtGearName(label);
    showToast(`「${label}」の特徴を学習しました！`);

    void logPlaySession({
      mode,
      gearId: gear.id,
      gearName: label,
      genieWon: false,
      questionCount: history.length,
      answers: history,
    })
      .then((ok) => {
        if (!ok) return markOffline();
        return fetchGlobalStats().then((s) => {
          if (s) setGlobalStats(s);
        });
      })
      .catch(markOffline);
    void submitCommunityFeatureVotes(gear.id, history, cloudVotes)
      .then(() => fetchCommunityFeatureVotes().then(setCloudVotes))
      .catch(markOffline);
  };

  const handleRegisterNewGear = (gear: GearItem) => {
    cancelAi();
    const label = formatGearDisplayName(gear);
    registerGear(gear);
    setDiscoveredIds(markDiscovered(gear.id));
    setTaughtGearName(label);
    void logPlaySession({
      mode,
      gearId: gear.id,
      gearName: label,
      genieWon: false,
      questionCount: history.length,
      answers: history,
    })
      .then((ok) => {
        if (!ok) return markOffline();
        return fetchGlobalStats().then((s) => {
          if (s) setGlobalStats(s);
        });
      })
      .catch(markOffline);
  };

  const handleDeleteCustom = (id: string) => {
    setFailedUploads((prev) => prev.filter((g) => g.id !== id));
    setCustomGears(deleteCustomGear(id));
    showToast('カスタム機材を削除しました');
  };

  // Inferred default category for TeachGearForm
  const inferredCategory: 'guitar' | 'effector' = useMemo(() => {
    if (mode === 'guitar') return 'guitar';
    if (mode === 'effector') return 'effector';
    const gRec = history.find((h) => h.questionId === 'is_guitar');
    if (gRec && (gRec.answer === 'yes' || gRec.answer === 'probably_yes')) return 'guitar';
    return 'effector';
  }, [mode, history]);

  const discoveredPct =
    allGears.length > 0 ? Math.round((discoveredIds.length / allGears.length) * 100) : 0;

  return {
    activeQuestion,
    followUp,
    followUpHint,
    unresolved,
    aiLoading,
    aiProvider,
    aiReasoning,
    aiStatus,
    allGears,
    ampMood,
    ampSpeech,
    catalogInitialGearId,
    cloudStatus,
    confidence,
    currentGuess,
    currentGuessFromAi,
    diagnostics,
    discoveredIds,
    discoveredPct,
    effectorCount,
    entropy,
    failedUploads,
    globalStats,
    goHome,
    guessAttempts,
    guitarCount,
    handleAnswer,
    handleAskAi,
    handleDeleteCustom,
    handleGuessCorrect,
    handleGuessWrong,
    handleRegisterNewGear,
    handleSelectExistingTaught,
    handleUndo,
    history,
    inferenceReasons,
    inferredCategory,
    mode,
    phase,
    questionEvaluations,
    randomPromptGear,
    ranked,
    rollRandomGear,
    setCatalogInitialGearId,
    setShowBrain,
    setShowCatalog,
    setShowHistory,
    setSyncVersion,
    showBrain,
    showCatalog,
    showHistory,
    showRandomPrompt,
    showToast,
    soundMuted,
    startGame,
    stats,
    taughtGearName,
    toast,
    toggleSound,
    trendingGears,
    undoStack,
    uploadGear,
  };
}

export type Game = ReturnType<typeof useGame>;
