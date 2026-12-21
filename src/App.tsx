import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  Dice5,
  Download,
  ExternalLink,
  Flame,
  Globe,
  Guitar,
  HelpCircle,
  History,
  Home,
  Loader2,
  RotateCcw,
  Share2,
  Sliders,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  AnswerRecord,
  AnswerValue,
  GameMode,
  GearItem,
  InferenceSnapshot,
  MatchDiagnostics,
} from './types';
import { BUILTIN_GEARS } from './data';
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
  shouldMakeGuess,
  updateProbabilities,
} from './engine/inference';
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
} from './engine/storage';
import {
  applyCommunityVotes,
  fetchCommunityCustomGears,
  fetchCommunityFeatureVotes,
  fetchGlobalStats,
  fetchLearningTelemetry,
  fetchTrendingGears,
  logPlaySession,
  pushCommunityCustomGear,
  submitCommunityFeatureVotes,
  type CommunityVoteMap,
  type GlobalStats,
  type TrendingGearEntry,
} from './engine/cloudSync';
import {
  buildGearItemFromAiGuess,
  checkAiEngineStatus,
  requestAiOpenWorldStep,
} from './engine/aiFallback';
import { isSupabaseConfigured } from './lib/supabase';
import {
  isSoundMuted,
  playAnswerTone,
  playDefeatTone,
  playEurekaChord,
  playStompClick,
  setSoundMuted,
} from './utils/soundFx';
import { AmpMascot, type AmpMood } from './components/AmpMascot';
import { GearVisual } from './components/GearVisual';
import { GearPhotoShowcase } from './components/GearPhotoShowcase';
import { CatalogModal } from './components/CatalogModal';
import { TeachGearForm } from './components/TeachGearForm';
import { BrainInspector } from './components/BrainInspector';
import { buildXShareUrl, downloadResultCardPng, formatGearDisplayName } from './utils/shareCard';

type ScreenPhase = 'home' | 'playing' | 'guessing' | 'genie_won' | 'player_won';

const ANSWER_OPTIONS: {
  value: AnswerValue;
  label: string;
  keyHint: string;
  style: string;
}[] = [
  {
    value: 'yes',
    label: 'はい',
    keyHint: '1',
    style:
      'bg-emerald-500/15 hover:bg-emerald-500/28 border-emerald-500/45 text-emerald-200 hover:border-emerald-400',
  },
  {
    value: 'probably_yes',
    label: 'たぶんはい',
    keyHint: '2',
    style:
      'bg-teal-500/12 hover:bg-teal-500/24 border-teal-500/35 text-teal-200 hover:border-teal-400',
  },
  {
    value: 'unknown',
    label: 'わからない',
    keyHint: '3',
    style:
      'bg-zinc-800/70 hover:bg-zinc-700/80 border-white/15 text-zinc-200 hover:border-white/30',
  },
  {
    value: 'probably_no',
    label: 'たぶんいいえ',
    keyHint: '4',
    style:
      'bg-orange-500/12 hover:bg-orange-500/24 border-orange-500/35 text-orange-200 hover:border-orange-400',
  },
  {
    value: 'no',
    label: 'いいえ',
    keyHint: '5',
    style:
      'bg-rose-500/15 hover:bg-rose-500/28 border-rose-500/45 text-rose-200 hover:border-rose-400',
  },
];

const MAX_GUESS_ATTEMPTS = 3;

