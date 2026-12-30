import { CLASS_META, doesFactionCounter, getHeroMap } from '../data/heroes';
import { PET_MAP } from '../data/pets';
import { WARSHIP_MAP } from '../data/ships';
import { SKIN_MAP } from '../data/skins';
import {
  collectHeroPassiveMechanics,
  getHeroBasicAttackSkill,
  getHeroUltimateSkill,
  resolveEffectiveSoulRefineLevel,
  STATUS_EFFECT_META,
} from './skillBuilder';
import { computeHeroStats, evaluateTeamAura } from './stats';
import type {
  BattleActionEvent,
  BattleUnit,
  EquipmentItem,
  FloatingPopup,
  HeroClass,
  HeroTemplate,
  ModularSkillConfig,
  OwnedDevilFruit,
  OwnedHero,
  PetId,
  SkillTargetModule,
  StatusEffectType,
  WarshipId,
} from '../types/game';

export const MAX_BATTLE_ROUNDS = 15;

export interface LiveBattleState {
  round: number;
  units: BattleUnit[];
  turnQueue: string[];
  allyWarshipId: WarshipId;
  allyWarshipLevel: number;
  allyWarshipEnergy: number; // 0..100
  allyPetId: PetId | null;
  allyPetLevel: number;
  petOpeningDone: boolean;
  petPursuitTriggeredUids: string[];
  garpKobyShieldTriggeredUids: string[];
  finished: boolean;
  winner: 'ALLY' | 'ENEMY' | null;
  logs: string[];
  actionCounter: number;
  totalAllyDamageDealt: number;
}

export function buildAllyBattleUnits(
  formation: (string | null)[],
  ownedHeroes: Record<string, OwnedHero>,
  equipment: EquipmentItem[],
  customHeroes: HeroTemplate[] = [],
  guildTech?: Record<HeroClass, { hpLv: number; atkLv: number; spdLv: number }>,
  devilFruits: OwnedDevilFruit[] = []
): BattleUnit[] {
  const heroMap = getHeroMap(customHeroes);
  const aura = evaluateTeamAura(formation, customHeroes);
  const units: BattleUnit[] = [];

  formation.forEach((heroId, slotIndex) => {
    if (!heroId) return;
    const owned = ownedHeroes[heroId];
    const tpl = heroMap[heroId];
    if (!owned || !tpl) return;

    const computed = computeHeroStats(
      owned,
      equipment,
      customHeroes,
      aura,
      guildTech,
      devilFruits
    );
    const openingShield = computed.openingShieldMaxHpPct
      ? Math.round((computed.hp * computed.openingShieldMaxHpPct) / 100)
      : 0;

    units.push({
      uid: `ally_${slotIndex}_${heroId}`,
      side: 'ALLY',
      slotIndex,
      heroId,
      name: tpl.name,
      epithet: tpl.epithet,
      rarity: tpl.rarity,
      faction: tpl.faction,
      heroClass: tpl.heroClass,
      level: owned.level,
      stars: owned.stars,
      soulRefineLevel: resolveEffectiveSoulRefineLevel(
        owned.soulRefineLevel ?? 0,
        owned.voidImprint?.coreVLevel ?? 0
      ),
      skinId: owned.equippedSkinId ?? null,
      eTalents: owned.eTalents ?? {},
      maxHp: computed.hp,
      hp: computed.hp,
      atk: computed.atk,
      def: computed.def,
      spd: computed.spd,
      crit: computed.crit,
      dmgRedPct: computed.dmgRedPct,
      ccImmunePct: computed.ccImmunePct,
      rage: Math.min(100, computed.startRage),
      shield: openingShield,
      lifestealPct: computed.lifestealPct,
      counterChancePct: computed.counterChancePct,
      regenHpPct: computed.regenHpPct,
      dodgeChargesLeft: computed.dodgeChargesPerRound,
      dodgeChargesPerRound: computed.dodgeChargesPerRound,
      reviveSelfOncePct: computed.reviveSelfOncePct,
      selfRevivedUsed: false,
      stealAtkOnDeathPct: computed.stealAtkOnDeathPct,
      protectLowestAlly: computed.protectLowestAlly,
      turnStartSleepChancePct: computed.turnStartSleepChancePct,
      petGuardianShield: false,
      undyingTriggered: false,
      ultDmgBonusPct: computed.ultDmgBonusPct ?? 0,
      executeLowHpBonusPct: computed.executeLowHpBonusPct ?? 0,
      killRageGain: computed.killRageGain ?? 0,
      extraIgnoreDefPct: computed.extraIgnoreDefPct ?? 0,
      openingShieldMaxHpPct: computed.openingShieldMaxHpPct ?? 0,
      healPowerBonusPct: computed.healPowerBonusPct ?? 0,
      statuses: [],
      statsRecord: {
        damageDealt: 0,
        healingDone: 0,
        damageTaken: 0,
        kills: 0,
      },
    });
  });

  return units;
}

export function createInitialBattleState(
  allyUnits: BattleUnit[],
  enemyUnits: BattleUnit[],
  allyWarshipId: WarshipId = 'going_merry',
  allyWarshipLevel = 1,
  customHeroes: HeroTemplate[] = [],
  allyPetId: PetId | null = null,
  allyPetLevel = 1
): LiveBattleState {
  const clonedAllies: BattleUnit[] = JSON.parse(JSON.stringify(allyUnits));
  const clonedEnemies: BattleUnit[] = JSON.parse(JSON.stringify(enemyUnits));

  // Passive Pet Guardian Buffs applied at battle start
  if (allyPetId === 'u_linh_ma' && clonedAllies.length > 0) {
    const topAtkAlly = [...clonedAllies].sort((a, b) => b.atk - a.atk)[0];
    if (topAtkAlly) topAtkAlly.petGuardianShield = true;
  } else if (allyPetId === 'laboon_chien_giap') {
    for (const a of clonedAllies) {
      a.dmgRedPct = Math.min(72, a.dmgRedPct + 10);
    }
  } else if (allyPetId === 'hoa_dieu_south_bird') {
    for (const a of clonedAllies) {
      a.spd += 14;
      a.crit = Math.min(95, a.crit + 10);
    }
  }

  const enemyIds = [0, 1, 2, 3, 4, 5].map(
    (s) => clonedEnemies.find((e) => e.slotIndex === s)?.heroId ?? null
  );
  const enemyAura = evaluateTeamAura(enemyIds, customHeroes);
  if (enemyAura.active) {
    for (const e of clonedEnemies) {
      e.maxHp = Math.round(e.maxHp * (1 + enemyAura.hpBonusPct / 100));
      e.hp = e.maxHp;
      e.atk = Math.round(e.atk * (1 + enemyAura.atkBonusPct / 100));
      e.dmgRedPct = Math.min(70, e.dmgRedPct + enemyAura.dmgRedPct);
      e.ccImmunePct = Math.min(85, e.ccImmunePct + enemyAura.ccImmunePct);
      e.spd += enemyAura.spdBonus;
      e.crit = Math.min(95, e.crit + enemyAura.critBonus);
    }
  }

  const allUnits = [...clonedAllies, ...clonedEnemies];
  const initHeroMap = getHeroMap(customHeroes);
  for (const u of allUnits) {
    if (u.hp <= 0) continue;
    const mech = collectHeroPassiveMechanics(initHeroMap[u.heroId]);
    const sameSide = allUnits.filter((x) => x.side === u.side && x.hp > 0);
    const oppSide = allUnits.filter((x) => x.side !== u.side && x.hp > 0);

    if (mech.openingTeamShieldPct && mech.openingTeamShieldPct > 0) {
      const sh = Math.round((u.maxHp * mech.openingTeamShieldPct) / 100);
      for (const mate of sameSide) {
        mate.shield += sh;
      }
    }
    if (mech.openingEnemySpdDown && mech.openingEnemySpdDown > 0) {
      const spdDrop = Math.min(45, mech.openingEnemySpdDown);
      for (const foe of oppSide) {
        foe.spd = Math.max(40, foe.spd - spdDrop);
        addOrRefreshStatus(foe, 'DEF_DOWN', 2, 18);
      }
    }
    if (mech.openingEnemyVulnerable && oppSide.length > 0) {
      const topFoe = [...oppSide].sort((a, b) => b.atk - a.atk)[0];
      if (topFoe) addOrRefreshStatus(topFoe, 'VULNERABLE', 2, 35);
    }
    if (mech.soulLinkAllies && mech.soulLinkAllies > 0) {
      u.soulLinked = true;
      const mates = [...sameSide]
        .filter((x) => x.uid !== u.uid)
        .sort((a, b) => b.atk - a.atk)
        .slice(0, mech.soulLinkAllies);
      for (const m of mates) m.soulLinked = true;
    }
  }

  const turnQueue = computeRoundTurnOrder(allUnits);
  const noAllies = allUnits.filter((u) => u.side === 'ALLY' && u.hp > 0).length === 0;

  return {
    round: 1,
    units: allUnits,
    turnQueue,
    allyWarshipId,
    allyWarshipLevel: Math.max(1, allyWarshipLevel),
    allyWarshipEnergy: 25,
    allyPetId,
    allyPetLevel: Math.max(1, allyPetLevel),
    petOpeningDone: !allyPetId,
    petPursuitTriggeredUids: [],
    garpKobyShieldTriggeredUids: [],
    finished: noAllies,
    winner: noAllies ? 'ENEMY' : null,
    logs: ['Đại hải chiến 6v6 khai màn!'],
    actionCounter: 0,
    totalAllyDamageDealt: 0,
  };
}

