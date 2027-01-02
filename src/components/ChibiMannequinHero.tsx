import React, { useId } from 'react';
import { APK_CANONICAL_UI } from '../data/apkAssetManifest';
import type {
  ChibiBodyStyle,
  ChibiFaceTrait,
  ChibiHeadAccessory,
  FactionType,
  HeroVisualConfig,
  PuppetFactionKey,
  PuppetStarTier,
} from '../types/game';

/**
 * Color shading helpers so every skin, hair, and outfit color renders with soft 3D plastic/vinyl
 * highlight & rim shadow matching the attached white 3D chibi mannequin base mesh.
 */
function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 220,
      parseInt(clean[1] + clean[1], 16) || 220,
      parseInt(clean[2] + clean[2], 16) || 220,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 220,
      parseInt(clean.slice(2, 4), 16) || 220,
      parseInt(clean.slice(4, 6), 16) || 220,
    ];
  }
  return [238, 238, 238];
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const r = clampByte(r1 * (1 - ratioB) + r2 * ratioB);
  const g = clampByte(g1 * (1 - ratioB) + g2 * ratioB);
  const b = clampByte(b1 * (1 - ratioB) + b2 * ratioB);
  return `rgb(${r}, ${g}, ${b})`;
}

export const FACTION_AURA_COLORS: Record<PuppetFactionKey, string> = {
  NHANH_NHEN: '#38bdf8',
  BEN_BI: '#f97316',
  CHINH_XAC: '#3b82f6',
  SINH_KHI: '#10b981',
  THONG_MINH: '#fbbf24',
  MINH_MAN: '#ef4444',
  ALL: '#e879f9',
};

export const FACTION_SHORT_LABELS: Record<PuppetFactionKey, string> = {
  NHANH_NHEN: 'Nhanh Nhẹn',
  BEN_BI: 'Bền Bỉ',
  CHINH_XAC: 'Chính Xác',
  SINH_KHI: 'Sinh Khí',
  THONG_MINH: 'Thông Minh',
  MINH_MAN: 'Minh Mẫn',
  ALL: 'Vạn Năng',
};

/**
 * Automatic per-character visual signature resolver:
 * Layers unmistakable One Piece facial, headgear, costume, weapon, and elemental aura traits
 * onto the unified 3D chibi mannequin base mesh so every hero is recognizable within 1 second.
 */
export function resolveHeroVisualSpec(
  heroId: string,
  baseVisual: HeroVisualConfig
): HeroVisualConfig {
  const id = heroId.toLowerCase();
  const spec: HeroVisualConfig = { ...baseVisual };

  if (id.startsWith('linh_chi') || baseVisual.hatType === 'sol_shako') {
    return {
      ...spec,
      skinColor: '#f8fafc',
      faceTrait: 'tin_soldier_mustache',
      hatType: 'sol_shako',
      hatColor: '#111827',
      bodyStyle: 'sol_nutcracker',
      coatColor: '#dc2626',
      pantsColor: '#f1f5f9',
      accentColor: '#fbbf24',
      weaponType: 'sol_saber',
    };
  }

  // 1. Character-specific Face, Hat, Body & Weapon Signatures
  if (id.includes('luffy_gear5')) {
    spec.faceTrait = spec.faceTrait ?? 'luffy_scar';
    spec.hairStyle = 'cloud_god';
    spec.hairColor = '#ffffff';
    spec.bodyStyle = spec.bodyStyle ?? 'luffy_vest_xscar';
    spec.coatColor = '#f8fafc';
    spec.pantsColor = '#f8fafc';
    spec.accentColor = '#c084fc';
    spec.elementalAura = 'NIKA_CLOUDS';
  } else if (id.includes('luffy')) {
    spec.faceTrait = spec.faceTrait ?? 'luffy_scar';
    spec.hatType = 'straw';
    spec.hatColor = '#fbbf24';
    spec.bodyStyle = spec.bodyStyle ?? 'luffy_vest_xscar';
    spec.pantsColor = '#1d4ed8';
  }

  if (id.includes('zoro')) {
    spec.faceTrait = 'zoro_eye_scar';
    spec.hairColor = '#22c55e';
    spec.hatType = 'bandana';
    spec.hatColor = '#111827';
    spec.weaponType = 'three_swords';
    if (id.includes('koh')) spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('sanji')) {
    spec.faceTrait = 'sanji_curly_cig';
    spec.hairColor = '#facc15';
    spec.bodyStyle = 'sanji_suit';
    spec.weaponType = 'kick_flame';
    spec.elementalAura = 'FIRE_RED';
  }

  if (id.includes('mihawk') || id === 's_hawk') {
    spec.faceTrait = 'mihawk_hawk_eyes';
    if (id === 'mihawk') {
      spec.hatType = 'mihawk';
      spec.hatColor = '#0f172a';
    }
    spec.weaponType = 'yoru_greatsword';
  }

  if (id.includes('law')) {
    spec.hatType = 'law';
    spec.weaponType = 'kikoku_nodachi';
  }

  if (id.includes('chopper')) {
    spec.faceTrait = 'chopper_reindeer';
    spec.hatType = 'chopper';
    spec.hatColor = '#ec4899';
  }

  if (id === 'ace' || id.includes('portgas')) {
    spec.hatType = 'ace_hat';
    spec.hatColor = '#f97316';
    spec.bodyStyle = 'luffy_vest_xscar';
    spec.elementalAura = 'FIRE_RED';
  }

  if (id.includes('sabo')) {
    spec.hatType = 'sabo_hat';
    spec.hatColor = '#1e293b';
    spec.elementalAura = 'FIRE_RED';
  }

  if (id.includes('doflamingo')) {
    spec.faceTrait = 'doffy_pink_glasses';
    spec.bodyStyle = 'feather_coat';
    spec.coatColor = '#f43f5e';
    spec.capeColor = '#fb7185';
  }

  if (id.includes('kizaru')) {
    spec.faceTrait = 'kizaru_dark_glasses';
    spec.bodyStyle = 'admiral_justice';
    spec.elementalAura = 'LIGHTNING_GOLD';
  }

  if (id.includes('akainu')) {
    spec.hatType = 'admiral';
    spec.hatColor = '#991b1b';
    spec.bodyStyle = 'admiral_justice';
    spec.elementalAura = 'FIRE_RED';
  }

  if (id.includes('aokiji') || id.includes('kuzan')) {
    spec.bodyStyle = 'admiral_justice';
    spec.elementalAura = 'ICE_FROST';
  }

  if (id.includes('garp') || id.includes('sengoku') || id.includes('fujitora') || id.includes('ryokugyu')) {
    spec.bodyStyle = 'admiral_justice';
    if (id.includes('garp')) {
      spec.hairColor = '#e2e8f0';
      spec.elementalAura = 'CONQUEROR_BLACK_RED';
    }
  }

  if (id.includes('crocodile')) {
    spec.faceTrait = 'crocodile_stitch_cigar';
    spec.weaponType = 'golden_hook';
  }

  if (id.includes('shanks')) {
    spec.faceTrait = 'shanks_triple_scar';
    spec.hairColor = '#dc2626';
    spec.weaponType = 'griffon';
    spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('whitebeard')) {
    spec.faceTrait = 'whitebeard_crescent';
    spec.weaponType = 'bisento';
    spec.bodyStyle = 'admiral_justice';
  }

  if (id.includes('blackbeard')) {
    spec.faceTrait = 'blackbeard_braids';
    spec.hatType = 'captain';
    spec.elementalAura = 'DARK_YAMI';
  }

  if (id === 'roger' || id === 'roger_whitebeard') {
    spec.faceTrait = 'roger_mustache';
    spec.hatType = 'captain';
    spec.hatColor = '#b91c1c';
    spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('enel')) {
    spec.headAccessory = 'tomoe_drums';
    spec.elementalAura = 'LIGHTNING_GOLD';
  }

  if (id.includes('kaido') || id.includes('yamato') || id.includes('magellan')) {
    spec.hairStyle = 'horned';
    if (id.includes('kaido') || id.includes('yamato')) {
      spec.weaponType = 'kanabo';
    }
  }

  if (id.includes('marco')) {
    spec.elementalAura = 'PHOENIX_BLUE';
  }

  if (id.includes('nami')) {
    spec.weaponType = 'climatact';
    spec.elementalAura = 'LIGHTNING_GOLD';
  }

  if (id.includes('usopp')) {
    spec.faceTrait = id.includes('sogeking') ? 'sogeking_mask' : 'usopp_long_nose';
    spec.weaponType = 'slingshot';
  }

  if (id.includes('brook')) {
    spec.skinColor = '#f8fafc';
    spec.faceTrait = 'brook_skull';
    spec.hairStyle = 'afro';
    spec.hairColor = '#0f172a';
  }

  if (id.includes('imu')) {
    spec.skinColor = '#0f172a';
    spec.faceTrait = 'imu_crimson_eyes';
    spec.hatType = 'crown';
    spec.hatColor = '#020617';
    spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('buggy')) {
    spec.faceTrait = 'buggy_clown_nose';
    spec.hatType = 'buggy_hat';
    spec.hatColor = '#dc2626';
  }

  if (id.includes('kid') || id.includes('franky') || id.includes('atlas')) {
    spec.bodyStyle = 'mech_cyborg';
    if (id.includes('franky')) spec.faceTrait = 'franky_cyborg';
  }

  if (id.includes('shirahoshi')) {
    spec.bodyStyle = 'mermaid_tail';
  }

  if (id.includes('arlong')) {
    spec.skinColor = '#60a5fa';
    spec.faceTrait = 'arlong_shark';
    spec.weaponType = 'kiribachi_saw';
  }

  if (id.includes('jinbe') || id.includes('s_shark') || id.includes('hatchan')) {
    spec.skinColor = id.includes('hatchan') ? '#f472b6' : '#38bdf8';
  }

  if (id.includes('loki')) {
    spec.hairStyle = 'horned';
    spec.weaponType = 'hammer_lightning';
    spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('emeth')) {
    spec.skinColor = '#92400e';
    spec.hairStyle = 'horned';
    spec.elementalAura = 'CONQUEROR_BLACK_RED';
  }

  if (id.includes('morgan')) {
    spec.weaponType = 'axe_hand';
    spec.bodyStyle = 'marine_sailor_stripes';
  }

  if (id.includes('sogeking')) {
    spec.faceTrait = 'sogeking_mask';
    spec.weaponType = 'slingshot';
  }

  if (
    id.includes('coby') ||
    id.includes('tan_binh_hai_quan') ||
    id.includes('phao_thu_hai_quan') ||
    id.includes('linh_kiem_hai_quan') ||
    id.includes('helmeppo')
  ) {
    spec.bodyStyle = spec.bodyStyle ?? 'marine_sailor_stripes';
    if (spec.hatType === 'none') spec.hatType = 'admiral';
  }

  if (id.includes('ulti') || id.includes('dorry')) {
    spec.hairStyle = 'horned';
  }

  return spec;
}