export default function App() {
  // Persistent data (local + Supabase cloud sync)
  const [customGears, setCustomGears] = useState<GearItem[]>(() => loadCustomGears());
  const [cloudGears, setCloudGears] = useState<GearItem[]>([]);
  const [cloudVotes, setCloudVotes] = useState<CommunityVoteMap>({});
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [trendingGears, setTrendingGears] = useState<TrendingGearEntry[]>([]);
  const [telemetry, setTelemetry] = useState<{
    unknownRates: Record<string, number>;
    popularityBoost: Record<string, number>;
  }>({ unknownRates: {}, popularityBoost: {} });
  const [aiStatus, setAiStatus] = useState<{ available: boolean; provider: string }>({
    available: false,
    provider: 'none',
  });
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'synced' | 'offline'>(
    isSupabaseConfigured ? 'idle' : 'offline',
  );
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(() => loadDiscoveredIds());
  const [stats, setStats] = useState<PlayStats>(() => loadStats());
  const [learnVersion, setLearnVersion] = useState(0);

  // Hydrate crowdsourced data, telemetry, and AI engine availability on mount
  useEffect(() => {
    let cancelled = false;
    void checkAiEngineStatus().then((status) => {
      if (!cancelled) setAiStatus(status);
    });
    if (!isSupabaseConfigured) return () => { cancelled = true; };
    Promise.all([
      fetchCommunityCustomGears(),
      fetchCommunityFeatureVotes(),
      fetchGlobalStats(),
      fetchTrendingGears(),
      fetchLearningTelemetry(),
    ])
      .then(([gears, votes, gStats, trends, nextTelemetry]) => {
        if (cancelled) return;
        setCloudGears(gears);
        setCloudVotes(votes);
        if (gStats) setGlobalStats(gStats);
        setTrendingGears(trends);
        setTelemetry(nextTelemetry);
        setCloudStatus('synced');
      })
      .catch(() => {
        if (!cancelled) setCloudStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Full active catalog with community votes + local learned adjustments applied
  const allGears = useMemo(() => {
    const mergedMap = new Map<string, GearItem>();
    for (const g of BUILTIN_GEARS) mergedMap.set(g.id, g);
    for (const g of cloudGears) mergedMap.set(g.id, g);
    for (const g of customGears) mergedMap.set(g.id, g);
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

  // On-demand AI one-shot inference states (only invoked from player_won screen)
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
  const [toast, setToast] = useState<string | null>(null);

  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    setSoundMutedState(next);
    if (!next) playStompClick();
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const modeItems = useMemo(() => filterItemsByMode(allGears, mode), [allGears, mode]);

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
      { unknownRates: telemetry.unknownRates },
    );
  }, [phase, modeItems, probabilities, mode, history, excludedIds, guessAttempts, telemetry.unknownRates]);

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

  const resetAiState = useCallback(() => {
    setAiLoading(false);
    setAiProvider(null);
    setAiReasoning(null);
    setAiExcludedNames([]);
    setCurrentGuessFromAi(false);
  }, []);

  // Optional one-shot AI guess invoked exclusively by the user on the player_won screen
  const handleAskAiOneShot = useCallback(async () => {
    if (!aiStatus.available || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await requestAiOpenWorldStep({
        mode,
        history: history.map((h) => ({ question: h.questionText, answer: h.answer })),
        excludedNames: aiExcludedNames,
        topBayesCandidates: ranked.slice(0, 6).map((r) => ({
          name: r.item.name,
          brand: r.item.brand,
          score: Number(r.probability.toFixed(3)),
        })),
        turnCount: 25,
      });
      if (res && res.action === 'guess' && res.guess) {
        const item = buildGearItemFromAiGuess(res.guess, history);
        playEurekaChord();
        setAiProvider(res.provider);
        setAiReasoning(res.reasoning ?? null);
        setCurrentGuess(item);
        setCurrentGuessFromAi(true);
        setPhase('guessing');
      } else {
        showToast('AI応答が混み合っています。下のフォームから登録できます');
      }
    } catch {
      showToast('AI応答が混み合っています。下のフォームから登録できます');
    } finally {
      setAiLoading(false);
    }
  }, [aiStatus.available, aiLoading, mode, history, aiExcludedNames, ranked, showToast]);

  // Start a new game
  const startGame = useCallback(
    (selectedMode: GameMode) => {
      playStompClick();
      const pool = filterItemsByMode(allGears, selectedMode);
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
    [allGears, telemetry.popularityBoost, resetAiState],
  );

  // Handle user answer (100% 0ms local Bayesian inference)
  const handleAnswer = useCallback(
    (answer: AnswerValue) => {
      if (phase !== 'playing' || !activeQuestion) return;

      const snapshot = createSnapshot(probabilities, excludedIds, history, guessAttempts);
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
      const nextRanked = getRankedCandidates(modeItems, nextProbs);
      const nextDiagnostics = computeMatchDiagnostics(
        modeItems,
        nextProbs,
        nextHistory,
        guessAttempts,
      );
      const nextQuestions = evaluateCandidateQuestions(
        modeItems,
        nextProbs,
        mode,
        nextHistory,
        excludedIds,
        guessAttempts > 0,
        { unknownRates: telemetry.unknownRates },
      );

      setUndoStack((prev) => [...prev, snapshot]);
      setProbabilities(nextProbs);
      setHistory(nextHistory);

      if (
        shouldMakeGuess(
          nextRanked,
          nextHistory.length,
          guessAttempts,
          nextQuestions.length > 0,
          nextDiagnostics,
        )
      ) {
        playEurekaChord();
        setCurrentGuess(nextRanked[0]?.item ?? null);
        setCurrentGuessFromAi(false);
        setPhase('guessing');
      } else if (nextQuestions.length === 0) {
        if (nextRanked[0]) {
          playEurekaChord();
          setCurrentGuess(nextRanked[0].item);
          setCurrentGuessFromAi(false);
          setPhase('guessing');
        } else {
          playDefeatTone();
          setStats(recordGameResult(false, nextHistory.length));
          setPhase('player_won');
        }
      } else {
        playAnswerTone(answer);
      }
    },
    [
      phase,
      activeQuestion,
      probabilities,
      excludedIds,
      history,
      guessAttempts,
      modeItems,
      mode,
      telemetry.unknownRates,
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
    setHistory(prev.history);
    setGuessAttempts(prev.guessAttempts);
    setCurrentGuess(null);
    setCurrentGuessFromAi(false);
    setPhase('playing');
  }, [undoStack]);

  // Guess confirmation
  const handleGuessCorrect = () => {
    if (!currentGuess) return;
    playEurekaChord();
    const displayLabel = formatGearDisplayName(currentGuess);

    if (currentGuessFromAi) {
      // Self-growing database: persist newly discovered gear from AI into local + Supabase!
      setCustomGears(saveCustomGear(currentGuess));
      void pushCommunityCustomGear(currentGuess).then((ok) => {
        if (ok) {
          setCloudGears((prev) => [
            currentGuess,
            ...prev.filter((g) => g.id !== currentGuess.id),
          ]);
        }
      });
      showToast(`✨ 未収録機種「${displayLabel}」を図鑑とクラウドDBに自動追加しました！`);
    } else {
      learnFromVerifiedSession(currentGuess, history);
      setLearnVersion((v) => v + 1);
      void submitCommunityFeatureVotes(currentGuess.id, history, cloudVotes).then(() =>
        fetchCommunityFeatureVotes().then(setCloudVotes),
      );
    }

    setDiscoveredIds(markDiscovered(currentGuess.id));
    setStats(recordGameResult(true, history.length));
    setPhase('genie_won');

    void logPlaySession({
      mode,
      gearId: currentGuess.id,
      gearName: displayLabel,
      genieWon: true,
      questionCount: history.length,
      answers: history,
    }).then(() => {
      void fetchGlobalStats().then((s) => s && setGlobalStats(s));
      void fetchTrendingGears().then(setTrendingGears);
    });
  };

  const handleGuessWrong = () => {
    if (!currentGuess) {
      setStats(recordGameResult(false, history.length));
      setPhase('player_won');
      return;
    }

    const nextAttempts = guessAttempts + 1;
    const wrongLabel = formatGearDisplayName(currentGuess);
    const nextAiExcluded = [...aiExcludedNames, wrongLabel];
    const nextExcluded = currentGuessFromAi ? excludedIds : [...excludedIds, currentGuess.id];
    const nextProbs = currentGuessFromAi
      ? probabilities
      : excludeCandidate(probabilities, currentGuess.id);
    const nextRanked = getRankedCandidates(modeItems, nextProbs);
    const nextQuestions = evaluateCandidateQuestions(
      modeItems,
      nextProbs,
      mode,
      history,
      nextExcluded,
      nextAttempts > 0,
      { unknownRates: telemetry.unknownRates },
    );

    if (nextAttempts >= MAX_GUESS_ATTEMPTS || nextRanked.length === 0) {
      playDefeatTone();
      setAiExcludedNames(nextAiExcluded);
      setExcludedIds(nextExcluded);
      setProbabilities(nextProbs);
      setGuessAttempts(nextAttempts);
      setStats(recordGameResult(false, history.length));
      setPhase('player_won');
      return;
    }

    setUndoStack((prev) => [
      ...prev,
      createSnapshot(probabilities, excludedIds, history, guessAttempts),
    ]);
    setAiExcludedNames(nextAiExcluded);
    setExcludedIds(nextExcluded);
    setProbabilities(nextProbs);
    setGuessAttempts(nextAttempts);
    setCurrentGuess(null);
    setCurrentGuessFromAi(false);

    if (nextQuestions.length === 0) {
      if (nextRanked[0]) {
        setCurrentGuess(nextRanked[0].item);
        setPhase('guessing');
      } else {
        playDefeatTone();
        setStats(recordGameResult(false, history.length));
        setPhase('player_won');
      }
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
    }).then(() => fetchGlobalStats().then((s) => s && setGlobalStats(s)));
    void submitCommunityFeatureVotes(gear.id, history, cloudVotes).then(() =>
      fetchCommunityFeatureVotes().then(setCloudVotes),
    );
  };

  const handleRegisterNewGear = (gear: GearItem) => {
    const label = formatGearDisplayName(gear);
    setCustomGears(saveCustomGear(gear));
    setDiscoveredIds(markDiscovered(gear.id));
    setTaughtGearName(label);
    showToast(`新機種「${label}」をAMP-9000に記憶させました！`);

    void pushCommunityCustomGear(gear).then((ok) => {
      if (ok) {
        setCloudGears((prev) => [gear, ...prev]);
      }
    });
    void logPlaySession({
      mode,
      gearId: gear.id,
      gearName: label,
      genieWon: false,
      questionCount: history.length,
      answers: history,
    }).then(() => fetchGlobalStats().then((s) => s && setGlobalStats(s)));
  };

  const handleDeleteCustom = (id: string) => {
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

  return (
    <div className="min-h-screen flex flex-col text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0f]/85 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={() => setPhase('home')}
            className="flex items-center gap-2 sm:gap-2.5 group cursor-pointer shrink-0 min-h-[40px]"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-amber-500/20 shrink-0">
              <Zap className="w-5 h-5 fill-zinc-950" />
            </div>
            <div className="text-left">
              <div className="font-display font-black tracking-wider text-sm sm:text-base text-white group-hover:text-amber-300 transition whitespace-nowrap">
                GEAR-INATOR
              </div>
              <div className="text-[10px] text-zinc-400 -mt-0.5 hidden sm:block whitespace-nowrap">
                ギター＆エフェクター特定アンプAI
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {phase === 'playing' && (
              <button
                onClick={() => setShowBrain((v) => !v)}
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  showBrain
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-white'
                }`}
                title="ベイズ推論と情報エントロピーをリアルタイム表示"
                aria-label="解析回路をのぞく"
              >
                <BrainCircuit className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">解析回路</span>
              </button>
            )}
            <button
              onClick={toggleSound}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-amber-300 transition cursor-pointer shrink-0"
              title={soundMuted ? '効果音ONにする' : '効果音をミュート'}
              aria-label={soundMuted ? '効果音ONにする' : '効果音をミュート'}
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setCatalogInitialGearId(null);
                setShowCatalog(true);
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
              aria-label="収録機材図鑑を開く"
            >
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">図鑑</span>
              <span className="font-mono-tech text-[11px] text-amber-300">
                {discoveredIds.length}/{allGears.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-amber-500 text-zinc-950 font-bold text-xs shadow-2xl animate-slide-up">
          {toast}
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8 flex flex-col justify-center">
        {/* ================= HOME SCREEN ================= */}
        {phase === 'home' && (
          <div className="space-y-6 animate-slide-up">
            {/* Hero Pedal Card */}
            <div className="pedal-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
              {/* Top Amp Pilot Lamp */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech text-zinc-400">
                  <span
                    className={`w-2.5 h-2.5 rounded-full inline-block ${
                      cloudStatus === 'synced' ? 'bg-emerald-400 led-emerald' : 'bg-red-500 led-red'
                    }`}
                  />
                  {cloudStatus === 'synced' ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <Cloud className="w-3.5 h-3.5" />
                      SUPABASE CLOUD LEARNING
                    </span>
                  ) : (
                    'BAYESIAN ENGINE READY'
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-[10px]">
                    <Zap className="w-3 h-3" />
                    0ms ベイズ推論
                  </span>
                  {aiStatus.available && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/35 text-[10px]"
                      title={`ON-DEMAND AI (${aiStatus.provider === 'gemini' ? 'Gemini' : 'Cloudflare Workers AI'})`}
                    >
                      <Sparkles className="w-3 h-3" />
                      敗北時AI推論可
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-tech px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  全 {allGears.length} 機種収録
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-6">
                <AmpMascot mood="idle" size="lg" />
                <div className="flex-1 text-center md:text-left space-y-3">
                  <h1 className="text-xl sm:text-4xl font-black tracking-tight text-white leading-snug sm:leading-tight">
                    頭の中の
                    <span className="text-amber-400 inline-block whitespace-nowrap">
                      ギター＆エフェクター
                    </span>
                    、
                    <br />
                    <span className="inline-block whitespace-nowrap">真空管AIがズバリ特定。</span>
                  </h1>
                  <p className="text-sm text-zinc-300 leading-relaxed text-pretty">
                    エレキ・アコギ・クラシック・変形ギターをはじめ、定番オーバードライブや変態ファズ、空間系、最新マルチ＆プロファイラーまで
                    <strong className="text-white">全 {allGears.length} 機種</strong>
                    を網羅。ベイズ推定と情報エントロピーで、あなたの脳内ペダルボードを読み解きます！
                  </p>

                  {/* Category Stats Pills */}
                  <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                      <Guitar className="w-3.5 h-3.5 text-amber-400" />
                      ギター {guitarCount} 機種
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                      <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                      エフェクター {effectorCount} 機種
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      学習・新機種登録対応
                    </span>
                  </div>
                </div>
              </div>

              {/* Mode Selection Buttons (Guitar / Effector only) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-7">
                <button
                  onClick={() => startGame('guitar')}
                  className="group relative p-5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-zinc-950 text-left transition hover:brightness-110 active:scale-[0.98] shadow-xl shadow-amber-500/20 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-zinc-950/20 px-2.5 py-0.5 rounded-full">
                      <Guitar className="w-3.5 h-3.5" />
                      GUITAR
                    </span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
                  </div>
                  <div className="text-xl font-black mt-2.5">ギターを当てる</div>
                  <div className="text-xs font-semibold text-zinc-900/80 mt-0.5">
                    エレキ・アコギ・ホロウ等 {guitarCount} 機種
                  </div>
                </button>

                <button
                  onClick={() => startGame('effector')}
                  className="group relative p-5 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 text-left transition hover:brightness-110 active:scale-[0.98] shadow-xl shadow-emerald-500/20 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-zinc-950/20 px-2.5 py-0.5 rounded-full">
                      <Sliders className="w-3.5 h-3.5" />
                      EFFECTOR
                    </span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
                  </div>
                  <div className="text-xl font-black mt-2.5">エフェクターを当てる</div>
                  <div className="text-xs font-semibold text-zinc-900/80 mt-0.5">
                    歪み・空間・マルチ等 {effectorCount} 機種
                  </div>
                </button>
              </div>
            </div>

            {/* Bottom Utility Row: Random Prompt + Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Random Idea Helper */}
              <div className="pedal-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <Dice5 className="w-4 h-4 text-amber-400" />
                    お題に迷ったら（ランダムお題ガチャ）
                  </div>
                  <button
                    onClick={rollRandomGear}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer whitespace-nowrap"
                  >
                    1つ引く
                  </button>
                </div>
                {showRandomPrompt && randomPromptGear ? (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-950/70 border border-white/10">
                    <GearVisual gear={randomPromptGear} className="w-11 h-12 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] text-zinc-400">
                        {randomPromptGear.brand} • {randomPromptGear.subCategoryLabel}
                      </div>
                      <div className="text-sm font-black text-white truncate">
                        {randomPromptGear.name}
                      </div>
                    </div>
                    <button
                      onClick={() => startGame(randomPromptGear.category)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-black shrink-0 cursor-pointer hover:bg-emerald-400"
                    >
                      これで挑戦
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    自分の愛機や憧れのペダルを思い浮かべてスタート！思い浮かばない時は「1つ引く」でテスト用のお題を出せます。
                  </p>
                )}
              </div>

              {/* Stats Card */}
              <div className="pedal-card rounded-2xl p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    AMP-9000 とのセッション戦績
                  </div>
                  {globalStats && (
                    <span className="text-[10px] font-mono-tech text-emerald-300 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                      <Globe className="w-3 h-3" />
                      全体 {globalStats.totalGames} 戦
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                    <div className="text-[10px] text-zinc-500">AI的中</div>
                    <div className="text-base font-black font-mono-tech text-amber-400">
                      {stats.genieWins}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                    <div className="text-[10px] text-zinc-500">あなた勝利</div>
                    <div className="text-base font-black font-mono-tech text-emerald-400">
                      {stats.playerWins}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                    <div className="text-[10px] text-zinc-500">最短的中</div>
                    <div className="text-base font-black font-mono-tech text-sky-400">
                      {stats.bestQuestions ? `${stats.bestQuestions}問` : '--'}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                    <div className="text-[10px] text-zinc-500">図鑑率</div>
                    <div className="text-base font-black font-mono-tech text-purple-400">
                      {discoveredPct}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Live Trending Gears from Supabase */}
            {trendingGears.length > 0 && (
              <div className="pedal-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    最近みんなが思い浮かべた機材（Live）
                  </div>
                  <span className="text-[10px] font-mono-tech text-zinc-500">
                    Supabase Realtime Archive
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {trendingGears.map((t) => (
                    <button
                      key={t.gearId}
                      onClick={() => {
                        setCatalogInitialGearId(t.gearId);
                        setShowCatalog(true);
                      }}
                      className="min-h-[40px] text-xs px-3 py-1.5 rounded-xl bg-zinc-950/75 hover:bg-amber-500/15 border border-white/10 hover:border-amber-500/40 text-zinc-200 flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <span className="font-bold">{t.gearName}</span>
                      <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-amber-300">
                        {t.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= PLAYING SCREEN ================= */}
        {phase === 'playing' && activeQuestion && (
          <div className="space-y-4 animate-slide-up">
            {/* Top Status / VU Confidence Meter */}
            <div className="pedal-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono-tech font-black text-sm px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Q.{String(history.length + 1).padStart(2, '0')}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border whitespace-nowrap ${
                    diagnostics.strategy === 'top_k_duel'
                      ? 'bg-sky-500/15 border-sky-500/35 text-sky-200'
                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                  }`}
                >
                  {diagnostics.strategy === 'top_k_duel' ? '🎯 TOP-3 直接対決' : '⚡ 0ms ベイズ推論'}
                </span>
              </div>

              {/* LED Confidence Bar */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[180px] max-w-xs">
                <span className="text-[11px] font-mono-tech text-zinc-400 shrink-0">VU 確信度</span>
                <div className="flex-1 flex gap-1 h-3 items-center">
                  {Array.from({ length: 12 }).map((_, i) => {
                    const threshold = ((i + 1) / 12) * 100;
                    const active = confidence >= threshold - 4;
                    const colorClass =
                      i >= 9
                        ? active
                          ? 'bg-red-500 led-red'
                          : 'bg-zinc-800'
                        : i >= 6
                          ? active
                            ? 'bg-amber-400 led-amber'
                            : 'bg-zinc-800'
                          : active
                            ? 'bg-emerald-400 led-emerald'
                            : 'bg-zinc-800';
                    return (
                      <div
                        key={i}
                        className={`flex-1 h-full rounded-sm transition-all duration-300 ${colorClass}`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono-tech text-xs font-bold text-amber-300 w-9 text-right">
                  {confidence}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 disabled:pointer-events-none border border-white/10 text-zinc-300 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                  title="1つ前の質問に戻る (Zキー)"
                >
                  <Undo2 className="w-4 h-4" />
                  戻る
                </button>
                <button
                  onClick={() => setPhase('home')}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
                  title="トップへ戻る"
                  aria-label="トップへ戻る"
                >
                  <Home className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Question Card + Amp Mascot */}
            <div className="pedal-card rounded-3xl p-5 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                <AmpMascot mood={ampMood} confidence={confidence} size="md" />
                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="inline-block text-xs font-medium text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                    {ampSpeech}
                  </div>
                  <h2
                    key={activeQuestion.id}
                    className="text-xl sm:text-2xl font-black text-white leading-snug animate-slide-up"
                  >
                    {activeQuestion.text}
                  </h2>
                  {activeQuestion.hint && (
                    <p className="text-xs text-zinc-400 flex items-center justify-center sm:justify-start gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      {activeQuestion.hint}
                    </p>
                  )}
                </div>
              </div>

              {/* 5 Answer Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {ANSWER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => handleAnswer(opt.value)}
                    className={`relative min-h-[48px] py-3 sm:py-4 px-4 sm:px-2 rounded-2xl border font-bold transition active:scale-[0.97] cursor-pointer flex sm:flex-col items-center justify-center gap-1 ${opt.style}`}
                  >
                    <span className="text-sm md:text-base font-black whitespace-nowrap">
                      {opt.label}
                    </span>
                    <span className="hidden sm:inline-block font-mono-tech text-[10px] opacity-60 px-1.5 py-0.5 rounded bg-black/25">
                      KEY {opt.keyHint}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Answer History Timeline */}
            {history.length > 0 && (
              <div className="pedal-card rounded-2xl px-4 py-1.5">
                <button
                  onClick={() => setShowHistory((v) => !v)}
                  className="w-full min-h-[44px] flex items-center justify-between text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-amber-400" />
                    ここまでの回答履歴（{history.length} 問）
                  </span>
                  {showHistory ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {showHistory && (
                  <div className="mt-3 flex flex-wrap gap-1.5 animate-slide-up">
                    {history.map((rec, idx) => {
                      const ansLabel =
                        ANSWER_OPTIONS.find((o) => o.value === rec.answer)?.label ?? rec.answer;
                      const badgeTone =
                        rec.answer === 'yes' || rec.answer === 'probably_yes'
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                          : rec.answer === 'no' || rec.answer === 'probably_no'
                            ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                            : 'bg-zinc-800 border-white/10 text-zinc-300';
                      return (
                        <span
                          key={`${rec.questionId}-${idx}`}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border ${badgeTone}`}
                        >
                          <span className="font-mono-tech opacity-65 mr-1">Q{idx + 1}</span>
                          {rec.questionText.slice(0, 18)}
                          {rec.questionText.length > 18 ? '…' : ''} → <strong>{ansLabel}</strong>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Optional Brain Inspector */}
            {showBrain && (
              <BrainInspector
                ranked={ranked}
                entropy={entropy}
                topQuestions={questionEvaluations}
                diagnostics={diagnostics}
                aiStatus={aiStatus}
              />
            )}
          </div>
        )}

        {/* ================= GUESSING SCREEN ================= */}
        {phase === 'guessing' && currentGuess && (
          <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-amber-500/35">
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <AmpMascot mood="eureka" confidence={100} size="sm" />
              <div>
                <div className="text-xs font-mono-tech uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                  <span>⚡ LOCK-ON #{guessAttempts + 1} • {history.length} 問目で特定</span>
                  {currentGuessFromAi && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-200 text-[10px]">
                      AIオープン推論 ({aiProvider === 'gemini' ? 'Gemini' : 'Workers AI'})
                    </span>
                  )}
                </div>
                <p className="text-base sm:text-lg font-bold text-zinc-200 mt-0.5">{ampSpeech}</p>
              </div>
            </div>

            {/* Gear Reveal Showcase */}
            <div className="rounded-2xl bg-zinc-950/80 border border-white/10 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div
                className="flex flex-col items-center justify-center p-5 rounded-2xl border border-white/10 relative overflow-hidden"
                style={{
                  background: `radial-gradient(circle at center, ${currentGuess.colorHex}33 0%, rgba(12,12,18,0.95) 75%)`,
                }}
              >
                <GearPhotoShowcase gear={currentGuess} className="w-44 h-48 drop-shadow-2xl" />
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/50 border border-white/15 text-zinc-200">
                    {currentGuess.era}
                  </span>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/50 border border-white/15 text-zinc-200">
                    {currentGuess.priceRange}
                  </span>
                </div>
                <a
                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(formatGearDisplayName(currentGuess))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition"
                >
                  実物写真を見る
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              <div className="md:col-span-2 space-y-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {currentGuess.brand} • {currentGuess.subCategoryLabel}
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-black text-white mt-1">
                    {formatGearDisplayName(currentGuess)}
                  </h2>
                </div>
                {inferenceReasons.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-emerald-400 mr-0.5">
                      🔍 推理の決め手:
                    </span>
                    {inferenceReasons.map((reason) => (
                      <span
                        key={reason}
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-200"
                      >
                        {reason}
                      </span>
                    ))}
                  </div>
                )}
                {currentGuessFromAi && aiReasoning && (
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs text-purple-200/90 leading-relaxed">
                    <strong className="text-purple-300 mr-1">🤖 AI推理メモ:</strong>
                    {aiReasoning}
                  </div>
                )}
                <p className="text-sm text-zinc-300 leading-relaxed">{currentGuess.description}</p>
                {currentGuess.famousUsers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-zinc-500 mr-1">愛用者:</span>
                    {currentGuess.famousUsers.map((u) => (
                      <span
                        key={u}
                        className="text-xs px-2.5 py-0.5 rounded-lg bg-white/5 border border-white/10 text-zinc-200"
                      >
                        {u}
                      </span>
                    ))}
                  </div>
                )}
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed">
                  <strong className="text-amber-400 mr-1">💡 ギターテックの豆知識:</strong>
                  {currentGuess.trivia}
                </div>
              </div>
            </div>

            {/* Confirmation Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleGuessCorrect}
                className="py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-zinc-950 font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition active:scale-[0.98] cursor-pointer"
              >
                <Check className="w-5 h-5 stroke-[3]" />
                ズバリ正解！！
              </button>
              <button
                onClick={handleGuessWrong}
                className="py-4 px-5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 font-black text-base flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
                ちがう！（まだ当てる？）
              </button>
            </div>
          </div>
        )}

        {/* ================= GENIE WON SCREEN ================= */}
        {phase === 'genie_won' && currentGuess && (
          <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-emerald-500/35">
            <div className="flex flex-col items-center text-center space-y-3">
              <AmpMascot mood="eureka" confidence={100} size="md" />
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black">
                ⚡ TONE LOCKED • {history.length} 問で特定！
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {formatGearDisplayName(currentGuess)}
              </h2>
              <p className="text-sm text-zinc-300 max-w-xl">{ampSpeech}</p>
            </div>

            {/* Share Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
              <a
                href={buildXShareUrl({
                  gear: currentGuess,
                  genieWon: true,
                  questionCount: history.length,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition"
              >
                <Share2 className="w-4 h-4" />
                X (Twitter) で結果をシェア
              </a>
              <button
                onClick={() => {
                  downloadResultCardPng({
                    gear: currentGuess,
                    genieWon: true,
                    questionCount: history.length,
                    confidence,
                    reasons: inferenceReasons,
                  });
                  showToast('X投稿用リザルトカード画像を保存しました！');
                }}
                className="py-3.5 px-4 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                結果カード画像を保存 (PNG)
              </button>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={() => startGame(mode)}
                className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center gap-2 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                もう1回あそぶ
              </button>
              <button
                onClick={() => setPhase('home')}
                className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-sm flex items-center gap-2 transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                モード選択へ
              </button>
            </div>
          </div>
        )}

        {/* ================= PLAYER WON / TEACH SCREEN ================= */}
        {phase === 'player_won' && (
          <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-sky-500/35">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              <AmpMascot mood="defeated" confidence={0} size="md" />
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black">
                  🏆 OVERLOAD! あなたの勝利（{history.length} 問）
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  AMP-9000 を撃破しました！
                </h2>
                <p className="text-sm text-zinc-300">{ampSpeech}</p>
              </div>
            </div>

            {taughtGearName ? (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-1">
                <div className="text-sm font-black text-emerald-300">
                  ✅ 「{taughtGearName}」を AMP-9000 のメモリに刻み込みました！
                </div>
                <p className="text-xs text-zinc-300">
                  次回からはこの回答パターンを学習してさらに的確に特定できるようになります！
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {aiStatus.available && (
                  <button
                    onClick={handleAskAiOneShot}
                    disabled={aiLoading}
                    className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-600/90 to-indigo-600/90 hover:brightness-110 disabled:opacity-60 disabled:cursor-wait border border-purple-400/40 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition active:scale-[0.98] cursor-pointer"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        AIが一発推理中…
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 shrink-0" />
                        回答履歴からAIに一発推理させる（
                        {aiStatus.provider === 'gemini' ? 'Gemini' : 'Cloudflare Workers AI'}）
                      </>
                    )}
                  </button>
                )}
                <TeachGearForm
                  allItems={allGears}
                  suggestedItems={ranked.slice(0, 8).map((r) => r.item)}
                  history={history}
                  defaultCategory={inferredCategory}
                  onSelectExisting={handleSelectExistingTaught}
                  onRegisterNew={handleRegisterNewGear}
                />
              </div>
            )}

            {/* Share Victory */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={buildXShareUrl({
                  gear: null,
                  genieWon: false,
                  questionCount: history.length,
                  customName: taughtGearName ?? undefined,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition"
              >
                <Share2 className="w-4 h-4" />
                Xで「AMP-9000撃破」を自慢する
              </a>
              <button
                onClick={() => {
                  downloadResultCardPng({
                    gear: null,
                    genieWon: false,
                    questionCount: history.length,
                    confidence: 0,
                    customName: taughtGearName ?? undefined,
                  });
                  showToast('勝利カードを保存しました！');
                }}
                className="py-3 px-4 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                勝利カード画像を保存 (PNG)
              </button>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => startGame(mode)}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-sm flex items-center gap-2 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                もう一度勝負する
              </button>
              <button
                onClick={() => setPhase('home')}
                className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-sm flex items-center gap-2 transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                トップへ戻る
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 text-center text-[11px] text-zinc-500">
        GEAR-INATOR (AMP-9000) • ベイズ推定 & 情報エントロピー推論エンジン • ギター＆エフェクター全 {allGears.length} 機種
      </footer>

      {/* Catalog Modal */}
      <CatalogModal
        open={showCatalog}
        onClose={() => {
          setShowCatalog(false);
          setCatalogInitialGearId(null);
        }}
        items={allGears}
        discoveredIds={discoveredIds}
        initialGearId={catalogInitialGearId}
        onDeleteCustom={handleDeleteCustom}
      />
    </div>
  );
}
