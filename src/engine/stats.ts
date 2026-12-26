import { computeDevilFruitBonuses } from '../data/devilFruits';
import { FACTION_META, getHeroMap } from '../data/heroes';
import { SKIN_MAP } from '../data/skins';
import { E_TALENT_TREE } from './skillBuilder';
import type {
  AuraInfo,
  BaseStats,
  ComputedHeroStats,
  EquipSlot,
  EquipmentItem,
  FactionType,
  HakiStoneData,
  HakiType,
  HeroClass,
  HeroTemplate,
  OwnedDevilFruit,
  OwnedHero,
  Rarity,
} from '../types/game';

export const ASCENSION_LEVEL_CAPS = [20, 40, 60, 80, 100, 160, 250] as const;

export function getMaxLevelForAscension(ascension: number): number {
  return ASCENSION_LEVEL_CAPS[Math.min(Math.max(ascension, 0), ASCENSION_LEVEL_CAPS.length - 1)];
}

export function getLevelUpCost(currentLevel: number): { beli: number; exp: number } {
  const beli = Math.floor(420 + currentLevel * 175 + Math.pow(currentLevel, 1.52) * 26);
  const exp = Math.floor(280 + currentLevel * 145 + Math.pow(currentLevel, 1.48) * 22);
  return { beli, exp };
}

export function getAscensionCost(nextAscension: number): { beli: number; stones: number } {
  const table: Record<number, { beli: number; stones: number }> = {
    1: { beli: 10000, stones: 50 },
    2: { beli: 25000, stones: 120 },
    3: { beli: 60000, stones: 280 },
    4: { beli: 130000, stones: 550 },
    5: { beli: 280000, stones: 1000 },
    6: { beli: 550000, stones: 1800 },
  };
  return table[nextAscension] ?? { beli: 999999, stones: 3000 };
}

/**
 * Format Star Label:
 * 1..5 -> "1★".."5★"
 * 6..10 -> "6★".."10★" (Crimson Stars)
 * 11..15 -> "E1".."E5" (Siêu Việt Bá Vương)
 */
export function formatStarLabel(stars: number): string {
  if (stars > 10) return `E${stars - 10}`;
  return `${stars}★`;
}

/**
 * Shards required to evolve from currentStars -> currentStars + 1 (up to E5 = 15)
 */
export function getStarUpCost(currentStars: number): { shards: number; beli: number; breakStones: number } {
  const shardTable: Record<number, number> = {
    1: 20,
    2: 30,
    3: 45,
    4: 60,
    5: 80,
    6: 100,
    7: 130,
    8: 160,
    9: 200,
    10: 250, // 10★ -> E1
    11: 300, // E1 -> E2
    12: 360, // E2 -> E3
    13: 430, // E3 -> E4
    14: 520, // E4 -> E5
  };
  const shards = shardTable[currentStars] ?? 600;
  const beli = currentStars * 22000;
  const breakStones = currentStars >= 10 ? (currentStars - 9) * 120 : 0;
  return { shards, beli, breakStones };
}

export function getTreasureUpgradeCost(currentTreasureStars: number): {
  beli: number;
  treasureStones: number;
} {
  return {
    beli: 15000 + currentTreasureStars * 18000,
    treasureStones: 20 + currentTreasureStars * 15,
  };
}

/**
 * Hệ Thống Luyện Hồn (Cấp 0 -> Cấp 5):
 * Tăng trực tiếp hệ số % sát thương kỹ năng (+10%/cấp) và mở hiệu ứng ẩn ở Cấp 3 & Cấp 5.
 */
export function getSoulRefineCost(currentSoulLevel: number): {
  beli: number;
  soulRefineStones: number;
} {
  const table: Record<number, { beli: number; soulRefineStones: number }> = {
    0: { beli: 30000, soulRefineStones: 25 },
    1: { beli: 60000, soulRefineStones: 50 },
    2: { beli: 100000, soulRefineStones: 80 },
    3: { beli: 150000, soulRefineStones: 120 },
    4: { beli: 220000, soulRefineStones: 180 },
  };
  return table[currentSoulLevel] ?? { beli: 300000, soulRefineStones: 250 };
}

