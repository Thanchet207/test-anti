import { BUILTIN_HERO_TEMPLATES, getHeroMap } from './heroes';
import type {
  BattleRewardBundle,
  BattleUnit,
  BossComicDialogue,
  HeroTemplate,
  StageThemeId,
} from '../types/game';

export interface ChapterMeta {
  id: number;
  name: string;
  subtitle: string;
  theme: StageThemeId;
  oceanGradient: string;
  bossHeroId: string;
  bossTitle: string;
}

export const CAMPAIGN_CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    name: 'Chương 1: Biển Đông (East Blue)',
    subtitle: 'Ra khơi từ Làng Cối Xay Gió hướng tới Grand Line',
    theme: 'EAST_BLUE',
    oceanGradient: 'from-sky-900/75 via-ocean-900 to-ocean-950',
    bossHeroId: 'mihawk',
    bossTitle: 'Mắt Diều Hâu Mihawk (Baratie)',
  },
  {
    id: 2,
    name: 'Chương 2: Vương Quốc Cát Alabasta',
    subtitle: 'Đập tan âm mưu Baroque Works giữa bão cát',
    theme: 'ALABASTA',
    oceanGradient: 'from-amber-900/75 via-wood-900 to-ocean-950',
    bossHeroId: 'crocodile',
    bossTitle: 'Thất Vũ Hải Sir Crocodile',
  },
  {
    id: 3,
    name: 'Chương 3: Đảo Trên Trời Skypiea',
    subtitle: 'Vượt dòng hải lưu Knock Up Stream lên biển mây',
    theme: 'SKYPIEA',
    oceanGradient: 'from-cyan-900/70 via-sky-950 to-ocean-950',
    bossHeroId: 'enel',
    bossTitle: 'Chúa Trời Lôi Thần Enel',
  },
  {
    id: 4,
    name: 'Chương 4: Tháp Tư Pháp Enies Lobby',
    subtitle: 'Tuyên chiến Chính Quyền Thế Giới giải cứu đồng đội',
    theme: 'ENIES_LOBBY',
    oceanGradient: 'from-slate-800/80 via-ocean-900 to-ocean-950',
    bossHeroId: 'rob_lucci',
    bossTitle: 'Sát Thủ CP9 Rob Lucci',
  },
  {
    id: 5,
    name: 'Chương 5: Tổng Bộ Hải Quân Marineford',
    subtitle: 'Trận chiến thượng đỉnh rung chuyển cả thế giới',
    theme: 'MARINEFORD',
    oceanGradient: 'from-red-950/80 via-slate-900 to-ocean-950',
    bossHeroId: 'akainu',
    bossTitle: 'Đô Đốc Dung Nham Akainu',
  },
  {
    id: 6,
    name: 'Chương 6: Đấu Trường Dressrosa',
    subtitle: 'Phá tan Lồng Chim giải phóng vương quốc đam mê',
    theme: 'DRESSROSA',
    oceanGradient: 'from-rose-950/75 via-wood-900 to-ocean-950',
    bossHeroId: 'doflamingo',
    bossTitle: 'Thiên Dạ Xoa Doflamingo',
  },
  {
    id: 7,
    name: 'Chương 7: Quốc Độ Samurai Wano',
    subtitle: 'Đêm hội Lửa Onigashima quyết đấu Tứ Hoàng',
    theme: 'WANO',
    oceanGradient: 'from-red-900/80 via-amber-950/70 to-ocean-950',
    bossHeroId: 'kaido_hybrid',
    bossTitle: 'Tứ Hoàng Bách Thú Kaido',
  },
  {
    id: 8,
    name: 'Chương 8: Đảo Tương Lai Egghead',
    subtitle: 'Cuộc đột phá thế kỷ trước Ngũ Lão Tinh & Seraphim',
    theme: 'EGGHEAD',
    oceanGradient: 'from-cyan-950/85 via-slate-900 to-ocean-950',
    bossHeroId: 'saturn_gyuki',
    bossTitle: 'Ngũ Lão Tinh Saturn & Đô Đốc Kizaru',
  },
];

