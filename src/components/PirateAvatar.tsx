import React, { useState } from 'react';
import {
  APK_ASSET_GALLERY,
  APK_CANONICAL_UI,
  APK_HERO_AUTO_MAP,
} from '../data/apkAssetManifest';
import { CLASS_META, FACTION_META, getHeroMap, RARITY_META } from '../data/heroes';
import { PET_MAP } from '../data/pets';
import { SKIN_MAP } from '../data/skins';
import { formatStarLabel } from '../engine/stats';
import type {
  FactionType,
  HeroArtOverride,
  HeroClass,
  HeroTemplate,
  HeroVisualConfig,
  NamedTreasureTemplate,
  PetId,
  Rarity,
} from '../types/game';
import { ChibiMannequinHero, ToySoldierPuppetCard } from './ChibiMannequinHero';

export { ChibiMannequinHero, ToySoldierPuppetCard };

/**
 * Discover any PNG/WebP/JPG assets physically present in `public/assets/heroes/` at build/dev time
 * plus the extracted `public/assets/apk/**` manifest so missing default files never trigger 404 errors
 * and instantly fall back to our 3D Chibi Mannequin!
 */
const LOCAL_PUBLIC_HERO_FILES = import.meta.glob('/public/assets/heroes/*.{png,webp,jpg,jpeg}', {
  eager: true,
});
const EXISTING_PUBLIC_PATHS = new Set<string>([
  ...Object.keys(LOCAL_PUBLIC_HERO_FILES).map((k) => k.replace(/^\/public\//, '')),
  ...APK_ASSET_GALLERY.map((a) => a.relPath),
]);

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

/**
 * 3-Tier Display Priority:
 *   1. User/Admin assigned override (IndexedDB / localStorage / Firebase)
 *   2. Extracted THTDC APK asset (`APK_HERO_AUTO_MAP` / `public/assets/apk/...`)
 *   3. Procedural 3D Chibi Mannequin fallback (returns null -> renders ChibiMannequinHero)
 */
function resolvePlayableImageUrl(
  hero: HeroTemplate,
  kind: 'avatar' | 'sprite' | 'cutin'
): string | null {
  const override = globalArtOverridesRef[hero.id];
  const apkAuto = APK_HERO_AUTO_MAP[hero.id];

  const candidate =
    kind === 'sprite'
      ? override?.battleSpriteUrl ||
        apkAuto?.battleSpriteUrl ||
        hero.battleSpriteUrl ||
        override?.avatarUrl
      : kind === 'cutin'
        ? override?.cutInUrl ||
          override?.battleSpriteUrl ||
          apkAuto?.cutInUrl ||
          apkAuto?.battleSpriteUrl ||
          hero.cutInUrl ||
          hero.battleSpriteUrl ||
          override?.avatarUrl ||
          apkAuto?.avatarUrl
        : override?.avatarUrl || apkAuto?.avatarUrl || hero.avatarUrl;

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
  if (cleanRel.startsWith('assets/apk/') || EXISTING_PUBLIC_PATHS.has(cleanRel)) {
    return `./${cleanRel}`;
  }

  return null;
}

// ==================== FACTION, CLASS, TREASURE, RARITY, STAR & PET BADGES ====================

const FACTION_ORB_STYLE: Record<
  FactionType,
  { bgFrom: string; bgTo: string; rim: string; iconFill: string }
> = {
  NHANH_NHEN: { bgFrom: '#38bdf8', bgTo: '#0369a1', rim: '#bae6fd', iconFill: '#ffffff' },
  BEN_BI: { bgFrom: '#fb923c', bgTo: '#9a3412', rim: '#fed7aa', iconFill: '#fff7ed' },
  CHINH_XAC: { bgFrom: '#4ade80', bgTo: '#15803d', rim: '#bbf7d0', iconFill: '#f0fdf4' },
  SINH_KHI: { bgFrom: '#fb7185', bgTo: '#9f1239', rim: '#fecdd3', iconFill: '#fff1f2' },
  THONG_MINH: { bgFrom: '#c084fc', bgTo: '#6b21a8', rim: '#e9d5ff', iconFill: '#faf5ff' },
  MINH_MAN: { bgFrom: '#facc15', bgTo: '#a16207', rim: '#fef08a', iconFill: '#fefce8' },
};

export const FactionIcon: React.FC<{
  faction: FactionType;
  size?: number;
  selected?: boolean;
}> = ({ faction, size = 16, selected = false }) => {
  const [apkImgFailed, setApkImgFailed] = useState(false);
  const meta = FACTION_META[faction];
  const orb = FACTION_ORB_STYLE[faction];
  const apkOrbUrl = !apkImgFailed ? APK_CANONICAL_UI.factionOrbs[faction] : '';

  if (apkOrbUrl) {
    return (
      <span
        title={`Hệ ${meta.name}`}
        style={{ width: size, height: size }}
        className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none pointer-events-none ${
          selected ? 'htht-faction-fire-ring scale-110' : ''
        }`}
      >
        <img
          src={apkOrbUrl}
          alt={meta.name}
          onError={() => setApkImgFailed(true)}
          className="w-full h-full object-contain rounded-full"
        />
      </span>
    );
  }

  return (
    <span
      title={`Hệ ${meta.name}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 32% 28%, ${orb.bgFrom}, ${orb.bgTo} 82%)`,
        boxShadow: selected
          ? undefined
          : `0 1px 3px rgba(0,0,0,0.65), inset 0 1px 1px rgba(255,255,255,0.55)`,
        borderColor: selected ? '#fef08a' : orb.rim,
      }}
      className={`inline-flex items-center justify-center rounded-full border-[1.5px] shrink-0 select-none pointer-events-none ${
        selected ? 'htht-faction-fire-ring scale-110' : ''
      }`}
    >
      <svg viewBox="0 0 24 24" width={size * 0.68} height={size * 0.68} fill={orb.iconFill}>
        {faction === 'NHANH_NHEN' && (
          <path d="M20 4c-5.2.3-9.6 2.8-12.2 6.8-.9-.2-1.8-.1-2.8.4 1.6.7 2.8 1.9 3.4 3.5-1.7.3-3.2 1.2-4.4 2.7 3.8.5 7.4-.6 10.2-3.2-1.3-.1-2.3-.5-3-.9 2.7-.5 5-2 6.6-4.2-1.2 0-2.2-.2-2.9-.6 2.2-.9 3.9-2.4 5.1-4.5z" />
        )}
        {faction === 'BEN_BI' && (
          <path d="M8 5a1.5 1.5 0 013 0v2h.5V4.5a1.5 1.5 0 013 0V7h.5V5.5a1.5 1.5 0 013 0V12c0 4.2-2.7 7.5-6.5 7.5S5 16.5 5 12.5V9.5A1.5 1.5 0 018 9v1h.5V5z" />
        )}
        {faction === 'CHINH_XAC' && (
          <path d="M12 5C6.5 5 2.2 8.4 1 12c1.2 3.6 5.5 7 11 7s9.8-3.4 11-7c-1.2-3.6-5.5-7-11-7zm0 11.2A4.2 4.2 0 1116.2 12 4.2 4.2 0 0112 16.2zm0-6.4A2.2 2.2 0 1014.2 12 2.2 2.2 0 0012 9.8z" />
        )}
        {faction === 'SINH_KHI' && (
          <path d="M12 20.5l-1.4-1.3C5.4 14.6 2 11.5 2 7.7 2 4.6 4.4 2.2 7.5 2.2c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.8-3.4 6.9-8.6 11.5L12 20.5z" />
        )}
        {faction === 'THONG_MINH' && (
          <path d="M12 3a7 7 0 00-7 7c0 2.4 1.2 4.5 3 5.7V19h7v-2h1.5a2.5 2.5 0 002.5-2.5V13l1.3-.8L19 10a7 7 0 00-7-7zm-.5 3.5a2.5 2.5 0 012.5 2.5h-1.5a1 1 0 10-2 0c0 .8.6 1.2 1.2 1.6.7.4 1.3 1 1.3 2.1h-1.8c0-.7-.4-1-1-1.4-.7-.5-1.5-1.1-1.5-2.3a2.5 2.5 0 012.8-2.5z" />
        )}
        {faction === 'MINH_MAN' && (
          <path d="M12 2.5C7.8 2.5 4.5 6.2 4.5 11v6.5L8 20.5h8l3.5-3V11c0-4.8-3.3-8.5-7.5-8.5zm0 3.2c2.5 0 4.3 2.1 4.3 4.8 0 1.4-.6 2.7-1.6 3.5L12 12.2 9.3 14c-1-.8-1.6-2.1-1.6-3.5 0-2.7 1.8-4.8 4.3-4.8z" />
        )}
      </svg>
    </span>
  );
};

/**
 * 5 Huy Hiệu Nghề (03_htht_class_icon_1..5): Ưu tiên ảnh .webp trích từ APK, tự fallback sang SVG
 */
export const ClassIcon: React.FC<{ heroClass: HeroClass; size?: number }> = ({
  heroClass,
  size = 15,
}) => {
  const [apkImgFailed, setApkImgFailed] = useState(false);
  const meta = CLASS_META[heroClass];
  const apkClassUrl = !apkImgFailed ? APK_CANONICAL_UI.classIcons[heroClass] : '';

  if (apkClassUrl) {
    return (
      <span
        title={meta.name}
        style={{ width: size, height: size }}
        className="inline-flex items-center justify-center rounded-full shrink-0 select-none pointer-events-none"
      >
        <img
          src={apkClassUrl}
          alt={meta.name}
          onError={() => setApkImgFailed(true)}
          className="w-full h-full object-contain rounded-full"
        />
      </span>
    );
  }

  return (
    <span
      title={meta.name}
      style={{
        width: size,
        height: size,
        background: 'radial-gradient(circle at 35% 28%, #6d3a1a 0%, #2b1306 85%)',
        boxShadow: '0 1px 2.5px rgba(0,0,0,0.75), inset 0 1px 1px rgba(254,240,138,0.45)',
        borderColor: '#f5be4f',
      }}
      className="inline-flex items-center justify-center rounded-full border-[1.4px] shrink-0 select-none pointer-events-none"
    >
      <svg viewBox="0 0 24 24" width={size * 0.68} height={size * 0.68} fill="#fde047">
        {heroClass === 'KIEM_SI' && (
          <path d="M19.5 3L14 5.2 6.8 12.4l-2.1-.7-1.4 1.4 2.8 2.8-2.6 2.6 1.4 1.4 2.6-2.6 2.8 2.8 1.4-1.4-.7-2.1L18.2 9.4 20.5 4 19.5 3z" />
        )}
        {heroClass === 'DAU_SI' && (
          <path d="M12 2.5C7.3 2.5 4 6 4 10.8V19l3.5 2v-6.5h3v4h3v-4h3V21L20 19v-8.2C20 6 16.7 2.5 12 2.5zm-3.5 7.5L12 8.5l3.5 1.5v2L12 11l-3.5 1v-2z" />
        )}
        {heroClass === 'XA_THU' && (
          <path d="M11 2v2.1A8 8 0 004.1 11H2v2h2.1A8 8 0 0011 19.9V22h2v-2.1A8 8 0 0019.9 13H22v-2h-2.1A8 8 0 0013 4.1V2h-2zm1 4a6 6 0 110 12 6 6 0 010-12zm0 3.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z" />
        )}
        {heroClass === 'CHI_HUY' && (
          <path d="M5 3v18h2v-7h12l-2.5-4.5L19 5H7V3H5zm6.5 3.5a1.8 1.8 0 110 3.6 1.8 1.8 0 010-3.6z" />
        )}
        {heroClass === 'HO_TRO' && (
          <path d="M12 2a2.5 2.5 0 00-.9 4.8V9H8v2h3.1v6.8A6.5 6.5 0 016.2 13H4a8.5 8.5 0 008 8.5 8.5 8.5 0 008-8.5h-2.2a6.5 6.5 0 01-4.9 4.8V11H16V9h-3.1V6.8A2.5 2.5 0 0012 2z" />
        )}
      </svg>
    </span>
  );
};

/**
 * Icon Bảo Vật: ưu tiên ảnh .webp trích từ APK, tự fallback sang iconEmoji nếu chưa có
 */
export const NamedTreasureIcon: React.FC<{
  treasure: NamedTreasureTemplate;
  size?: number;
}> = ({ treasure, size = 22 }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const apkUrl = !imgFailed ? APK_CANONICAL_UI.treasures[treasure.id] : '';
  if (apkUrl) {
    return (
      <img
        src={apkUrl}
        alt={treasure.name}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className="inline-block object-contain rounded shrink-0 pointer-events-none select-none"
      />
    );
  }
  return <span className="leading-none select-none pointer-events-none">{treasure.iconEmoji}</span>;
};

export const RarityBadge: React.FC<{ rarity: Rarity; isSecretMod?: boolean }> = ({
  rarity,
  isSecretMod = false,
}) => {
  const meta = RARITY_META[rarity];
  if (isSecretMod) {
    return (
      <span className="px-1.5 py-0.5 text-[9px] leading-none rounded htht-rainbow-frame text-slate-950 font-black">
        S???
      </span>
    );
  }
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
          className={`text-xs leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] ${
            isCrimson ? 'text-rose-500' : 'text-amber-400'
          }`}
        >
          ★
        </span>
      ))}
      {isCrimson && (
        <span className="ml-0.5 text-[9px] font-black text-rose-300 drop-shadow">({stars}★)</span>
      )}
    </div>
  );
};

/**
 * 3D Chibi Pet Companion SVG (5 Canonical Pets: U Linh Mã, Thanh Long, Cá Sấu Chuối, Laboon, Hỏa Điểu)
 */
export const PetAvatarSvg: React.FC<{
  petId: PetId;
  size?: number;
  frameless?: boolean;
}> = ({ petId, size = 54, frameless = false }) => {
  const pet = PET_MAP[petId] ?? PET_MAP.u_linh_ma;
  const svgNode = (
    <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible drop-shadow pointer-events-none">
      <ellipse cx="40" cy="44" rx="28" ry="26" fill={pet.primaryColor} opacity="0.22" />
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
      {petId === 'blue_dragon' && (
        <g>
          <path
            d="M14 58 C12 38, 28 24, 44 28 C58 31, 66 20, 62 12 C52 14, 46 20, 42 22 C32 14, 18 24, 18 42 C18 54, 34 62, 56 58 C66 56, 70 46, 62 42"
            fill="none"
            stroke="#0284c7"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M14 58 C12 38, 28 24, 44 28 C58 31, 66 20, 62 12"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Dragon head + golden horns + flame cloud */}
          <ellipse cx="56" cy="26" rx="11" ry="8" fill="#0ea5e9" stroke="#fde047" strokeWidth="1.8" />
          <polygon points="50,18 46,7 55,16" fill="#facc15" />
          <polygon points="58,18 60,7 64,18" fill="#facc15" />
          <circle cx="59" cy="25" r="2.4" fill="#fef08a" />
          <path d="M64 29 Q74 28 73 35" stroke="#ef4444" strokeWidth="2.2" fill="none" />
        </g>
      )}
      {petId === 'ca_sau_chuoi' && (
        <g>
          {/* Crocodile body */}
          <path
            d="M12 52 Q24 34 48 36 L68 38 Q72 44 66 48 L48 48 L46 58 L38 58 L38 50 L24 52 L22 58 L14 58 Z"
            fill="#4d7c0f"
            stroke="#bef264"
            strokeWidth="1.8"
          />
          {/* Famous giant yellow Banana on head! */}
          <path
            d="M36 35 Q34 16 50 12 Q46 24 46 35 Z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="1.8"
          />
          {/* Teeth & fierce eye */}
          <polyline points="52,44 55,47 58,44 61,47 64,44" fill="none" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx="52" cy="39" r="2.4" fill="#fef08a" />
          <circle cx="52.5" cy="39" r="1.1" fill="#111827" />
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

  const isSecretMod = tpl.epithet.includes('[S???]');
  const isRainbowQuality8 = tpl.rarity === 'SP' || tpl.rarity === 'UR' || isSecretMod;
  const badgeSize = Math.max(13, Math.round(size * 0.24));

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-xl shrink-0 shadow-md ${
        isRainbowQuality8 ? 'htht-rainbow-frame p-[2px]' : ''
      } ${className}`}
    >
      <div
        className={`relative w-full h-full rounded-[10px] overflow-hidden bg-gradient-to-b ${
          isRainbowQuality8 ? rarityStyle.cardFrame : `border-2 ${rarityStyle.cardFrame}`
        }`}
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
          className={`absolute top-0.5 left-0.5 px-1 py-[1px] text-[8px] leading-none rounded shadow ${
            isSecretMod ? 'htht-rainbow-frame text-slate-950 font-black' : rarityStyle.badgeBg
          }`}
        >
          {isSecretMod ? 'S???' : tpl.rarity}
        </span>

        <div className="absolute top-0.5 right-0.5">
          <FactionIcon faction={tpl.faction} size={badgeSize} />
        </div>

        {levelBadge !== undefined && (
          <span className="absolute bottom-0.5 right-0.5 px-1 py-[0.5px] rounded bg-black/75 text-white text-[8px] font-black leading-none">
            Lv.{levelBadge}
          </span>
        )}

        {starsOverride !== undefined ? (
          <div className="absolute bottom-0.5 left-0.5">
            <StarDisplay stars={starsOverride} compact />
          </div>
        ) : (
          <div className="absolute bottom-0.5 left-0.5">
            <ClassIcon heroClass={tpl.heroClass} size={Math.max(12, badgeSize - 1)} />
          </div>
        )}
      </div>
    </div>
  );
};