function hasStatus(u: BattleUnit, type: StatusEffectType): boolean {
  return u.statuses.some((s) => s.type === type && s.turns > 0);
}

function addOrRefreshStatus(
  u: BattleUnit,
  type: StatusEffectType,
  turns: number,
  value: number,
  unpurgable?: boolean
): void {
  const existing = u.statuses.find((s) => s.type === type);
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    existing.value = Math.max(existing.value, value);
    if (unpurgable) existing.unpurgable = true;
  } else {
    u.statuses.push({ type, turns, value, unpurgable });
  }
}

function getEffectiveSpd(u: BattleUnit): number {
  const spdBuff = u.statuses.find((s) => s.type === 'SPD_UP' && s.turns > 0);
  return u.spd + (spdBuff ? spdBuff.value : 0);
}

function computeRoundTurnOrder(units: BattleUnit[]): string[] {
  return units
    .filter((u) => u.hp > 0)
    .sort((a, b) => {
      const sa = getEffectiveSpd(a);
      const sb = getEffectiveSpd(b);
      if (sb !== sa) return sb - sa;
      if (a.side !== b.side) return a.side === 'ALLY' ? -1 : 1;
      return a.slotIndex - b.slotIndex;
    })
    .map((u) => u.uid);
}

function selectModularTargets(
  actor: BattleUnit,
  allUnits: BattleUnit[],
  targetModule: SkillTargetModule,
  ignoreStealth = false
): BattleUnit[] {
  const rawLivingEnemies = allUnits.filter((u) => u.side !== actor.side && u.hp > 0);
  const nonStealthed = rawLivingEnemies.filter((u) => !hasStatus(u, 'STEALTH'));
  const livingEnemies =
    ignoreStealth || nonStealthed.length === 0 ? rawLivingEnemies : nonStealthed;
  const livingAllies = allUnits.filter((u) => u.side === actor.side && u.hp > 0);

  switch (targetModule) {
    case 'SELF':
      return [actor];
    case 'ALL_ALLIES':
      return livingAllies;
    case 'LOWEST_HP_ALLY':
      if (livingAllies.length === 0) return [];
      return [[...livingAllies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]];
    case 'DEAD_ALLY': {
      const deadAllies = allUnits.filter(
        (u) => u.side === actor.side && u.hp <= 0 && !hasStatus(u, 'NO_REVIVE')
      );
      return deadAllies.length > 0 ? [deadAllies[0]] : livingAllies.slice(0, 1);
    }
    case 'ALL_ENEMIES':
      return rawLivingEnemies;
    case 'FRONT_ROW': {
      const front = livingEnemies.filter((u) => u.slotIndex < 2);
      return front.length > 0 ? front : livingEnemies;
    }
    case 'BACK_ROW': {
      const back = livingEnemies.filter((u) => u.slotIndex >= 2);
      return back.length > 0 ? back : livingEnemies;
    }
    case 'LOWEST_HP_ENEMY':
      if (livingEnemies.length === 0) return [];
      return [[...livingEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]];
    case 'HIGHEST_ATK_ENEMY':
      if (livingEnemies.length === 0) return [];
      return [[...livingEnemies].sort((a, b) => b.atk - a.atk)[0]];
    case 'SINGLE_FRONT':
    default: {
      if (livingEnemies.length === 0) return [];
      const front = livingEnemies.filter((u) => u.slotIndex < 2);
      const pool = front.length > 0 ? front : livingEnemies;
      return [pool[Math.floor(Math.random() * pool.length)]];
    }
  }
}

function triggerDeathObservers(
  deadUnit: BattleUnit,
  state: LiveBattleState,
  mkPopup: (uid: string, txt: string, kind: FloatingPopup['kind']) => void,
  heroMap?: Record<string, HeroTemplate>
): void {
  const deadMech = heroMap ? collectHeroPassiveMechanics(heroMap[deadUnit.heroId]) : {};
  // On-Death Explosion (Magellan Hồn Nộ / Caesar Shinokuni / Ace Tàn Hỏa)
  if (deadMech.onDeathExplosionStatus) {
    const stType = deadMech.onDeathExplosionStatus;
    for (const foe of state.units) {
      if (foe.side !== deadUnit.side && foe.hp > 0) {
        addOrRefreshStatus(foe, stType, 2, 28);
        mkPopup(foe.uid, `HỒN NỘ ${STATUS_EFFECT_META[stType].short}!`, 'STATUS');
      }
    }
  }

  for (const u of state.units) {
    if (u.hp <= 0 || u.uid === deadUnit.uid) continue;
    // Imu-sama passive: Steal ATK whenever any unit dies
    if (u.stealAtkOnDeathPct > 0) {
      const stolen = Math.max(15, Math.round((deadUnit.atk * u.stealAtkOnDeathPct) / 100));
      u.atk += stolen;
      mkPopup(u.uid, `HÚT +${stolen} ATK!`, 'STATUS');
    }
    if (u.side === deadUnit.side && heroMap) {
      const uMech = collectHeroPassiveMechanics(heroMap[u.heroId]);
      if (uMech.onAllyDeathAtkAndRage && uMech.onAllyDeathAtkAndRage > 0) {
        addOrRefreshStatus(u, 'ATK_UP', 3, uMech.onAllyDeathAtkAndRage);
        u.rage = Math.min(100, u.rage + 35);
        mkPopup(u.uid, `BÁO THÙ +${uMech.onAllyDeathAtkAndRage}% CÔNG!`, 'STATUS');
      }
      if (
        uMech.reviveAllyOncePct &&
        uMech.reviveAllyOncePct > 0 &&
        !u.allyReviveUsed &&
        deadUnit.hp <= 0 &&
        !hasStatus(deadUnit, 'NO_REVIVE')
      ) {
        u.allyReviveUsed = true;
        deadUnit.hp = Math.max(1, Math.round((deadUnit.maxHp * uMech.reviveAllyOncePct) / 100));
        deadUnit.rage = 50;
        deadUnit.statuses = [];
        mkPopup(deadUnit.uid, `TÁI SINH (${uMech.reviveAllyOncePct}% HP)!`, 'HEAL');
      }
    }
  }
}

