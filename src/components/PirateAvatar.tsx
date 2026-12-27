import React, { useState } from 'react';
import { FACTION_META, getHeroMap, RARITY_META } from '../data/heroes';
import { PET_MAP } from '../data/pets';
import { SKIN_MAP } from '../data/skins';
import { formatStarLabel } from '../engine/stats';
import type {
  FactionType,
  HeroArtOverride,
  HeroTemplate,
  HeroVisualConfig,
  PetId,
  Rarity,
} from '../types/game';
import { ChibiMannequinHero, ToySoldierPuppetCard } from './ChibiMannequinHero';

export { ChibiMannequinHero, ToySoldierPuppetCard };

/**
 * Discover any PNG/WebP/JPG assets physically present in `public/assets/heroes/` at build/dev time
 * so missing default files never trigger 404 console errors and instantly render our 3D Chibi Mannequin!
 */
const LOCAL_PUBLIC_HERO_FILES = import.meta.glob('/public/assets/heroes/*.{png,webp,jpg,jpeg}', {
  eager: true,
});
const EXISTING_PUBLIC_PATHS = new Set(
  Object.keys(LOCAL_PUBLIC_HERO_FILES).map((k) => k.replace(/^\/public\//, ''))
);

let globalCustomHeroesRef: HeroTemplate[] = [];
let globalArtOverridesRef: Record<string, HeroArtOverride> = {};
let globalEquippedSkinsRef: Record<string, string | null | undefined> = {};

export function setGlobalHeroRenderContext(
  customHeroes: HeroTemplate[],
  artOverrides: Record<string, HeroArtOverride>,
  equippedSkinsByHero: Record<string, string | null | undefined> = {}
): void {
  globalCustomHeroesRef = customHeroes;
  globalArtOverridesRef = artOverrides;
  globalEquippedSkinsRef = equippedSkinsByHero;
}

function resolvePlayableImageUrl(
  hero: HeroTemplate,
  kind: 'avatar' | 'sprite' | 'cutin'
): string | null {
  const override = globalArtOverridesRef[hero.id];
  const candidate =
    kind === 'sprite'
      ? override?.battleSpriteUrl || hero.battleSpriteUrl || override?.avatarUrl
      : kind === 'cutin'
        ? override?.cutInUrl || hero.cutInUrl || override?.battleSpriteUrl || override?.avatarUrl
        : override?.avatarUrl || hero.avatarUrl;

  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }

  const cleanRel = trimmed.replace(/^\.?\//, '');
  if (EXISTING_PUBLIC_PATHS.has(cleanRel)) {
    return `./${cleanRel}`;
  }

  return null;
}

// ==================== FACTION, RARITY, STAR & PET SVG BADGES ====================

export const FactionIcon: React.FC<{ faction: FactionType; size?: number }> = ({
  faction,
  size = 16,
}) => {
  const meta = FACTION_META[faction];
  return (
    <span
      title={`Hệ ${meta.name}`}
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-full border ${meta.bgClass} ${meta.borderClass} shrink-0 shadow-sm`}
    >
      <svg viewBox="0 0 24 24" width={size * 0.68} height={size * 0.68} fill={meta.color}>
        {faction === 'NHANH_NHEN' && <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />}
        {faction === 'BEN_BI' && (
          <path d="M12 2L4 5v6c0 5.5 3.4 10.7 8 12 4.6-1.3 8-6.5 8-12V5l-8-3z" />
        )}
        {faction === 'CHINH_XAC' && (
          <path d="M12 3a9 9 0 109 9 9 9 0 00-9-9zm0 14a5 5 0 115-5 5 5 0 01-5 5zm0-7a2 2 0 102 2 2 2 0 00-2-2z" />
        )}
        {faction === 'SINH_KHI' && (
          <path d="M17 3C9 3 4 8 4 15c0 2.5 1 4.5 2.5 6 1-4 4-7 8.5-8-3.5 2-5.5 5-6 8 6.5 0 11-5 11-12 0-2.5-.8-4.5-3-6z" />
        )}
        {faction === 'THONG_MINH' && (
          <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
        )}
        {faction === 'MINH_MAN' && (
          <path d="M12 2l3 5 6-2-2 6 4 5-6 1-5 5-5-5-6-1 4-5-2-6 6 2 3-5z" />
        )}
      </svg>
    </span>
  );
};

export const RarityBadge: React.FC<{ rarity: Rarity }> = ({ rarity }) => {
  const meta = RARITY_META[rarity];
  return (
    <span className={`px-1.5 py-0.5 text-[9px] leading-none rounded ${meta.badgeBg}`}>
      {meta.label}
    </span>
  );
};

export const StarDisplay: React.FC<{ stars: number; compact?: boolean }> = ({
  stars,
  compact = false,
}) => {
  const isETier = stars > 10;
  const isTenStar = stars === 10;
  const isCrimson = stars > 5 && stars <= 9;

  if (compact || isETier || isTenStar) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none ${
          isETier
            ? 'bg-gradient-to-r from-red-600 via-amber-400 to-red-600 text-slate-950 border border-amber-200 shadow'
            : isTenStar
              ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 text-red-950 border border-amber-700 shadow'
              : isCrimson
                ? 'bg-red-800 text-amber-200 border border-red-400/70'
                : 'bg-amber-800 text-amber-200 border border-amber-400/50'
        }`}
      >
        <span>{isETier ? '👑' : isTenStar ? '✦' : '★'}</span>
        <span>{formatStarLabel(stars)}</span>
      </span>
    );
  }

  const count = isCrimson ? stars - 5 : stars;
  return (
    <div className="inline-flex items-center gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`text-xs leading-none drop-shadow ${
            isCrimson ? 'text-red-500' : 'text-amber-400'
          }`}
        >
          ★
        </span>
      ))}
      {isCrimson && (
        <span className="ml-0.5 text-[9px] font-black text-red-400">({stars}★)</span>
      )}
    </div>
  );
};

/**
 * 3D Chibi Pet Companion SVG (U Linh Mã SP, Laboon Chiến Giáp UR, Hỏa Điểu South Bird SS+)
 */
export const PetAvatarSvg: React.FC<{
  petId: PetId;
  size?: number;
  frameless?: boolean;
}> = ({ petId, size = 54, frameless = false }) => {
  const pet = PET_MAP[petId] ?? PET_MAP.u_linh_ma;
  const svgNode = (
    <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible drop-shadow">
      <ellipse cx="40" cy="44" rx="28" ry="26" fill={pet.primaryColor} opacity="0.2" />
      {petId === 'u_linh_ma' && (
        <g>
          <path
            d="M18 58 Q20 38 34 32 L42 14 L52 20 L62 16 L56 30 Q66 36 60 48 L50 46 L48 64 L40 64 L41 50 L28 52 L25 64 L18 64 Z"
            fill="#111827"
            stroke="#ef4444"
            strokeWidth="2"
          />
          <path d="M36 28 Q22 18 28 8 Q38 14 42 18 Z" fill="#dc2626" />
          <polygon points="50,18 64,5 55,23" fill="#fde047" />
          <circle cx="51" cy="26" r="2.6" fill="#fde047" />
          <path d="M14 26 L24 34 L18 40 L28 50" stroke="#ef4444" strokeWidth="2" fill="none" />
        </g>
      )}
      {petId === 'laboon_chien_giap' && (
        <g>
          <path
            d="M12 48 C12 24, 54 22, 66 38 C72 45, 70 56, 56 58 L18 58 C13 56, 12 52, 12 48 Z"
            fill="#0369a1"
            stroke="#bae6fd"
            strokeWidth="2"
          />
          <path d="M22 30 L36 30 M25 26 L32 35" stroke="#e2e8f0" strokeWidth="1.8" />
          <circle cx="50" cy="40" r="3" fill="#ffffff" />
          <circle cx="50" cy="40" r="1.5" fill="#0f172a" />
          <path d="M18 54 Q40 62 60 54" stroke="#fde047" strokeWidth="2.2" fill="none" />
        </g>
      )}
      {petId === 'hoa_dieu_south_bird' && (
        <g>
          <path
            d="M22 52 Q24 28 42 26 L50 16 L54 28 L68 34 L52 40 Q50 56 34 58 Z"
            fill="#ea580c"
            stroke="#fde047"
            strokeWidth="1.8"
          />
          <polygon points="52,29 70,34 52,39" fill="#facc15" />
          <circle cx="46" cy="31" r="2.5" fill="#0f172a" />
          <path d="M24 44 L10 38 L18 50 Z" fill="#ef4444" />
        </g>
      )}
    </svg>
  );

  if (frameless) {
    return (
      <div style={{ width: size, height: size }} className="relative select-none">
        {svgNode}
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-xl border bg-gradient-to-b ${RARITY_META[pet.rarity].cardFrame} p-1 shrink-0 shadow-md`}
    >
      {svgNode}
      <span
        className={`absolute top-0.5 left-0.5 px-1 py-[1px] text-[8px] leading-none rounded ${RARITY_META[pet.rarity].badgeBg}`}
      >
        {pet.rarity}
      </span>
    </div>
  );
};

