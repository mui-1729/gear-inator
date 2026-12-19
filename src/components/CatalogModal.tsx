import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Search, Sparkles, Trash2, X } from 'lucide-react';
import type { GearCategory, GearItem } from '../types';
import { GearVisual } from './GearVisual';

interface CatalogModalProps {
  open: boolean;
  onClose: () => void;
  items: GearItem[];
  discoveredIds: string[];
  onDeleteCustom?: (id: string) => void;
}

export const CatalogModal: React.FC<CatalogModalProps> = ({
  open,
  onClose,
  items,
  discoveredIds,
  onDeleteCustom,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GearCategory>('all');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [selectedGear, setSelectedGear] = useState<GearItem | null>(null);

  const discoveredSet = useMemo(() => new Set(discoveredIds), [discoveredIds]);

  const subCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (categoryFilter === 'all' || item.category === categoryFilter) {
        map.set(item.subCategory, item.subCategoryLabel);
      }
    }
    return Array.from(map.entries());
  }, [items, categoryFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6">
      <div className="pedal-card relative w-full max-w-5xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-zinc-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                収録機材図鑑
                <span className="text-xs font-mono-tech px-2 py-0.5 rounded-full bg-white/10 text-amber-300">
                  全 {items.length} 機種
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                発見済み: <span className="text-emerald-400 font-bold">{discoveredCount}</span> / {items.length} ({progressPct}%)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 border-b border-white/10 bg-zinc-900/50 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="機種名・ブランド・ギタリスト名で検索 (例: Stratocaster, BOSS, ジミヘン)"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-zinc-950 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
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
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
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
              className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                subFilter === 'all'
                  ? 'bg-white/15 text-white'
                  : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              全サブカテゴリ
            </button>
            {subCategories.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSubFilter(key)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  subFilter === key
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {selectedGear ? (
            <div className="space-y-4 animate-slide-up">
              <button
                onClick={() => setSelectedGear(null)}
                className="text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                ← 一覧に戻る
              </button>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-5 rounded-2xl bg-zinc-950/70 border border-white/10">
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-zinc-900/80 border border-white/5">
                  <GearVisual gear={selectedGear} className="w-40 h-44" />
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300">
                      {selectedGear.era}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300">
                      {selectedGear.priceRange}
                    </span>
                  </div>
                </div>
                <div className="md:col-span-2 space-y-3">
                  <div>
                    <div className="flex items-center gap-2">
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
                    <h3 className="text-2xl font-black text-white mt-0.5">{selectedGear.name}</h3>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">{selectedGear.description}</p>
                  {selectedGear.famousUsers.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-zinc-400 mb-1.5">主な愛用ギタリスト</div>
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
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed">
                    <span className="font-bold text-amber-400 mr-1.5">💡 トリビア:</span>
                    {selectedGear.trivia}
                  </div>
                  {selectedGear.isCustom && onDeleteCustom && (
                    <button
                      onClick={() => {
                        onDeleteCustom(selectedGear.id);
                        setSelectedGear(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold cursor-pointer"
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
                {filtered.length} 件表示中（カードをクリックで詳細スペック表示）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filtered.map((item) => {
                  const found = discoveredSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedGear(item)}
                      className={`text-left p-3.5 rounded-xl border transition group cursor-pointer flex items-center gap-3 ${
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
                          {item.name}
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