function extractPassiveSpecials(tpl: HeroTemplate): {
  dodgeChargesPerRound: number;
  reviveSelfOncePct: number;
  stealAtkOnDeathPct: number;
  protectLowestAlly: boolean;
  startRage: number;
  counterChancePct: number;
  regenHpPct: number;
  lifestealPct: number;
} {
  let dodgeChargesPerRound = 0;
  let reviveSelfOncePct = 0;
  let stealAtkOnDeathPct = 0;
  let protectLowestAlly = false;
  let startRage = 0;
  let counterChancePct = tpl.heroClass === 'DAU_SI' ? 12 : 0;
  let regenHpPct = 0;
  let lifestealPct = 0;

  for (const sk of tpl.skills) {
    if (sk.category === 'PASSIVE' && sk.passiveStats) {
      dodgeChargesPerRound += sk.passiveStats.dodgeChargesPerRound ?? 0;
      reviveSelfOncePct = Math.max(reviveSelfOncePct, sk.passiveStats.reviveSelfOncePct ?? 0);
      stealAtkOnDeathPct += sk.passiveStats.stealAtkOnDeathPct ?? 0;
      if (sk.passiveStats.protectLowestAlly) protectLowestAlly = true;
      startRage += sk.passiveStats.startRage ?? 0;
      counterChancePct = Math.max(counterChancePct, sk.passiveStats.counterChancePct ?? 0);
      regenHpPct += sk.passiveStats.regenHpPct ?? 0;
      lifestealPct += sk.passiveStats.lifestealPct ?? 0;
    }
  }

  return {
    dodgeChargesPerRound,
    reviveSelfOncePct,
    stealAtkOnDeathPct,
    protectLowestAlly,
    startRage,
    counterChancePct,
    regenHpPct,
    lifestealPct,
  };
}

export function createEnemyBattleUnit(
  heroId: string,
  slotIndex: number,
  level: number,
  stars: number,
  statScale = 1,
  isBoss = false,
  overrideTitle?: string,
  customHeroes: HeroTemplate[] = []
): BattleUnit {
  const map = getHeroMap(customHeroes);
  const tpl = map[heroId] ?? BUILTIN_HERO_TEMPLATES[0];
  const specials = extractPassiveSpecials(tpl);
  const growth = (1 + (level - 1) * 0.075) * (1 + (stars - 1) * 0.13) * statScale;
  const maxHp = Math.round(tpl.baseStats.hp * growth * (isBoss ? 1.55 : 1));
  const atk = Math.round(tpl.baseStats.atk * growth * (isBoss ? 1.22 : 1));
  const def = Math.round(tpl.baseStats.def * (1 + (level - 1) * 0.055) * statScale);
  const spd = Math.round(tpl.baseStats.spd + Math.min(35, Math.floor(level / 4)));

  return {
    uid: `enemy_${slotIndex}_${tpl.id}`,
    side: 'ENEMY',
    slotIndex,
    heroId: tpl.id,
    name: isBoss ? `[BOSS] ${tpl.name}` : tpl.name,
    epithet: overrideTitle ?? tpl.epithet,
    rarity: tpl.rarity,
    faction: tpl.faction,
    heroClass: tpl.heroClass,
    level,
    stars,
    soulRefineLevel: stars >= 13 ? 3 : 0,
    skinId: null,
    eTalents: {},
    maxHp,
    hp: maxHp,
    atk,
    def,
    spd,
    crit: Math.min(68, tpl.baseStats.crit + stars),
    dmgRedPct: isBoss ? 18 : 6,
    ccImmunePct: isBoss ? 35 : 0,
    rage: Math.min(100, (isBoss ? 45 : 15) + Math.floor(specials.startRage * 0.5)),
    shield: 0,
    lifestealPct: Math.max(isBoss ? 10 : 0, specials.lifestealPct),
    counterChancePct: specials.counterChancePct,
    regenHpPct: specials.regenHpPct,
    dodgeChargesLeft: stars >= 10 ? specials.dodgeChargesPerRound : 0,
    dodgeChargesPerRound: stars >= 10 ? specials.dodgeChargesPerRound : 0,
    reviveSelfOncePct: stars >= 10 ? specials.reviveSelfOncePct : 0,
    selfRevivedUsed: false,
    stealAtkOnDeathPct: specials.stealAtkOnDeathPct,
    protectLowestAlly: specials.protectLowestAlly,
    turnStartSleepChancePct: 0,
    petGuardianShield: false,
    undyingTriggered: false,
    isBoss,
    statuses: [],
    statsRecord: {
      damageDealt: 0,
      healingDone: 0,
      damageTaken: 0,
      kills: 0,
    },
  };
}