function applyDamageToUnit(
  target: BattleUnit,
  rawDmg: number,
  actor: BattleUnit | null,
  state: LiveBattleState,
  mkPopup: (uid: string, txt: string, kind: FloatingPopup['kind']) => void,
  opts?: { pierceImmortal?: boolean; ignoreDmgRed?: boolean; isSharedLink?: boolean },
  heroMap?: Record<string, HeroTemplate>
): number {
  if (target.hp <= 0) return 0;

  if (!opts?.pierceImmortal && hasStatus(target, 'INVINCIBLE')) {
    mkPopup(target.uid, 'BẤT HOẠI!', 'SHIELD');
    return 0;
  }

  // Vulnerable (+35% damage taken from Gunko / Buggy Bounty mark)
  const vulnMult = hasStatus(target, 'VULNERABLE') ? 1.35 : 1;
  const effDmgRed = opts?.ignoreDmgRed ? 0 : target.dmgRedPct;
  let dmg = Math.max(12, Math.round(rawDmg * vulnMult * (1 - effDmgRed / 100)));

  // Soul Link Damage Sharing (S-Snake / Law / Vegapunk): diverts 30% of direct hit across healthy linked allies
  if (target.soulLinked && actor && !opts?.isSharedLink && dmg > 45) {
    const linkedMates = state.units.filter(
      (u) =>
        u.side === target.side &&
        u.uid !== target.uid &&
        u.hp > 0 &&
        u.soulLinked &&
        u.hp / u.maxHp > 0.35
    );
    if (linkedMates.length > 0) {
      const sharedTotal = Math.round(dmg * 0.3);
      dmg -= sharedTotal;
      const eachShare = Math.max(8, Math.round(sharedTotal / linkedMates.length));
      for (const mate of linkedMates) {
        mate.hp = Math.max(1, mate.hp - eachShare);
        mkPopup(mate.uid, `LIÊN KẾT -${eachShare.toLocaleString('vi-VN')}`, 'SHIELD');
      }
    }
  }

  let remaining = dmg;

  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
  }

  const tMech = heroMap ? collectHeroPassiveMechanics(heroMap[target.heroId]) : {};

  if (target.hp - remaining <= 0) {
    const hasE5Undying =
      target.stars >= 15 && (target.eTalents?.[5] ?? 0) === 0 && !target.undyingTriggered;
    const passiveUndyingRounds = !target.undyingTriggered
      ? (tMech.cheatDeathUndyingRounds ?? 0)
      : 0;

    // 1. Pet Guardian Shield (miễn 1 đòn chí tử cho chủ lực ATK cao nhất)
    if (target.petGuardianShield) {
      target.petGuardianShield = false;
      target.hp = Math.max(1, Math.round(target.maxHp * 0.25));
      target.shield += Math.round(target.maxHp * 0.2);
      mkPopup(target.uid, 'THÚ CƯNG HỘ CHỦ!', 'SHIELD');
    } else if (!opts?.pierceImmortal && hasStatus(target, 'UNDYING')) {
      target.hp = 1;
      mkPopup(target.uid, 'BẤT TỬ (1 HP)!', 'STATUS');
    } else if (!opts?.pierceImmortal && passiveUndyingRounds > 0) {
      target.undyingTriggered = true;
      target.hp = Math.max(1, Math.round(target.maxHp * 0.24));
      addOrRefreshStatus(target, 'UNDYING', passiveUndyingRounds, 1);
      mkPopup(target.uid, 'MIỄN TỬ BẤT TỬ!', 'HEAL');
    } else if (!opts?.pierceImmortal && hasE5Undying) {
      target.undyingTriggered = true;
      const bounceHeal = Math.round(target.maxHp * 0.3);
      target.hp = Math.min(target.maxHp, 1 + bounceHeal);
      mkPopup(target.uid, 'Ý CHÍ D. BẤT TỬ!', 'HEAL');
    } else if (
      !opts?.pierceImmortal &&
      target.reviveSelfOncePct > 0 &&
      !target.selfRevivedUsed &&
      !hasStatus(target, 'NO_REVIVE')
    ) {
      target.selfRevivedUsed = true;
      target.hp = Math.max(1, Math.round((target.maxHp * target.reviveSelfOncePct) / 100));
      target.statuses = [];
      mkPopup(target.uid, 'TÁI SINH BẤT DIỆT!', 'HEAL');
    } else {
      target.hp = 0;
      if (actor) {
        actor.statsRecord.kills += 1;
        if ((actor.killRageGain ?? 0) > 0 && actor.hp > 0) {
          actor.rage = Math.min(100, actor.rage + (actor.killRageGain ?? 0));
          mkPopup(actor.uid, `+${actor.killRageGain} NỘ HẠ GỤC!`, 'STATUS');
        }
      }
      triggerDeathObservers(target, state, mkPopup, heroMap);
    }
  } else {
    target.hp -= remaining;

    // Low-HP <50% Emergency Cleanse & Rage Burst (Kuma Quả Đệm Thịt / Zoro Tam Kiếm Phái / Urouge Cuồng Hóa)
    if (
      target.hp > 0 &&
      target.hp < target.maxHp * 0.5 &&
      !target.lowHpBurstUsed &&
      tMech.lowHpBurstRageAndCleanse
    ) {
      target.lowHpBurstUsed = true;
      target.statuses = target.statuses.filter(
        (s) => STATUS_EFFECT_META[s.type]?.isBuff || s.unpurgable
      );
      target.rage = Math.min(100, target.rage + 60);
      addOrRefreshStatus(target, 'ATK_UP', 2, 25);
      mkPopup(target.uid, 'BÙNG NỔ <50% HP +60 NỘ!', 'STATUS');
    }

    // Garp & Koby emergency Super Shield when dropping below 50% HP!
    if (
      target.heroId === 'garp_koby' &&
      target.hp > 0 &&
      target.hp < target.maxHp * 0.5 &&
      !state.garpKobyShieldTriggeredUids.includes(target.uid)
    ) {
      state.garpKobyShieldTriggeredUids.push(target.uid);
      const superSh = Math.round(target.maxHp * 0.35);
      target.shield += superSh;
      addOrRefreshStatus(target, 'SUPER_SHIELD', 2, 35);
      mkPopup(target.uid, 'GIÁP SIÊU HẢI QUÂN!', 'SHIELD');
    }

    // On-Hit Passive Heal & Reactive Status (Chopper Hồi Phục / Magellan Giáp Độc / Ace Hỏa Thể)
    if (actor && target.hp > 0) {
      if (tMech.onHitHealMaxHpPct && tMech.onHitHealMaxHpPct > 0 && target.hp < target.maxHp) {
        const hVal = Math.max(20, Math.round((target.maxHp * tMech.onHitHealMaxHpPct) / 100));
        target.hp = Math.min(target.maxHp, target.hp + hVal);
        target.statsRecord.healingDone += hVal;
        mkPopup(target.uid, `HỒI PHỤC +${hVal.toLocaleString('vi-VN')}`, 'HEAL');
      }
      if (tMech.onHitInflictStatus && actor.hp > 0 && Math.random() < 0.55) {
        const st = tMech.onHitInflictStatus;
        if (!(STATUS_EFFECT_META[st].isControl && Math.random() * 100 < actor.ccImmunePct)) {
          addOrRefreshStatus(actor, st, 2, 22);
          mkPopup(actor.uid, `PHẢN ${STATUS_EFFECT_META[st].short}!`, 'STATUS');
        }
      }
    }
  }

  target.statsRecord.damageTaken += dmg;
  if (actor) {
    actor.statsRecord.damageDealt += dmg;
    if (actor.side === 'ALLY') {
      state.totalAllyDamageDealt += dmg;
    }
  } else if (target.side === 'ENEMY') {
    state.totalAllyDamageDealt += dmg;
  }

  if (target.hp > 0) {
    target.rage = Math.min(100, target.rage + 18);
  }

  return dmg;
}

function checkBattleFinished(state: LiveBattleState): void {
  const alliesAlive = state.units.some((u) => u.side === 'ALLY' && u.hp > 0);
  const enemiesAlive = state.units.some((u) => u.side === 'ENEMY' && u.hp > 0);

  if (!enemiesAlive) {
    state.finished = true;
    state.winner = 'ALLY';
    state.logs.unshift('Chiến thắng huy hoàng trên Tân Thế Giới!');
  } else if (!alliesAlive) {
    state.finished = true;
    state.winner = 'ENEMY';
    state.logs.unshift('Đội hình đã thất thủ. Hãy nâng sao, Luyện Hồn và thử lại!');
  } else if (state.round > MAX_BATTLE_ROUNDS) {
    state.finished = true;
    state.winner = 'ENEMY';
    state.logs.unshift(`Hết ${MAX_BATTLE_ROUNDS} hiệp giao tranh!`);
  }
}