export const HAKI_TYPE_META: Record<HakiType, { name: string; colorClass: string }> = {
  VU_TRANG: { name: 'Haki Vũ Trang', colorClass: 'text-orange-300 border-orange-400/50 bg-orange-950/60' },
  QUAN_SAT: { name: 'Haki Quan Sát', colorClass: 'text-sky-300 border-sky-400/50 bg-sky-950/60' },
  BA_VUONG: { name: 'Haki Bá Vương', colorClass: 'text-red-300 border-red-400/60 bg-red-950/70' },
};

export function rollRefinedHakiStone(): HakiStoneData {
  const types: HakiType[] = ['VU_TRANG', 'QUAN_SAT', 'BA_VUONG'];
  const type = types[Math.floor(Math.random() * types.length)];
  const rRoll = Math.random() * 100;
  const rarity: Rarity =
    rRoll < 2.5
      ? 'SP'
      : rRoll < 10
        ? 'UR'
        : rRoll < 30
          ? 'SSS'
          : rRoll < 50
            ? 'SS+'
            : rRoll < 75
              ? 'SS'
              : 'S';
  const multMap: Record<Rarity, number> = {
    S: 1,
    SS: 1.35,
    'SS+': 1.55,
    SSS: 1.85,
    UR: 2.4,
    SP: 2.95,
  };
  const mult = multMap[rarity];

  const extras: HakiStoneData['extraStat'][] = ['CRIT', 'SPD', 'DMG_RED', 'CC_IMMUNE'];
  const extraStat = extras[Math.floor(Math.random() * extras.length)];
  const extraVal = Math.round((extraStat === 'SPD' ? 8 : 7) * mult);

  return {
    unlocked: true,
    type,
    rarity,
    atkPct: Math.round(6 * mult + Math.random() * 4),
    hpPct: Math.round(7 * mult + Math.random() * 5),
    extraStat,
    extraVal,
  };
}

export const EQUIP_SLOT_META: Record<EquipSlot, { label: string; short: string }> = {
  WEAPON: { label: 'Vũ Khí Hải Tặc', short: 'Vũ Khí' },
  CLOAK: { label: 'Áo Choàng Chiến', short: 'Áo' },
  RING: { label: 'Nhẫn Hải Lâu Thạch', short: 'Nhẫn' },
  BOOTS: { label: 'Giày Đạp Sóng', short: 'Giày' },
};

export function getEquipmentStats(item: EquipmentItem): Partial<BaseStats> {
  const rarityMult: Record<Rarity, number> = {
    S: 1.0,
    SS: 1.65,
    'SS+': 2.1,
    SSS: 2.65,
    UR: 4.1,
    SP: 5.4,
  };
  const mult = rarityMult[item.rarity] * (1 + item.enhanceLevel * 0.16);

  switch (item.slot) {
    case 'WEAPON':
      return {
        atk: Math.round(85 * mult),
        crit: Math.round(2 * rarityMult[item.rarity] + Math.floor(item.enhanceLevel / 4)),
      };
    case 'CLOAK':
      return {
        hp: Math.round(580 * mult),
        def: Math.round(40 * mult),
      };
    case 'RING':
      return {
        atk: Math.round(52 * mult),
        hp: Math.round(360 * mult),
        crit: Math.round(3 * rarityMult[item.rarity] + Math.floor(item.enhanceLevel / 4)),
      };
    case 'BOOTS':
      return {
        hp: Math.round(300 * mult),
        def: Math.round(25 * mult),
        spd: Math.round(5 * rarityMult[item.rarity] + Math.floor(item.enhanceLevel * 0.9)),
      };
  }
}

export function getEquipEnhanceCost(currentEnhance: number, rarity: Rarity): number {
  const rarityFactor: Record<Rarity, number> = {
    S: 1,
    SS: 1.5,
    'SS+': 1.9,
    SSS: 2.3,
    UR: 3.3,
    SP: 4.2,
  };
  return Math.round(
    (1600 + currentEnhance * 2300 + currentEnhance * currentEnhance * 420) * rarityFactor[rarity]
  );
}