/**
 * Chế Độ "Đấu Trí Cân Bằng" (Balanced PvP):
 * Mọi tướng (kể cả chưa mở khóa) đều được chuẩn hóa về E5 (15★) Lv.350, Luyện Hồn Cấp 5!
 */
export function buildBalancedPvpUnit(
  heroId: string,
  slotIndex: number,
  side: 'ALLY' | 'ENEMY',
  customHeroes: HeroTemplate[] = []
): BattleUnit {
  const map = getHeroMap(customHeroes);
  const tpl = map[heroId] ?? BUILTIN_HERO_TEMPLATES[0];
  const specials = extractPassiveSpecials(tpl);

  // Normalized E5 Lv.350 competitive stat curve (ignores rarity stat gap slightly so tactical synergy wins!)
  let hpPct = 25;
  let atkPct = 25;
  let defPct = 20;
  let spdAdd = 38;
  let critAdd = 22;
  let dmgRedPct = 22;
  let ccImmunePct = 30;

  for (const sk of tpl.skills) {
    if (sk.category === 'PASSIVE' && sk.passiveStats) {
      hpPct += sk.passiveStats.hpPct ?? 0;
      atkPct += sk.passiveStats.atkPct ?? 0;
      defPct += sk.passiveStats.defPct ?? 0;
      spdAdd += sk.passiveStats.spd ?? 0;
      critAdd += sk.passiveStats.crit ?? 0;
      dmgRedPct += sk.passiveStats.dmgRedPct ?? 0;
      ccImmunePct += sk.passiveStats.ccImmunePct ?? 0;
    }
  }

  // Normalize base stats across tiers to keep Lv.350 E5 fair while preserving class identity
  const normHpBase = Math.round((tpl.baseStats.hp * 0.55 + 2100) * 28);
  const normAtkBase = Math.round((tpl.baseStats.atk * 0.55 + 320) * 24);
  const normDefBase = Math.round((tpl.baseStats.def * 0.55 + 120) * 18);

  const maxHp = Math.round(normHpBase * (1 + hpPct / 100));
  const atk = Math.round(normAtkBase * (1 + atkPct / 100));
  const def = Math.round(normDefBase * (1 + defPct / 100));
  const spd = Math.round(tpl.baseStats.spd + spdAdd);

  return {
    uid: `${side.toLowerCase()}_bal_${slotIndex}_${tpl.id}`,
    side,
    slotIndex,
    heroId: tpl.id,
    name: tpl.name,
    epithet: tpl.epithet,
    rarity: tpl.rarity,
    faction: tpl.faction,
    heroClass: tpl.heroClass,
    level: 350,
    stars: 15, // E5
    soulRefineLevel: 5,
    skinId: null,
    eTalents: { 1: 1, 2: 1, 3: 0, 4: 0, 5: 0 },
    maxHp,
    hp: maxHp,
    atk,
    def,
    spd,
    crit: Math.min(88, tpl.baseStats.crit + critAdd),
    dmgRedPct: Math.min(65, dmgRedPct),
    ccImmunePct: Math.min(85, ccImmunePct),
    rage: Math.min(100, 30 + specials.startRage),
    shield: 0,
    lifestealPct: specials.lifestealPct + 8,
    counterChancePct: specials.counterChancePct,
    regenHpPct: specials.regenHpPct,
    dodgeChargesLeft: specials.dodgeChargesPerRound,
    dodgeChargesPerRound: specials.dodgeChargesPerRound,
    reviveSelfOncePct: specials.reviveSelfOncePct,
    selfRevivedUsed: false,
    stealAtkOnDeathPct: specials.stealAtkOnDeathPct,
    protectLowestAlly: specials.protectLowestAlly,
    turnStartSleepChancePct: 15,
    petGuardianShield: false,
    undyingTriggered: false,
    statuses: [],
    statsRecord: {
      damageDealt: 0,
      healingDone: 0,
      damageTaken: 0,
      kills: 0,
    },
  };
}