export interface ChibiMannequinSvgProps {
  heroId: string;
  faction: FactionType | 'ALL';
  rarity?: string;
  visual: HeroVisualConfig;
  portraitCrop?: boolean;
  className?: string;
}

/**
 * Core 3D Chibi Mannequin Renderer (`src/components/ChibiMannequinHero.tsx`)
 * Uses the exact proportions, rounded chubby silhouette, soft plastic 3D radial/linear shading,
 * armpit creases, and ambient ground contact shadows of the attached white 3D chibi mannequin image.
 */
export const ChibiMannequinHero: React.FC<ChibiMannequinSvgProps> = ({
  heroId,
  faction,
  rarity = 'SS',
  visual,
  portraitCrop = false,
  className = '',
}) => {
  const reactUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const v = resolveHeroVisualSpec(heroId, visual);

  const auraHex = v.auraColor || FACTION_AURA_COLORS[faction] || '#38bdf8';
  const skinLight = mixHex(v.skinColor, '#ffffff', 0.42);
  const skinMid = v.skinColor;
  const skinShadow = mixHex(v.skinColor, '#1e1b24', 0.24);

  const coatLight = mixHex(v.coatColor, '#ffffff', 0.3);
  const coatMid = v.coatColor;
  const coatShadow = mixHex(v.coatColor, '#090d16', 0.32);

  const pantsBase = v.pantsColor || coatMid;
  const pantsLight = mixHex(pantsBase, '#ffffff', 0.26);
  const pantsShadow = mixHex(pantsBase, '#090d16', 0.34);

  const hairLight = mixHex(v.hairColor, '#ffffff', 0.28);
  const hairShadow = mixHex(v.hairColor, '#090d16', 0.35);

  const faceTrait: ChibiFaceTrait = v.faceTrait || (v.scar ? 'luffy_scar' : 'standard');
  const bodyStyle: ChibiBodyStyle = v.bodyStyle || 'pirate_coat';
  const headAcc: ChibiHeadAccessory = v.headAccessory || 'none';

  return (
    <svg
      viewBox={portraitCrop ? '12 1 76 76' : '0 0 100 132'}
      className={`w-full h-full overflow-visible select-none ${className}`}
    >
      <defs>
        {/* 3D Soft Sphere Head Gradient (Top-Left Soft Studio Highlight + Smooth Rim Shadow) */}
        <radialGradient id={`skin3d_${reactUid}`} cx="38%" cy="28%" r="68%" fx="34%" fy="24%">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="56%" stopColor={skinMid} />
          <stop offset="100%" stopColor={skinShadow} />
        </radialGradient>

        {/* 3D Molded Chubby Torso & Arms Gradient */}
        <linearGradient id={`coat3d_${reactUid}`} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={coatLight} />
          <stop offset="52%" stopColor={coatMid} />
          <stop offset="100%" stopColor={coatShadow} />
        </linearGradient>

        {/* 3D Molded Chubby Legs Gradient */}
        <linearGradient id={`pants3d_${reactUid}`} x1="18%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={pantsLight} />
          <stop offset="55%" stopColor={pantsBase} />
          <stop offset="100%" stopColor={pantsShadow} />
        </linearGradient>

        {/* 3D Hair Volume Gradient */}
        <radialGradient id={`hair3d_${reactUid}`} cx="40%" cy="25%" r="70%">
          <stop offset="0%" stopColor={hairLight} />
          <stop offset="62%" stopColor={v.hairColor} />
          <stop offset="100%" stopColor={hairShadow} />
        </radialGradient>

        {/* Soft Ground Contact Shadow (Exact match to attached 3D mannequin feet shadow) */}
        <radialGradient id={`footShadow_${reactUid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(15, 23, 42, 0.52)" />
          <stop offset="60%" stopColor="rgba(15, 23, 42, 0.2)" />
          <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
        </radialGradient>
      </defs>

      {/* ==================== LAYER 0: GROUND SHADOW & ELEMENTAL / HAKI AURA ==================== */}
      {!portraitCrop && (
        <g>
          <ellipse cx="50" cy="125" rx="28" ry="4.5" fill={`url(#footShadow_${reactUid})`} />
          <ellipse cx="39" cy="124.5" rx="11.5" ry="3.2" fill={`url(#footShadow_${reactUid})`} />
          <ellipse cx="61" cy="124.5" rx="11.5" ry="3.2" fill={`url(#footShadow_${reactUid})`} />
        </g>
      )}

      {/* Elemental / Devil Fruit / Rarity Aura */}
      {!portraitCrop && (rarity === 'SP' || rarity === 'UR' || rarity === 'SSS' || v.elementalAura) && (
        <g>
          <ellipse
            cx="50"
            cy="70"
            rx={rarity === 'SP' ? 40 : 34}
            ry={rarity === 'SP' ? 53 : 46}
            fill={auraHex}
            opacity={rarity === 'SP' ? 0.22 : 0.14}
          />
          {v.elementalAura === 'FIRE_RED' && (
            <path
              d="M20 96 Q12 72 24 54 Q18 76 28 88 M80 96 Q88 70 75 50 Q82 74 72 88"
              stroke="#f97316"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
          {v.elementalAura === 'PHOENIX_BLUE' && (
            <g opacity="0.88">
              <path d="M26 70 Q4 44 14 24 Q24 44 33 60 Z" fill="#38bdf8" />
              <path d="M74 70 Q96 44 86 24 Q76 44 67 60 Z" fill="#22d3ee" />
            </g>
          )}
          {v.elementalAura === 'LIGHTNING_GOLD' && (
            <g stroke="#facc15" strokeWidth="2" fill="none">
              <polyline points="15,36 23,48 17,55 25,68" />
              <polyline points="85,32 76,45 83,52 74,66" />
            </g>
          )}
          {(v.elementalAura === 'CONQUEROR_BLACK_RED' || rarity === 'SP') && (
            <g fill="none" strokeLinecap="round">
              <polyline points="14,28 24,42 17,50 26,66" stroke="#ef4444" strokeWidth="2.2" />
              <polyline points="15,29 25,43 18,51 27,67" stroke="#111827" strokeWidth="1" />
              <polyline points="86,24 76,40 83,48 73,64" stroke="#dc2626" strokeWidth="2.2" />
              <polyline points="85,25 75,41 82,49 72,65" stroke="#fde047" strokeWidth="0.9" />
            </g>
          )}
          {v.elementalAura === 'DARK_YAMI' && (
            <ellipse cx="50" cy="118" rx="34" ry="7" fill="#3b0764" opacity="0.65" />
          )}
          {v.elementalAura === 'ICE_FROST' && (
            <g fill="#bae6fd" opacity="0.8">
              <polygon points="18,88 23,74 27,90" />
              <polygon points="73,90 78,72 83,88" />
            </g>
          )}
        </g>
      )}

      {/* Duo Partner Silhouette (Roger & Whitebeard, Garp & Koby, Luffy & Bonney) */}
      {v.isDuo && (
        <g
          transform={portraitCrop ? 'translate(-13, 3) scale(0.82)' : 'translate(-17, -2) scale(0.84)'}
          opacity="0.9"
        >
          <circle
            cx="46"
            cy="30"
            r="17"
            fill={`url(#skin3d_${reactUid})`}
            stroke={v.duoPartnerColor || '#fbbf24'}
            strokeWidth="1.4"
          />
          <path
            d="M32 56 C32 50, 60 50, 60 56 L64 88 L28 88 Z"
            fill={v.duoPartnerColor || '#1e3a8a'}
          />
        </g>
      )}

      {/* Gear 5 / Awakened Hagoromo Floating White Cloud Scarf */}
      {(v.hairStyle === 'cloud_god' || v.elementalAura === 'NIKA_CLOUDS') && (
        <path
          d="M19 72 C7 44, 21 8, 50 8 C79 8, 93 44, 81 72 C75 58, 76 26, 50 24 C24 26, 25 58, 19 72 Z"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5.5"
          strokeLinecap="round"
          opacity="0.95"
        />
      )}

      {/* Enel Tomoe Taiko Drum Ring Behind Shoulders */}
      {headAcc === 'tomoe_drums' && (
        <g>
          <circle cx="50" cy="54" r="27" fill="none" stroke="#d97706" strokeWidth="2.6" />
          {[
            [23, 50],
            [77, 50],
            [31, 29],
            [69, 29],
          ].map(([dx, dy], idx) => (
            <g key={idx}>
              <circle cx={dx} cy={dy} r="5.5" fill="#fef3c7" stroke="#92400e" strokeWidth="1.5" />
              <circle cx={dx} cy={dy} r="2" fill="#111827" />
            </g>
          ))}
        </g>
      )}

      {/* Back Cape / Marine Justice Coat / Fluffy Feather Mantle */}
      {!portraitCrop && (v.capeColor || bodyStyle === 'admiral_justice' || bodyStyle === 'feather_coat') && (
        <path
          d="M27 56 C18 68, 14 96, 16 114 Q50 120 84 114 C86 96, 82 68, 73 56 Z"
          fill={
            bodyStyle === 'admiral_justice'
              ? '#f8fafc'
              : bodyStyle === 'feather_coat'
                ? '#fb7185'
                : v.capeColor || '#dc2626'
          }
          stroke={bodyStyle === 'admiral_justice' ? '#fbbf24' : v.accentColor}
          strokeWidth="1.4"
        />
      )}

      {/* Back Hair Volume */}
      {(v.hairStyle === 'long' || v.hairStyle === 'wavy') && (
        <path
          d="M24 32 C16 52, 18 75, 27 86 L73 86 C82 75, 84 52, 76 32 Z"
          fill={`url(#hair3d_${reactUid})`}
        />
      )}
      {v.hairStyle === 'twin' && (
        <g fill={`url(#hair3d_${reactUid})`}>
          <path d="M26 32 Q8 50 15 78 Q24 75 29 56 Z" />
          <path d="M74 32 Q92 50 85 78 Q76 75 71 56 Z" />
        </g>
      )}
      {v.hairStyle === 'afro' && (
        <circle cx="50" cy="26" r="27" fill={`url(#hair3d_${reactUid})`} />
      )}

      {/* ==================== LAYER 1: 3D CHIBI MANNEQUIN BODY & CHUBBY LIMBS ==================== */}
      {!portraitCrop && (
        <g>
          {bodyStyle === 'mermaid_tail' ? (
            /* Shirahoshi Pink Mermaid Tail on Chibi Base */
            <g>
              <path
                d="M36 84 C34 104, 42 118, 50 122 C58 118, 66 104, 64 84 Z"
                fill="#f472b6"
                stroke="#fbcfe8"
                strokeWidth="1.2"
              />
              <path d="M50 120 L34 127 Q50 123 50 120 L66 127 Q50 123 50 120 Z" fill="#ec4899" />
            </g>
          ) : (
            /* Exact Two Chubby Splayed 3D Legs from Attached Mannequin Reference */
            <g>
              {/* Left Chubby Leg */}
              <path
                d="M35 84 L31 116 C30.5 121.5, 34.5 124, 39.5 124 C44.5 124, 47.5 121, 47.5 116 L48.5 88 Z"
                fill={`url(#pants3d_${reactUid})`}
              />
              {/* Right Chubby Leg */}
              <path
                d="M65 84 L69 116 C69.5 121.5, 65.5 124, 60.5 124 C55.5 124, 52.5 121, 52.5 116 L51.5 88 Z"
                fill={`url(#pants3d_${reactUid})`}
              />
              {/* Subtle 3D Foot Rim Ambient Shading */}
              <ellipse cx="39.2" cy="122.4" rx="7.2" ry="1.6" fill="rgba(0,0,0,0.16)" />
              <ellipse cx="60.8" cy="122.4" rx="7.2" ry="1.6" fill="rgba(0,0,0,0.16)" />
            </g>
          )}

          {/* Rounded 3D Pear/Bell Chibi Torso */}
          <path
            d="M34 56 C34 51.5, 66 51.5, 66 56 L68 85 C68 89.5, 55 90, 50 88.5 C45 90, 32 89.5, 32 85 Z"
            fill={`url(#coat3d_${reactUid})`}
          />

          {/* Costume Details Layered Over the 3D Torso */}
          {bodyStyle === 'luffy_vest_xscar' && (
            <g>
              {/* Exposed 3D Chest + Iconic X-Scar */}
              <path d="M43 54 L57 54 L55 78 L45 78 Z" fill={`url(#skin3d_${reactUid})`} />
              <path
                d="M46.5 62 L53.5 70 M53.5 62 L46.5 70"
                stroke="#be123c"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Yellow Waist Sash */}
              <rect x="33" y="81" width="34" height="5.5" rx="2.5" fill="#facc15" />
            </g>
          )}

          {bodyStyle === 'sanji_suit' && (
            <g>
              <polygon points="45,54 55,54 50,72" fill="#facc15" />
              <line x1="50" y1="56" x2="50" y2="71" stroke="#0f172a" strokeWidth="2.2" />
              <circle cx="46.5" cy="75" r="1.3" fill="#fbbf24" />
              <circle cx="53.5" cy="75" r="1.3" fill="#fbbf24" />
            </g>
          )}

          {bodyStyle === 'marine_sailor_stripes' && (
            <g>
              <rect x="34" y="61" width="32" height="3.2" fill="#2563eb" opacity="0.85" />
              <rect x="33" y="69" width="34" height="3.2" fill="#2563eb" opacity="0.85" />
              <rect x="33" y="77" width="34" height="3.2" fill="#2563eb" opacity="0.85" />
              <polygon points="43,54 57,54 50,66" fill="#1d4ed8" />
            </g>
          )}

          {bodyStyle === 'admiral_justice' && (
            <g>
              {/* Gold Epaulettes on Shoulders */}
              <rect x="28" y="53" width="9" height="4.2" rx="2" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
              <rect x="63" y="53" width="9" height="4.2" rx="2" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
              <polygon points="45,54 55,54 50,73" fill={v.accentColor} />
            </g>
          )}

          {bodyStyle === 'sol_nutcracker' && (
            /* Phôi Lính Chì: Red Military Coat, 4 Gold Buttons, Gold Epaulettes & White Belt */
            <g>
              <rect x="28" y="53.5" width="9.5" height="4.5" rx="2.2" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
              <rect x="62.5" y="53.5" width="9.5" height="4.5" rx="2.2" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
              <circle cx="45.5" cy="63" r="2.1" fill="#fde047" stroke="#92400e" strokeWidth="0.7" />
              <circle cx="54.5" cy="63" r="2.1" fill="#fde047" stroke="#92400e" strokeWidth="0.7" />
              <circle cx="45.5" cy="72.5" r="2.1" fill="#fde047" stroke="#92400e" strokeWidth="0.7" />
              <circle cx="54.5" cy="72.5" r="2.1" fill="#fde047" stroke="#92400e" strokeWidth="0.7" />
              <line x1="45.5" y1="63" x2="54.5" y2="63" stroke="#fde047" strokeWidth="1.2" />
              <line x1="45.5" y1="72.5" x2="54.5" y2="72.5" stroke="#fde047" strokeWidth="1.2" />
              <rect x="33" y="81" width="34" height="4.8" rx="2" fill="#f8fafc" />
              <rect x="47" y="80.5" width="6" height="5.8" rx="1" fill="#fbbf24" />
            </g>
          )}

          {bodyStyle === 'pirate_coat' && (
            <g>
              <polygon points="44,54 56,54 50,72" fill={v.accentColor} opacity="0.9" />
              <rect x="33" y="81.5" width="34" height="4.8" rx="2" fill={v.accentColor} />
            </g>
          )}

          {/* Left Chubby Outward-Angled 3D Arm (Exact Mannequin Silhouette + Armpit Crease) */}
          <path
            d="M35 55 C30 56, 21 67, 16.5 79 C14.5 84, 18 88.5, 22.8 87.5 C27 86.5, 32 75, 35.5 65 Z"
            fill={
              v.weaponType === 'fist_haki'
                ? '#1e293b'
                : bodyStyle === 'luffy_vest_xscar'
                  ? `url(#skin3d_${reactUid})`
                  : `url(#coat3d_${reactUid})`
            }
          />
          <path
            d="M34.5 64 Q33 73 32 81"
            stroke="rgba(15,23,42,0.28)"
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />

          {/* Right Chubby Outward-Angled 3D Arm (Or Giant Cyber Mech Arm for Kid/Franky!) */}
          {bodyStyle === 'mech_cyborg' ? (
            <g>
              <path
                d="M65 54 C74 54, 84 65, 88 79 C90 86, 83 91, 77 89 C71 87, 67 74, 64.5 65 Z"
                fill="#dc2626"
                stroke="#94a3b8"
                strokeWidth="1.6"
              />
              <circle cx="82" cy="83" r="6" fill="#475569" stroke="#fbbf24" strokeWidth="1.3" />
            </g>
          ) : (
            <>
              <path
                d="M65 55 C70 56, 79 67, 83.5 79 C85.5 84, 82 88.5, 77.2 87.5 C73 86.5, 68 75, 64.5 65 Z"
                fill={
                  v.weaponType === 'fist_haki'
                    ? '#1e293b'
                    : bodyStyle === 'luffy_vest_xscar'
                      ? `url(#skin3d_${reactUid})`
                      : `url(#coat3d_${reactUid})`
                }
              />
              <path
                d="M65.5 64 Q67 73 68 81"
                stroke="rgba(15,23,42,0.28)"
                strokeWidth="1.3"
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Chubby Rounded Hands */}
          <circle
            cx="20.5"
            cy="83"
            r="5.6"
            fill={v.weaponType === 'fist_haki' ? '#111827' : `url(#skin3d_${reactUid})`}
            stroke={v.weaponType === 'fist_haki' ? '#ef4444' : 'none'}
            strokeWidth="1.4"
          />
          {bodyStyle !== 'mech_cyborg' && (
            <circle
              cx="79.5"
              cy="83"
              r="5.6"
              fill={v.weaponType === 'fist_haki' ? '#111827' : `url(#skin3d_${reactUid})`}
              stroke={v.weaponType === 'fist_haki' ? '#ef4444' : 'none'}
              strokeWidth="1.4"
            />
          )}
        </g>
      )}

      {/* ==================== LAYER 2: SIGNATURE WEAPONS IN HAND ==================== */}
      {!portraitCrop && (
        <g>
          {/* Phôi Lính Chì Silver Saber */}
          {v.weaponType === 'sol_saber' && (
            <g transform="rotate(16 80 82)">
              <path
                d="M79 44 Q85 60 81 79 L77.5 79 Q80 60 77.5 45 Z"
                fill="#f1f5f9"
                stroke="#64748b"
                strokeWidth="1"
              />
              <rect x="74" y="78" width="11" height="3" rx="1.2" fill="#fbbf24" />
              <rect x="77.5" y="81" width="3.5" height="8" rx="1.2" fill="#92400e" />
            </g>
          )}

          {(v.weaponType === 'cutlass' || v.weaponType === 'griffon' || v.weaponType === 'scythe') && (
            <g transform="rotate(18 80 80)">
              <path
                d="M79 26 Q89 48 82 79 L77 79 Q82 48 77 28 Z"
                fill={v.weaponType === 'griffon' ? '#fef08a' : '#e2e8f0'}
                stroke={v.weaponType === 'griffon' ? '#dc2626' : '#64748b'}
                strokeWidth="1.2"
              />
              <rect x="73" y="78" width="13" height="3.5" rx="1.5" fill="#fbbf24" />
              <rect x="77.5" y="81" width="4" height="9" rx="1.5" fill="#78350f" />
            </g>
          )}

          {/* Mihawk Black Greatsword Yoru */}
          {v.weaponType === 'yoru_greatsword' && (
            <g transform="rotate(16 81 78)">
              <path
                d="M78 10 Q89 34 83 78 L77 78 Q81 36 76 14 Z"
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth="1.3"
              />
              <rect x="67" y="76" width="26" height="4.5" rx="2" fill="#fbbf24" stroke="#92400e" strokeWidth="0.9" />
              <circle cx="80" cy="78.2" r="2" fill="#10b981" />
              <rect x="78" y="80.5" width="4.2" height="12" rx="1.5" fill="#f8fafc" />
            </g>
          )}

          {/* Law Nodachi Kikoku */}
          {v.weaponType === 'kikoku_nodachi' && (
            <g transform="rotate(14 81 76)">
              <rect x="78.5" y="16" width="4" height="68" rx="1.5" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1" />
              <ellipse cx="80.5" cy="78" rx="6" ry="3.5" fill="#f8fafc" stroke="#ca8a04" strokeWidth="1" />
              <rect x="78.5" y="80" width="4" height="11" rx="1" fill="#7e22ce" />
            </g>
          )}

          {/* Zoro 3 Katanas (Dual Blades + Wado Ichimonji) */}
          {v.weaponType === 'three_swords' && (
            <g>
              <line x1="19" y1="82" x2="7" y2="34" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="81" y1="82" x2="93" y2="34" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="19" cy="82" r="3.5" fill="#fbbf24" />
              <circle cx="81" cy="82" r="3.5" fill="#fbbf24" />
            </g>
          )}

          {/* Whitebeard Naginata Murakumogiri */}
          {v.weaponType === 'bisento' && (
            <g transform="rotate(10 81 78)">
              <rect x="79" y="28" width="3.8" height="92" rx="1.5" fill="#b91c1c" stroke="#fbbf24" strokeWidth="0.7" />
              <path d="M74 30 Q86 4 90 30 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.3" />
            </g>
          )}

          {/* Kaido / Yamato / Alvida Spiked Iron Kanabo */}
          {v.weaponType === 'kanabo' && (
            <g transform="rotate(16 82 78)">
              <path d="M76 22 L87 22 L84 84 L79 84 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
              <circle cx="76" cy="32" r="2.3" fill="#cbd5e1" />
              <circle cx="87" cy="42" r="2.3" fill="#cbd5e1" />
              <circle cx="76.5" cy="54" r="2.3" fill="#cbd5e1" />
              <circle cx="86" cy="64" r="2.3" fill="#cbd5e1" />
            </g>
          )}

          {/* Loki Ragnir Lightning Warhammer */}
          {v.weaponType === 'hammer_lightning' && (
            <g transform="rotate(14 81 78)">
              <rect x="78.5" y="34" width="4.5" height="68" rx="1.5" fill="#78350f" />
              <rect x="66" y="18" width="29" height="17" rx="3" fill="#334155" stroke="#38bdf8" strokeWidth="1.6" />
              <polyline points="72,16 80,8 77,22 87,12" stroke="#fde047" strokeWidth="1.8" fill="none" />
            </g>
          )}

          {/* Crocodile Golden Poison Hook (Left Hand) */}
          {v.weaponType === 'golden_hook' && (
            <g>
              <circle cx="20" cy="82" r="5.5" fill="#d97706" />
              <path
                d="M18 85 C10 94, 18 104, 25 96"
                stroke="#facc15"
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Arlong Kiribachi Shark-Saw Sword */}
          {v.weaponType === 'kiribachi_saw' && (
            <g transform="rotate(16 81 78)">
              <rect x="78.5" y="30" width="3.5" height="58" fill="#475569" />
              <polygon points="82,30 90,36 82,42 90,48 82,54 90,60 82,66" fill="#e2e8f0" />
            </g>
          )}

          {/* Axe-Hand Morgan Steel Axe */}
          {v.weaponType === 'axe_hand' && (
            <g>
              <path d="M76 74 L93 66 L91 94 L76 86 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.4" />
            </g>
          )}

          {/* Nami Clima-Tact + Zeus Cloud */}
          {v.weaponType === 'climatact' && (
            <g>
              <rect x="78" y="32" width="3.6" height="76" rx="1.8" fill="#f97316" transform="rotate(10 80 78)" />
              <ellipse cx="83" cy="28" rx="9" ry="6" fill="#ffffff" stroke="#fde047" strokeWidth="1.2" />
            </g>
          )}

          {v.weaponType === 'staff' && (
            <g transform="rotate(10 80 78)">
              <rect x="78.5" y="28" width="3.5" height="78" rx="1.5" fill="#fde68a" />
              <circle cx="80.2" cy="26" r="5.5" fill={auraHex} />
            </g>
          )}

          {/* Usopp Green Kabuto Slingshot */}
          {v.weaponType === 'slingshot' && (
            <g transform="translate(74, 52)">
              <path d="M0 0 L6 15 L12 0" stroke="#16a34a" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <rect x="4.5" y="14" width="3.2" height="24" rx="1" fill="#15803d" />
            </g>
          )}

          {v.weaponType === 'pistols' && (
            <g transform="translate(75, 74) rotate(-14)">
              <rect x="0" y="0" width="15" height="5" rx="1.5" fill="#64748b" />
              <rect x="0" y="4" width="5" height="7.5" rx="1" fill="#78350f" />
            </g>
          )}

          {v.weaponType === 'arrows' && (
            <g>
              <path d="M74 40 Q94 54 79 78" stroke="#f43f5e" strokeWidth="3" fill="none" />
              <polygon points="76,82 75,72 84,76" fill="#fde047" />
            </g>
          )}

          {v.weaponType === 'kick_flame' && (
            <circle cx="62" cy="118" r="8.5" fill="#f97316" opacity="0.72" />
          )}
        </g>
      )}

      {/* ==================== LAYER 3: 3D SPHERE CHIBI HEAD (~45% HEIGHT) & DISTINCT FACES ==================== */}
      {/* Subtle Neck Occlusion Crease under the Sphere Head */}
      <ellipse cx="50" cy="53.2" rx="10.5" ry="2.4" fill="rgba(15, 23, 42, 0.24)" />

      {/* Exact Large Smooth 3D Sphere Head from Attached Mannequin */}
      <circle cx="50" cy="30" r="23.2" fill={`url(#skin3d_${reactUid})`} />

      {/* Zoro 3rd Sword (Wado Ichimonji) Held in Mouth */}
      {v.weaponType === 'three_swords' && (
        <g>
          <line x1="20" y1="44" x2="82" y2="42" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="33" y="41.2" width="12" height="3.8" rx="1" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.8" />
        </g>
      )}

      {/* Facial Expressions & 1-Second Recognition Traits */}
      {faceTrait === 'brook_skull' ? (
        <g>
          <circle cx="41.5" cy="32" r="5.2" fill="#0f172a" />
          <circle cx="58.5" cy="32" r="5.2" fill="#0f172a" />
          <polygon points="50,36 48,40 52,40" fill="#0f172a" />
          <path d="M41 45 Q50 49 59 45" stroke="#0f172a" strokeWidth="1.6" fill="none" />
          <line x1="45" y1="44" x2="45" y2="48" stroke="#0f172a" strokeWidth="1.2" />
          <line x1="50" y1="45" x2="50" y2="49" stroke="#0f172a" strokeWidth="1.2" />
          <line x1="55" y1="44" x2="55" y2="48" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      ) : faceTrait === 'doffy_pink_glasses' ? (
        <g>
          <polygon
            points="33,31 48,33 45,39 34,37"
            fill="#f43f5e"
            stroke="#fff1f2"
            strokeWidth="1.3"
          />
          <polygon
            points="67,31 52,33 55,39 66,37"
            fill="#f43f5e"
            stroke="#fff1f2"
            strokeWidth="1.3"
          />
          <line x1="48" y1="33.5" x2="52" y2="33.5" stroke="#fff1f2" strokeWidth="1.4" />
          <path d="M42 44 Q50 50 58 44 Z" fill="#ffffff" stroke="#881337" strokeWidth="1" />
        </g>
      ) : faceTrait === 'kizaru_dark_glasses' ? (
        <g>
          <rect x="35" y="30" width="12" height="7" rx="2" fill="#d97706" stroke="#fde68a" strokeWidth="1" opacity="0.9" />
          <rect x="53" y="30" width="12" height="7" rx="2" fill="#d97706" stroke="#fde68a" strokeWidth="1" opacity="0.9" />
          <line x1="47" y1="33" x2="53" y2="33" stroke="#fde68a" strokeWidth="1.2" />
          <path d="M45 45 Q50 43 55 45" stroke="#78350f" strokeWidth="1.6" fill="none" />
        </g>
      ) : faceTrait === 'sogeking_mask' ? (
        <g>
          <circle cx="50" cy="34" r="15" fill="#fde047" stroke="#b45309" strokeWidth="1.3" />
          <circle cx="43" cy="33" r="3.8" fill="#1e293b" stroke="#dc2626" strokeWidth="1.2" />
          <circle cx="57" cy="33" r="3.8" fill="#1e293b" stroke="#dc2626" strokeWidth="1.2" />
          <rect x="48" y="35" width="12" height="4.5" rx="2.2" fill="#eab676" stroke="#92400e" strokeWidth="0.8" />
        </g>
      ) : (
        <g>
          {/* Left Eye */}
          <ellipse
            cx="41.5"
            cy="33.5"
            rx="3.4"
            ry="3.9"
            fill={
              faceTrait === 'imu_crimson_eyes'
                ? '#e11d48'
                : faceTrait === 'mihawk_hawk_eyes'
                  ? '#eab308'
                  : '#0f172a'
            }
          />
          {faceTrait === 'imu_crimson_eyes' || faceTrait === 'mihawk_hawk_eyes' ? (
            <circle cx="41.5" cy="33.5" r="1.4" fill="#020617" />
          ) : (
            <circle cx="40.3" cy="32.1" r="1.2" fill="#ffffff" />
          )}

          {/* Right Eye (Closed scar for Zoro, Eyepatch if set, otherwise 3D anime eye) */}
          {faceTrait === 'zoro_eye_scar' ? (
            <g>
              <line x1="55" y1="33.5" x2="62" y2="33.5" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="58.5" y1="27.5" x2="58.5" y2="40.5" stroke="#be123c" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          ) : v.eyepatch ? (
            <circle cx="58.5" cy="33.5" r="4.5" fill="#0f172a" />
          ) : (
            <>
              <ellipse
                cx="58.5"
                cy="33.5"
                rx="3.4"
                ry="3.9"
                fill={
                  faceTrait === 'imu_crimson_eyes'
                    ? '#e11d48'
                    : faceTrait === 'mihawk_hawk_eyes'
                      ? '#eab308'
                      : '#0f172a'
                }
              />
              {faceTrait === 'imu_crimson_eyes' || faceTrait === 'mihawk_hawk_eyes' ? (
                <circle cx="58.5" cy="33.5" r="1.4" fill="#020617" />
              ) : (
                <circle cx="57.3" cy="32.1" r="1.2" fill="#ffffff" />
              )}
            </>
          )}

          {/* Specific Face Scars, Noses, Mustaches & Cigars */}
          {faceTrait === 'luffy_scar' && (
            <>
              <path d="M37 39.5 Q41 41.2 44.5 39.8" stroke="#be123c" strokeWidth="1.3" fill="none" />
              <path d="M43 43.5 Q50 49.5 57 43.5 Z" fill="#ffffff" stroke="#7c2d12" strokeWidth="1" />
            </>
          )}

          {faceTrait === 'shanks_triple_scar' && (
            <g stroke="#dc2626" strokeWidth="1.2" strokeLinecap="round">
              <line x1="38.5" y1="27" x2="40.5" y2="40" />
              <line x1="41.5" y1="27" x2="43.5" y2="40" />
              <line x1="44.5" y1="27" x2="46.5" y2="40" />
            </g>
          )}

          {faceTrait === 'crocodile_stitch_cigar' && (
            <g>
              <line x1="33" y1="38.5" x2="67" y2="38.5" stroke="#7f1d1d" strokeWidth="1.3" />
              <rect x="52" y="44" width="12" height="3" rx="1" fill="#92400e" />
              <circle cx="64.5" cy="45.5" r="1.6" fill="#ef4444" />
            </g>
          )}

          {faceTrait === 'sanji_curly_cig' && (
            <g>
              <path d="M54 28.5 C57 26, 62 27, 61 30 C60 31.5, 58 30.5, 59 29" stroke="#0f172a" strokeWidth="1.3" fill="none" />
              <rect x="52" y="44.5" width="11" height="2.4" rx="1" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
              <circle cx="63.5" cy="45.7" r="1.3" fill="#f97316" />
            </g>
          )}

          {faceTrait === 'whitebeard_crescent' && (
            <path
              d="M18 36 Q50 55 82 36 Q50 45 18 36 Z"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="1.2"
            />
          )}

          {faceTrait === 'roger_mustache' && (
            <path
              d="M28 41 C38 46, 46 43, 50 41 C54 43, 62 46, 72 41 C63 38, 55 39, 50 39.5 C45 39, 37 38, 28 41 Z"
              fill="#0f172a"
            />
          )}

          {faceTrait === 'blackbeard_braids' && (
            <g>
              <path d="M43 43 Q50 49 57 43 Z" fill="#ffffff" />
              <rect x="42" y="50" width="3.5" height="8" rx="1.5" fill="#0f172a" />
              <rect x="48.2" y="51" width="3.5" height="9" rx="1.5" fill="#0f172a" />
              <rect x="54.5" y="50" width="3.5" height="8" rx="1.5" fill="#0f172a" />
            </g>
          )}

          {faceTrait === 'mihawk_hawk_eyes' && (
            <path d="M40 44 Q50 50 60 44 L58 49 Q50 53 42 49 Z" fill="#0f172a" />
          )}

          {faceTrait === 'arlong_shark' && (
            <g>
              <polygon points="50,35 63,38 50,41" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.9" />
              <path d="M43 45 L46 48 L49 45 L52 48 L55 45 L58 48" stroke="#ffffff" strokeWidth="1.5" fill="none" />
            </g>
          )}

          {faceTrait === 'usopp_long_nose' && (
            <rect x="49" y="35.5" width="14" height="4.5" rx="2.2" fill={skinMid} stroke={skinShadow} strokeWidth="0.9" />
          )}

          {faceTrait === 'buggy_clown_nose' && (
            <circle cx="50" cy="39" r="4.4" fill="#ef4444" stroke="#991b1b" strokeWidth="0.9" />
          )}

          {faceTrait === 'chopper_reindeer' && (
            <ellipse cx="50" cy="39" rx="3.4" ry="2.6" fill="#2563eb" />
          )}

          {faceTrait === 'franky_cyborg' && (
            <g>
              <polygon points="36,30 48,30 46,36 37,36" fill="#0284c7" />
              <polygon points="52,30 64,30 63,36 54,36" fill="#0284c7" />
              <polygon points="50,35 47,40 53,40" fill="#94a3b8" />
            </g>
          )}

          {faceTrait === 'tin_soldier_mustache' && (
            <g>
              <circle cx="35.5" cy="39.5" r="2.8" fill="#fda4af" opacity="0.7" />
              <circle cx="64.5" cy="39.5" r="2.8" fill="#fda4af" opacity="0.7" />
              <path
                d="M36 42.5 C41 45.5, 47 43.5, 50 41.5 C53 43.5, 59 45.5, 64 42.5 C59 40, 53 40, 50 40.5 C47 40, 41 40, 36 42.5 Z"
                fill="#1e293b"
              />
            </g>
          )}

          {/* Default Gentle Smile when no special mouth */}
          {(faceTrait === 'standard' ||
            faceTrait === 'zoro_eye_scar' ||
            faceTrait === 'shanks_triple_scar' ||
            faceTrait === 'chopper_reindeer') &&
            v.weaponType !== 'three_swords' && (
              <path
                d="M45.5 44.5 Q50 47.8 54.5 44.5"
                stroke="#7c2d12"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
              />
            )}
        </g>
      )}

      {/* ==================== LAYER 4: HAIR & ICONIC HATS / HEADGEAR ==================== */}
      {v.hatType !== 'sol_shako' && (
        <>
          {(v.hairStyle === 'spiky' || v.hairStyle === 'cloud_god') && (
            <path
              d="M27 28 L23 16 L33 19 L38 7 L47 16 L53 5 L60 16 L69 9 L68 19 L77 17 L73 29 Q61 20 50 22 Q39 20 27 28 Z"
              fill={`url(#hair3d_${reactUid})`}
            />
          )}
          {(v.hairStyle === 'short' ||
            v.hairStyle === 'long' ||
            v.hairStyle === 'wavy' ||
            v.hairStyle === 'twin') && (
            <path
              d="M27 30 C27 10, 73 10, 73 30 Q64 21 55 25 Q49 19 43 25 Q35 21 27 30 Z"
              fill={`url(#hair3d_${reactUid})`}
            />
          )}
          {v.hairStyle === 'horned' && (
            <g>
              <path d="M27 29 C27 10, 73 10, 73 29 Q50 20 27 29 Z" fill={`url(#hair3d_${reactUid})`} />
              <path d="M33 19 L20 2 L40 16 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
              <path d="M67 19 L80 2 L60 16 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
            </g>
          )}
        </>
      )}

      {/* Luffy Straw Hat */}
      {v.hatType === 'straw' && (
        <g>
          <ellipse cx="50" cy="18.5" rx="32" ry="6" fill={v.hatColor} stroke="#92400e" strokeWidth="1.1" />
          <path d="M30 18 C33 3, 67 3, 70 18 Z" fill={v.hatColor} stroke="#b45309" strokeWidth="0.9" />
          <rect x="31.5" y="14.2" width="37" height="3.6" rx="1.4" fill="#dc2626" />
        </g>
      )}

      {/* Ace Orange Hat with Red Beads & 2 Smiley Badges */}
      {v.hatType === 'ace_hat' && (
        <g>
          <ellipse cx="50" cy="18.5" rx="32" ry="5.8" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.1" />
          <path d="M30 18 C34 3, 66 3, 70 18 Z" fill="#f97316" />
          <circle cx="44" cy="14" r="3.2" fill="#38bdf8" stroke="#1e3a8a" strokeWidth="0.8" />
          <circle cx="56" cy="14" r="3.2" fill="#fde047" stroke="#92400e" strokeWidth="0.8" />
        </g>
      )}

      {/* Sabo Top Hat with Blue Goggles */}
      {v.hatType === 'sabo_hat' && (
        <g>
          <ellipse cx="50" cy="19.5" rx="27" ry="4.5" fill="#0f172a" />
          <rect x="34" y="4" width="32" height="15.5" rx="2.5" fill="#1e293b" stroke="#475569" strokeWidth="0.9" />
          <circle cx="44" cy="14.5" r="3.3" fill="#38bdf8" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="56" cy="14.5" r="3.3" fill="#38bdf8" stroke="#cbd5e1" strokeWidth="1" />
        </g>
      )}

      {/* Pirate Captain Bicorne / Buggy Hat */}
      {(v.hatType === 'captain' || v.hatType === 'buggy_hat') && (
        <g>
          <path
            d="M17 22 Q50 0 83 22 Q50 26 17 22 Z"
            fill={v.hatColor}
            stroke="#fbbf24"
            strokeWidth="1.5"
          />
          <circle cx="50" cy="15" r="3.2" fill="#f8fafc" />
        </g>
      )}

      {/* Mihawk Cavalier Plume Hat */}
      {v.hatType === 'mihawk' && (
        <g>
          <ellipse cx="50" cy="18.5" rx="34" ry="5" fill="#0f172a" />
          <path d="M32 18.5 Q50 3 68 18.5 Z" fill="#1e293b" />
          <path d="M62 15 Q78 2 86 13 Q74 18 62 15 Z" fill="#f8fafc" />
        </g>
      )}

      {/* Law White Spotted Fur Hat */}
      {v.hatType === 'law' && (
        <g>
          <path d="M27 23 C27 4, 73 4, 73 23 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.1" />
          <circle cx="37" cy="16" r="2.2" fill="#0f172a" />
          <circle cx="50" cy="13.5" r="2.5" fill="#0f172a" />
          <circle cx="63" cy="16" r="2.2" fill="#0f172a" />
          <circle cx="44" cy="20" r="1.8" fill="#0f172a" />
          <circle cx="57" cy="20" r="1.8" fill="#0f172a" />
        </g>
      )}

      {/* Chopper Pink/Red Antler Hat with White X */}
      {v.hatType === 'chopper' && (
        <g>
          <path d="M26 23 C26 4, 74 4, 74 23 Z" fill={v.hatColor} />
          <path d="M46.5 11 L53.5 18 M53.5 11 L46.5 18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 16 L15 7 M75 16 L85 7" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Marine Cap with "HQ" Emblem */}
      {v.hatType === 'admiral' && (
        <g>
          <path d="M28 20 L33 7 L67 7 L72 20 Z" fill={v.hatColor || '#f8fafc'} stroke="#94a3b8" strokeWidth="0.9" />
          <ellipse cx="50" cy="20.5" rx="23" ry="3.5" fill="#1e3a8a" />
          <path d="M44 14 Q50 11 56 14" stroke="#2563eb" strokeWidth="1.6" fill="none" />
        </g>
      )}

      {v.hatType === 'hood' && (
        <path
          d="M24 34 C23 6, 77 6, 76 34 Q50 15 24 34 Z"
          fill={v.hatColor}
          stroke={v.accentColor}
          strokeWidth="1.2"
        />
      )}

      {v.hatType === 'bandana' && (
        <path d="M28 20 Q50 14 72 20 L71 25 Q50 19 29 25 Z" fill={v.hatColor} />
      )}

      {v.hatType === 'crown' && (
        <polygon
          points={
            faceTrait === 'imu_crimson_eyes'
              ? '35,20 37,0 44,14 50,-2 56,14 63,0 65,20'
              : '34,20 37,7 44,15 50,5 56,15 63,7 66,20'
          }
          fill={v.hatColor}
          stroke="#fbbf24"
          strokeWidth="0.7"
        />
      )}

      {v.hatType === 'visor' && (
        <rect x="33" y="19" width="34" height="5.2" rx="2.4" fill={v.hatColor} />
      )}

      {/* ==================== PHÔI HÌNH NHÂN "LÍNH CHÌ" SHAKO HAT WITH "SOL" ==================== */}
      {v.hatType === 'sol_shako' && (
        <g>
          {/* Tall Black Shako Cylinder with Gold Band & "SOL" */}
          <rect
            x="31"
            y="1"
            width="38"
            height="19.5"
            rx="3.5"
            fill="#111827"
            stroke="#fbbf24"
            strokeWidth="1.5"
          />
          <rect x="31" y="2" width="38" height="3" rx="1" fill="#f59e0b" />
          <ellipse cx="50" cy="20.8" rx="22" ry="3.4" fill="#030712" stroke="#fbbf24" strokeWidth="1" />
          <text
            x="50"
            y="15.2"
            textAnchor="middle"
            fill="#fde047"
            fontSize="9.5"
            fontWeight="900"
            letterSpacing="0.8"
          >
            SOL
          </text>
        </g>
      )}
    </svg>
  );
};

/**
 * Dedicated Phôi Hình Nhân "Lính Chì" Card & Figure (`5★`, `6★`, `9★`, `10★` across all 6 Factions)
 */
export const ToySoldierPuppetCard: React.FC<{
  faction: PuppetFactionKey;
  stars: PuppetStarTier;
  count?: number;
  size?: number;
  selected?: boolean;
  onClick?: () => void;
}> = ({ faction, stars, count, size = 68, selected = false, onClick }) => {
  const auraColor = FACTION_AURA_COLORS[faction];
  const isCrimson = stars >= 6 && stars <= 9;
  const isTenStar = stars === 10;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ width: size }}
      className={`relative rounded-xl p-1 flex flex-col items-center transition active:scale-95 ${
        selected
          ? 'ring-2 ring-amber-400 bg-amber-100 border-2 border-amber-600 shadow-lg'
          : 'htht-parchment-card hover:border-amber-600'
      }`}
    >
      {/* Glowing Faction Halo Ring behind the 3D White Chibi Toy Soldier */}
      <div
        style={{
          width: size - 10,
          height: size - 10,
          boxShadow: `inset 0 0 12px ${auraColor}55`,
          borderColor: auraColor,
        }}
        className="relative rounded-lg bg-gradient-to-b from-slate-900 via-slate-800 to-slate-950 border flex items-center justify-center overflow-hidden"
      >
        <div
          style={{ borderColor: auraColor }}
          className="absolute inset-1.5 rounded-full border border-dashed opacity-55 pointer-events-none"
        />
        {(isCrimson ? APK_CANONICAL_UI.puppetSilhouettes.star5 : APK_CANONICAL_UI.puppetSilhouettes.star4) && (
          <img
            src={
              isCrimson
                ? APK_CANONICAL_UI.puppetSilhouettes.star5
                : APK_CANONICAL_UI.puppetSilhouettes.star4
            }
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
          />
        )}
        <div className="relative z-10 w-[86%] h-[92%]">
          <ChibiMannequinHero
            heroId={`linh_chi_${faction}_${stars}`}
            faction={faction === 'ALL' ? 'THONG_MINH' : faction}
            rarity={isTenStar ? 'UR' : isCrimson ? 'SSS' : 'SS'}
            visual={{
              skinColor: '#f8fafc',
              hairColor: '#111827',
              hairStyle: 'short',
              hatType: 'sol_shako',
              hatColor: '#111827',
              coatColor: '#dc2626',
              pantsColor: '#f8fafc',
              accentColor: '#fbbf24',
              weaponType: 'sol_saber',
              auraColor,
            }}
          />
        </div>

        {/* Top-left Faction Tag */}
        <span
          style={{ backgroundColor: auraColor }}
          className="absolute top-0.5 left-0.5 px-1 py-[1px] rounded text-[7px] font-black text-slate-950 leading-none shadow"
        >
          {faction === 'ALL' ? 'ALL' : FACTION_SHORT_LABELS[faction].slice(0, 2).toUpperCase()}
        </span>

        {/* Count Badge */}
        {count !== undefined && (
          <span className="absolute top-0.5 right-0.5 px-1 py-[1px] rounded bg-black/80 text-amber-300 text-[8px] font-black leading-none">
            x{count}
          </span>
        )}

        {/* Prominent Star Crest at Bottom */}
        <div
          className={`absolute bottom-0.5 inset-x-1 py-[1px] rounded text-[8px] font-black text-center leading-none shadow ${
            isTenStar
              ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-red-950 border border-white'
              : isCrimson
                ? 'bg-red-700 text-amber-200 border border-red-300'
                : 'bg-amber-500 text-slate-950'
          }`}
        >
          {isTenStar ? '✦ 10★ ✦' : `${stars}★`}
        </div>
      </div>

      <div className="mt-0.5 text-[9px] font-black text-wood-800 truncate w-full text-center leading-tight">
        Lính Chì {stars}★
      </div>
    </button>
  );
};
