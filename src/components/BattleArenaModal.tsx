import React, { useEffect, useRef, useState } from 'react';
import { Anchor, BarChart3, FastForward, Flame, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { FACTION_META } from '../data/heroes';
import { PET_MAP } from '../data/pets';
import { WARSHIP_MAP } from '../data/ships';
import { SKIN_MAP } from '../data/skins';
import {
  createInitialBattleState,
  MAX_BATTLE_ROUNDS,
  skipBattleToEnd,
  stepBattleAction,
  type LiveBattleState,
} from '../engine/battleEngine';
import { STATUS_EFFECT_META, VFX_PRESET_META } from '../engine/skillBuilder';
import { evaluateTeamAura } from '../engine/stats';
import type {
  BattleActionEvent,
  BattleContextInfo,
  BattleUnit,
  FloatingPopup,
  HeroTemplate,
  PetId,
  StageThemeId,
  VfxPreset,
  WarshipId,
} from '../types/game';
import { FactionIcon, PetAvatarSvg, PirateAvatar, PirateSprite2D } from './PirateAvatar';

interface BattleArenaModalProps {
  allyUnits: BattleUnit[];
  context: BattleContextInfo;
  allyWarshipId: WarshipId;
  allyWarshipLevel: number;
  allyPetId: PetId | null;
  allyPetLevel: number;
  customHeroes: HeroTemplate[];
  onFinish: (won: boolean, totalAllyDamage: number) => void;
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  kind: 'DOT' | 'SLASH' | 'BEAM' | 'RING';
  x2?: number;
  y2?: number;
}

/**
 * Widescreen 16:9 Landscape 2.5D Perspective Floor Coordinates:
 * Left Side (Phe Ta): 2 Vertical Columns — Front Column (Slots 0..1) & Back Column (Slots 2..5)
 * Right Side (Phe Địch): 2 Vertical Columns — Front Column (Slots 0..1) & Back Column (Slots 2..5)
 */
const ALLY_25D_POSITIONS: Record<number, { xPct: number; yPct: number }> = {
  0: { xPct: 37, yPct: 50 }, // Front Top
  1: { xPct: 34, yPct: 84 }, // Front Bottom
  2: { xPct: 17, yPct: 34 }, // Back 1
  3: { xPct: 23, yPct: 52 }, // Back 2
  4: { xPct: 17, yPct: 72 }, // Back 3
  5: { xPct: 23, yPct: 91 }, // Back 4
};

const ENEMY_25D_POSITIONS: Record<number, { xPct: number; yPct: number }> = {
  0: { xPct: 63, yPct: 50 }, // Front Top
  1: { xPct: 66, yPct: 84 }, // Front Bottom
  2: { xPct: 83, yPct: 34 }, // Back 1
  3: { xPct: 77, yPct: 52 }, // Back 2
  4: { xPct: 83, yPct: 72 }, // Back 3
  5: { xPct: 77, yPct: 91 }, // Back 4
};

function getUnitPos(side: 'ALLY' | 'ENEMY', slotIndex: number): { xPct: number; yPct: number } {
  return side === 'ALLY'
    ? ALLY_25D_POSITIONS[slotIndex] ?? { xPct: 25, yPct: 60 }
    : ENEMY_25D_POSITIONS[slotIndex] ?? { xPct: 75, yPct: 60 };
}

const THEME_PALETTES: Record<
  StageThemeId,
  {
    label: string;
    skyTop: string;
    skyBottom: string;
    horizonColor: string;
    floorTop: string;
    floorBottom: string;
    gridLine: string;
  }
> = {
  EAST_BLUE: {
    label: 'Biển Đông (East Blue)',
    skyTop: '#072442',
    skyBottom: '#134e7a',
    horizonColor: '#38bdf8',
    floorTop: '#4e2c1d',
    floorBottom: '#26140c',
    gridLine: '#78350f',
  },
  ALABASTA: {
    label: 'Sa Mạc Alabasta',
    skyTop: '#451a03',
    skyBottom: '#92400e',
    horizonColor: '#fbbf24',
    floorTop: '#b45309',
    floorBottom: '#78350f',
    gridLine: '#d97706',
  },
  SKYPIEA: {
    label: 'Đảo Trên Trời Skypiea',
    skyTop: '#0c4a6e',
    skyBottom: '#38bdf8',
    horizonColor: '#fef08a',
    floorTop: '#cbd5e1',
    floorBottom: '#64748b',
    gridLine: '#f8fafc',
  },
  ENIES_LOBBY: {
    label: 'Tháp Công Lý Enies Lobby',
    skyTop: '#0f172a',
    skyBottom: '#334155',
    horizonColor: '#93c5fd',
    floorTop: '#334155',
    floorBottom: '#0f172a',
    gridLine: '#475569',
  },
  MARINEFORD: {
    label: 'Tổng Bộ Marineford',
    skyTop: '#1e1b4b',
    skyBottom: '#7f1d1d',
    horizonColor: '#f87171',
    floorTop: '#475569',
    floorBottom: '#1e293b',
    gridLine: '#94a3b8',
  },
  DRESSROSA: {
    label: 'Đấu Trường Corrida Dressrosa',
    skyTop: '#4c0519',
    skyBottom: '#9f1239',
    horizonColor: '#fda4af',
    floorTop: '#78350f',
    floorBottom: '#3b1c0a',
    gridLine: '#b45309',
  },
  WANO: {
    label: 'Đỉnh Sọ Quỷ Onigashima (Wano)',
    skyTop: '#1a0505',
    skyBottom: '#7f1d1d',
    horizonColor: '#ef4444',
    floorTop: '#311010',
    floorBottom: '#140707',
    gridLine: '#991b1b',
  },
  EGGHEAD: {
    label: 'Đảo Tương Lai Egghead',
    skyTop: '#042f2e',
    skyBottom: '#0e7490',
    horizonColor: '#22d3ee',
    floorTop: '#1e293b',
    floorBottom: '#090d16',
    gridLine: '#06b6d4',
  },
  IMPEL_DOWN: {
    label: 'Đại Ngục Ngầm Impel Down',
    skyTop: '#1c0404',
    skyBottom: '#450a0a',
    horizonColor: '#dc2626',
    floorTop: '#291515',
    floorBottom: '#120707',
    gridLine: '#7f1d1d',
  },
};

export const BattleArenaModal: React.FC<BattleArenaModalProps> = ({
  allyUnits,
  context,
  allyWarshipId,
  allyWarshipLevel,
  allyPetId,
  allyPetLevel,
  customHeroes,
  onFinish,
}) => {
  const effectiveAllyUnits = context.overrideAllyUnits ?? allyUnits;

  const [battleState, setBattleState] = useState<LiveBattleState>(() =>
    createInitialBattleState(
      effectiveAllyUnits,
      context.enemyUnits,
      allyWarshipId,
      allyWarshipLevel,
      customHeroes,
      allyPetId,
      allyPetLevel
    )
  );
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [activeEvent, setActiveEvent] = useState<BattleActionEvent | null>(null);
  const [cutInBanner, setCutInBanner] = useState<BattleActionEvent | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showBossComic, setShowBossComic] = useState<boolean>(() =>
    Boolean(context.bossDialogue)
  );

  useEffect(() => {
    if (!showBossComic) return;
    const t = window.setTimeout(() => setShowBossComic(false), 2600);
    return () => window.clearTimeout(t);
  }, [showBossComic]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CanvasParticle[]>([]);
  const resultSoundPlayedRef = useRef(false);

  const palette = THEME_PALETTES[context.theme] ?? THEME_PALETTES.EAST_BLUE;
  const activeShip = WARSHIP_MAP[allyWarshipId] ?? WARSHIP_MAP.going_merry;
  const activePet = allyPetId ? PET_MAP[allyPetId] : null;
  const allyAura = evaluateTeamAura(
    [0, 1, 2, 3, 4, 5].map((s) => effectiveAllyUnits.find((u) => u.slotIndex === s)?.heroId ?? null),
    customHeroes
  );

  // Canvas 2.5D VFX Renderer
  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const next: CanvasParticle[] = [];

      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === 'DOT') p.vy += 0.05;
        if (p.kind === 'RING') p.radius += 4.5;
        p.alpha -= p.decay;

        if (p.alpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.shadowBlur = 14;
          ctx.shadowColor = p.color;

          if (p.kind === 'BEAM' && p.x2 !== undefined && p.y2 !== undefined) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.radius;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x2, p.y2);
            ctx.stroke();
          } else if (p.kind === 'SLASH') {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 3.8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, -0.8, 1.2);
            ctx.stroke();
          } else if (p.kind === 'RING') {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
          next.push(p);
        }
      }

      particlesRef.current = next;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const triggerVfxOnCanvas = (ev: BattleActionEvent, unitsSnapshot: BattleUnit[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const vfxMeta = VFX_PRESET_META[ev.vfx as VfxPreset] ?? VFX_PRESET_META.HAKI_SLASH;
    const actorUnit = unitsSnapshot.find((u) => u.uid === ev.actorUid);
    const actorCoords = actorUnit
      ? getUnitPos(actorUnit.side, actorUnit.slotIndex)
      : { xPct: 7, yPct: 58 };

    const ax = (actorCoords.xPct / 100) * canvas.width;
    const ay = (actorCoords.yPct / 100) * canvas.height - 26;

    const targets = unitsSnapshot.filter((u) => ev.targetUids.includes(u.uid));
    const impactPoints =
      targets.length > 0
        ? targets.map((t) => {
            const pos = getUnitPos(t.side, t.slotIndex);
            return {
              x: (pos.xPct / 100) * canvas.width,
              y: (pos.yPct / 100) * canvas.height - 26,
            };
          })
        : [{ x: canvas.width * 0.5, y: canvas.height * 0.55 }];

    if (ev.vfx === 'MOTHER_FLAME') {
      for (const pt of impactPoints) {
        particlesRef.current.push({
          x: pt.x,
          y: 0,
          x2: pt.x,
          y2: pt.y + 18,
          vx: 0,
          vy: 0,
          radius: ev.isUltimate ? 16 : 8,
          color: '#e11d48',
          alpha: 0.96,
          decay: 0.04,
          kind: 'BEAM',
        });
      }
    } else if (ev.vfx === 'JOYBOY_KNOT' || ev.vfx === 'ABYSS_PENTAGRAM') {
      const cx = ev.vfx === 'ABYSS_PENTAGRAM' ? canvas.width * 0.7 : ax;
      const cy = ev.vfx === 'ABYSS_PENTAGRAM' ? canvas.height * 0.56 : ay;
      for (let r = 0; r < 3; r++) {
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          radius: 18 + r * 24,
          color: r % 2 === 0 ? vfxMeta.primaryColor : vfxMeta.secondaryColor,
          alpha: 0.95,
          decay: 0.035,
          kind: 'RING',
        });
      }
    } else if (!ev.isMelee && !ev.isHeal) {
      for (const pt of impactPoints) {
        particlesRef.current.push({
          x: ev.vfx === 'METEOR_RAIN' ? pt.x - 55 : ax,
          y: ev.vfx === 'METEOR_RAIN' ? 8 : ay,
          x2: pt.x,
          y2: pt.y,
          vx: 0,
          vy: 0,
          radius: ev.isUltimate ? 7 : 4,
          color: vfxMeta.primaryColor,
          alpha: 0.95,
          decay: 0.055,
          kind: 'BEAM',
        });
      }
    }

    for (const pt of impactPoints) {
      if (
        ev.vfx === 'HAKI_SLASH' ||
        ev.vfx === 'CONQUEROR_BLAST' ||
        ev.vfx === 'JOYBOY_KNOT' ||
        ev.vfx === 'ABYSS_PENTAGRAM'
      ) {
        particlesRef.current.push({
          x: pt.x,
          y: pt.y,
          vx: 0,
          vy: 0,
          radius: ev.isUltimate ? 34 : 20,
          color: vfxMeta.primaryColor,
          alpha: 1,
          decay: 0.048,
          kind: 'SLASH',
        });
      }

      const burstCount = ev.isUltimate ? 28 : 12;
      for (let i = 0; i < burstCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const sp = 1.4 + Math.random() * (ev.isUltimate ? 5.6 : 2.8);
        particlesRef.current.push({
          x: pt.x + (Math.random() - 0.5) * 20,
          y: pt.y + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * sp,
          vy: Math.sin(angle) * sp - (ev.isHeal ? 1.2 : 0),
          radius: (ev.isUltimate ? 2.6 : 1.8) + Math.random() * 2.6,
          color: i % 2 === 0 ? vfxMeta.primaryColor : vfxMeta.secondaryColor,
          alpha: 1,
          decay: ev.isUltimate ? 0.024 : 0.038,
          kind: 'DOT',
        });
      }
    }
  };

  useEffect(() => {
    if (battleState.finished) {
      if (!resultSoundPlayedRef.current) {
        resultSoundPlayedRef.current = true;
        if (battleState.winner === 'ALLY') soundEngine.playVictory();
        else soundEngine.playDefeat();
      }
      return;
    }

    const baseDelay = cutInBanner ? 1150 : 950;
    const stepDelay = Math.max(200, Math.round(baseDelay / speed));

    const timer = window.setTimeout(() => {
      const { nextState, event } = stepBattleAction(battleState, customHeroes);
      setBattleState(nextState);

      if (event) {
        setActiveEvent(event);
        setPopups(event.popups);

        if (event.isWarship || event.isPet) {
          setCutInBanner(event);
          soundEngine.playWarshipFire();
          setShakeScreen(true);
          triggerVfxOnCanvas(event, nextState.units);
          window.setTimeout(
            () => setCutInBanner(null),
            Math.max(420, Math.round(850 / speed))
          );
        } else if (event.isUltimate) {
          setCutInBanner(event);
          soundEngine.playUltimate(event.actorFaction);
          setShakeScreen(true);
          triggerVfxOnCanvas(event, nextState.units);
          window.setTimeout(
            () => setCutInBanner(null),
            Math.max(450, Math.round(900 / speed))
          );
        } else if (event.isHeal) {
          soundEngine.playHeal();
          triggerVfxOnCanvas(event, nextState.units);
        } else if (event.hasCrit) {
          soundEngine.playCritHit();
          setShakeScreen(true);
          triggerVfxOnCanvas(event, nextState.units);
        } else {
          soundEngine.playNormalHit();
          triggerVfxOnCanvas(event, nextState.units);
        }

        window.setTimeout(() => {
          setShakeScreen(false);
          setActiveEvent(null);
        }, Math.max(170, Math.round(450 / speed)));
      }
    }, stepDelay);

    return () => window.clearTimeout(timer);
  }, [battleState, speed, customHeroes, cutInBanner]);

  const handleSkip = () => {
    soundEngine.playClick();
    setCutInBanner(null);
    setActiveEvent(null);
    setPopups([]);
    setBattleState((cur) => skipBattleToEnd(cur, customHeroes));
  };

  const render25DUnit = (unit: BattleUnit) => {
    const isDead = unit.hp <= 0;
    const basePos = getUnitPos(unit.side, unit.slotIndex);
    const isActing = activeEvent?.actorUid === unit.uid;
    const isHit = Boolean(
      activeEvent && !activeEvent.isHeal && activeEvent.targetUids.includes(unit.uid)
    );
    const isStealthed = unit.statuses.some((s) => s.type === 'STEALTH' && s.turns > 0);
    const hasSuperShield =
      unit.petGuardianShield ||
      unit.statuses.some((s) => s.type === 'SUPER_SHIELD' && s.turns > 0);

    let dashOffsetX = 0;
    let dashOffsetY = 0;
    if (isActing && activeEvent?.isMelee && activeEvent.targetUids.length > 0) {
      const firstTarget = battleState.units.find((u) => u.uid === activeEvent.targetUids[0]);
      if (firstTarget) {
        const tPos = getUnitPos(firstTarget.side, firstTarget.slotIndex);
        const stopOffset = unit.side === 'ALLY' ? -8 : 8;
        dashOffsetX = (tPos.xPct + stopOffset - basePos.xPct) * 6.2;
        dashOffsetY = (tPos.yPct - basePos.yPct) * 2.5;
      }
    }

    const recoilX = isHit ? (unit.side === 'ALLY' ? -10 : 10) : 0;

    const hpPct = Math.max(0, Math.min(100, Math.round((unit.hp / unit.maxHp) * 100)));
    const ragePct = Math.max(0, Math.min(100, unit.rage));
    const unitPopups = popups.filter((p) => p.targetUid === unit.uid);
    const zDepth = isActing ? 45 : Math.round(basePos.yPct);

    return (
      <div
        key={unit.uid}
        style={{
          left: `${basePos.xPct}%`,
          top: `${basePos.yPct}%`,
          zIndex: zDepth,
          transform: `translate(-50%, -88%) translate(${dashOffsetX + recoilX}px, ${dashOffsetY}px)`,
        }}
        className={`absolute flex flex-col items-center transition-transform duration-200 select-none ${
          isDead
            ? 'opacity-0 pointer-events-none scale-75 transition-opacity duration-300'
            : isStealthed
              ? 'opacity-55'
              : ''
        }`}
      >
        {/* Floating Damage / Crit / True-Damage Popups */}
        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-0.5 w-36">
          {unitPopups.map((pop) => (
            <span
              key={pop.id}
              className={`animate-float-up text-[10px] font-black tracking-tight px-1.5 py-0.5 rounded shadow-md whitespace-nowrap ${
                pop.kind === 'CRIT'
                  ? 'bg-red-600 text-amber-200 text-[11px] border border-amber-300'
                  : pop.kind === 'TRUE_DMG'
                    ? 'bg-slate-100 text-slate-950 border border-amber-400'
                    : pop.kind === 'HEAL'
                      ? 'bg-emerald-600 text-white'
                      : pop.kind === 'COUNTER'
                        ? 'bg-amber-400 text-slate-950 text-[9px]'
                        : pop.kind === 'SHIELD'
                          ? 'bg-sky-600 text-white text-[9px]'
                          : 'bg-slate-900/90 text-white'
              }`}
            >
              {pop.text}
            </span>
          ))}
        </div>

        {/* Compact Overhead HUD */}
        <div className="mb-0.5 flex flex-col items-center pointer-events-none">
          {unit.statuses.length > 0 && (
            <div className="flex items-center gap-0.5 mb-0.5">
              {unit.statuses.slice(0, 3).map((st, idx) => (
                <span
                  key={`${st.type}_${idx}`}
                  className={`px-1 py-[0.5px] rounded text-[7px] font-black leading-none shadow ${STATUS_EFFECT_META[st.type].colorClass}`}
                >
                  {STATUS_EFFECT_META[st.type].short}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1">
            <FactionIcon faction={unit.faction} size={12} />
            <div className="w-12">
              <div className="w-full h-1.5 bg-black/80 rounded-full overflow-hidden border border-black/60 relative">
                <div
                  style={{ width: `${hpPct}%` }}
                  className={`h-full transition-all duration-200 ${
                    unit.side === 'ALLY' ? 'bg-emerald-400' : 'bg-red-500'
                  }`}
                />
                {unit.shield > 0 && (
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((unit.shield / unit.maxHp) * 100))}%`,
                    }}
                    className="absolute inset-y-0 left-0 bg-cyan-300/85"
                  />
                )}
              </div>
              <div className="mt-[1px] w-full h-1 bg-black/80 rounded-full overflow-hidden">
                <div
                  style={{ width: `${ragePct}%` }}
                  className={`h-full transition-all duration-200 ${
                    ragePct >= 100 ? 'bg-yellow-300 animate-pulse' : 'bg-amber-500'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2D Full-Body Transparent Character Sprite (Landscape scaled so 4 vertical backliners fit cleanly!) */}
        <div
          className={`relative ${!isActing ? 'animate-breathe' : 'scale-110'} ${
            isHit ? 'brightness-[2.6] contrast-125' : ''
          } transition-all duration-150`}
        >
          {hasSuperShield && (
            <div className="pointer-events-none absolute -inset-1 rounded-full border border-cyan-300/75 bg-cyan-400/10 animate-pulse" />
          )}
          <PirateSprite2D
            heroId={unit.heroId}
            skinId={unit.skinId}
            facingLeft={unit.side === 'ENEMY'}
            width={unit.isBoss ? 64 : 52}
            height={unit.isBoss ? 82 : 66}
          />
        </div>

        <div
          className={`${
            unit.isBoss ? 'w-13 h-2.5' : 'w-10 h-2'
          } -mt-1.5 rounded-full bg-black/55 blur-[1.5px] pointer-events-none`}
        />
      </div>
    );
  };

  const cutInSkin = cutInBanner?.actorSkinId ? SKIN_MAP[cutInBanner.actorSkinId] : undefined;

  const allyStats = battleState.units.filter((u) => u.side === 'ALLY');
  const enemyStats = battleState.units.filter((u) => u.side === 'ENEMY');
  const maxStatVal = Math.max(
    1,
    ...battleState.units.map((u) =>
      Math.max(u.statsRecord.damageDealt, u.statsRecord.healingDone)
    )
  );
  const mvpUnit = [...allyStats].sort(
    (a, b) =>
      b.statsRecord.damageDealt +
      b.statsRecord.healingDone -
      (a.statsRecord.damageDealt + a.statsRecord.healingDone)
  )[0];

  return (
    <div
      className={`fixed inset-0 z-50 w-[100dvw] h-[100dvh] flex flex-col overflow-hidden bg-ocean-950 ${
        shakeScreen ? 'animate-screen-shake' : ''
      }`}
    >
      {/* SLIM LANDSCAPE TOP BATTLE HUD */}
      <div className="relative pt-safe px-safe pb-1.5 bg-ocean-900/95 border-b border-amber-500/30 flex items-center justify-between gap-2 z-30 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-black text-amber-300 uppercase truncate">
            {context.title}
          </span>
          {allyAura.active && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-[9px] font-black text-amber-300 flex items-center gap-1 shrink-0">
              <Sparkles className="w-2.5 h-2.5" />
              <span>{allyAura.name}</span>
            </span>
          )}
        </div>

        {/* Top-Center: Lượt X/15 */}
        <div className="px-3 py-0.5 rounded-full htht-wood-frame text-[11px] font-black text-amber-200 shrink-0">
          Lượt <span className="text-yellow-300">{Math.min(battleState.round, MAX_BATTLE_ROUNDS)}</span>/{MAX_BATTLE_ROUNDS}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {context.mode === 'BALANCED_PVP' && (
            <span className="px-2 py-0.5 rounded-full bg-fuchsia-950 border border-amber-300 text-[9px] font-black text-amber-200">
              CÂN BẰNG E5 • Lv.350
            </span>
          )}
          {context.mode === 'WORLD_BOSS' && (
            <span className="px-2 py-0.5 rounded-lg bg-red-950 border border-amber-400/60 text-[10px] font-black text-amber-300">
              Tổng ST: {battleState.totalAllyDamageDealt.toLocaleString('vi-VN')}
            </span>
          )}

          <button
            id="btn-battle-speed"
            onClick={() => {
              soundEngine.playClick();
              setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1));
            }}
            className="px-2.5 py-1 rounded-lg bg-ocean-800 border border-amber-400/50 text-amber-300 text-xs font-black active:scale-95 transition"
          >
            x{speed}
          </button>
          {!battleState.finished && (
            <button
              id="btn-battle-skip"
              onClick={handleSkip}
              className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 active:scale-95 transition shadow"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Bỏ Qua</span>
            </button>
          )}
        </div>
      </div>

      {/* WIDESCREEN 16:9 2.5D PERSPECTIVE BATTLEFIELD STAGE */}
      <div className="relative flex-1 min-h-0 overflow-hidden select-none">
        <svg
          viewBox="0 0 844 340"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="stageSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.skyTop} />
              <stop offset="100%" stopColor={palette.skyBottom} />
            </linearGradient>
            <linearGradient id="stageFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.floorTop} />
              <stop offset="100%" stopColor={palette.floorBottom} />
            </linearGradient>
          </defs>

          {/* Panoramic 16:9 Sky */}
          <rect x="0" y="0" width="844" height="96" fill="url(#stageSky)" />

          {context.theme === 'WANO' && (
            <>
              <circle cx="680" cy="38" r="24" fill="#ef4444" opacity="0.72" />
              <path d="M362 96 Q422 36 482 96 Z" fill="#1f0909" />
              <path d="M376 76 Q336 30 350 18 Q366 52 392 70 Z" fill="#2b0b0b" />
              <path d="M468 76 Q508 30 494 18 Q478 52 452 70 Z" fill="#2b0b0b" />
            </>
          )}
          {context.theme === 'MARINEFORD' && (
            <path
              d="M270 96 L270 62 L350 62 L350 40 L422 20 L494 40 L494 62 L574 62 L574 96 Z"
              fill="#1e293b"
              stroke="#94a3b8"
              strokeWidth="1"
            />
          )}
          {context.theme === 'EGGHEAD' && (
            <>
              <ellipse cx="422" cy="68" rx="115" ry="28" fill="#083344" stroke="#22d3ee" strokeWidth="1.5" />
              <line x1="0" y1="80" x2="844" y2="80" stroke="#22d3ee" strokeOpacity="0.35" />
            </>
          )}
          {(context.theme === 'EAST_BLUE' || context.theme === 'SKYPIEA' || context.theme === 'ALABASTA') && (
            <>
              <circle cx="690" cy="40" r="20" fill="#fde68a" opacity="0.8" />
              <rect x="419" y="10" width="6" height="86" fill="#451a03" opacity="0.65" />
              <line x1="80" y1="88" x2="764" y2="88" stroke="#92400e" strokeWidth="3.5" />
            </>
          )}

          {/* Horizon Glow */}
          <line
            x1="0"
            y1="96"
            x2="844"
            y2="96"
            stroke={palette.horizonColor}
            strokeWidth="2.2"
            strokeOpacity="0.65"
          />

          {/* 2.5D Trapezoid Perspective Deck Floor */}
          <polygon points="-60,340 904,340 804,96 40,96" fill="url(#stageFloor)" />

          {/* Perspective Depth Planks */}
          {[132, 176, 226, 282].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="844"
              y2={y}
              stroke={palette.gridLine}
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          ))}
          {[-40, 110, 260, 422, 584, 734, 884].map((bottomX, idx) => (
            <line
              key={idx}
              x1={100 + idx * 107}
              y1="96"
              x2={bottomX}
              y2="340"
              stroke={palette.gridLine}
              strokeOpacity="0.24"
              strokeWidth="1.2"
            />
          ))}

          {/* Center Clash Line separating Left & Right Factions */}
          <line
            x1="422"
            y1="100"
            x2="422"
            y2="336"
            stroke={palette.horizonColor}
            strokeOpacity="0.28"
            strokeDasharray="6 6"
          />
        </svg>

        {/* Active Pet Companion 2.5D Sprite on Ally Rear Guard (Left Edge) */}
        {activePet && (
          <div
            style={{ left: '6.5%', top: '62%', zIndex: 25 }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
          >
            <span className="px-1.5 py-[1px] rounded bg-red-950/90 border border-amber-400/60 text-[7px] font-black text-amber-300 mb-0.5 whitespace-nowrap">
              PET Lv.{allyPetLevel}
            </span>
            <div className="animate-breathe">
              <PetAvatarSvg petId={activePet.id} size={46} frameless />
            </div>
            <div className="w-9 h-2 -mt-1 rounded-full bg-black/55 blur-[1px]" />
          </div>
        )}

        {/* ALL 12 2.5D TRANSPARENT CHARACTER SPRITES ON FLOOR */}
        <div className="absolute inset-0 isolate z-10">
          {battleState.units.map((unit) => render25DUnit(unit))}
        </div>

        {/* HTML5 CANVAS VFX OVERLAY */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
        />

        {/* MANGA / COMIC SPEECH BUBBLE DIALOGUE WHEN ENCOUNTERING STAGE BOSS */}
        {showBossComic && context.bossDialogue && !battleState.finished && (
          <div
            onClick={() => setShowBossComic(false)}
            className="absolute inset-x-6 top-2.5 z-35 flex items-center justify-between gap-4 cursor-pointer"
          >
            {/* Ally Reply Comic Bubble (Left) */}
            <div className="max-w-[330px] rounded-2xl bg-white text-slate-950 border-[2.5px] border-slate-950 px-3 py-1.5 shadow-[4px_4px_0_#0f172a] flex items-center gap-2">
              <PirateAvatar
                heroId={effectiveAllyUnits[0]?.heroId || 'luffy_snakeman'}
                size={38}
              />
              <div className="text-[10px] font-black leading-snug">
                &ldquo;{context.bossDialogue.allyReply}&rdquo;
              </div>
            </div>

            {/* Boss Threat Comic Bubble (Right) */}
            <div className="max-w-[360px] rounded-2xl bg-amber-100 text-red-950 border-[2.5px] border-red-950 px-3 py-1.5 shadow-[4px_4px_0_#450a0a] flex items-center gap-2">
              <div className="text-[10px] font-black leading-snug text-right">
                <div className="text-[9px] uppercase text-red-700">
                  [BOSS] {context.bossDialogue.bossName}
                </div>
                &ldquo;{context.bossDialogue.bossLine}&rdquo;
              </div>
              <PirateAvatar heroId={context.bossDialogue.bossHeroId} size={40} />
            </div>
          </div>
        )}

        {/* 0.5s DARKENED ULTIMATE / SKIN / PET / WARSHIP CUT-IN BANNER */}
        {cutInBanner && (
          <div className="pointer-events-none absolute inset-0 z-40 bg-black/65 flex items-center justify-center px-6 transition-opacity">
            <div
              style={{
                borderColor:
                  cutInBanner.isWarship || cutInBanner.isPet
                    ? '#fbbf24'
                    : FACTION_META[cutInBanner.actorFaction].color,
              }}
              className={`w-full max-w-xl rounded-2xl border-y-2 bg-gradient-to-r ${
                cutInSkin
                  ? cutInSkin.cutInGradient
                  : 'from-black/95 via-ocean-900/95 to-black/95'
              } p-3 shadow-2xl flex items-center gap-3.5 animate-cut-in`}
            >
              {cutInBanner.isWarship ? (
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-300 flex items-center justify-center text-amber-300 shrink-0">
                  <Anchor className="w-9 h-9" />
                </div>
              ) : cutInBanner.isPet && cutInBanner.petId ? (
                <PetAvatarSvg petId={cutInBanner.petId} size={64} />
              ) : (
                <PirateAvatar
                  heroId={cutInBanner.actorHeroId}
                  skinId={cutInBanner.actorSkinId}
                  size={66}
                  cutInMode={true}
                  showFrame={true}
                />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 truncate">
                    {cutInBanner.isWarship
                      ? 'THUYỀN CHIẾN KHAI HỎA 100%!'
                      : cutInBanner.isPet
                        ? 'THẦN THÚ HỘ ĐỘI KHAI TRẬN!'
                        : cutInSkin
                          ? `SKIN TUYỆT KỸ • ${cutInSkin.name.toUpperCase()}`
                          : `TUYỆT KỸ HỆ ${FACTION_META[cutInBanner.actorFaction].short.toUpperCase()}!`}
                  </span>
                </div>
                <div className="text-base font-black text-white leading-tight truncate mt-0.5 drop-shadow">
                  {cutInBanner.skillName}
                </div>
                <div className="text-xs font-bold text-amber-200 truncate">
                  {cutInBanner.actorName}
                </div>
                {cutInBanner.cutInSubtitle && (
                  <div className="text-[10px] font-extrabold text-cyan-200 truncate mt-0.5">
                    ✦ {cutInBanner.cutInSubtitle}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SLIM SINGLE-ROW BOTTOM WARSHIP + PET + COMBAT LOG DECK */}
      <div className="pb-safe px-safe pt-1 bg-ocean-900/95 border-t border-amber-500/30 z-30 flex items-center gap-2.5 shrink-0">
        <div className="px-2 py-0.5 rounded-lg bg-wood-800 border border-amber-400/40 flex items-center gap-1 shrink-0">
          <Anchor className="w-3 h-3 text-amber-400" />
          <span className="text-[10px] font-black text-amber-200">
            {activeShip.name} Lv.{allyWarshipLevel}
          </span>
        </div>

        <div className="w-28 h-2 bg-ocean-950 rounded-full overflow-hidden border border-slate-700 shrink-0">
          <div
            style={{ width: `${battleState.allyWarshipEnergy}%` }}
            className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-red-500 transition-all duration-300"
          />
        </div>
        <span className="text-[10px] font-black text-amber-300 shrink-0">
          {battleState.allyWarshipEnergy}%
        </span>

        {activePet && (
          <div className="px-2 py-0.5 rounded-lg bg-red-950/85 border border-red-400/50 flex items-center gap-1 shrink-0">
            <Flame className="w-3 h-3 text-amber-300" />
            <span className="text-[10px] font-black text-amber-200">
              {activePet.name.split(' ')[0]} {activePet.name.split(' ')[1] ?? ''}
            </span>
          </div>
        )}

        <div className="flex-1 min-w-0 text-[11px] text-amber-100 font-semibold truncate border-l border-slate-700 pl-2.5">
          {battleState.logs[0] ?? 'Đang giao chiến...'}
        </div>
      </div>

      {/* WIDESCREEN POST-BATTLE RESULT OVERLAY (2-COLUMN HORIZONTAL CARD) */}
      {battleState.finished && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 px-safe">
          <div className="w-full max-w-2xl rounded-2xl border-2 border-amber-400/75 wood-panel p-4 shadow-2xl grid grid-cols-12 gap-4 items-center">
            <div className="col-span-5 flex flex-col items-center text-center border-r border-amber-500/25 pr-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 mb-1.5 ${
                  battleState.winner === 'ALLY' || context.mode === 'WORLD_BOSS'
                    ? 'bg-amber-500/25 border-amber-300 text-amber-300'
                    : 'bg-slate-800 border-slate-500 text-slate-300'
                }`}
              >
                {battleState.winner === 'ALLY' || context.mode === 'WORLD_BOSS' ? (
                  <Trophy className="w-7 h-7" />
                ) : (
                  <Shield className="w-7 h-7" />
                )}
              </div>

              <h2 className="text-base font-black uppercase text-amber-300 leading-tight">
                {context.mode === 'WORLD_BOSS'
                  ? 'TỔNG KẾT SĂN BOSS'
                  : battleState.winner === 'ALLY'
                    ? 'CHIẾN THẮNG ĐẠI HẢI TRÌNH!'
                    : 'THẤT BẠI KHIÊU CHIẾN'}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">{context.subtitle}</p>

              {mvpUnit && (
                <div className="mt-2.5 w-full rounded-xl bg-ocean-900/80 border border-slate-700 p-2 flex items-center gap-2 text-left">
                  <PirateAvatar heroId={mvpUnit.heroId} skinId={mvpUnit.skinId} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] font-black text-amber-400">MVP TRẬN ĐẤU</div>
                    <div className="text-[11px] font-bold text-white truncate">{mvpUnit.name}</div>
                    <div className="text-[9px] text-red-300 font-bold">
                      ST: {mvpUnit.statsRecord.damageDealt.toLocaleString('vi-VN')}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="col-span-7 space-y-3">
              {context.mode === 'WORLD_BOSS' && (
                <div className="rounded-xl bg-red-950/70 border border-amber-400/50 p-2.5 text-center">
                  <div className="text-[10px] text-amber-200 font-bold">
                    Tổng Sát Thương Gây Lên Tứ Hoàng
                  </div>
                  <div className="text-lg font-black text-amber-300">
                    {battleState.totalAllyDamageDealt.toLocaleString('vi-VN')}
                  </div>
                </div>
              )}

              {(battleState.winner === 'ALLY' || context.mode === 'WORLD_BOSS') && (
                <div className="rounded-xl bg-ocean-950/85 border border-amber-500/30 p-2.5">
                  <div className="text-[10px] font-bold text-amber-300 uppercase mb-1.5">
                    Chiến Lợi Phẩm Thu Được
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    {context.rewardsOnWin.beli && (
                      <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40">
                        +{context.rewardsOnWin.beli.toLocaleString('vi-VN')} Beli
                      </span>
                    )}
                    {context.rewardsOnWin.diamonds && (
                      <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-400/40">
                        +{context.rewardsOnWin.diamonds.toLocaleString('vi-VN')} KC
                      </span>
                    )}
                    {context.rewardsOnWin.heroExp && (
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40">
                        +{context.rewardsOnWin.heroExp.toLocaleString('vi-VN')} Đá EXP
                      </span>
                    )}
                    {context.rewardsOnWin.breakStones && (
                      <span className="px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500/40">
                        +{context.rewardsOnWin.breakStones} Đá ĐP
                      </span>
                    )}
                    {context.rewardsOnWin.soulRefineStones && (
                      <span className="px-2 py-0.5 rounded bg-fuchsia-950 text-fuchsia-200 border border-fuchsia-400/50">
                        +{context.rewardsOnWin.soulRefineStones} Đá Luyện Hồn
                      </span>
                    )}
                    {context.rewardsOnWin.l3Chests && (
                      <span className="px-2 py-0.5 rounded bg-red-600 text-amber-200 border border-amber-300">
                        +{context.rewardsOnWin.l3Chests} Rương L3
                      </span>
                    )}
                    {context.rewardsOnWin.beerMugs && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-300">
                        +{context.rewardsOnWin.beerMugs} Thùng Bia
                      </span>
                    )}
                    {context.rewardsOnWin.universalShards && (
                      <span className="px-2 py-0.5 rounded bg-amber-900/50 text-amber-200">
                        +{context.rewardsOnWin.universalShards} Mảnh VN
                      </span>
                    )}
                    {context.rewardsOnWin.arenaCoins && (
                      <span className="px-2 py-0.5 rounded bg-amber-800/50 text-amber-200">
                        +{context.rewardsOnWin.arenaCoins} Xu ĐT
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  id="btn-battle-stats"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowStatsModal(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-ocean-800 border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Thống Kê 6v6</span>
                </button>
                <button
                  id="btn-battle-confirm"
                  onClick={() => {
                    soundEngine.playClick();
                    onFinish(
                      battleState.winner === 'ALLY' || context.mode === 'WORLD_BOSS',
                      battleState.totalAllyDamageDealt
                    );
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 text-xs font-black active:scale-95 transition shadow-lg"
                >
                  Xác Nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WIDESCREEN 2-COLUMN DAMAGE & HEALING STATISTICS MODAL */}
      {showStatsModal && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col p-3 pt-safe pb-safe px-safe">
          <div className="flex items-center justify-between pb-2 border-b border-amber-500/30 shrink-0">
            <h3 className="text-xs font-black text-amber-300 uppercase">
              Thống Kê Sát Thương & Hồi Máu 6v6
            </h3>
            <button
              onClick={() => setShowStatsModal(false)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll py-2 grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-black text-emerald-400 mb-1.5">Phe Hải Tặc Của Bạn</div>
              <div className="space-y-1.5">
                {allyStats.map((u) => (
                  <div
                    key={u.uid}
                    className="rounded-xl bg-ocean-900/90 border border-slate-700/60 p-2 flex items-center gap-2"
                  >
                    <PirateAvatar heroId={u.heroId} skinId={u.skinId} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-white truncate">{u.name}</span>
                        {mvpUnit?.uid === u.uid && (
                          <span className="px-1.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black">
                            MVP
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex justify-between text-[10px] text-red-300">
                        <span>ST: {u.statsRecord.damageDealt.toLocaleString('vi-VN')}</span>
                        <span className="text-emerald-300">
                          Hồi: {u.statsRecord.healingDone.toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                        <div
                          style={{
                            width: `${Math.round((u.statsRecord.damageDealt / maxStatVal) * 100)}%`,
                          }}
                          className="h-full bg-red-500"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-black text-red-400 mb-1.5">Phe Đối Thủ</div>
              <div className="space-y-1.5">
                {enemyStats.map((u) => (
                  <div
                    key={u.uid}
                    className="rounded-xl bg-ocean-900/60 border border-slate-800 p-2 flex items-center gap-2"
                  >
                    <PirateAvatar heroId={u.heroId} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-bold text-slate-200 truncate">{u.name}</div>
                      <div className="flex justify-between text-[10px] text-red-300 mt-0.5">
                        <span>ST: {u.statsRecord.damageDealt.toLocaleString('vi-VN')}</span>
                        <span className="text-emerald-300">
                          Hồi: {u.statsRecord.healingDone.toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                        <div
                          style={{
                            width: `${Math.round((u.statsRecord.damageDealt / maxStatVal) * 100)}%`,
                          }}
                          className="h-full bg-orange-500"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
