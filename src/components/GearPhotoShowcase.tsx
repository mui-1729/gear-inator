import React, { useEffect, useState } from 'react';
import type { GearItem } from '../types';
import {
  fetchGearPhoto,
  getCachedGearPhoto,
  type GearPhotoResult,
} from '../engine/gearPhoto';
import { GearVisual } from './GearVisual';

interface GearPhotoShowcaseProps {
  gear: Pick<
    GearItem,
    'id' | 'name' | 'brand' | 'colorHex' | 'accentHex' | 'visualType' | 'category'
  > & {
    features?: Record<string, number>;
  };
  className?: string;
}

interface PhotoState {
  gearId: string;
  result: GearPhotoResult | null;
  imgLoaded: boolean;
  imgError: boolean;
  viewMode: 'photo' | 'svg';
}

function createInitialState(gearId: string): PhotoState {
  return {
    gearId,
    result: getCachedGearPhoto(gearId) ?? null,
    imgLoaded: false,
    imgError: false,
    viewMode: 'photo',
  };
}

export const GearPhotoShowcase: React.FC<GearPhotoShowcaseProps> = ({
  gear,
  className = 'w-44 h-48',
}) => {
  const [state, setState] = useState<PhotoState>(() => createInitialState(gear.id));

  useEffect(() => {
    const cached = getCachedGearPhoto(gear.id);
    if (cached) {
      setState({
        gearId: gear.id,
        result: cached,
        imgLoaded: false,
        imgError: false,
        viewMode: 'photo',
      });
      return;
    }

    let cancelled = false;
    setState({
      gearId: gear.id,
      result: null,
      imgLoaded: false,
      imgError: false,
      viewMode: 'photo',
    });

    void fetchGearPhoto({
      id: gear.id,
      name: gear.name,
      brand: gear.brand,
      category: gear.category,
    }).then((result) => {
      if (cancelled) return;
      setState((prev) =>
        prev.gearId === gear.id
          ? {
              ...prev,
              result,
              imgLoaded: false,
              imgError: false,
              viewMode: 'photo',
            }
          : prev,
      );
    });

    return () => {
      cancelled = true;
    };
  }, [gear.id, gear.name, gear.brand, gear.category]);

  const isCurrent = state.gearId === gear.id;
  const photo = isCurrent ? state.result : getCachedGearPhoto(gear.id) ?? null;
  const imgLoaded = isCurrent ? state.imgLoaded : false;
  const imgError = isCurrent ? state.imgError : false;
  const viewMode = isCurrent ? state.viewMode : 'photo';

  const canRenderImg = Boolean(photo?.found && photo.imageUrl && !imgError);
  const photoReady = canRenderImg && imgLoaded;
  const showingPhoto = photoReady && viewMode === 'photo';

  const setViewMode = (mode: 'photo' | 'svg') => {
    setState((prev) => (prev.gearId === gear.id ? { ...prev, viewMode: mode } : prev));
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Visual Stage (fixed size from className so cross-fade has zero layout shift) */}
      <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
        {/* Instant spec-aware SVG layer (0ms blank flash + seamless fallback) */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
            showingPhoto ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          aria-hidden={showingPhoto}
        >
          <GearVisual gear={gear} className="w-full h-full" />
        </div>

        {/* Real photo layer */}
        {canRenderImg && photo?.imageUrl && (
          <div
            className={`absolute inset-0 flex items-center justify-center rounded-xl bg-white/95 border border-white/20 shadow-xl p-1.5 overflow-hidden transition-opacity duration-300 ${
              showingPhoto ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <img
              key={photo.imageUrl}
              src={photo.imageUrl}
              alt={gear.name}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              onLoad={() => {
                setState((prev) =>
                  prev.gearId === gear.id ? { ...prev, imgLoaded: true } : prev,
                );
              }}
              onError={() => {
                setState((prev) =>
                  prev.gearId === gear.id
                    ? { ...prev, imgError: true, imgLoaded: false }
                    : prev,
                );
              }}
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
        )}
      </div>

      {/* View toggle pill (appears once a real photo finishes loading) */}
      {photoReady && (
        <div
          role="group"
          aria-label="表示切替"
          className="mt-2.5 inline-flex items-center p-0.5 rounded-full bg-zinc-950/80 border border-white/15 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setViewMode('photo')}
            aria-pressed={viewMode === 'photo'}
            className={`min-h-[28px] px-2.5 rounded-full text-[10px] font-bold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'photo'
                ? 'bg-amber-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            実写
          </button>
          <button
            type="button"
            onClick={() => setViewMode('svg')}
            aria-pressed={viewMode === 'svg'}
            className={`min-h-[28px] px-2.5 rounded-full text-[10px] font-bold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'svg'
                ? 'bg-amber-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            イラスト
          </button>
        </div>
      )}

      {/* Legally compliant compact attribution caption */}
      {showingPhoto && photo && (
        <div className="mt-1.5 max-w-[220px] text-center leading-tight space-y-0.5">
          {photo.source === 'wikimedia' && (
            <div className="text-[10px] text-zinc-400 break-words">
              {photo.pageUrl ? (
                <a
                  href={photo.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-amber-300 underline decoration-white/20 underline-offset-2 transition"
                >
                  Photo: {photo.attribution ?? 'Wikimedia Commons'}
                  {photo.license ? ` (${photo.license})` : ''}
                </a>
              ) : (
                <span>
                  Photo: {photo.attribution ?? 'Wikimedia Commons'}
                  {photo.license ? ` (${photo.license})` : ''}
                </span>
              )}
              {photo.isSeriesPhoto && (
                <span className="ml-1 text-zinc-500 whitespace-nowrap">
                  • シリーズ参考写真
                </span>
              )}
            </div>
          )}

          {photo.source === 'rakuten' && (
            <>
              <div className="text-[10px] text-zinc-400 break-words">
                {photo.pageUrl ? (
                  <a
                    href={photo.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-300 underline decoration-white/20 underline-offset-2 transition"
                  >
                    楽天市場{photo.attribution ? ` (${photo.attribution})` : ''} ↗
                  </a>
                ) : (
                  <span>
                    楽天市場{photo.attribution ? ` (${photo.attribution})` : ''}
                  </span>
                )}
              </div>
              <div className="text-[9px] text-zinc-500">
                Supported by Rakuten Developers
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
