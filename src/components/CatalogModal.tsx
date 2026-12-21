import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { GearCategory, GearItem, GearSubCategory } from '../types';
import { GearVisual } from './GearVisual';
import { GearPhotoShowcase } from './GearPhotoShowcase';
import { formatGearDisplayName } from '../utils/shareCard';

interface CatalogModalProps {
  open: boolean;
  onClose: () => void;
  items: GearItem[];
  discoveredIds: string[];
  initialGearId?: string | null;
  onDeleteCustom?: (id: string) => void;
}

const ORDERED_SUBCATEGORIES: { key: GearSubCategory; label: string; category: GearCategory }[] = [
  { key: 'electric_solid', label: 'エレキ（ソリッド）', category: 'guitar' },
  { key: 'electric_hollow', label: 'セミアコ／フルアコ', category: 'guitar' },
  { key: 'electric_modern', label: 'モダン／ハイテク', category: 'guitar' },
  { key: 'electric_radical', label: '変形ギター', category: 'guitar' },
  { key: 'acoustic', label: 'アコースティック', category: 'guitar' },
  { key: 'classical', label: 'クラシック／ガット', category: 'guitar' },
  { key: 'extended_special', label: '多弦・ヘッドレス・特殊', category: 'guitar' },
  { key: 'overdrive', label: 'オーバードライブ', category: 'effector' },
  { key: 'distortion', label: 'ディストーション', category: 'effector' },
  { key: 'fuzz', label: 'ファズ', category: 'effector' },
  { key: 'booster_preamp', label: 'ブースター／プリアンプ', category: 'effector' },
  { key: 'delay', label: 'ディレイ／エコー', category: 'effector' },
  { key: 'reverb', label: 'リバーブ', category: 'effector' },
  { key: 'modulation', label: 'モジュレーション', category: 'effector' },
  { key: 'wah_filter', label: 'ワウ／フィルター', category: 'effector' },
  { key: 'pitch_octave', label: 'ピッチ／シンセ', category: 'effector' },
  { key: 'dynamics_utility', label: 'コンプ・EQ・補助系', category: 'effector' },
  { key: 'multi_amp_sim', label: 'マルチ／アンシミュ', category: 'effector' },
];

function stripLeadingBrand(brand: string, name: string): string {
  const b = brand.trim();
  const n = name.trim();
  if (!b) return n;
  const lowerN = n.toLowerCase();
  const lowerB = b.toLowerCase();

  // Exact prefix match (e.g. "Fender Stratocaster")
  if (lowerN.startsWith(`${lowerB} `)) {
    return n.slice(b.length).trim() || n;
  }

  // Known composite/alias prefixes (e.g. "Ernie Ball Music Man Majesty" for brand "Music Man")
  const aliasPrefixes: string[] = [];
  if (lowerB === 'music man') aliasPrefixes.push('Ernie Ball Music Man ');
  if (lowerB === 'jim dunlop') aliasPrefixes.push('Dunlop ');
  if (lowerB === 'jhs pedals') aliasPrefixes.push('JHS ');
  if (lowerB === 'earthquaker devices') aliasPrefixes.push('EQD ');
  if (lowerB === 'electro-harmonix') aliasPrefixes.push('EHX ');
  if (lowerB === 'universal audio') aliasPrefixes.push('UA ');

  for (const prefix of aliasPrefixes) {
    if (lowerN.startsWith(prefix.toLowerCase())) {
      return n.slice(prefix.length).trim() || n;
    }
  }

  // First-word brand prefix match (e.g. "Darkglass Electronics" vs "Darkglass Microtubes ...")
  const firstWord = b.split(/\s+/)[0];
  if (firstWord.length >= 4 && lowerN.startsWith(`${firstWord.toLowerCase()} `)) {
    return n.slice(firstWord.length).trim() || n;
  }

  return n;
}

