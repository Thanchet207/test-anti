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

/**
 * Discover any PNG/WebP/JPG assets physically present in `public/assets/heroes/` at build/dev time
 * so missing default files never trigger 404 console errors and instantly fall back to our 2D SVG Anime renderer!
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
    <span className={`px-1.5 py-0.5 text-[10px] leading-none rounded ${meta.badgeBg}`}>
      {meta.label}
    </span>
  );
};

export const StarDisplay: React.FC<{ stars: number; compact?: boolean }> = ({
  stars,
  compact = false,
}) => {
  const isETier = stars > 10;
  const isCrimson = stars > 5 && stars <= 10;

  if (compact || isETier) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none ${
          isETier
            ? 'bg-gradient-to-r from-red-600 via-amber-400 to-red-600 text-slate-950 border border-amber-200 shadow'
            : isCrimson
              ? 'bg-red-950/90 text-red-300 border border-red-400/60'
              : 'bg-amber-950/90 text-amber-300 border border-amber-400/40'
        }`}
      >
        <span>{isETier ? '👑' : '★'}</span>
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
            isCrimson ? 'text-red-400' : 'text-amber-400'
          }`}
        >
          ★
        </span>
      ))}
      {isCrimson && (
        <span className="ml-0.5 text-[10px] font-black text-red-300">({stars}★)</span>
      )}
    </div>
  );
};

/**
 * 2D Anime Pet Companion SVG (U Linh Mã SP, Laboon Chiến Giáp UR, Hỏa Điểu South Bird SS+)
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
          {/* Spectral Dark-Red Conqueror Steed (U Linh Mã) */}
          <path
            d="M18 58 Q20 38 34 32 L42 14 L52 20 L62 16 L56 30 Q66 36 60 48 L50 46 L48 64 L40 64 L41 50 L28 52 L25 64 L18 64 Z"
            fill="#111827"
            stroke="#ef4444"
            strokeWidth="2"
          />
          {/* Blazing Haki Mane & Horn */}
          <path d="M36 28 Q22 18 28 8 Q38 14 42 18 Z" fill="#dc2626" />
          <polygon points="50,18 64,5 55,23" fill="#fde047" />
          {/* Glowing Conqueror Eye & Lightning */}
          <circle cx="51" cy="26" r="2.6" fill="#fde047" />
          <path
            d="M14 26 L24 34 L18 40 L28 50"
            stroke="#ef4444"
            strokeWidth="2"
            fill="none"
          />
        </g>
      )}
      {petId === 'laboon_chien_giap' && (
        <g>
          {/* Armored Island Whale Laboon */}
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
          {/* Flame South Bird */}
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

// ==================== FULL-BODY 2D TRANSPARENT ANIME CHARACTER SVG ====================

function renderFullBodyPirateSvg(
  tpl: HeroTemplate,
  v: HeroVisualConfig,
  isPortraitCrop: boolean
): React.ReactNode {
  const facColor = v.auraColor || FACTION_META[tpl.faction].color;
  const pantsColor = v.pantsColor || '#1e293b';

  return (
    <svg
      viewBox={isPortraitCrop ? '12 4 76 78' : '0 0 100 132'}
      className="w-full h-full overflow-visible drop-shadow-[0_3px_6px_rgba(0,0,0,0.68)]"
    >
      {/* Subtle Haki / SP Rim Glow (NO card frame!) */}
      {!isPortraitCrop &&
        (tpl.rarity === 'SP' || tpl.rarity === 'UR' || tpl.rarity === 'SSS') && (
          <ellipse
            cx="50"
            cy="70"
            rx={tpl.rarity === 'SP' ? 38 : 34}
            ry={tpl.rarity === 'SP' ? 52 : 48}
            fill={facColor}
            opacity={tpl.rarity === 'SP' ? 0.24 : 0.16}
          />
        )}

      {/* SP Conqueror Lightning Sparks */}
      {!isPortraitCrop && tpl.rarity === 'SP' && (
        <g opacity="0.85">
          <path d="M16 32 L24 44 L18 52 L26 66" stroke="#ef4444" strokeWidth="1.6" fill="none" />
          <path d="M84 28 L76 42 L82 50 L74 64" stroke="#fde047" strokeWidth="1.5" fill="none" />
        </g>
      )}

      {/* Duo Tag-Team Partner Silhouette (Roger & Whitebeard, Garp & Koby, Luffy & Bonney) */}
      {v.isDuo && (
        <g transform={isPortraitCrop ? 'translate(-13, 2) scale(0.84)' : 'translate(-17, -4) scale(0.86)'} opacity="0.9">
          <circle cx="44" cy="28" r="12" fill={v.skinColor} stroke={v.duoPartnerColor || '#38bdf8'} strokeWidth="1.5" />
          <path d="M32 24 Q44 10 56 24 Z" fill={v.duoPartnerColor || '#f8fafc'} />
          <path
            d="M28 44 L60 44 L64 84 L24 84 Z"
            fill={v.duoPartnerColor || '#1e3a8a'}
            stroke="#fbbf24"
            strokeWidth="1.2"
          />
        </g>
      )}

      {/* Nika / Awakened Zoan Floating Hagoromo Cloud Scarf */}
      {v.hairStyle === 'cloud_god' && (
        <path
          d="M20 68 C10 42, 24 14, 50 14 C76 14, 90 42, 80 68 C74 56, 74 32, 50 30 C26 32, 26 56, 20 68 Z"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.92"
        />
      )}

      {/* Back Cape / Marine Justice Coat */}
      {v.capeColor && !isPortraitCrop && (
        <path
          d="M24 58 L14 114 Q50 120 86 114 L76 58 Z"
          fill={v.capeColor}
          stroke={v.accentColor}
          strokeWidth="1.4"
        />
      )}

      {/* Back Long Hair */}
      {(v.hairStyle === 'long' || v.hairStyle === 'wavy') && (
        <path
          d="M26 34 C19 52, 21 72, 29 82 L71 82 C79 72, 81 52, 74 34 Z"
          fill={v.hairColor}
        />
      )}
      {v.hairStyle === 'twin' && (
        <>
          <path d="M27 34 Q10 52 17 78 Q25 74 29 58 Z" fill={v.hairColor} />
          <path d="M73 34 Q90 52 83 78 Q75 74 71 58 Z" fill={v.hairColor} />
        </>
      )}
      {v.hairStyle === 'afro' && <circle cx="50" cy="28" r="22" fill={v.hairColor} />}

      {/* Full-Body Legs & Pirate Boots */}
      {!isPortraitCrop && (
        <g>
          <path d="M38 88 L33 114 L43 114 L47 92 Z" fill={pantsColor} />
          <path d="M62 88 L67 114 L57 114 L53 92 Z" fill={pantsColor} />
          <path d="M31 113 L44 113 L44 124 L27 124 Q27 117 31 113 Z" fill="#111827" stroke={v.accentColor} strokeWidth="1" />
          <path d="M56 113 L69 113 L73 124 L56 124 Z" fill="#111827" stroke={v.accentColor} strokeWidth="1" />
        </g>
      )}

      {/* Torso / Pirate Coat */}
      <path
        d="M26 57 C26 52, 74 52, 74 57 L78 90 L22 90 Z"
        fill={v.coatColor}
        stroke={v.accentColor}
        strokeWidth="1.6"
      />
      <polygon points="43,56 57,56 50,76" fill={v.accentColor} />
      {!isPortraitCrop && (
        <rect x="26" y="83" width="48" height="6.5" rx="2" fill={v.accentColor} />
      )}

      {/* Left Arm */}
      {!isPortraitCrop && (
        <path
          d="M27 59 L17 82 L24 85 L32 65 Z"
          fill={v.weaponType === 'fist_haki' ? '#1f2937' : v.coatColor}
          stroke={v.weaponType === 'fist_haki' ? '#ef4444' : 'none'}
          strokeWidth="1.2"
        />
      )}

      {/* Right Arm + Signature Weapons */}
      <g>
        {!isPortraitCrop && (
          <path
            d="M73 59 L83 80 L76 84 L68 65 Z"
            fill={v.weaponType === 'fist_haki' ? '#1f2937' : v.coatColor}
          />
        )}

        {(v.weaponType === 'cutlass' || v.weaponType === 'griffon' || v.weaponType === 'scythe') && (
          <g transform="rotate(18 82 68)">
            <path
              d="M80 12 Q90 36 83 72 L78 72 Q83 36 78 14 Z"
              fill={v.weaponType === 'griffon' ? '#fef08a' : '#e2e8f0'}
              stroke={v.weaponType === 'griffon' ? '#ef4444' : '#94a3b8'}
              strokeWidth="1.2"
            />
            <rect x="73" y="71" width="14" height="3.5" rx="1.5" fill="#fbbf24" />
            <rect x="78" y="74" width="4" height="11" rx="1.5" fill="#78350f" />
          </g>
        )}

        {/* Prince Loki's Legendary Warhammer Ragnir + Lightning */}
        {v.weaponType === 'hammer_lightning' && (
          <g transform="rotate(14 82 64)">
            <rect x="79" y="26" width="4.5" height="72" rx="1.5" fill="#78350f" />
            <rect
              x="66"
              y="10"
              width="30"
              height="18"
              rx="3"
              fill="#334155"
              stroke="#38bdf8"
              strokeWidth="1.8"
            />
            <path d="M72 8 L80 2 L77 16 L88 6" stroke="#fde047" strokeWidth="1.8" fill="none" />
          </g>
        )}

        {/* Saint Gunko's Aro Aro Vector Ribbon Arrows */}
        {v.weaponType === 'arrows' && (
          <g>
            <path
              d="M74 30 Q94 45 78 68"
              stroke="#f43f5e"
              strokeWidth="3.2"
              fill="none"
            />
            <polygon points="75,72 74,62 84,66" fill="#fde047" />
            <path
              d="M24 34 Q8 48 22 68"
              stroke="#e11d48"
              strokeWidth="2.8"
              fill="none"
            />
            <polygon points="24,72 16,66 25,62" fill="#fde047" />
          </g>
        )}

        {v.weaponType === 'three_swords' && (
          <g>
            <path d="M80 14 L88 72" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M18 16 L12 72" stroke="#22c55e" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="22" y1="48" x2="84" y2="46" stroke="#e2e8f0" strokeWidth="2.4" />
          </g>
        )}

        {v.weaponType === 'bisento' && (
          <g transform="rotate(10 82 64)">
            <rect x="80" y="24" width="3.8" height="94" rx="1.5" fill="#92400e" />
            <path d="M75 26 Q86 4 89 26 Z" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.4" />
          </g>
        )}

        {v.weaponType === 'kanabo' && (
          <g transform="rotate(16 83 66)">
            <path d="M77 12 L87 12 L84 78 L80 78 Z" fill="#1e293b" stroke="#ef4444" strokeWidth="1.3" />
            <circle cx="77" cy="24" r="2.2" fill="#94a3b8" />
            <circle cx="87" cy="34" r="2.2" fill="#94a3b8" />
            <circle cx="77" cy="46" r="2.2" fill="#94a3b8" />
          </g>
        )}

        {v.weaponType === 'fist_haki' && !isPortraitCrop && (
          <>
            <circle cx="19" cy="83" r="6" fill="#111827" stroke="#ef4444" strokeWidth="1.8" />
            <circle cx="81" cy="82" r="6.5" fill="#111827" stroke="#ef4444" strokeWidth="1.8" />
          </>
        )}

        {v.weaponType === 'kick_flame' && !isPortraitCrop && (
          <circle cx="67" cy="116" r="9" fill={facColor} opacity="0.7" />
        )}

        {(v.weaponType === 'staff' || v.weaponType === 'climatact') && (
          <g transform="rotate(12 82 62)">
            <rect
              x="79"
              y="20"
              width="3.5"
              height="82"
              rx="1.5"
              fill={v.weaponType === 'climatact' ? '#f97316' : '#fde68a'}
            />
            <circle cx="80.7" cy="18" r="6.5" fill={facColor} />
          </g>
        )}

        {v.weaponType === 'slingshot' && (
          <g transform="translate(76, 40)">
            <path d="M0 0 L6 16 L12 0" stroke="#166534" strokeWidth="3" fill="none" />
            <rect x="4.5" y="15" width="3" height="24" fill="#166534" />
          </g>
        )}

        {v.weaponType === 'pistols' && (
          <g transform="translate(75, 62) rotate(-14)">
            <rect x="0" y="0" width="16" height="5" rx="1.5" fill="#94a3b8" />
            <rect x="0" y="4" width="5.5" height="8" rx="1" fill="#78350f" />
          </g>
        )}
      </g>

      {/* Neck & Anime Head */}
      <rect x="45" y="48" width="10" height="9" rx="3" fill={v.skinColor} />
      <path
        d="M33 32 C33 20, 67 20, 67 32 C67 45, 59 53, 50 54 C41 53, 33 45, 33 32 Z"
        fill={v.skinColor}
      />

      {/* Eyes (Imu crimson ringed eyes if dark silhouette) */}
      <ellipse
        cx="42.5"
        cy="38.5"
        rx="3.2"
        ry="3.6"
        fill={tpl.id === 'imu_sama' ? '#e11d48' : '#0f172a'}
      />
      <circle cx="41.6" cy="37.4" r="1.1" fill="#ffffff" />
      {v.eyepatch ? (
        <circle cx="57.5" cy="38.5" r="4.2" fill="#0f172a" />
      ) : (
        <>
          <ellipse
            cx="57.5"
            cy="38.5"
            rx="3.2"
            ry="3.6"
            fill={tpl.id === 'imu_sama' ? '#e11d48' : '#0f172a'}
          />
          <circle cx="56.6" cy="37.4" r="1.1" fill="#ffffff" />
        </>
      )}

      {/* Whitebeard / Roger Mustache */}
      {v.hairStyle === 'bald_mustache' && (
        <path
          d="M22 40 Q50 56 78 40 Q50 48 22 40 Z"
          fill={tpl.id === 'roger_whitebeard' ? '#0f172a' : '#ffffff'}
          stroke="#cbd5e1"
          strokeWidth="1"
        />
      )}

      {v.scar && <line x1="38" y1="43" x2="44" y2="46" stroke="#be123c" strokeWidth="1.5" />}
      {v.hairStyle !== 'bald_mustache' && (
        <path d="M46 47 Q50 50 54 46.8" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      )}

      {/* Front Hair / Oni & Viking Horns */}
      {(v.hairStyle === 'spiky' || v.hairStyle === 'cloud_god') && (
        <path
          d="M29 33 L25 22 L34 24 L39 14 L47 22 L53 12 L59 22 L68 16 L67 25 L75 23 L71 34 Q60 26 50 28 Q40 26 29 33 Z"
          fill={v.hairColor}
        />
      )}
      {(v.hairStyle === 'short' || v.hairStyle === 'long' || v.hairStyle === 'wavy' || v.hairStyle === 'twin') && (
        <path
          d="M31 34 C31 19, 69 19, 69 34 Q61 27 54 31 Q48 26 42 31 Q36 27 31 34 Z"
          fill={v.hairColor}
        />
      )}
      {v.hairStyle === 'horned' && (
        <>
          <path d="M31 34 C31 19, 69 19, 69 34 Q50 26 31 34 Z" fill={v.hairColor} />
          <path d="M35 24 L24 7 L40 21 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="0.8" />
          <path d="M65 24 L76 7 L60 21 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="0.8" />
        </>
      )}

      {/* Signature Hats */}
      {v.hatType === 'straw' && (
        <g>
          <ellipse cx="50" cy="22" rx="28" ry="5.5" fill={v.hatColor} stroke="#92400e" strokeWidth="1" />
          <path d="M33 21 C36 8, 64 8, 67 21 Z" fill={v.hatColor} />
          <rect x="34" y="18" width="32" height="3.2" rx="1" fill="#dc2626" />
        </g>
      )}
      {v.hatType === 'captain' && (
        <path d="M21 25 Q50 5 79 25 Q50 28 21 25 Z" fill={v.hatColor} stroke={v.accentColor} strokeWidth="1.5" />
      )}
      {v.hatType === 'hood' && (
        <path
          d="M27 38 C26 12, 74 12, 73 38 Q50 20 27 38 Z"
          fill={v.hatColor}
          stroke={v.accentColor}
          strokeWidth="1.2"
        />
      )}
      {v.hatType === 'mihawk' && (
        <g>
          <ellipse cx="50" cy="22" rx="31" ry="5" fill="#0f172a" />
          <path d="M34 22 Q50 8 66 22 Z" fill="#1e293b" />
          <path d="M62 18 Q76 6 82 16 Q72 20 62 18 Z" fill="#e2e8f0" />
        </g>
      )}
      {v.hatType === 'law' && (
        <g>
          <path d="M31 25 C31 9, 69 9, 69 25 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="40" cy="20" r="2" fill="#0f172a" />
          <circle cx="50" cy="18" r="2.2" fill="#0f172a" />
          <circle cx="60" cy="20" r="2" fill="#0f172a" />
        </g>
      )}
      {v.hatType === 'chopper' && (
        <g>
          <path d="M29 25 C29 8, 71 8, 71 25 Z" fill={v.hatColor} />
          <path d="M47 13 L53 19 M53 13 L47 19" stroke="#ffffff" strokeWidth="2.2" />
          <path d="M28 19 L19 11 M72 19 L81 11" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {v.hatType === 'admiral' && (
        <g>
          <path d="M31 22 L35 12 L65 12 L69 22 Z" fill={v.hatColor} />
          <ellipse cx="50" cy="22.5" rx="20" ry="3.2" fill="#0f172a" />
        </g>
      )}
      {v.hatType === 'bandana' && (
        <path d="M32 25 Q50 19 68 25 L67 29 Q50 24 33 29 Z" fill={v.hatColor} />
      )}
      {v.hatType === 'crown' && (
        <polygon
          points={
            tpl.id === 'imu_sama'
              ? '37,23 39,3 45,17 50,1 55,17 61,3 63,23'
              : '36,23 38,11 45,18 50,9 55,18 62,11 64,23'
          }
          fill={v.hatColor}
        />
      )}
      {v.hatType === 'visor' && (
        <rect x="35" y="23" width="30" height="4.8" rx="2" fill={v.hatColor} />
      )}
    </svg>
  );
}

function resolveVisualWithSkin(tpl: HeroTemplate, explicitSkinId?: string | null): HeroVisualConfig {
  const skinId = explicitSkinId !== undefined ? explicitSkinId : globalEquippedSkinsRef[tpl.id];
  const skin = skinId ? SKIN_MAP[skinId] : undefined;
  return skin ? { ...tpl.visual, ...skin.visualOverride } : tpl.visual;
}

/**
 * 2.5D Transparent Battlefield Sprite — NO SQUARE CARD BORDER!
 */
export const PirateSprite2D: React.FC<{
  heroId: string;
  skinId?: string | null;
  facingLeft?: boolean;
  width?: number;
  height?: number;
  className?: string;
}> = ({ heroId, skinId, facingLeft = false, width = 62, height = 82, className = '' }) => {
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
        renderFullBodyPirateSvg(tpl, effectiveVisual, false)
      )}
    </div>
  );
};

/**
 * UI Portrait Avatar for Roster / Gacha / Cut-in Modals
 */
export const PirateAvatar: React.FC<{
  heroId: string;
  skinId?: string | null;
  size?: number;
  showFrame?: boolean;
  cutInMode?: boolean;
  className?: string;
}> = ({ heroId, skinId, size = 60, showFrame = true, cutInMode = false, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const heroMap = getHeroMap(globalCustomHeroesRef);
  const tpl = heroMap[heroId];
  if (!tpl) return null;

  const rarityStyle = RARITY_META[tpl.rarity];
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
          renderFullBodyPirateSvg(tpl, effectiveVisual, true)
        )}
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-xl border bg-gradient-to-b ${rarityStyle.cardFrame} overflow-hidden shrink-0 shadow-md ${className}`}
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
          renderFullBodyPirateSvg(tpl, effectiveVisual, true)
        )}
      </div>

      <span
        className={`absolute top-0.5 left-0.5 px-1 py-[1px] text-[8px] leading-none rounded ${rarityStyle.badgeBg}`}
      >
        {tpl.rarity}
      </span>

      <div className="absolute top-0.5 right-0.5">
        <FactionIcon faction={tpl.faction} size={Math.max(13, Math.round(size * 0.24))} />
      </div>
    </div>
  );
};