export function computeHeroStats(
  owned: OwnedHero,
  allEquipment: EquipmentItem[],
  customHeroes: HeroTemplate[] = [],
  aura?: AuraInfo,
  guildTech?: Record<HeroClass, { hpLv: number; atkLv: number; spdLv: number }>,
  devilFruits: OwnedDevilFruit[] = []
): ComputedHeroStats {
  const heroMap = getHeroMap(customHeroes);
  const tpl = heroMap[owned.heroId];
  if (!tpl) {
    return {
      hp: 1500,
      atk: 200,
      def: 80,
      spd: 100,
      crit: 10,
      power: 800,
      dmgRedPct: 0,
      ccImmunePct: 0,
      startRage: 0,
      lifestealPct: 0,
      counterChancePct: 0,
      regenHpPct: 0,
      dodgeChargesPerRound: 0,
      reviveSelfOncePct: 0,
      stealAtkOnDeathPct: 0,
      protectLowestAlly: false,
      turnStartSleepChancePct: 0,
    };
  }

  // Growth multipliers across Level, Ascension, Stars (1..10) & E1..E5 (11..15)
  const levelGrowth = 1 + (owned.level - 1) * 0.085;
  const ascensionMult = 1 + owned.ascension * 0.14;
  const eTier = Math.max(0, owned.stars - 10); // 0..5
  const starMult =
    1 +
    (owned.stars - 1) * 0.17 +
    (owned.stars >= 6 ? (owned.stars - 5) * 0.08 : 0) +
    eTier * 0.18;

  const totalGrowth = levelGrowth * ascensionMult * starMult;

  let hp = tpl.baseStats.hp * totalGrowth;
  let atk = tpl.baseStats.atk * totalGrowth;
  let def = tpl.baseStats.def * (1 + (owned.level - 1) * 0.065) * ascensionMult * starMult;
  let spd = tpl.baseStats.spd + (owned.stars - 1) * 2 + owned.ascension * 2;
  let crit = tpl.baseStats.crit + Math.floor((owned.stars - 1) * 1.1);

  let hpPct = 0;
  let atkPct = 0;
  let defPct = 0;
  let dmgRedPct = 0;
  let ccImmunePct = 0;
  let startRage = 0;
  let lifestealPct = 0;
  let counterChancePct = 0;
  let regenHpPct = 0;
  let dodgeChargesPerRound = 0;
  let reviveSelfOncePct = 0;
  let stealAtkOnDeathPct = 0;
  let protectLowestAlly = false;
  let turnStartSleepChancePct = 0;

  // Modular Passive Skills (indices 2 and 3)
  for (const sk of tpl.skills) {
    if (sk.category === 'PASSIVE' && sk.passiveStats) {
      const reqAsc = sk.unlockAscension ?? 0;
      if (owned.ascension >= reqAsc) {
        hpPct += sk.passiveStats.hpPct ?? 0;
        atkPct += sk.passiveStats.atkPct ?? 0;
        defPct += sk.passiveStats.defPct ?? 0;
        spd += sk.passiveStats.spd ?? 0;
        crit += sk.passiveStats.crit ?? 0;
        dmgRedPct += sk.passiveStats.dmgRedPct ?? 0;
        ccImmunePct += sk.passiveStats.ccImmunePct ?? 0;
        startRage += sk.passiveStats.startRage ?? 0;
        lifestealPct += sk.passiveStats.lifestealPct ?? 0;
        counterChancePct += sk.passiveStats.counterChancePct ?? 0;
        regenHpPct += sk.passiveStats.regenHpPct ?? 0;
        dodgeChargesPerRound += sk.passiveStats.dodgeChargesPerRound ?? 0;
        reviveSelfOncePct = Math.max(reviveSelfOncePct, sk.passiveStats.reviveSelfOncePct ?? 0);
        stealAtkOnDeathPct += sk.passiveStats.stealAtkOnDeathPct ?? 0;
        if (sk.passiveStats.protectLowestAlly) protectLowestAlly = true;
      }
    }
  }

  // Chosen E1..E5 Talents
  for (let tier = 1; tier <= eTier; tier++) {
    const tKey = tier as 1 | 2 | 3 | 4 | 5;
    const choiceIdx = (owned.eTalents?.[tier] ?? 0) as 0 | 1 | 2;
    const talent = E_TALENT_TREE[tKey]?.[choiceIdx];
    if (talent) {
      hpPct += talent.bonus.hpPct ?? 0;
      atkPct += talent.bonus.atkPct ?? 0;
      defPct += talent.bonus.defPct ?? 0;
      spd += talent.bonus.spd ?? 0;
      crit += talent.bonus.crit ?? 0;
      dmgRedPct += talent.bonus.dmgRedPct ?? 0;
      ccImmunePct += talent.bonus.ccImmunePct ?? 0;
      startRage += talent.bonus.startRage ?? 0;
      lifestealPct += talent.bonus.lifestealPct ?? 0;
      counterChancePct += talent.bonus.counterChancePct ?? 0;
      regenHpPct += talent.bonus.regenHpPct ?? 0;
    }
  }

  // Treasure Slot (Bảo Vật 0..10★)
  if (owned.treasureStars > 0) {
    hpPct += owned.treasureStars * 3.5;
    atkPct += owned.treasureStars * 3.5;
    crit += Math.floor(owned.treasureStars * 1.2);
    if (owned.treasureStars >= 5) startRage += 20;
  }

  // Haki Stone Slot (Đá Haki)
  if (owned.haki?.unlocked) {
    atkPct += owned.haki.atkPct;
    hpPct += owned.haki.hpPct;
    if (owned.haki.extraStat === 'CRIT') crit += owned.haki.extraVal;
    if (owned.haki.extraStat === 'SPD') spd += owned.haki.extraVal;
    if (owned.haki.extraStat === 'DMG_RED') dmgRedPct += owned.haki.extraVal;
    if (owned.haki.extraStat === 'CC_IMMUNE') ccImmunePct += owned.haki.extraVal;
  }

  // Soul Refine (Luyện Hồn Cấp 1 -> Cấp 5)
  const soulLv = owned.soulRefineLevel ?? 0;
  if (soulLv > 0) {
    atkPct += soulLv * 6;
    hpPct += soulLv * 5;
    crit += soulLv * 2;
  }

  // Equipped Skin Bonuses
  const activeSkin = owned.equippedSkinId ? SKIN_MAP[owned.equippedSkinId] : undefined;
  if (activeSkin) {
    hpPct += activeSkin.bonusHpPct;
    atkPct += activeSkin.bonusAtkPct;
    spd += activeSkin.bonusSpd;
  }

  // Equipped Devil Fruit (+1 -> +20, e.g. Trái Ngủ Con Mắt)
  const equippedFruit = devilFruits.find((f) => f.equippedHeroId === owned.heroId);
  if (equippedFruit) {
    const fb = computeDevilFruitBonuses(equippedFruit);
    hpPct += fb.hpPct;
    atkPct += fb.atkPct;
    spd += fb.spd;
    turnStartSleepChancePct += fb.sleepChancePct;
  }

  // Pirate Crew Class Tech Tree (Băng Hải Tặc)
  if (guildTech && guildTech[tpl.heroClass]) {
    const gt = guildTech[tpl.heroClass];
    hpPct += gt.hpLv * 2;
    atkPct += gt.atkLv * 2;
    spd += gt.spdLv * 2;
  }

  // Team Faction Aura
  if (aura && aura.active) {
    hpPct += aura.hpBonusPct;
    atkPct += aura.atkBonusPct;
    dmgRedPct += aura.dmgRedPct;
    ccImmunePct += aura.ccImmunePct;
    crit += aura.critBonus;
    spd += aura.spdBonus;
  }

  hp = hp * (1 + hpPct / 100);
  atk = atk * (1 + atkPct / 100);
  def = def * (1 + defPct / 100);

  // Equipped 4 Gear items
  const equipped = allEquipment.filter((e) => e.equippedHeroId === owned.heroId);
  for (const item of equipped) {
    const g = getEquipmentStats(item);
    hp += g.hp ?? 0;
    atk += g.atk ?? 0;
    def += g.def ?? 0;
    spd += g.spd ?? 0;
    crit += g.crit ?? 0;
  }

  const finalHp = Math.round(hp);
  const finalAtk = Math.round(atk);
  const finalDef = Math.round(def);
  const finalSpd = Math.round(spd);
  const finalCrit = Math.min(95, Math.round(crit));
  const finalDmgRed = Math.min(72, Math.round(dmgRedPct));
  const finalCcImmune = Math.min(90, Math.round(ccImmunePct));

  const power = Math.round(
    finalHp * 0.24 +
      finalAtk * 3.5 +
      finalDef * 2.2 +
      finalSpd * 9 +
      finalCrit * 20 +
      finalDmgRed * 35 +
      finalCcImmune * 25 +
      owned.stars * 360 +
      owned.treasureStars * 250 +
      soulLv * 650 +
      (equippedFruit ? equippedFruit.level * 300 : 0) +
      (activeSkin ? 850 : 0)
  );

  return {
    hp: finalHp,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    crit: finalCrit,
    power,
    dmgRedPct: finalDmgRed,
    ccImmunePct: finalCcImmune,
    startRage: Math.min(100, startRage),
    lifestealPct,
    counterChancePct,
    regenHpPct,
    dodgeChargesPerRound,
    reviveSelfOncePct,
    stealAtkOnDeathPct,
    protectLowestAlly,
    turnStartSleepChancePct,
  };
}