export const CatalogModal: React.FC<CatalogModalProps> = ({
  open,
  onClose,
  items,
  discoveredIds,
  initialGearId = null,
  onDeleteCustom,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GearCategory>('all');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [selectedGear, setSelectedGear] = useState<GearItem | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialGearId) {
      const found = items.find((i) => i.id === initialGearId) ?? null;
      setSelectedGear(found);
    } else {
      setSelectedGear(null);
    }
  }, [open, initialGearId, items]);

  const discoveredSet = useMemo(() => new Set(discoveredIds), [discoveredIds]);

  const subCategories = useMemo(() => {
    const present = new Set(
      items
        .filter((i) => categoryFilter === 'all' || i.category === categoryFilter)
        .map((i) => i.subCategory),
    );
    return ORDERED_SUBCATEGORIES.filter(
      (sc) => (categoryFilter === 'all' || sc.category === categoryFilter) && present.has(sc.key),
    );
  }, [items, categoryFilter]);

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .replace(/\bmij\b|メイドインジャパン|日本製フェンダー/g, 'made in japan');
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (subFilter !== 'all' && item.subCategory !== subFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.subCategoryLabel.toLowerCase().includes(q) ||
        item.famousUsers.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [items, query, categoryFilter, subFilter]);

  if (!open) return null;

  const discoveredCount = items.filter((i) => discoveredSet.has(i.id)).length;
  const progressPct = items.length > 0 ? Math.round((discoveredCount / items.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2.5 sm:p-6">
      <div className="pedal-card relative w-full max-w-5xl max-h-[92vh] rounded-2xl flex flex-col overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-zinc-950/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span className="truncate">収録機材図鑑</span>
                <span className="text-xs font-mono-tech px-2 py-0.5 rounded-full bg-white/10 text-amber-300 whitespace-nowrap shrink-0">
                  全 {items.length} 機種
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                発見済み: <span className="text-emerald-400 font-bold">{discoveredCount}</span> /{' '}
                {items.length} ({progressPct}%)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar (Hidden while viewing detail card to maximize screen space on mobile) */}
        {!selectedGear && (
          <div className="px-4 sm:px-5 py-3 border-b border-white/10 bg-zinc-900/50 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="機種名・ブランド・ギタリストで検索"
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm rounded-xl bg-zinc-950 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
                />
              </div>
              <div className="flex gap-1.5">
                {(['all', 'guitar', 'effector'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setCategoryFilter(cat);
                      setSubFilter('all');
                    }}
                    className={`flex-1 sm:flex-none min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-950 text-zinc-400 border border-white/10 hover:text-white'
                    }`}
                  >
                    {cat === 'all' ? 'すべて' : cat === 'guitar' ? '🎸 ギター' : '🎛️ エフェクター'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSubFilter('all')}
                className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  subFilter === 'all'
                    ? 'bg-white/15 text-white'
                    : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                全カテゴリ
              </button>
              {subCategories.map((sc) => (
                <button
                  key={sc.key}
                  onClick={() => setSubFilter(sc.key)}
                  className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    subFilter === sc.key
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {selectedGear ? (
            <div className="space-y-4 animate-slide-up">
              <button
                onClick={() => setSelectedGear(null)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-amber-300 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                一覧に戻る
              </button>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-4 sm:p-5 rounded-2xl bg-zinc-950/70 border border-white/10">
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-900/80 border border-white/5">
                  <GearPhotoShowcase gear={selectedGear} className="w-40 h-44 sm:w-44 sm:h-48" />
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-zinc-200 whitespace-nowrap">
                      {selectedGear.era}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-zinc-300 text-center">
                      {selectedGear.priceRange}
                    </span>
                  </div>
                  <a
                    href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(formatGearDisplayName(selectedGear))}`}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                        {selectedGear.brand}
                      </span>
                      <span className="text-xs text-zinc-500">•</span>
                      <span className="text-xs text-zinc-400">{selectedGear.subCategoryLabel}</span>
                      {selectedGear.isCustom && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          ユーザー登録
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-black text-white mt-0.5">
                      {stripLeadingBrand(selectedGear.brand, selectedGear.name)}
                    </h3>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {selectedGear.description}
                  </p>
                  {selectedGear.famousUsers.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-zinc-400 mb-1.5">
                        主な愛用ギタリスト
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedGear.famousUsers.map((u) => (
                          <span
                            key={u}
                            className="text-xs px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200"
                          >
                            {u}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selectedGear.trivia && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed">
                      <span className="font-bold text-amber-400 mr-1.5">💡 トリビア:</span>
                      {selectedGear.trivia}
                    </div>
                  )}
                  {selectedGear.isCustom && onDeleteCustom && (
                    <button
                      onClick={() => {
                        onDeleteCustom(selectedGear.id);
                        setSelectedGear(null);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      このカスタム機材を削除
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="text-xs text-zinc-400 mb-3">
                {filtered.length} 件表示中（カードをタップで詳細スペック表示）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {filtered.map((item) => {
                  const found = discoveredSet.has(item.id);
                  const cleanTitle = stripLeadingBrand(item.brand, item.name);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedGear(item)}
                      className={`text-left p-3.5 rounded-xl border transition group cursor-pointer flex items-center gap-3 min-h-[68px] ${
                        found
                          ? 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-400/60'
                          : 'bg-zinc-950/60 border-white/10 hover:border-amber-500/40'
                      }`}
                    >
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
                        style={{ backgroundColor: `${item.colorHex}26` }}
                      >
                        <GearVisual gear={item} className="w-10 h-11" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-zinc-400 truncate">
                            {item.brand}
                          </span>
                          {found && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                          {item.isCustom && !found && (
                            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-sm font-bold text-white truncate group-hover:text-amber-300 transition">
                          {cleanTitle}
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">
                          {item.subCategoryLabel} • {item.era}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