function fireOpeningPetAction(state: LiveBattleState): BattleActionEvent | null {
  state.petOpeningDone = true;
  if (!state.allyPetId) return null;
  const pet = PET_MAP[state.allyPetId];
  if (!pet) return null;

  state.actionCounter += 1;
  const popups: FloatingPopup[] = [];
  let pIdx = 0;
  const mkPopup = (targetUid: string, text: string, kind: FloatingPopup['kind']) => {
    pIdx += 1;
    popups.push({ id: `pet_${state.actionCounter}_${pIdx}`, targetUid, text, kind });
  };

  const livingAllies = state.units.filter((u) => u.side === 'ALLY' && u.hp > 0);
  const livingEnemies = state.units.filter((u) => u.side === 'ENEMY' && u.hp > 0);
  const targetUids: string[] = [];
  let skillName = 'Kỹ Năng Khai Trận Thú Cưng';

  if (pet.id === 'u_linh_ma') {
    skillName = 'U Linh Bá Vương: Đoạt Nộ & Hộ Chủ';
    const fastestEnemy = [...livingEnemies].sort(
      (a, b) => getEffectiveSpd(b) - getEffectiveSpd(a)
    )[0];
    const topAlly = [...livingAllies].sort((a, b) => b.atk - a.atk)[0];
    const stealAmt = Math.min(45, 30 + Math.floor(state.allyPetLevel * 0.5));

    if (fastestEnemy) {
      fastestEnemy.rage = Math.max(0, fastestEnemy.rage - stealAmt);
      targetUids.push(fastestEnemy.uid);
      mkPopup(fastestEnemy.uid, `U LINH -${stealAmt} NỘ!`, 'STATUS');
    }
    if (topAlly) {
      topAlly.rage = Math.min(100, topAlly.rage + 30);
      topAlly.petGuardianShield = true;
      targetUids.push(topAlly.uid);
      mkPopup(topAlly.uid, '+30 NỘ & HỘ CHỦ!', 'SHIELD');
    }
  } else if (pet.id === 'blue_dragon') {
    skillName = 'Thanh Long Hỏa Vân: Tăng Công & Lôi Hỏa';
    for (const a of livingAllies) {
      a.rage = Math.min(100, a.rage + 20);
      addOrRefreshStatus(a, 'ATK_UP', 2, 20);
      targetUids.push(a.uid);
    }
    if (livingAllies[0]) {
      mkPopup(livingAllies[0].uid, 'THANH LONG +20% CÔNG & +20 NỘ!', 'STATUS');
    }
    for (const e of livingEnemies) {
      addOrRefreshStatus(e, 'BURN', 2, Math.round(e.maxHp * 0.05));
      targetUids.push(e.uid);
    }
    if (livingEnemies[0]) {
      mkPopup(livingEnemies[0].uid, 'HỎA VÂN THIÊU ĐỐT!', 'STATUS');
    }
  } else if (pet.id === 'ca_sau_chuoi') {
    skillName = 'Cá Sấu Chuối Hộ Chủ: Khiên Cát Bất Tử';
    const topAlly = [...livingAllies].sort((a, b) => b.atk - a.atk)[0];
    if (topAlly) {
      const sandSh = Math.round(topAlly.maxHp * (0.22 + state.allyPetLevel * 0.008));
      topAlly.shield += sandSh;
      addOrRefreshStatus(topAlly, 'UNDYING', 1, 1);
      topAlly.petGuardianShield = true;
      targetUids.push(topAlly.uid);
      mkPopup(topAlly.uid, 'BẤT TỬ + KHIÊN CÁT!', 'SHIELD');
    }
    for (const e of livingEnemies.filter((u) => u.slotIndex < 2)) {
      addOrRefreshStatus(e, 'DEF_DOWN', 2, 20);
      targetUids.push(e.uid);
      mkPopup(e.uid, '-20% GIÁP!', 'STATUS');
    }
  } else if (pet.id === 'laboon_chien_giap') {
    skillName = 'Kình Ngư Hộ Giáp Tuyến Đầu';
    const frontAllies = livingAllies.filter((a) => a.slotIndex < 2);
    const recipients = frontAllies.length > 0 ? frontAllies : livingAllies;
    for (const a of recipients) {
      const sh = Math.round(a.maxHp * (0.15 + state.allyPetLevel * 0.008));
      a.shield += sh;
      targetUids.push(a.uid);
      mkPopup(a.uid, `+Khiên ${sh.toLocaleString('vi-VN')}`, 'SHIELD');
    }
  } else {
    skillName = 'Cánh Lửa Phương Nam Dẫn Lối';
    for (const a of livingAllies) {
      a.rage = Math.min(100, a.rage + 15);
      targetUids.push(a.uid);
    }
    if (livingAllies[0]) {
      mkPopup(livingAllies[0].uid, '+14 TỐC & +15 NỘ!', 'STATUS');
    }
  }

  const logText = `[THÚ CƯNG] ${pet.name} kích hoạt 【${skillName}】!`;
  state.logs.unshift(logText);

  return {
    round: state.round,
    actorUid: 'pet_ally',
    actorName: pet.name,
    actorSide: 'ALLY',
    actorHeroId: livingAllies[0]?.heroId ?? 'luffy_snakeman',
    actorFaction: 'MINH_MAN',
    actorClass: 'CHI_HUY',
    isUltimate: pet.id === 'u_linh_ma' || pet.id === 'blue_dragon',
    isPet: true,
    petId: pet.id,
    skillName,
    cutInSubtitle: pet.openingDesc,
    vfx:
      pet.id === 'u_linh_ma'
        ? 'CONQUEROR_BLAST'
        : pet.id === 'blue_dragon'
          ? 'MAGMA_FIRE'
          : pet.id === 'ca_sau_chuoi'
            ? 'TORNADO'
            : pet.id === 'laboon_chien_giap'
              ? 'TSUNAMI'
              : 'HEAL_AURA',
    isMelee: false,
    targetUids,
    popups,
    hasCrit: false,
    isHeal: pet.id !== 'u_linh_ma' && pet.id !== 'blue_dragon',
    logText,
  };
}

function fireWarshipAction(state: LiveBattleState): BattleActionEvent {
  state.allyWarshipEnergy = 0;
  state.actionCounter += 1;
  const ship = WARSHIP_MAP[state.allyWarshipId] ?? WARSHIP_MAP.going_merry;
  const levelBonus = 1 + (state.allyWarshipLevel - 1) * 0.08;
  const powerPct = Math.round(ship.basePowerVal * levelBonus);

  const popups: FloatingPopup[] = [];
  let pIdx = 0;
  const mkPopup = (targetUid: string, text: string, kind: FloatingPopup['kind']) => {
    pIdx += 1;
    popups.push({ id: `ship_${state.actionCounter}_${pIdx}`, targetUid, text, kind });
  };

  const livingAllies = state.units.filter((u) => u.side === 'ALLY' && u.hp > 0);
  const livingEnemies = state.units.filter((u) => u.side === 'ENEMY' && u.hp > 0);
  const targetUids: string[] = [];

  if (ship.effectType === 'HEAL_AND_DEF') {
    for (const ally of livingAllies) {
      const heal = Math.round((ally.maxHp * powerPct) / 100);
      ally.hp = Math.min(ally.maxHp, ally.hp + heal);
      ally.shield += Math.round(ally.maxHp * 0.1);
      targetUids.push(ally.uid);
      mkPopup(ally.uid, `+${heal.toLocaleString('vi-VN')}`, 'HEAL');
    }
  } else if (ship.effectType === 'ROOM_CLEANSE_HEAL') {
    const negTypes = new Set([
      'STUN',
      'FREEZE',
      'PETRIFY',
      'SILENCE',
      'BURN',
      'POISON',
      'BLEED',
      'DEF_DOWN',
      'ATK_DOWN',
      'VULNERABLE',
    ]);
    for (const ally of livingAllies) {
      ally.statuses = ally.statuses.filter((s) => s.unpurgable || !negTypes.has(s.type));
      const heal = Math.round((ally.maxHp * powerPct) / 100);
      ally.hp = Math.min(ally.maxHp, ally.hp + heal);
      addOrRefreshStatus(ally, 'ATK_UP', 2, 20);
      targetUids.push(ally.uid);
      mkPopup(ally.uid, `ROOM +${heal.toLocaleString('vi-VN')}`, 'HEAL');
    }
  } else if (ship.effectType === 'RAIGO_LIGHTNING_STUN') {
    for (const enemy of livingEnemies) {
      const raw = Math.min(enemy.maxHp * 0.28, (enemy.maxHp * powerPct) / 100);
      const dealt = applyDamageToUnit(enemy, raw, null, state, mkPopup);
      targetUids.push(enemy.uid);
      mkPopup(enemy.uid, `RAIGO -${dealt.toLocaleString('vi-VN')}`, 'TRUE_DMG');
      if (Math.random() < 0.4) {
        addOrRefreshStatus(enemy, 'STUN', 1, 1);
        mkPopup(enemy.uid, 'TÊ LIỆT LÔI!', 'STATUS');
      }
    }
  } else if (ship.effectType === 'TRUE_DMG_AND_SPD') {
    for (const enemy of livingEnemies) {
      const raw = Math.min(enemy.maxHp * 0.25, (enemy.maxHp * powerPct) / 100);
      const dealt = applyDamageToUnit(enemy, raw, null, state, mkPopup);
      targetUids.push(enemy.uid);
      mkPopup(enemy.uid, `Pháo -${dealt.toLocaleString('vi-VN')}`, 'TRUE_DMG');
    }
    for (const ally of livingAllies) {
      addOrRefreshStatus(ally, 'SPD_UP', 2, 18);
    }
  } else if (ship.effectType === 'TRUE_DMG_AND_SHIELD') {
    for (const enemy of livingEnemies) {
      const raw = Math.min(enemy.maxHp * 0.28, (enemy.maxHp * powerPct) / 100);
      const dealt = applyDamageToUnit(enemy, raw, null, state, mkPopup);
      targetUids.push(enemy.uid);
      mkPopup(enemy.uid, `Chấn -${dealt.toLocaleString('vi-VN')}`, 'TRUE_DMG');
    }
    for (const ally of livingAllies) {
      const sh = Math.round(ally.maxHp * 0.18);
      ally.shield += sh;
      mkPopup(ally.uid, `+Khiên ${sh.toLocaleString('vi-VN')}`, 'SHIELD');
    }
  } else if (ship.effectType === 'RAGE_AND_CRIT') {
    for (const ally of livingAllies) {
      ally.rage = Math.min(100, ally.rage + 25);
      addOrRefreshStatus(ally, 'ATK_UP', 2, 25);
      targetUids.push(ally.uid);
      mkPopup(ally.uid, '+25 NỘ & +CÔNG!', 'STATUS');
    }
    for (const enemy of livingEnemies) {
      if (Math.random() < 0.28) {
        addOrRefreshStatus(enemy, 'STUN', 1, 1);
        mkPopup(enemy.uid, 'CHOÁNG HAKI!', 'STATUS');
      }
    }
  } else if (ship.effectType === 'CHARM_HEAL_SHIELD') {
    for (const ally of livingAllies) {
      const heal = Math.round((ally.maxHp * powerPct) / 100);
      ally.hp = Math.min(ally.maxHp, ally.hp + heal);
      ally.shield += Math.round(ally.maxHp * 0.14);
      targetUids.push(ally.uid);
      mkPopup(ally.uid, `XÀ NỮ +${heal.toLocaleString('vi-VN')}`, 'HEAL');
    }
    for (const enemy of livingEnemies.slice(0, 3)) {
      if (Math.random() < 0.48) {
        addOrRefreshStatus(enemy, 'PETRIFY', 1, 1);
        targetUids.push(enemy.uid);
        mkPopup(enemy.uid, 'MÊ HOẶC HÓA ĐÁ!', 'STATUS');
      }
    }
  } else if (ship.effectType === 'GERMA_TECH_BARRIER') {
    for (const ally of livingAllies) {
      const sh = Math.round(ally.maxHp * 0.2);
      ally.shield += sh;
      addOrRefreshStatus(ally, 'SPD_UP', 2, 20);
      targetUids.push(ally.uid);
      mkPopup(ally.uid, `GIÁP GERMA +${sh.toLocaleString('vi-VN')}`, 'SHIELD');
    }
    for (const enemy of livingEnemies) {
      const raw = Math.min(enemy.maxHp * 0.24, (enemy.maxHp * powerPct) / 100);
      const dealt = applyDamageToUnit(enemy, raw, null, state, mkPopup);
      targetUids.push(enemy.uid);
      mkPopup(enemy.uid, `PHÁO KHOA HỌC -${dealt.toLocaleString('vi-VN')}`, 'TRUE_DMG');
    }
  } else {
    for (const enemy of livingEnemies) {
      const raw = Math.min(enemy.maxHp * 0.32, (enemy.maxHp * powerPct) / 100);
      const dealt = applyDamageToUnit(enemy, raw, null, state, mkPopup);
      targetUids.push(enemy.uid);
      mkPopup(enemy.uid, `Hoàng Kim -${dealt.toLocaleString('vi-VN')}`, 'TRUE_DMG');
    }
    for (const ally of livingAllies) {
      const heal = Math.round(ally.maxHp * 0.16);
      ally.hp = Math.min(ally.maxHp, ally.hp + heal);
      ally.rage = Math.min(100, ally.rage + 20);
      mkPopup(ally.uid, `+${heal.toLocaleString('vi-VN')} & +20 Nộ`, 'HEAL');
    }
  }

  const logText = `[TÀU CHIẾN] ${ship.name} khai hỏa 【${ship.skillName}】!`;
  state.logs.unshift(logText);
  checkBattleFinished(state);

  return {
    round: state.round,
    actorUid: 'warship_ally',
    actorName: ship.name,
    actorSide: 'ALLY',
    actorHeroId: livingAllies[0]?.heroId ?? 'luffy_snakeman',
    actorFaction: 'THONG_MINH',
    actorClass: 'CHI_HUY',
    isUltimate: true,
    isWarship: true,
    warshipId: ship.id,
    skillName: ship.skillName,
    vfx: ship.vfx,
    isMelee: false,
    targetUids,
    popups,
    hasCrit: false,
    isHeal: ship.effectType === 'HEAL_AND_DEF' || ship.effectType === 'CHARM_HEAL_SHIELD',
    logText,
  };
}