export interface BalancedPvpMetaPreset {
  id: string;
  name: string;
  strategyDesc: string;
  teamIds: string[];
  rewardDiamonds: number;
  rewardSoulStones: number;
}

export const BALANCED_PVP_META_PRESETS: BalancedPvpMetaPreset[] = [
  {
    id: 'meta_gorosei',
    name: 'Đội Hình Ngũ Lão Tinh & Chúa Tể Imu',
    strategyDesc: 'Khống chế diện rộng, độc chú cuối lượt, xóa khiên & cấm hồi sinh từ Ngai Vàng Trống.',
    teamIds: [
      'saturn_gyuki',
      'warcury_fengxi',
      'imu_sama',
      'gorosei_five',
      'mars_itsumade',
      'nusjuro_bakotsu',
    ],
    rewardDiamonds: 300,
    rewardSoulStones: 25,
  },
  {
    id: 'meta_joyboy',
    name: 'Đội Hình Haki Joy Boy & Vũ Khí Cổ Đại',
    strategyDesc: 'Emeth xóa sạch Buff & đẩy Nộ địch về 0, tạo Giáp Siêu cho Loki & Tướng Đôi dồn sát thương.',
    teamIds: [
      'emeth_joyboy',
      'loki_elbaf',
      'roger_whitebeard',
      'luffy_gear5',
      'dragon_revo',
      'vegapunk_stella',
    ],
    rewardDiamonds: 350,
    rewardSoulStones: 30,
  },
  {
    id: 'meta_diem_huyet',
    name: 'Đội Hình Điểm Huyệt & Thần Tị Tốc Chiến',
    strategyDesc: 'Shanks Red tốc độ số 1 game mở giao tranh xóa ẩn thân, Gunko gắn ấn +35% ST dồn kết liễu.',
    teamIds: [
      'garp_koby',
      'katakuri_v2',
      'shanks_red',
      'saint_gunko',
      'gol_d_roger',
      'uta',
    ],
    rewardDiamonds: 350,
    rewardSoulStones: 30,
  },
  {
    id: 'meta_egghead_yonko',
    name: 'Đội Hình Tứ Hoàng V2 & Chiến Tuyến Egghead',
    strategyDesc: 'Kuma V2 đỡ đòn cho chủ lực, Râu Đen V2 & Ryokugyu rút cạn Nộ đối phương.',
    teamIds: [
      'dorry_demon',
      'kuma_egghead',
      'blackbeard_v2',
      'luffy_bonney',
      'ryokugyu',
      'buggy_crossguild',
    ],
    rewardDiamonds: 300,
    rewardSoulStones: 25,
  },
];

/**
 * 8 Chapters x 10 Stages = 80 Campaign Stages
 */