function resolveVisualWithSkin(tpl: HeroTemplate, explicitSkinId?: string | null): HeroVisualConfig {
  const skinId = explicitSkinId !== undefined ? explicitSkinId : globalEquippedSkinsRef[tpl.id];
  const skin = skinId ? SKIN_MAP[skinId] : undefined;
  return skin ? { ...tpl.visual, ...skin.visualOverride } : tpl.visual;
}

/**
 * 2.5D Transparent Battlefield & Beach Lobby Chibi 3D Sprite — NO SQUARE CARD BORDER!
 */
export const PirateSprite2D: React.FC<{
  heroId: string;
  skinId?: string | null;
  facingLeft?: boolean;
  width?: number;
  height?: number;
  className?: string;
}> = ({ heroId, skinId, facingLeft = false, width = 64, height = 84, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const heroMap = getHeroMap(globalCustomHeroesRef);
  const tpl = heroMap[heroId];
  if (!tpl) return null;

  const spriteUrl = !imgFailed ? resolvePlayableImageUrl(tpl, 'sprite') : null;
  const effectiveVisual = resolveVisualWithSkin(tpl, skinId);

  return (
    <div
      style={{
        width,
        height,
        transform: facingLeft ? 'scaleX(-1)' : undefined,
      }}
      className={`relative select-none pointer-events-none flex items-end justify-center ${className}`}
    >
      {spriteUrl ? (
        <img
          src={spriteUrl}
          alt={tpl.name}
          onError={() => setImgFailed(true)}
          className="max-w-full max-h-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.75)]"
        />
      ) : (
        <ChibiMannequinHero
          heroId={tpl.id}
          faction={tpl.faction}
          rarity={tpl.rarity}
          visual={effectiveVisual}
          portraitCrop={false}
          className="drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)]"
        />
      )}
    </div>
  );
};

/**
 * UI Portrait Avatar for Roster / Bag / Shop / Gacha / Cut-in Modals
 */
export const PirateAvatar: React.FC<{
  heroId: string;
  skinId?: string | null;
  size?: number;
  starsOverride?: number;
  levelBadge?: number;
  showFrame?: boolean;
  cutInMode?: boolean;
  className?: string;
}> = ({
  heroId,
  skinId,
  size = 60,
  starsOverride,
  levelBadge,
  showFrame = true,
  cutInMode = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const heroMap = getHeroMap(globalCustomHeroesRef);
  const tpl = heroMap[heroId];
  if (!tpl) return null;

  const rarityStyle = RARITY_META[tpl.rarity] ?? RARITY_META.S;
  const resolvedUrl = !imgFailed
    ? resolvePlayableImageUrl(tpl, cutInMode ? 'cutin' : 'avatar')
    : null;
  const effectiveVisual = resolveVisualWithSkin(tpl, skinId);

  if (!showFrame) {
    return (
      <div style={{ width: size, height: size }} className={`relative select-none ${className}`}>
        {resolvedUrl ? (
          <img
            src={resolvedUrl}
            alt={tpl.name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain"
          />
        ) : (
          <ChibiMannequinHero
            heroId={tpl.id}
            faction={tpl.faction}
            rarity={tpl.rarity}
            visual={effectiveVisual}
            portraitCrop={true}
          />
        )}
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-xl border-2 bg-gradient-to-b ${rarityStyle.cardFrame} overflow-hidden shrink-0 shadow-md ${className}`}
    >
      <div className="w-full h-full p-0.5">
        {resolvedUrl ? (
          <img
            src={resolvedUrl}
            alt={tpl.name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover rounded-lg"
          />
        ) : (
          <ChibiMannequinHero
            heroId={tpl.id}
            faction={tpl.faction}
            rarity={tpl.rarity}
            visual={effectiveVisual}
            portraitCrop={true}
          />
        )}
      </div>

      <span
        className={`absolute top-0.5 left-0.5 px-1 py-[1px] text-[8px] leading-none rounded shadow ${rarityStyle.badgeBg}`}
      >
        {tpl.rarity}
      </span>

      <div className="absolute top-0.5 right-0.5">
        <FactionIcon faction={tpl.faction} size={Math.max(13, Math.round(size * 0.24))} />
      </div>

      {levelBadge !== undefined && (
        <span className="absolute bottom-0.5 right-0.5 px-1 py-[0.5px] rounded bg-black/75 text-white text-[8px] font-black leading-none">
          Lv.{levelBadge}
        </span>
      )}

      {starsOverride !== undefined && (
        <div className="absolute bottom-0.5 left-0.5">
          <StarDisplay stars={starsOverride} compact />
        </div>
      )}
    </div>
  );
};