/**
 * 6-Faction Team Aura Evaluation (Chuẩn Huyền Thoại Hải Tặc)
 */
export function evaluateTeamAura(
  heroIds: (string | null | undefined)[],
  customHeroes: HeroTemplate[] = []
): AuraInfo {
  const heroMap = getHeroMap(customHeroes);
  const valid = heroIds
    .filter((id): id is string => Boolean(id))
    .map((id) => heroMap[id])
    .filter(Boolean);

  if (valid.length < 3) {
    return {
      id: 'none',
      name: 'Chưa Kích Hoạt Aura',
      description: 'Xếp đủ 6 hệ, 6 cùng hệ, 3+3, 2+2+2 hoặc từ 3 tướng cùng hệ để nhận Buff Đội Hình.',
      hpBonusPct: 0,
      atkBonusPct: 0,
      dmgRedPct: 0,
      ccImmunePct: 0,
      critBonus: 0,
      spdBonus: 0,
      active: false,
    };
  }

  const counts: Record<FactionType, number> = {
    NHANH_NHEN: 0,
    BEN_BI: 0,
    CHINH_XAC: 0,
    SINH_KHI: 0,
    THONG_MINH: 0,
    MINH_MAN: 0,
  };

  for (const h of valid) {
    counts[h.faction] += 1;
  }

  const vipCount = counts.THONG_MINH + counts.MINH_MAN;
  const vipExtra = vipCount * 2;
  const nonZero = Object.values(counts).filter((c) => c > 0);
  const sorted = [...nonZero].sort((a, b) => b - a);

  if (nonZero.length === 6) {
    return {
      id: 'six_factions',
      name: 'Lục Hải Bá Vương (Đủ 6 Hệ)',
      description: `Hội tụ đủ 6 Hệ: +20% HP, +20% ATK, +12% Giảm ST, +15% Miễn Khống Chế.`,
      hpBonusPct: 20 + vipExtra,
      atkBonusPct: 20 + vipExtra,
      dmgRedPct: 12,
      ccImmunePct: 15,
      critBonus: 10,
      spdBonus: 8,
      active: true,
    };
  }

  if (sorted[0] >= 6) {
    return {
      id: 'mono_6',
      name: 'Độc Bá Đại Hải Trình (6 Cùng Hệ)',
      description: '6 tướng cùng Hệ: +26% HP, +26% ATK, +14% Giảm ST, +15% Miễn Khống Chế.',
      hpBonusPct: 26 + vipExtra,
      atkBonusPct: 26 + vipExtra,
      dmgRedPct: 14,
      ccImmunePct: 15,
      critBonus: 8,
      spdBonus: 8,
      active: true,
    };
  }

  if (sorted[0] === 3 && sorted[1] === 3) {
    return {
      id: 'dual_3_3',
      name: 'Song Hệ Liên Minh (3 + 3)',
      description: '2 cặp 3 tướng cùng Hệ: +18% HP, +18% ATK, +10% Giảm ST, +10% Miễn Khống.',
      hpBonusPct: 18 + vipExtra,
      atkBonusPct: 18 + vipExtra,
      dmgRedPct: 10,
      ccImmunePct: 10,
      critBonus: 6,
      spdBonus: 6,
      active: true,
    };
  }

  if (sorted.length === 3 && sorted[0] === 2 && sorted[1] === 2 && sorted[2] === 2) {
    return {
      id: 'tri_2_2_2',
      name: 'Tam Thế Lực Cân Bằng (2 + 2 + 2)',
      description: '3 cặp 2 tướng cùng Hệ: +16% HP, +16% ATK, +8% Giảm ST, +12% Miễn Khống.',
      hpBonusPct: 16 + vipExtra,
      atkBonusPct: 16 + vipExtra,
      dmgRedPct: 8,
      ccImmunePct: 12,
      critBonus: 8,
      spdBonus: 6,
      active: true,
    };
  }

  if (sorted[0] >= 4) {
    return {
      id: 'quad_4',
      name: `Hạm Đội Tinh Nhuệ (${sorted[0]} Cùng Hệ)`,
      description: `${sorted[0]} tướng cùng Hệ (+Hệ VIP): +15% HP, +15% ATK, +8% Giảm ST.`,
      hpBonusPct: 15 + vipExtra,
      atkBonusPct: 15 + vipExtra,
      dmgRedPct: 8,
      ccImmunePct: vipCount * 4,
      critBonus: 5,
      spdBonus: 4,
      active: true,
    };
  }

  if (sorted[0] === 3 || vipCount >= 2) {
    return {
      id: 'tri_or_vip',
      name: vipCount >= 2 ? 'Hào Quang Thông Minh - Minh Mẫn' : 'Tam Hải Đồng Minh (3 Cùng Hệ)',
      description: `+${11 + vipExtra}% HP, +${11 + vipExtra}% ATK, +${vipCount * 5}% Miễn Khống.`,
      hpBonusPct: 11 + vipExtra,
      atkBonusPct: 11 + vipExtra,
      dmgRedPct: 5,
      ccImmunePct: vipCount * 5,
      critBonus: 4,
      spdBonus: 0,
      active: true,
    };
  }

  return {
    id: 'none',
    name: 'Chưa Kích Hoạt Aura',
    description: `Xếp 6 cùng hệ, đủ 6 hệ, 3+3, 2+2+2 hoặc kết hợp ${FACTION_META.THONG_MINH.short}/${FACTION_META.MINH_MAN.short}.`,
    hpBonusPct: 0,
    atkBonusPct: 0,
    dmgRedPct: 0,
    ccImmunePct: 0,
    critBonus: 0,
    spdBonus: 0,
    active: false,
  };
}

export function computeTeamPower(
  formation: (string | null)[],
  ownedHeroes: Record<string, OwnedHero>,
  equipment: EquipmentItem[],
  customHeroes: HeroTemplate[] = [],
  guildTech?: Record<HeroClass, { hpLv: number; atkLv: number; spdLv: number }>,
  devilFruits: OwnedDevilFruit[] = []
): number {
  const aura = evaluateTeamAura(formation, customHeroes);
  let sum = 0;
  for (const id of formation) {
    if (id && ownedHeroes[id]) {
      sum += computeHeroStats(
        ownedHeroes[id],
        equipment,
        customHeroes,
        aura,
        guildTech,
        devilFruits
      ).power;
    }
  }
  return sum;
}