export function getCampaignStageConfig(chapter: number, stage: number): {
  globalStage: number;
  isBossStage: boolean;
  theme: StageThemeId;
  enemies: BattleUnit[];
  rewards: BattleRewardBundle;
  recommendedPower: number;
  bossDialogue?: BossComicDialogue;
} {
  const globalStage = (chapter - 1) * 10 + stage;
  const isBossStage = stage === 5 || stage === 10;
  const chMeta = CAMPAIGN_CHAPTERS[Math.min(Math.max(0, chapter - 1), CAMPAIGN_CHAPTERS.length - 1)];

  const baseLevel = Math.max(1, Math.round(globalStage * 2.5));
  const stars = Math.min(15, 1 + Math.floor(globalStage / 6));
  const enemyCount = globalStage <= 2 ? 4 : globalStage <= 5 ? 5 : 6;
  const scale = 0.58 + globalStage * 0.045;

  const frontPool = [
    'kuma',
    'franky_shogun',
    'bartolomeo',
    'jinbe_wano',
    'zephyr',
    'yamato',
    'katakuri',
    'garp',
    'kaido_hybrid',
    's_shark',
    's_bear',
  ];
  const backPool = [
    'brook',
    'god_usopp',
    'nami_zeus',
    'magellan',
    'perona',
    'ace',
    'aokiji',
    'boa_hancock',
    'marco',
    'law_wano',
    'doflamingo',
    'kizaru',
    's_snake',
    'big_mom',
    'fujitora',
    'punk_atlas',
    'ryokugyu',
  ];

  const enemies: BattleUnit[] = [];
  const slots = [0, 1, 2, 3, 4, 5].slice(0, enemyCount);
  let chosenBossId = chMeta.bossHeroId;
  let chosenBossName = chMeta.bossTitle;

  for (const slot of slots) {
    const isMainBoss = isBossStage && slot === (enemyCount >= 4 ? 3 : 0);
    if (isMainBoss) {
      const bossId = stage === 10 ? chMeta.bossHeroId : frontPool[(chapter + 1) % frontPool.length];
      chosenBossId = bossId;
      const unit = createEnemyBattleUnit(
        bossId,
        slot,
        baseLevel + 3,
        Math.min(15, stars + 1),
        scale * 1.12,
        true,
        stage === 10 ? chMeta.bossTitle : 'Thuyền Phó Tinh Anh'
      );
      chosenBossName = unit.name.replace('[BOSS] ', '');
      enemies.push(unit);
    } else if (slot < 2) {
      const fId = frontPool[(globalStage + slot) % Math.min(frontPool.length, 2 + chapter)];
      enemies.push(createEnemyBattleUnit(fId, slot, baseLevel, stars, scale));
    } else {
      const bId = backPool[(globalStage * 2 + slot) % Math.min(backPool.length, 4 + chapter * 2)];
      enemies.push(createEnemyBattleUnit(bId, slot, baseLevel, stars, scale));
    }
  }

  const recommendedPower = enemies.reduce(
    (acc, u) => acc + Math.round(u.maxHp * 0.24 + u.atk * 3.5 + u.def * 2.2 + u.spd * 9),
    0
  );

  const rewards: BattleRewardBundle = {
    beli: Math.round((5000 + globalStage * 2500) * (isBossStage ? 1.85 : 1)),
    heroExp: Math.round((3600 + globalStage * 1800) * (isBossStage ? 1.75 : 1)),
    breakStones: isBossStage ? 30 + chapter * 20 : 10 + Math.floor(globalStage / 2),
    diamonds: stage === 10 ? 600 : stage === 5 ? 250 : 80,
    beerMugs: stage === 10 ? 3 : stage === 5 ? 1 : undefined,
    shipStones: isBossStage ? 15 + chapter * 5 : 4,
    soulRefineStones: isBossStage ? 12 + chapter * 3 : 3,
  };

  const chapterBossLines: Record<number, { bossLine: string; allyReply: string }> = {
    1: {
      bossLine: 'Kẻ yếu không có quyền chọn cách chết trên Đại Hải Trình! Hãy cho ta thấy kiếm ý của ngươi!',
      allyReply: 'Băng bọn ta nhất định sẽ vượt qua ngươi để tiến vào Grand Line!',
    },
    2: {
      bossLine: 'Sa mạc này là lãnh địa của ta! Mọi hy vọng của Alabasta đều sẽ hóa thành cát bụi!',
      allyReply: 'Ta sẽ đánh bay ngươi khỏi bầu trời vương quốc này, Crocodile!',
    },
    3: {
      bossLine: 'Con người không thể chống lại Sấm Sét! Ta chính là Chúa Trời của Skypiea!',
      allyReply: 'Cao su không sợ sét đâu! Chuông Vàng nhất định sẽ vang lên!',
    },
    4: {
      bossLine: 'Nhân danh Công Lý Bóng Tối CP9, không kẻ nào bước qua Cổng Công Lý mà sống sót!',
      allyReply: 'Dù phải tuyên chiến cả Thế Giới, bọn ta cũng mang đồng đội trở về!',
    },
    5: {
      bossLine: 'Dung nham Tuyệt Đối sẽ thiêu rụi mọi tàn dư Hải Tặc tại Tổng Bộ Marineford!',
      allyReply: 'Thời đại Hải Tặc sẽ không bao giờ tắt! Xung phong mở đường máu!',
    },
    6: {
      bossLine: 'Fufufu! Trong Lồng Chim này, kẻ thắng mới chính là Công Lý!',
      allyReply: 'Ta sẽ phá nát Lồng Chim bằng một đòn Gear 4!',
    },
    7: {
      bossLine: 'Worororo! Tân Tinh nhỏ bé mà dám thách thức Tứ Hoàng trên đỉnh Onigashima sao?!',
      allyReply: 'Ta là người sẽ vượt qua ngươi và trở thành Vua Hải Tặc!',
    },
    8: {
      bossLine: 'Côn trùng hạ giới dám chạm vào bí mật Thế Kỷ Trống tại Egghead ư?! Hủy diệt chúng!',
      allyReply: 'Nhịp trống Tự Do đã vang lên rồi! Ra khơi tới Elbaf thôi!',
    },
  };

  const bossDialogue: BossComicDialogue | undefined = isBossStage
    ? {
        bossHeroId: chosenBossId,
        bossName: chosenBossName,
        bossLine:
          (chapterBossLines[chapter] ?? chapterBossLines[1]).bossLine,
        allyReply:
          (chapterBossLines[chapter] ?? chapterBossLines[1]).allyReply,
      }
    : undefined;

  return {
    globalStage,
    isBossStage,
    theme: chMeta.theme,
    enemies,
    rewards,
    recommendedPower,
    bossDialogue,
  };
}

