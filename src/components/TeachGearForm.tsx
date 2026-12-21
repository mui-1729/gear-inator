import { needsModelDetail } from '../engine/modelName';
import React, { useMemo, useState } from 'react';
import { PlusCircle, Search, Sparkles } from 'lucide-react';
import type { AnswerRecord, GearCategory, GearItem, GearSubCategory } from '../types';
import { inferFeaturesFromHistory } from '../engine/inference';

interface TeachGearFormProps {
  allItems: GearItem[];
  suggestedItems?: GearItem[];
  history: AnswerRecord[];
  defaultCategory: GearCategory;
  onSelectExisting: (gear: GearItem) => void;
  onRegisterNew: (gear: GearItem) => void;
}

const SUBCAT_OPTIONS: Record<GearCategory, { value: GearSubCategory; label: string }[]> = {
  guitar: [
    { value: 'electric_solid', label: 'エレキギター（ソリッド）' },
    { value: 'electric_hollow', label: 'セミアコ／フルアコ' },
    { value: 'electric_modern', label: 'モダン／ハイテクエレキ' },
    { value: 'electric_radical', label: '変形エレキギター' },
    { value: 'acoustic', label: 'アコースティックギター' },
    { value: 'classical', label: 'クラシック／ガットギター' },
    { value: 'extended_special', label: '多弦・ヘッドレス・特殊ギター' },
  ],
  effector: [
    { value: 'overdrive', label: 'オーバードライブ' },
    { value: 'distortion', label: 'ディストーション' },
    { value: 'fuzz', label: 'ファズ' },
    { value: 'booster_preamp', label: 'ブースター／プリアンプ' },
    { value: 'delay', label: 'ディレイ／エコー' },
    { value: 'reverb', label: 'リバーブ' },
    { value: 'modulation', label: 'モジュレーション' },
    { value: 'wah_filter', label: 'ワウ／フィルター' },
    { value: 'pitch_octave', label: 'ピッチ／オクターバー' },
    { value: 'dynamics_utility', label: 'コンプ／EQ／ユーティリティ' },
    { value: 'multi_amp_sim', label: 'マルチ／アンシミュ' },
  ],
};

export const TeachGearForm: React.FC<TeachGearFormProps> = ({
  allItems,
  suggestedItems = [],
  history,
  defaultCategory,
  onSelectExisting,
  onRegisterNew,
}) => {
  const [tab, setTab] = useState<'existing' | 'new'>('existing');
  const [search, setSearch] = useState('');

  // New gear form states
  const [category, setCategory] = useState<GearCategory>(defaultCategory);
  const [subCategory, setSubCategory] = useState<GearSubCategory>(
    SUBCAT_OPTIONS[defaultCategory][0].value,
  );
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [colorHex, setColorHex] = useState('#f59e0b');
  const [description, setDescription] = useState('');

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      if (suggestedItems.length > 0) return suggestedItems.slice(0, 8);
      return allItems.slice(0, 12);
    }
    return allItems
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.brand.toLowerCase().includes(q) ||
          g.subCategoryLabel.toLowerCase().includes(q),
      )
      .slice(0, 16);
  }, [allItems, suggestedItems, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsModelDetail(brand, name)) return;
    const subInfo =
      SUBCAT_OPTIONS[category].find((s) => s.value === subCategory) || SUBCAT_OPTIONS[category][0];

    const newItem: GearItem = {
      id: `custom_${Date.now()}`,
      name: name.trim(),
      brand: brand.trim() || 'Custom',
      category,
      subCategory: subInfo.value,
      subCategoryLabel: subInfo.label,
      era: 'ユーザー登録',
      priceRange: 'カスタム',
      colorHex,
      accentHex: '#fef08a',
      visualType: category === 'guitar' ? 'strat' : 'compact_stomp',
      description:
        description.trim() ||
        'プレイヤーがAMP-9000に叩き込んだ特別な機材。今回の回答履歴をもとに特徴を学習しました！',
      famousUsers: [],
      trivia: 'あなたとのセッションからアンプAIが新しく覚えた機材データです。',
      features: inferFeaturesFromHistory(category, history),
      isCustom: true,
    };
    onRegisterNew(newItem);
  };

  return (
    <div className="rounded-2xl bg-zinc-950/80 border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <Sparkles className="w-4 h-4" />
          AMP-9000 に正解を教えて賢くする！
        </div>
        <div className="flex gap-1 bg-zinc-900 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setTab('existing')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'existing' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            収録済みから選ぶ
          </button>
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'new' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            新機種を追加登録
          </button>
        </div>
      </div>

      {tab === 'existing' ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="思い浮かべていた機種名・ブランドを検索..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/60"
            />
          </div>
          {!search.trim() && suggestedItems.length > 0 && (
            <div className="text-[11px] font-bold text-amber-300/90">
              ⚡ もしかしてこの中でしたか？（惜しかった上位候補）
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {matches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectExisting(item)}
                className="text-left px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-amber-500/15 border border-white/10 hover:border-amber-500/40 transition cursor-pointer"
              >
                <div className="text-[11px] text-zinc-400">
                  {item.brand} • {item.subCategoryLabel}
                </div>
                <div className="text-sm font-bold text-white truncate">{item.name}</div>
              </button>
            ))}
          </div>
          <p className="text-xs text-zinc-500">
            ※選択すると、今回の回答パターンからアンプAIの推論重みが自動チューニングされます。見つからない場合は「新機種を追加登録」タブへ！
          </p>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">種別</label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as GearCategory;
                  setCategory(nextCat);
                  setSubCategory(SUBCAT_OPTIONS[nextCat][0].value);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white"
              >
                <option value="guitar">🎸 ギター</option>
                <option value="effector">🎛️ エフェクター</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">サブカテゴリ</label>
              <select
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value as GearSubCategory)}
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white"
              >
                {SUBCAT_OPTIONS[category].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">ブランド名</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="例: Fender / BOSS / Strymon"
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">モデル名 *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: Player II Stratocaster HSS"
                className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white"
              />
              {name.trim() && needsModelDetail(brand, name) && (
                <p role="alert" className="text-xs text-amber-300">
                  総称や複数機種ではなく、シリーズや型番を含む1機種を入力してください。
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-zinc-400">イメージカラー:</label>
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="w-9 h-7 rounded bg-transparent cursor-pointer"
            />
            <span className="text-xs font-mono-tech text-zinc-500">{colorHex}</span>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">ひとことメモ（任意）</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="特徴や推しポイントなど"
              className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-white/10 text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            今回の回答履歴ごとAMP-9000に記憶させる
          </button>
        </form>
      )}
    </div>
  );
};