export function stepBattleAction(
  prevState: LiveBattleState,
  customHeroes: HeroTemplate[] = []
): {
  nextState: LiveBattleState;
  event: BattleActionEvent | null;
} {
  const heroMap = getHeroMap(customHeroes);
  const state: LiveBattleState = {
    ...prevState,
    units: prevState.units.map((u) => ({
      ...u,
      statuses: u.statuses.map((s) => ({ ...s })),
      statsRecord: { ...u.statsRecord },
    })),
    turnQueue: [...prevState.turnQueue],
    logs: [...prevState.logs],
    petPursuitTriggeredUids: [...prevState.petPursuitTriggeredUids],
    garpKobyShieldTriggeredUids: [...prevState.garpKobyShieldTriggeredUids],
  };

  checkBattleFinished(state);
  if (state.finished) {
    return { nextState: state, event: null };
  }

  // 1. Opening Pet Skill (e.g. U Linh Mã steals 30 Rage from fastest enemy!)
  if (!state.petOpeningDone && state.allyPetId) {
    const petEvent = fireOpeningPetAction(state);
    if (petEvent) return { nextState: state, event: petEvent };
  }

  // 2. Fire Ally Warship immediately when Energy reaches 100%!
  if (state.allyWarshipEnergy >= 100) {
    const shipEvent = fireWarshipAction(state);
    return { nextState: state, event: shipEvent };
  }

  let actor: BattleUnit | undefined;
  while (!actor) {
    if (state.turnQueue.length === 0) {
      // End-of-Round AoE Passive Pulses before advancing round
      const noopPopup = () => {};
      for (const u of state.units) {
        if (u.hp <= 0) continue;
        const eorMech = collectHeroPassiveMechanics(heroMap[u.heroId]);
        if (eorMech.endOfRoundAoEPct && eorMech.endOfRoundAoEPct > 0) {
          const pulseRaw = Math.round((u.atk * eorMech.endOfRoundAoEPct) / 100);
          for (const foe of state.units) {
            if (foe.side !== u.side && foe.hp > 0) {
              applyDamageToUnit(foe, pulseRaw, u, state, noopPopup, undefined, heroMap);
            }
          }
        }
      }
      checkBattleFinished(state);
      if (state.finished) {
        return { nextState: state, event: null };
      }

      state.round += 1;
      if (state.round > MAX_BATTLE_ROUNDS) {
        checkBattleFinished(state);
        return { nextState: state, event: null };
      }
      // Reset per-round dodge charges (Katakuri V2 / Buggy)
      for (const u of state.units) {
        if (u.hp > 0) {
          u.dodgeChargesLeft = u.dodgeChargesPerRound;
        }
      }
      state.turnQueue = computeRoundTurnOrder(state.units);
    }
    const nextUid = state.turnQueue.shift();
    if (!nextUid) break;
    const candidate = state.units.find((u) => u.uid === nextUid && u.hp > 0);
    if (candidate) actor = candidate;
  }

  if (!actor) {
    checkBattleFinished(state);
    return { nextState: state, event: null };
  }

  state.actionCounter += 1;
  state.allyWarshipEnergy = Math.min(100, state.allyWarshipEnergy + 20);

  const popups: FloatingPopup[] = [];
  let pIdx = 0;
  const mkPopup = (targetUid: string, text: string, kind: FloatingPopup['kind']) => {
    pIdx += 1;
    popups.push({ id: `pop_${state.actionCounter}_${pIdx}`, targetUid, text, kind });
  };

  // Start-of-turn Regen & DoT (BURN, POISON, BLEED, CURSE_EOT)
  const hasBleed = hasStatus(actor, 'BLEED');
  if (actor.regenHpPct > 0 && actor.hp > 0 && actor.hp < actor.maxHp) {
    const regenMult = hasBleed ? 0.5 : 1;
    const regenVal = Math.round(((actor.maxHp * actor.regenHpPct) / 100) * regenMult);
    actor.hp = Math.min(actor.maxHp, actor.hp + regenVal);
    actor.statsRecord.healingDone += regenVal;
    mkPopup(actor.uid, `+${regenVal.toLocaleString('vi-VN')}`, 'HEAL');
  }

  for (const st of actor.statuses) {
    if (
      st.turns > 0 &&
      (st.type === 'BURN' || st.type === 'POISON' || st.type === 'BLEED' || st.type === 'CURSE_EOT')
    ) {
      const isTrueCurse = st.type === 'CURSE_EOT';
      const dotPct = isTrueCurse ? Math.min(16, st.value) : Math.min(12, st.value * 0.22);
      const dotDmg = Math.max(25, Math.round((actor.maxHp * dotPct) / 100));
      applyDamageToUnit(actor, dotDmg, null, state, mkPopup, {
        ignoreDmgRed: isTrueCurse,
      });
      mkPopup(
        actor.uid,
        `${STATUS_EFFECT_META[st.type].short} -${dotDmg.toLocaleString('vi-VN')}`,
        isTrueCurse ? 'TRUE_DMG' : 'STATUS'
      );
      if (actor.hp <= 0) {
        state.logs.unshift(
          `[Hiệp ${state.round}] ${actor.name} gục ngã vì ${STATUS_EFFECT_META[st.type].label}!`
        );
        checkBattleFinished(state);
        return {
          nextState: state,
          event: {
            round: state.round,
            actorUid: actor.uid,
            actorName: actor.name,
            actorSide: actor.side,
            actorHeroId: actor.heroId,
            actorFaction: actor.faction,
            actorClass: actor.heroClass,
            actorSkinId: actor.skinId,
            isUltimate: false,
            skillName: STATUS_EFFECT_META[st.type].label,
            vfx: isTrueCurse ? 'ABYSS_PENTAGRAM' : 'MAGMA_FIRE',
            isMelee: false,
            targetUids: [actor.uid],
            popups,
            hasCrit: false,
            isHeal: false,
            logText: `${actor.name} chịu sát thương ấn chú!`,
          },
        };
      }
    }
  }

  // Check hard Crowd Control (STUN, FREEZE, PETRIFY)
  const hardCc = actor.statuses.find(
    (s) => s.turns > 0 && (s.type === 'STUN' || s.type === 'FREEZE' || s.type === 'PETRIFY')
  );

  const tickDownActorStatuses = () => {
    actor!.statuses = actor!.statuses
      .map((s) => ({ ...s, turns: s.turns - 1 }))
      .filter((s) => s.turns > 0);
  };

  if (hardCc) {
    const ccLabel = STATUS_EFFECT_META[hardCc.type].label;
    tickDownActorStatuses();
    mkPopup(actor.uid, `${ccLabel.toUpperCase()}!`, 'STATUS');
    const logText = `[Hiệp ${state.round}] ${actor.name} bị ${ccLabel}, không thể hành động!`;
    state.logs.unshift(logText);
    return {
      nextState: state,
      event: {
        round: state.round,
        actorUid: actor.uid,
        actorName: actor.name,
        actorSide: actor.side,
        actorHeroId: actor.heroId,
        actorFaction: actor.faction,
        actorClass: actor.heroClass,
        actorSkinId: actor.skinId,
        isUltimate: false,
        skillName: ccLabel,
        vfx: 'TSUNAMI',
        isMelee: false,
        targetUids: [actor.uid],
        popups,
        hasCrit: false,
        isHeal: false,
        logText,
      },
    };
  }

  // Turn-Start Devil Fruit "Trái Ngủ (Con Mắt)" Effect: chance to inflict Sleep/Stun on an enemy!
  if (actor.turnStartSleepChancePct > 0 && Math.random() * 100 < actor.turnStartSleepChancePct) {
    const sleepCandidates = state.units.filter(
      (u) =>
        u.side !== actor!.side &&
        u.hp > 0 &&
        !hasStatus(u, 'STUN') &&
        !hasStatus(u, 'FREEZE') &&
        !(u.heroId === 'imu_sama' && state.round <= 2)
    );
    if (sleepCandidates.length > 0) {
      const victim = sleepCandidates[Math.floor(Math.random() * sleepCandidates.length)];
      addOrRefreshStatus(victim, 'STUN', 1, 1);
      mkPopup(victim.uid, 'TRÁI NGỦ MỘNG CẢNH!', 'STATUS');
    }
  }

  const tpl = heroMap[actor.heroId];
  const actorMech = collectHeroPassiveMechanics(tpl);

  // Turn-Start Cleanse & Stacking Mark (Luffy & Bonney / S-Snake Thế Hệ Mới / Kaido / Katakuri)
  if (actor.heroId === 'luffy_bonney' || actorMech.turnStartCleanseSelf) {
    const beforeCount = actor.statuses.length;
    actor.statuses = actor.statuses.filter(
      (s) => STATUS_EFFECT_META[s.type]?.isBuff || s.unpurgable
    );
    if (actor.statuses.length < beforeCount) {
      mkPopup(actor.uid, 'THANH TẨY!', 'STATUS');
    }
  }

  if (actorMech.stackingAtkPerTurnPct && (actor.markStacks ?? 0) < 6) {
    actor.markStacks = (actor.markStacks ?? 0) + 1;
    actor.atk = Math.round(actor.atk * (1 + actorMech.stackingAtkPerTurnPct / 100));
    actor.extraIgnoreDefPct = Math.min(85, (actor.extraIgnoreDefPct ?? 0) + 5);
    mkPopup(actor.uid, `ẤN CHÚ TẦNG ${actor.markStacks}!`, 'STATUS');
  }

  const isSilenced = hasStatus(actor, 'SILENCE');
  const canCastUltimate = actor.rage >= 100 && !isSilenced;
  const skill: ModularSkillConfig = canCastUltimate
    ? getHeroUltimateSkill(tpl)
    : getHeroBasicAttackSkill(tpl);

  if (canCastUltimate) {
    actor.rage = 0;
  } else {
    const bonusSelfRage = skill.basicAttack?.selfRageGain ?? 0;
    actor.rage = Math.min(100, actor.rage + 35 + bonusSelfRage);
    if (bonusSelfRage > 0) {
      mkPopup(actor.uid, `+${bonusSelfRage} NỘ ĐÁNH THƯỜNG!`, 'STATUS');
    }
    if (isSilenced && actor.rage >= 100) {
      mkPopup(actor.uid, 'CÂM LẶNG!', 'STATUS');
    }
  }

  // Soul Refine (Luyện Hồn Cấp 1 -> Cấp 5) & Talent Book Skill Power + Hidden Mechanics!
  const soulLv = actor.soulRefineLevel ?? 0;
  const soulSkillMult = 1 + soulLv * 0.1; // +10% power per level (up to +50% at Lv.5)
  const ultTalentMult = canCastUltimate ? 1 + (actor.ultDmgBonusPct ?? 0) / 100 : 1;
  const effectivePowerPct = Math.round(skill.powerPct * soulSkillMult * ultTalentMult);
  const effectivePierceImmortal = Boolean(
    skill.pierceImmortal || (canCastUltimate && soulLv >= 5)
  );
  const effectiveIgnoreDefPct = Math.min(
    85,
    (skill.ignoreDefPct ?? 0) + (soulLv >= 3 ? 15 : 0) + (actor.extraIgnoreDefPct ?? 0)
  );
  const actorIgnoresDmgRed = actor.heroId === 'mars_itsumade';
  const healShieldMult = 1 + (actor.healPowerBonusPct ?? 0) / 100;

  const atkUp = actor.statuses.find((s) => s.type === 'ATK_UP' && s.turns > 0)?.value ?? 0;
  const atkDown = actor.statuses.find((s) => s.type === 'ATK_DOWN' && s.turns > 0)?.value ?? 0;
  const effectiveAtk = Math.max(20, Math.round(actor.atk * (1 + (atkUp - atkDown) / 100)));

  const ignoreStealth = Boolean(skill.neverMiss || skill.dispelEnemyBuffs);
  let targets = selectModularTargets(actor, state.units, skill.target, ignoreStealth);

  // Soul Refine Lv.3+ Hidden Effect: Single-target skills hit +1 additional enemy!
  if (
    soulLv >= 3 &&
    targets.length === 1 &&
    targets[0].side !== actor.side &&
    skill.primaryEffect !== 'NONE'
  ) {
    const extraEnemy = state.units.find(
      (u) => u.side !== actor!.side && u.hp > 0 && u.uid !== targets[0].uid
    );
    if (extraEnemy) targets = [...targets, extraEnemy];
  }

  const targetUids = targets.map((t) => t.uid);
  let hasCrit = false;
  let totalAmount = 0;
  let killedSomeone = false;
  const isHealSkill =
    skill.primaryEffect === 'HEAL_ATK' ||
    skill.primaryEffect === 'HEAL_LOST_HP' ||
    skill.primaryEffect === 'SHIELD_HP';

  if (isHealSkill) {
    for (const target of targets) {
      if (target.hp <= 0) continue;
      if (skill.primaryEffect === 'SHIELD_HP') {
        const sh = Math.round(((target.maxHp * effectivePowerPct) / 100) * healShieldMult);
        target.shield += sh;
        totalAmount += sh;
        mkPopup(target.uid, `+Khiên ${sh.toLocaleString('vi-VN')}`, 'SHIELD');
      } else {
        const rawHeal =
          skill.primaryEffect === 'HEAL_LOST_HP'
            ? Math.round(((target.maxHp - target.hp) * effectivePowerPct) / 100 + effectiveAtk * 0.5)
            : Math.round((effectiveAtk * effectivePowerPct) / 100);
        const finalHeal = Math.max(
          25,
          Math.round(rawHeal * healShieldMult * (hasStatus(target, 'BLEED') ? 0.65 : 1))
        );
        target.hp = Math.min(target.maxHp, target.hp + finalHeal);
        actor.statsRecord.healingDone += finalHeal;
        totalAmount += finalHeal;
        mkPopup(target.uid, `+${finalHeal.toLocaleString('vi-VN')}`, 'HEAL');
      }

      if (skill.shieldMaxHpPct) {
        const extraSh = Math.round(((target.maxHp * skill.shieldMaxHpPct) / 100) * healShieldMult);
        target.shield += extraSh;
      }
    }
  } else if (skill.primaryEffect !== 'NONE') {
    for (const target of targets) {
      if (target.hp <= 0) continue;

      // Dispel Enemy Buffs & Stealth (Emeth Joy Boy, Shanks Red, Blackbeard V2)
      if (skill.dispelEnemyBuffs) {
        const beforeLen = target.statuses.length;
        target.statuses = target.statuses.filter(
          (s) => !STATUS_EFFECT_META[s.type]?.isBuff || s.unpurgable
        );
        if (target.statuses.length < beforeLen) {
          mkPopup(target.uid, 'XÓA BUFF!', 'STATUS');
        }
      }

      // Break Shield (Imu Mother Flame, Punk-05 Atlas)
      let hadShieldBroken = false;
      if (skill.breakShield && target.shield > 0) {
        target.shield = 0;
        hadShieldBroken = true;
        mkPopup(target.uid, 'XÓA KHIÊN!', 'SHIELD');
      }

      // Drain / Push Back Enemy Rage (Emeth 100 -> 0, Blackbeard V2, Ryokugyu, Warcury)
      if (skill.drainRageAmount && skill.drainRageAmount > 0) {
        const drained = Math.min(target.rage, skill.drainRageAmount);
        target.rage = Math.max(0, target.rage - skill.drainRageAmount);
        mkPopup(
          target.uid,
          skill.drainRageAmount >= 100 ? 'NỘ VỀ 0!' : `-${skill.drainRageAmount} NỘ`,
          'STATUS'
        );
        if (
          drained > 0 &&
          (actor.heroId === 'blackbeard_v2' || actor.heroId === 'ryokugyu')
        ) {
          actor.rage = Math.min(100, actor.rage + Math.round(drained * 0.5));
        }
      }

      const isCounter = doesFactionCounter(actor.faction, target.faction);
      const counterPiercesDodge = isCounter && Math.random() * 100 < 15;

      // Future Sight Dodge Charges (Katakuri V2 / Buggy) — bypassed by neverMiss or +15% faction-counter accuracy!
      if (!skill.neverMiss && !counterPiercesDodge && target.dodgeChargesLeft > 0) {
        target.dodgeChargesLeft -= 1;
        mkPopup(target.uid, 'NÉ THẤU THỊ!', 'STATUS');
        if (target.heroId === 'katakuri_v2' && actor.hp > 0) {
          const mochiDmg = applyDamageToUnit(
            actor,
            Math.round(target.atk * 1.15),
            target,
            state,
            mkPopup
          );
          if (mochiDmg > 0) {
            mkPopup(actor.uid, `PHẢN MOCHI -${mochiDmg.toLocaleString('vi-VN')}`, 'COUNTER');
          }
          if (Math.random() < 0.55) {
            addOrRefreshStatus(actor, 'STUN', 1, 1);
            mkPopup(actor.uid, 'TRÓI MOCHI!', 'STATUS');
          }
        }
        continue;
      }

      const critChance = actor.crit + (isCounter ? 15 : 0);
      const isCrit = Math.random() * 100 < critChance;
      if (isCrit) hasCrit = true;
      const executeMult =
        (actor.executeLowHpBonusPct ?? 0) > 0 && target.hp / target.maxHp < 0.5
          ? 1 + (actor.executeLowHpBonusPct ?? 0) / 100
          : 1;

      let rawDmg = 0;
      if (skill.primaryEffect === 'TRUE_DMG_MAX_HP') {
        rawDmg = Math.min(
          effectiveAtk * 4.6,
          Math.round(((target.maxHp * effectivePowerPct) / 100) * executeMult)
        );
      } else {
        const defDown = target.statuses.find((s) => s.type === 'DEF_DOWN' && s.turns > 0)?.value ?? 0;
        const totalDefIgnore = Math.min(90, defDown + effectiveIgnoreDefPct);
        const effDef = Math.max(10, Math.round(target.def * (1 - totalDefIgnore / 100)));
        const mitigation = 460 / (460 + effDef);
        const variance = 0.95 + Math.random() * 0.1;
        rawDmg = Math.round(
          ((effectiveAtk * effectivePowerPct) / 100) *
            mitigation *
            (isCounter ? 1.3 : 1) *
            (isCrit ? 1.55 : 1) *
            (hadShieldBroken ? 1.3 : 1) *
            executeMult *
            variance
        );
      }

      // Kuma Egghead protectLowestAlly: absorbs 65% of damage aimed at lowest HP% ally!
      let actualRecipient = target;
      const sideAllies = state.units.filter((u) => u.side === target.side && u.hp > 0);
      const lowestSideAlly = [...sideAllies].sort(
        (a, b) => a.hp / a.maxHp - b.hp / b.maxHp
      )[0];
      const kumaProtector = sideAllies.find(
        (u) => u.protectLowestAlly && u.uid !== target.uid && u.hp > 0
      );
      if (
        kumaProtector &&
        lowestSideAlly &&
        lowestSideAlly.uid === target.uid &&
        targets.length <= 2
      ) {
        actualRecipient = kumaProtector;
        rawDmg = Math.round(rawDmg * 0.75);
        mkPopup(kumaProtector.uid, 'KUMA ĐỠ ĐÒN!', 'SHIELD');
      }

      const dealt = applyDamageToUnit(
        actualRecipient,
        rawDmg,
        actor,
        state,
        mkPopup,
        {
          pierceImmortal: effectivePierceImmortal,
          ignoreDmgRed: actorIgnoresDmgRed,
        },
        heroMap
      );
      totalAmount += dealt;
      if (actualRecipient.hp <= 0) killedSomeone = true;

      if (isCounter) mkPopup(actualRecipient.uid, 'KHẮC HỆ!', 'COUNTER');
      if (dealt > 0) {
        mkPopup(
          actualRecipient.uid,
          `${
            skill.primaryEffect === 'TRUE_DMG_MAX_HP'
              ? 'CHUẨN '
              : effectivePierceImmortal && canCastUltimate
                ? 'XUYÊN BT! '
                : isCrit
                  ? 'BẠO! '
                  : ''
          }-${dealt.toLocaleString('vi-VN')}`,
          skill.primaryEffect === 'TRUE_DMG_MAX_HP' ? 'TRUE_DMG' : isCrit ? 'CRIT' : 'NORMAL'
        );
      }

      // Splash Cleave (Loki Ragnir, Emeth)
      if (skill.splashPct && dealt > 0) {
        const splashTargets = state.units
          .filter((u) => u.side === target.side && u.hp > 0 && u.uid !== actualRecipient.uid)
          .slice(0, 2);
        for (const stTarget of splashTargets) {
          const spDmg = applyDamageToUnit(
            stTarget,
            Math.round((dealt * skill.splashPct) / 100),
            actor,
            state,
            mkPopup,
            undefined,
            heroMap
          );
          if (spDmg > 0) mkPopup(stTarget.uid, `Lan -${spDmg.toLocaleString('vi-VN')}`, 'NORMAL');
        }
      }

      // Pursuit Follow-up Strike
      if (
        skill.pursuitChancePct &&
        actualRecipient.hp > 0 &&
        Math.random() * 100 < skill.pursuitChancePct
      ) {
        const pDmg = applyDamageToUnit(
          actualRecipient,
          Math.round(rawDmg * 0.48),
          actor,
          state,
          mkPopup,
          { pierceImmortal: effectivePierceImmortal },
          heroMap
        );
        totalAmount += pDmg;
        if (actualRecipient.hp <= 0) killedSomeone = true;
        if (pDmg > 0)
          mkPopup(actualRecipient.uid, `Truy kích -${pDmg.toLocaleString('vi-VN')}`, 'CRIT');
      }

      // Lifesteal
      const vampPct = actor.lifestealPct + (skill.lifestealPct ?? 0);
      if (vampPct > 0 && dealt > 0 && actor.hp > 0) {
        const vamp = Math.round((dealt * vampPct) / 100);
        actor.hp = Math.min(actor.maxHp, actor.hp + vamp);
        actor.statsRecord.healingDone += vamp;
        mkPopup(actor.uid, `+${vamp.toLocaleString('vi-VN')}`, 'HEAL');
      }

      // Target Counter-attack
      if (
        actualRecipient.hp > 0 &&
        actualRecipient.counterChancePct > 0 &&
        Math.random() * 100 < actualRecipient.counterChancePct
      ) {
        const counterRaw = Math.round(actualRecipient.atk * 0.88);
        const cDealt = applyDamageToUnit(
          actor,
          counterRaw,
          actualRecipient,
          state,
          mkPopup,
          undefined,
          heroMap
        );
        if (cDealt > 0)
          mkPopup(actor.uid, `Phản đòn -${cDealt.toLocaleString('vi-VN')}`, 'COUNTER');
      }
    }

    // Basic Attack Team Heal Passive (S-Snake Gen Nữ Hoàng / Kuma / Marco)
    if (!canCastUltimate && skill.basicAttack?.healAlliesMaxHpPct && actor.hp > 0) {
      const pct = skill.basicAttack.healAlliesMaxHpPct;
      for (const mate of state.units) {
        if (mate.side === actor.side && mate.hp > 0 && mate.hp < mate.maxHp) {
          const hVal = Math.max(20, Math.round((mate.maxHp * pct) / 100));
          mate.hp = Math.min(mate.maxHp, mate.hp + hVal);
          actor.statsRecord.healingDone += hVal;
          mkPopup(mate.uid, `+${hVal.toLocaleString('vi-VN')}`, 'HEAL');
        }
      }
    }

    // Ju Peter Sandworm Ultimate guaranteed 40% Max HP self-heal
    if (actor.heroId === 'jupeter_worm' && canCastUltimate && actor.hp > 0) {
      const wormHeal = Math.round(actor.maxHp * 0.4);
      actor.hp = Math.min(actor.maxHp, actor.hp + wormHeal);
      actor.statsRecord.healingDone += wormHeal;
      mkPopup(actor.uid, `NUỐT +${wormHeal.toLocaleString('vi-VN')}`, 'HEAL');
    }

    // Modular On-Kill Pursuit (Shanks Red / Roger / Mihawk / Zoro KoH / Lucci / Rocks)
    const onKillPct =
      actor.heroId === 'shanks_red' && canCastUltimate
        ? Math.max(240, actorMech.onKillPursuitPct ?? 0)
        : (actorMech.onKillPursuitPct ?? 0);
    if (onKillPct > 0 && killedSomeone) {
      const nextPrey = [...state.units]
        .filter((u) => u.side !== actor!.side && u.hp > 0)
        .sort((a, b) => b.atk - a.atk)[0];
      if (nextPrey) {
        const pursuitBonus = applyDamageToUnit(
          nextPrey,
          Math.round((effectiveAtk * onKillPct) / 100),
          actor,
          state,
          mkPopup,
          { pierceImmortal: effectivePierceImmortal },
          heroMap
        );
        totalAmount += pursuitBonus;
        mkPopup(
          nextPrey.uid,
          `TRUY SÁT -${pursuitBonus.toLocaleString('vi-VN')}!`,
          'CRIT'
        );
      }
    }

    // Ally Assist Strike ("ĐÁNH KÉ") when an ally casts Ultimate!
    if (canCastUltimate) {
      const prey = state.units.find((u) => u.side !== actor!.side && u.hp > 0);
      if (prey) {
        for (const mate of state.units) {
          if (mate.side !== actor.side || mate.uid === actor.uid || mate.hp <= 0) continue;
          const mMech = collectHeroPassiveMechanics(heroMap[mate.heroId]);
          if (
            mMech.assistChancePct &&
            mMech.assistChancePct > 0 &&
            Math.random() * 100 < mMech.assistChancePct
          ) {
            const assistDmg = applyDamageToUnit(
              prey,
              Math.round(mate.atk * 1.25),
              mate,
              state,
              mkPopup,
              undefined,
              heroMap
            );
            totalAmount += assistDmg;
            mkPopup(prey.uid, `${mate.name.split(' (')[0]} ĐÁNH KÉ -${assistDmg.toLocaleString('vi-VN')}!`, 'COUNTER');
            break;
          }
        }
      }
    }

    // Pet U Linh Mã Automatic Pursuit when any enemy drops below 40% HP!
    if (actor.side === 'ALLY' && state.allyPetId === 'u_linh_ma') {
      const woundedEnemies = state.units.filter(
        (u) =>
          u.side === 'ENEMY' &&
          u.hp > 0 &&
          u.hp / u.maxHp < 0.4 &&
          !state.petPursuitTriggeredUids.includes(u.uid)
      );
      for (const wEnemy of woundedEnemies) {
        state.petPursuitTriggeredUids.push(wEnemy.uid);
        const petRaw = Math.min(
          effectiveAtk * 1.65,
          Math.round(wEnemy.maxHp * (0.14 + state.allyPetLevel * 0.006))
        );
        const petDealt = applyDamageToUnit(wEnemy, petRaw, null, state, mkPopup, {
          ignoreDmgRed: true,
        });
        totalAmount += petDealt;
        mkPopup(
          wEnemy.uid,
          `U LINH MÃ -${petDealt.toLocaleString('vi-VN')}!`,
          'TRUE_DMG'
        );
      }
    }

    // Self/Ally shield attached to offensive ultimate
    if (skill.shieldMaxHpPct && actor.hp > 0) {
      const sh = Math.round((actor.maxHp * skill.shieldMaxHpPct) / 100);
      actor.shield += sh;
      mkPopup(actor.uid, `+Khiên ${sh.toLocaleString('vi-VN')}`, 'SHIELD');
    }
  }

  // Apply Modular Status Attachments (Buffs, Debuffs, Super Shield, Revive, Rage Gain)
  for (const att of skill.statuses) {
    if (att.type === 'REVIVE') {
      const deadAlly = state.units.find(
        (u) => u.side === actor!.side && u.hp <= 0 && !hasStatus(u, 'NO_REVIVE')
      );
      if (deadAlly) {
        deadAlly.hp = Math.max(1, Math.round((deadAlly.maxHp * att.value) / 100));
        deadAlly.rage = 50;
        deadAlly.statuses = [];
        mkPopup(deadAlly.uid, 'HỒI SINH!', 'HEAL');
      }
      continue;
    }

    const recipients = att.applyToSelfOrAllies
      ? att.type === 'STEALTH'
        ? [actor]
        : state.units.filter((u) => u.side === actor!.side && u.hp > 0)
      : targets.filter((t) => t.hp > 0);

    for (const rec of recipients) {
      if (Math.random() > att.chance) continue;

      if (att.type === 'RAGE_GAIN') {
        rec.rage = Math.min(100, rec.rage + att.value);
        mkPopup(rec.uid, `+${att.value} NỘ`, 'STATUS');
        continue;
      }

      if (att.type === 'SUPER_SHIELD') {
        const superSh = Math.round((rec.maxHp * att.value) / 100);
        rec.shield += superSh;
        addOrRefreshStatus(rec, 'SUPER_SHIELD', Math.max(1, att.duration), att.value, true);
        mkPopup(rec.uid, `+GIÁP SIÊU ${superSh.toLocaleString('vi-VN')}`, 'SHIELD');
        continue;
      }

      const meta = STATUS_EFFECT_META[att.type];
      if (meta.isControl && !att.applyToSelfOrAllies) {
        // Imu-sama absolute CC immunity for the first 2 rounds!
        if (rec.heroId === 'imu_sama' && state.round <= 2 && !att.ignoreImmunity) {
          mkPopup(rec.uid, 'CHÚA TỂ MIỄN KHỐNG!', 'SHIELD');
          continue;
        }
        if (!att.ignoreImmunity && Math.random() * 100 < rec.ccImmunePct) {
          mkPopup(rec.uid, 'MIỄN KHỐNG!', 'SHIELD');
          continue;
        }
      }

      addOrRefreshStatus(
        rec,
        att.type,
        Math.max(1, att.duration),
        att.value,
        att.ignoreImmunity
      );
      mkPopup(
        rec.uid,
        `${meta.short}${att.ignoreImmunity ? ' TUYỆT ĐỐI' : ''}!`,
        'STATUS'
      );
    }
  }

  tickDownActorStatuses();

  const activeSkin = actor.skinId ? SKIN_MAP[actor.skinId] : undefined;
  const effectiveVfx =
    canCastUltimate && activeSkin ? activeSkin.vfxOverride : skill.vfx;

  const isMelee =
    CLASS_META[actor.heroClass].isMelee &&
    !isHealSkill &&
    effectiveVfx !== 'LASER_BEAM' &&
    effectiveVfx !== 'METEOR_RAIN' &&
    effectiveVfx !== 'MOTHER_FLAME' &&
    effectiveVfx !== 'ABYSS_PENTAGRAM';

  const logText = isHealSkill
    ? `[Hiệp ${state.round}] ${actor.name} thi triển 【${skill.name}】 hồi phục ${totalAmount.toLocaleString('vi-VN')}!`
    : `[Hiệp ${state.round}] ${actor.name} tung ${canCastUltimate ? 'TUYỆT KỸ ' : ''}【${skill.name}】 gây ${totalAmount.toLocaleString('vi-VN')} ST!`;

  state.logs.unshift(logText);
  if (state.logs.length > 45) state.logs.length = 45;

  checkBattleFinished(state);

  return {
    nextState: state,
    event: {
      round: state.round,
      actorUid: actor.uid,
      actorName: actor.name,
      actorSide: actor.side,
      actorHeroId: actor.heroId,
      actorFaction: actor.faction,
      actorClass: actor.heroClass,
      actorSkinId: actor.skinId,
      isUltimate: canCastUltimate,
      skillName: skill.name,
      cutInSubtitle: canCastUltimate ? skill.cutInSubtitle : undefined,
      vfx: effectiveVfx,
      isMelee,
      targetUids,
      popups,
      hasCrit,
      isHeal: isHealSkill,
      logText,
    },
  };
}

export function skipBattleToEnd(
  currentState: LiveBattleState,
  customHeroes: HeroTemplate[] = []
): LiveBattleState {
  let state = currentState;
  let safety = 0;
  while (!state.finished && safety < 750) {
    const res = stepBattleAction(state, customHeroes);
    state = res.nextState;
    safety += 1;
  }
  return state;
}