export function getAfkRatesPerHour(maxClearedGlobalStage: number): {
  beliPerHour: number;
  expPerHour: number;
  stonesPerHour: number;
  shipStonesPerHour: number;
} {
  const stageFactor = Math.max(1, maxClearedGlobalStage + 1);
  return {
    beliPerHour: 15000 + stageFactor * 4200,
    expPerHour: 12000 + stageFactor * 3200,
    stonesPerHour: 22 + stageFactor * 5,
    shipStonesPerHour: 8 + Math.floor(stageFactor * 1.2),
  };
}

/**
 * Nhà Ngục Impel Down (Infinite Tower)
 */
export function getImpelDownFloorConfig(floor: number): {
  enemies: BattleUnit[];
  rewards: BattleRewardBundle;
  recommendedPower: number;
} {
  const isMilestone = floor % 5 === 0;
  const level = Math.round(5 + floor * 3.3);
  const stars = Math.min(15, 1 + Math.floor(floor / 5));
  const scale = 0.65 + floor * 0.055;

  const roster = BUILTIN_HERO_TEMPLATES.map((h) => h.id);
  const enemies: BattleUnit[] = [];

  for (let slot = 0; slot < 6; slot++) {
    const heroId = isMilestone && slot === 3 ? 'magellan' : roster[(floor * 5 + slot * 7) % roster.length];
    const isBoss = isMilestone && slot === 3;
    enemies.push(
      createEnemyBattleUnit(
        heroId,
        slot,
        isBoss ? level + 4 : level,
        isBoss ? Math.min(15, stars + 1) : stars,
        scale,
        isBoss,
        isBoss ? `Cai Ngục Impel Down Tầng ${floor}` : undefined
      )
    );
  }

  const recommendedPower = enemies.reduce(
    (acc, u) => acc + Math.round(u.maxHp * 0.24 + u.atk * 3.5 + u.def * 2.2 + u.spd * 9),
    0
  );

  return {
    enemies,
    recommendedPower,
    rewards: {
      diamonds: isMilestone ? 350 + floor * 18 : 120 + floor * 10,
      breakStones: isMilestone ? 70 + floor * 7 : 25 + floor * 4,
      beli: 8000 + floor * 3000,
      universalShards: isMilestone ? 25 : 5,
      treasureStones: isMilestone ? 25 : 8,
      hakiStones: isMilestone ? 20 : 6,
      soulRefineStones: isMilestone ? 25 : 8,
      l3Chests: floor % 10 === 0 ? 1 : undefined,
    },
  };
}

