import { buildModularSkill } from '../engine/skillBuilder';
import type {
  HeroTemplate,
  ModularBasicAttackModifier,
  ModularSkillConfig,
  PassiveStatModifier,
  PrimaryEffectType,
  SkillTargetModule,
  StatusAttachment,
  VfxPreset,
} from '../types/game';
import rawSkillsSource from './skills-source.json';

export interface CanonicalActiveSkillSource {
  name: string;
  target: SkillTargetModule;
  primaryEffect: PrimaryEffectType;
  powerPct: number;
  lifestealPct?: number;
  splashPct?: number;
  pursuitChancePct?: number;
  shieldMaxHpPct?: number;
  ignoreDefPct?: number;
  pierceImmortal?: boolean;
  breakShield?: boolean;
  dispelEnemyBuffs?: boolean;
  drainRageAmount?: number;
  neverMiss?: boolean;
  statuses?: StatusAttachment[];
  vfx?: VfxPreset;
  cutInSubtitle?: string;
  description?: string;
  voidUpgradeDesc?: string;
}

export interface CanonicalPassiveSkillSource {
  name: string;
  unlockAscension?: number;
  passiveStats?: PassiveStatModifier;
  basicAttack?: ModularBasicAttackModifier;
  voidUpgradeDesc?: string;
  description?: string;
}

export interface CanonicalHeroSkillEntry {
  heroId: string;
  heroName: string;
  rarity: string;
  initialStars: number;
  source: 'APK gốc' | 'APK Mod' | 'Web chuẩn' | 'Tái tạo dự phòng';
  sourceDetail: string;
  active: CanonicalActiveSkillSource;
  passives: CanonicalPassiveSkillSource[];
}

export const SKILLS_SOURCE_ENTRIES = rawSkillsSource as unknown as CanonicalHeroSkillEntry[];

export const SKILLS_SOURCE_MAP: Record<string, CanonicalHeroSkillEntry> = Object.fromEntries(
  SKILLS_SOURCE_ENTRIES.map((entry) => [entry.heroId, entry])
);

/**
 * Applies canonical skills (1 Active/Rage + up to 3 Passives according to star tier,
 * plus Luyện Hồn V1-V4 voidUpgradeDesc and basicAttack modifiers) from skills-source.json.
 */
export function applyCanonicalSkillsToHero(hero: HeroTemplate): HeroTemplate {
  const entry = SKILLS_SOURCE_MAP[hero.id];
  if (!entry) return hero;

  const activeCfg = entry.active;
  const ultSkill = buildModularSkill({
    id: `${hero.id}_ult`,
    name: activeCfg.name,
    category: 'ULTIMATE',
    target: activeCfg.target,
    primaryEffect: activeCfg.primaryEffect,
    powerPct: activeCfg.powerPct,
    lifestealPct: activeCfg.lifestealPct,
    splashPct: activeCfg.splashPct,
    pursuitChancePct: activeCfg.pursuitChancePct,
    shieldMaxHpPct: activeCfg.shieldMaxHpPct,
    ignoreDefPct: activeCfg.ignoreDefPct,
    pierceImmortal: activeCfg.pierceImmortal,
    breakShield: activeCfg.breakShield,
    dispelEnemyBuffs: activeCfg.dispelEnemyBuffs,
    drainRageAmount: activeCfg.drainRageAmount,
    neverMiss: activeCfg.neverMiss,
    statuses: activeCfg.statuses ?? [],
    vfx: activeCfg.vfx ?? 'CONQUEROR_BLAST',
    cutInSubtitle: activeCfg.cutInSubtitle ?? hero.epithet,
    description: activeCfg.description,
    voidUpgradeDesc: activeCfg.voidUpgradeDesc,
  });

  const passiveSkills: ModularSkillConfig[] = (entry.passives ?? []).map((p, idx) =>
    buildModularSkill({
      id: `${hero.id}_p${idx + 1}`,
      name: p.name,
      category: 'PASSIVE',
      unlockAscension: p.unlockAscension ?? idx + 1,
      passiveStats: p.passiveStats,
      basicAttack: p.basicAttack,
      description: p.description,
      voidUpgradeDesc: p.voidUpgradeDesc,
    })
  );

  return {
    ...hero,
    skills: [ultSkill, ...passiveSkills],
  };
}