export interface ArenaOpponent {
  id: string;
  captainName: string;
  crewName: string;
  points: number;
  power: number;
  enemies: BattleUnit[];
  rewardDiamonds: number;
  rewardArenaCoins: number;
  pointsGain: number;
}

export function getArenaOpponents(playerPoints: number): ArenaOpponent[] {
  const presets = [
    {
      id: 'arena_1',
      captainName: 'Siêu Tân Tinh Bartolomeo',
      crewName: 'Băng Barto Club',
      basePoints: 960,
      level: 10,
      stars: 2,
      scale: 0.65,
      team: ['bartolomeo', 'kuma', 'brook', 'god_usopp', 'nami_zeus', 'chopper_wano'],
    },
    {
      id: 'arena_2',
      captainName: 'Bác Sĩ Tử Thần Law',
      crewName: 'Băng Hải Tặc Trái Tim',
      basePoints: 1120,
      level: 25,
      stars: 4,
      scale: 0.88,
      team: ['jinbe_wano', 'eustass_kid', 'law_wano', 'sabo_flame', 'perona', 'marco'],
    },
    {
      id: 'arena_3',
      captainName: 'Tư Lệnh Ngọt Katakuri V2',
      crewName: 'Băng Hải Tặc Big Mom Thức Tỉnh',
      basePoints: 1310,
      level: 45,
      stars: 6,
      scale: 1.12,
      team: ['katakuri_v2', 'yamato', 'big_mom', 'doflamingo', 'boa_hancock', 'kozuki_hiyori'],
    },
    {
      id: 'arena_4',
      captainName: 'Thủy Sư Đô Đốc Akainu',
      crewName: 'Tổng Bộ Hải Quân Tân Thế Giới',
      basePoints: 1560,
      level: 70,
      stars: 9,
      scale: 1.38,
      team: ['garp_koby', 'sengoku', 'akainu', 'kizaru', 'ryokugyu', 'fujitora'],
    },
    {
      id: 'arena_5',
      captainName: 'Tứ Hoàng Tóc Đỏ Shanks (Red)',
      crewName: 'Băng Hải Tặc Tóc Đỏ Thần Tị',
      basePoints: 1850,
      level: 100,
      stars: 12,
      scale: 1.65,
      team: ['loki_elbaf', 'whitebeard', 'shanks_red', 'mihawk', 'uta', 'rayleigh'],
    },
    {
      id: 'arena_6',
      captainName: 'Chúa Tể Imu & Ngũ Lão Tinh',
      crewName: 'Thánh Địa Mary Geoise (Meta SP E5)',
      basePoints: 2350,
      level: 155,
      stars: 15,
      scale: 2.15,
      team: ['emeth_joyboy', 'roger_whitebeard', 'imu_sama', 'gorosei_five', 'dragon_revo', 'nusjuro_bakotsu'],
    },
  ];

  return presets.map((p, idx) => {
    const enemies = p.team.map((hId, slot) =>
      createEnemyBattleUnit(hId, slot, p.level, p.stars, p.scale, slot === 2)
    );
    const power = enemies.reduce(
      (acc, u) => acc + Math.round(u.maxHp * 0.24 + u.atk * 3.5 + u.def * 2.2 + u.spd * 9),
      0
    );
    const diffBonus = Math.max(14, Math.round(24 + (p.basePoints - playerPoints) * 0.03));
    return {
      id: p.id,
      captainName: p.captainName,
      crewName: p.crewName,
      points: p.basePoints,
      power,
      enemies,
      rewardDiamonds: 100 + idx * 50,
      rewardArenaCoins: 150 + idx * 80,
      pointsGain: diffBonus,
    };
  });
}

/**
 * 3 Phó Bản Tài Nguyên Hằng Ngày
 */
export function getResourceDungeonConfig(
  kind: 'BELI' | 'EXP' | 'SHARD',
  playerStageProgress: number
): {
  title: string;
  enemies: BattleUnit[];
  rewards: BattleRewardBundle;
} {
  const lv = Math.max(6, Math.round(8 + playerStageProgress * 1.6));
  const stars = Math.min(12, 1 + Math.floor(playerStageProgress / 10));
  const scale = 0.62 + playerStageProgress * 0.025;

  const teamMap: Record<'BELI' | 'EXP' | 'SHARD', string[]> = {
    BELI: ['golden_tesoro', 'buggy_crossguild', 'crocodile', 'doflamingo', 'nami_zeus', 'franky_shogun'],
    EXP: ['sengoku', 'zephyr', 'garp', 'aokiji', 'kuma_egghead', 'vegapunk_stella'],
    SHARD: ['s_hawk', 's_snake', 's_shark', 's_bear', 'punk_atlas', 'lilith_punk02'],
  };

  const enemies = teamMap[kind].map((id, slot) =>
    createEnemyBattleUnit(id, slot, lv, stars, scale, slot === 0)
  );

  const mult = 1 + playerStageProgress * 0.15;
  const rewards: BattleRewardBundle =
    kind === 'BELI'
      ? { beli: Math.round(85000 * mult), treasureStones: 18 }
      : kind === 'EXP'
        ? { heroExp: Math.round(75000 * mult), breakStones: Math.round(45 * mult), soulRefineStones: 15 }
        : { universalShards: Math.round(35 + playerStageProgress), hakiStones: 20, guildCoins: 180 };

  const titles = {
    BELI: 'Phó Bản Kho Vàng Gran Tesoro',
    EXP: 'Phó Bản Huấn Luyện Hải Quân & Egghead',
    SHARD: 'Phó Bản Đảo Thử Thách 4 Seraphim',
  };

  return { title: titles[kind], enemies, rewards };
}

/**
 * Săn Boss Thế Giới (Liên Minh Tứ Hoàng Kaido & Big Mom)
 */
export function getWorldBossConfig(): {
  enemies: BattleUnit[];
} {
  const kaido = createEnemyBattleUnit(
    'kaido_hybrid',
    0,
    180,
    15,
    3.5,
    true,
    'Boss Thế Giới: Tứ Hoàng Kaido'
  );
  kaido.maxHp = 5_000_000;
  kaido.hp = 5_000_000;

  const bigMom = createEnemyBattleUnit(
    'big_mom',
    1,
    180,
    15,
    3.2,
    true,
    'Boss Thế Giới: Tứ Hoàng Big Mom'
  );
  bigMom.maxHp = 4_500_000;
  bigMom.hp = 4_500_000;

  const king = createEnemyBattleUnit('king_wildfire', 2, 130, 10, 1.5, false);
  const katakuri = createEnemyBattleUnit('katakuri_v2', 3, 130, 10, 1.5, false);

  return { enemies: [kaido, bigMom, king, katakuri] };
}
