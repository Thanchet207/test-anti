import { getAllHeroes, getHeroMap, RARITY_META } from '../data/heroes';
import { HERO_SKINS } from '../data/skins';
import {
  getPuppetKey,
  makeDefaultTalentBook,
  makeDefaultVoidImprint,
} from '../data/treasuresAndPuppets';
import type {
  ChatLineItem,
  DispatchBountyQuest,
  EquipSlot,
  EquipmentItem,
  FactionType,
  GameSaveState,
  GiftcodeDefinition,
  HeroTemplate,
  MailMessage,
  OwnedDevilFruit,
  OwnedHero,
  Rarity,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'htht_full_save_v2';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Built-in Official Giftcodes (V2 + V3 + V4 Chuẩn Bản Gốc & Lính Chì):
 */
export const BUILTIN_GIFTCODES: GiftcodeDefinition[] = [
  {
    code: 'LINHCHI2026',
    description:
      'Quà Ra Mắt Phôi Lính Chì 3D (5 Lính Chì 10★, 10 Lính Chì 6★, 5 Rương L1/L2/L3, 30.000 KC)',
    rewards: {
      grantPuppet10Star: 5,
      grantPuppet6Star: 10,
      l1Chests: 5,
      l2Chests: 5,
      l3Chests: 5,
      diamonds: 30_000,
    },
  },
  {
    code: 'BAKHITUDO',
    description:
      'Siêu Quà Bản Mở Rộng Bá Khí Tự Do (15 Rương L3 Tự Chọn 25 Tướng Mới, 500 Bia, 200 Dép, 50.000 KC)',
    rewards: {
      l3Chests: 15,
      beerMugs: 500,
      luffySandals: 200,
      diamonds: 50_000,
    },
  },
  {
    code: 'BKTD2511',
    description: 'Gói Thần Thú & Mộng Cảnh (Pet U Linh Mã SP, Trái Ngủ +10, 500 Đá Luyện Hồn)',
    rewards: {
      unlockPetId: 'u_linh_ma',
      grantDevilFruit: { templateId: 'trai_ngu_con_mat', level: 10 },
      soulRefineStones: 500,
      grantPuppet10Star: 2,
    },
  },
  {
    code: 'NGULAOTINH',
    description: 'Đặc Quyền Thánh Địa Mary Geoise (Mở Khóa Bộ 5 Ngũ Lão Tinh + 100.000.000 Beli)',
    rewards: {
      grantGoroseiShards: 100,
      beli: 100_000_000,
    },
  },
  {
    code: 'HTHTVIP',
    description: 'Gói VIP Huyền Thoại Hải Tặc (Beli 72H, 50 Thùng Bia, 50 Dép Luffy, 20.000 KC)',
    rewards: {
      beli: 1_500_000,
      diamonds: 20_000,
      beerMugs: 50,
      luffySandals: 50,
      wheelCoins: 30,
      universalShards: 120,
    },
  },
  {
    code: 'LUFFYNIKA',
    description: 'Quà Thức Tỉnh Thần Mặt Trời Nika',
    rewards: {
      diamonds: 15_000,
      beerMugs: 30,
      luffySandals: 30,
      treasureStones: 150,
      hakiStones: 150,
    },
  },
  {
    code: 'VUAAHITAC',
    description: 'Kho Báu Vua Hải Tặc One Piece',
    rewards: {
      beli: 1_200_000,
      diamonds: 20_000,
      beerMugs: 50,
      wheelCoins: 30,
      shipStones: 200,
    },
  },
  {
    code: 'VUAHAITAC',
    description: 'Kho Báu Laugh Tale Đặc Biệt',
    rewards: {
      beli: 1_000_000,
      diamonds: 10_000,
      luffySandals: 25,
      breakStones: 500,
    },
  },
  {
    code: 'TANTHU2026',
    description: 'Quà Tân Thủ Đại Hải Trình 2026',
    rewards: {
      beli: 800_000,
      diamonds: 12_000,
      heroExp: 500_000,
      breakStones: 400,
      beerMugs: 20,
      wheelCoins: 20,
    },
  },
  {
    code: 'HUYENTHOAIHAITAC',
    description: 'Code Chính Thức Huyền Thoại Hải Tặc (Pet Cá Sấu Chuối, 50 Bia, 50 Dép, 25.000 KC)',
    rewards: {
      unlockPetId: 'ca_sau_chuoi',
      beerMugs: 50,
      luffySandals: 50,
      diamonds: 25_000,
      grantPuppet6Star: 4,
    },
  },
  {
    code: 'HAITACDAICHIEN',
    description: 'Code Hải Tặc Đại Chiến (Pet Thanh Long SP, 3 Rương L3, 30.000 KC)',
    rewards: {
      unlockPetId: 'blue_dragon',
      l3Chests: 3,
      l2Chests: 2,
      diamonds: 30_000,
      soulRefineStones: 250,
    },
  },
  {
    code: 'HTDC999',
    description: 'Gói Tri Ân Thuyền Trưởng (9.999 KC, 30 Thùng Bia, 20 Xu Vòng Quay)',
    rewards: {
      diamonds: 9_999,
      beerMugs: 30,
      wheelCoins: 20,
      treasureStones: 120,
    },
  },
  {
    code: 'LIKEPAGE999K',
    description: 'Mốc Fanpage 999K Thuyền Trưởng (Lính Chì 10★, 15.000 KC, 1.000.000 Beli)',
    rewards: {
      grantPuppet10Star: 1,
      diamonds: 15_000,
      beli: 1_000_000,
      shipStones: 180,
    },
  },
  {
    code: 'TANHTDC888',
    description: 'Gói Khởi Hành Tân Thế Giới (8.888 KC, 25 Dép Luffy, 100 Mảnh Vạn Năng)',
    rewards: {
      diamonds: 8_888,
      luffySandals: 25,
      universalShards: 100,
      breakStones: 350,
    },
  },
];

export function makeDefaultOwnedHero(heroId: string, level = 1, stars?: number): OwnedHero {
  const heroMap = getHeroMap();
  const tpl = heroMap[heroId];
  const resolvedStars = stars ?? tpl?.initialStars ?? 5;

  return {
    heroId,
    level,
    ascension: 0,
    stars: resolvedStars,
    eTalents: {},
    treasureStars: 0,
    equippedTreasureId: null,
    haki: {
      unlocked: false,
      type: 'VU_TRANG',
      rarity: 'S',
      atkPct: 0,
      hpPct: 0,
      extraStat: 'CRIT',
      extraVal: 0,
    },
    soulRefineLevel: 0,
    voidImprint: makeDefaultVoidImprint(),
    talentBook: makeDefaultTalentBook(),
    equippedSkinId: null,
    locked: false,
    favorite: false,
    spentBeli: 0,
    spentExp: 0,
    spentStones: 0,
    spentTreasureStones: 0,
    spentHakiStones: 0,
    spentSoulRefineStones: 0,
  };
}

/**
 * Computes guaranteed 100% resource refund when Rebirthing / Resetting a hero to Lv.1,
 * taking the max of tracked `spent*` counters and exact cumulative formula costs (so starter/gifted heroes also refund 100%).
 */
export function recalculateHeroRefund(owned: OwnedHero): {
  beli: number;
  heroExp: number;
  breakStones: number;
  treasureStones: number;
  hakiStones: number;
  soulRefineStones: number;
  tenStarPuppets: number;
} {
  let formulaBeli = 0;
  let formulaExp = 0;
  for (let lv = 1; lv < owned.level; lv++) {
    formulaBeli += Math.floor(420 + lv * 175 + Math.pow(lv, 1.52) * 26);
    formulaExp += Math.floor(280 + lv * 145 + Math.pow(lv, 1.48) * 22);
  }

  const ascStonesTable = [0, 50, 120, 280, 550, 1000, 1800];
  const ascBeliTable = [0, 10000, 25000, 60000, 130000, 280000, 550000];
  let formulaBreakStones = 0;
  for (let a = 1; a <= Math.min(6, owned.ascension); a++) {
    formulaBreakStones += ascStonesTable[a] ?? 0;
    formulaBeli += ascBeliTable[a] ?? 0;
  }

  if (owned.talentBook) {
    const p1Sum = owned.talentBook.page1Levels.reduce((acc, v) => acc + v, 0);
    formulaBreakStones += p1Sum * 30 + owned.talentBook.page2Level * 50;
  }

  let formulaTreasureStones = 0;
  for (let t = 0; t < owned.treasureStars; t++) {
    formulaBeli += 15000 + t * 18000;
    formulaTreasureStones += 20 + t * 15;
  }

  const soulStonesTable = [25, 50, 80, 120, 180];
  const soulBeliTable = [30000, 60000, 100000, 150000, 220000];
  let formulaSoulStones = 0;
  for (let s = 0; s < Math.min(5, owned.soulRefineLevel ?? 0); s++) {
    formulaSoulStones += soulStonesTable[s] ?? 0;
    formulaBeli += soulBeliTable[s] ?? 0;
  }

  let tenStarPuppets = 0;
  if (owned.voidImprint) {
    const vi = owned.voidImprint;
    for (let i = 0; i < vi.atkNode; i++) formulaSoulStones += 10 + Math.floor(i * 3.5);
    for (let i = 0; i < vi.defNode; i++) formulaSoulStones += 10 + Math.floor(i * 3.5);
    for (let i = 0; i < vi.powerNode; i++) formulaSoulStones += 25 + i * 12;
    for (let i = 0; i < vi.windNode; i++) formulaSoulStones += 25 + i * 12;
    const vCoreStones = [0, 80, 140, 220, 320];
    for (let c = 1; c <= Math.min(4, vi.coreVLevel); c++) {
      formulaSoulStones += vCoreStones[c] ?? 0;
      tenStarPuppets += 1;
    }
  }

  return {
    beli: Math.max(owned.spentBeli ?? 0, formulaBeli),
    heroExp: Math.max(owned.spentExp ?? 0, formulaExp),
    breakStones: Math.max(owned.spentStones ?? 0, formulaBreakStones),
    treasureStones: Math.max(owned.spentTreasureStones ?? 0, formulaTreasureStones),
    hakiStones: Math.max(owned.spentHakiStones ?? 0, owned.haki?.unlocked ? 20 : 0),
    soulRefineStones: Math.max(owned.spentSoulRefineStones ?? 0, formulaSoulStones),
    tenStarPuppets,
  };
}

export function generateDispatchBountyQuests(): DispatchBountyQuest[] {
  const pool: Omit<DispatchBountyQuest, 'id' | 'completed'>[] = [
    { title: 'Tuần Tra Vịnh Làng Cối Xay Gió', stars: 1, rewardDiamonds: 35 },
    { title: 'Hộ Tống Tàu Buôn Nhà Hàng Baratie', stars: 2, rewardDiamonds: 60, rewardHeroShards: 10 },
    { title: 'Giải Cứu Ngôi Làng Cocoyasi', stars: 3, rewardDiamonds: 100, rewardTreasureStones: 15 },
    { title: 'Truy Bắt Tàn Quân Baroque Works', stars: 4, rewardDiamonds: 160, rewardBeerMugs: 1 },
    { title: 'Khám Phá Phế Tích Vàng Shandora', stars: 5, rewardDiamonds: 260, rewardTreasureStones: 30 },
    { title: 'Đột Nhập Kho Báu Pháo Đài G-8', stars: 6, rewardDiamonds: 450, rewardBeerMugs: 2 },
    { title: 'Mật Lệnh Tứ Hoàng: Giải Mã Poneglyph Đỏ', stars: 7, rewardDiamonds: 800, rewardTreasureStones: 60, rewardBeerMugs: 3 },
  ];
  return [0, 1, 2, 3, 4].map((idx) => {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return {
      ...pick,
      id: `bounty_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      completed: false,
    };
  });
}

function createInitialMails(): MailMessage[] {
  return [
    {
      id: 'mail_welcome_v4',
      title: 'Quà Mừng Sảnh Bãi Biển Thousand Sunny & Phôi Chibi 3D!',
      sender: 'Tổng Bộ Hải Tặc',
      body: 'Chào mừng Thuyền Trưởng! Tặng kèm Phôi Lính Chì 6★ & 10★, Thùng Bia, Rương L1/L2 và Kim Cương để trải nghiệm Thức Tỉnh & Ấn Ký V1–V4 ngay!',
      createdAt: Date.now() - 120_000,
      read: false,
      claimed: false,
      rewards: {
        diamonds: 5000,
        beli: 500_000,
        beerMugs: 10,
        l1Chests: 2,
        l2Chests: 1,
        grantPuppet6Star: 2,
        grantPuppet10Star: 1,
      },
    },
    {
      id: 'mail_tips_codes',
      title: 'Danh Sách Mã Giftcode VIP Toàn Server',
      sender: 'Nami Hoa Tiêu',
      body: 'Nhập ngay tại Sự Kiện -> Giftcode: LINHCHI2026, BAKHITUDO, BKTD2511, NGULAOTINH, HTHTVIP để nhận trọn bộ Tướng SP, Pet U Linh Mã và Lính Chì 10★!',
      createdAt: Date.now() - 60_000,
      read: false,
      claimed: false,
      rewards: {
        diamonds: 1888,
        wheelCoins: 10,
        soulRefineStones: 50,
      },
    },
  ];
}

function createInitialChatHistory(): ChatLineItem[] {
  return [
    {
      id: 'c1',
      sender: 'Hệ Thống',
      vip: 20,
      text: '[Thông báo] Thuyền Trưởng Roger vừa thức tỉnh Shanks Film Red lên Ấn Ký Lõi V4!',
      channel: 'HE_THONG',
    },
    {
      id: 'c2',
      sender: 'Ace Hỏa Quyền',
      vip: 8,
      text: 'Anh em nhớ vào Sự Kiện nhập mã LINHCHI2026 và BAKHITUDO nhận 15 Rương L3 nhé!',
      channel: 'THE_GIOI',
    },
    {
      id: 'c3',
      sender: 'Nami Tiểu Thư',
      vip: 12,
      text: 'Tiệm đồ ghép 3 trang bị Tím lên Vàng rồi lên Cam lực chiến tăng vọt luôn!',
      channel: 'HAM_DOI',
    },
  ];
}

export function createInitialSaveState(): GameSaveState {
  // Core 6-hero lineup (5★) + starter 1★–4★ low-tier heroes so Huyết Tế & Luyện Tướng work right away!
  const starterMainIds = [
    'luffy_snakeman',
    'sanji_germa',
    'jinbe_wano',
    'nami_zeus',
    'brook',
    'god_usopp',
  ];
  const starterLowTierIds = [
    'tan_binh_hai_quan', // 1★
    'thuy_thu_hai_tac', // 1★
    'phao_thu_hai_quan', // 2★
    'alvida_iron', // 3★
    'morgan_axe', // 3★
    'coby_marine', // 4★
    'buggy_east', // 4★
    'arlong_saw', // 4★
  ];

  const ownedHeroes: Record<string, OwnedHero> = {};
  for (const id of starterMainIds) {
    const isSS = id === 'luffy_snakeman' || id === 'sanji_germa' || id === 'jinbe_wano';
    ownedHeroes[id] = makeDefaultOwnedHero(id, isSS ? 25 : 15, 5);
  }
  for (const id of starterLowTierIds) {
    ownedHeroes[id] = makeDefaultOwnedHero(id, 1);
  }

  const starterGear: EquipmentItem[] = [
    {
      uid: 'eq_v4_1',
      name: 'Danh Kiếm Hòa Đạo Nhất Văn',
      slot: 'WEAPON',
      rarity: 'SS',
      enhanceLevel: 2,
      equippedHeroId: 'luffy_snakeman',
    },
    {
      uid: 'eq_v4_2',
      name: 'Áo Choàng Thuyền Trưởng Đỏ',
      slot: 'CLOAK',
      rarity: 'SS',
      enhanceLevel: 2,
      equippedHeroId: 'jinbe_wano',
    },
    {
      uid: 'eq_v4_3',
      name: 'Nhẫn La Bàn Log Pose',
      slot: 'RING',
      rarity: 'S',
      enhanceLevel: 1,
      equippedHeroId: 'sanji_germa',
    },
    {
      uid: 'eq_v4_4',
      name: 'Ủng Chiến Raid Suit',
      slot: 'BOOTS',
      rarity: 'SS',
      enhanceLevel: 1,
      equippedHeroId: 'sanji_germa',
    },
    // Starter lower-tier gear for Blacksmith 3-to-1 Forge demo!
    { uid: 'eq_forge_b1', name: 'Đao Thủy Thủ Đông Hải', slot: 'WEAPON', rarity: 'B', enhanceLevel: 0, equippedHeroId: null },
    { uid: 'eq_forge_b2', name: 'Đao Thủy Thủ Đông Hải', slot: 'WEAPON', rarity: 'B', enhanceLevel: 0, equippedHeroId: null },
    { uid: 'eq_forge_b3', name: 'Áo Thủy Thủ Tân Binh', slot: 'CLOAK', rarity: 'B', enhanceLevel: 0, equippedHeroId: null },
    { uid: 'eq_forge_a1', name: 'Trường Đao Tinh Anh', slot: 'WEAPON', rarity: 'A', enhanceLevel: 0, equippedHeroId: null },
    { uid: 'eq_forge_a2', name: 'Giáp Hải Quân Tinh Anh', slot: 'CLOAK', rarity: 'A', enhanceLevel: 0, equippedHeroId: null },
    { uid: 'eq_forge_a3', name: 'Giày Đạp Sóng Tinh Anh', slot: 'BOOTS', rarity: 'A', enhanceLevel: 0, equippedHeroId: null },
  ];

  const starterFruits: OwnedDevilFruit[] = [
    {
      uid: 'df_starter_1',
      templateId: 'trai_loi_than',
      level: 1,
      equippedHeroId: null,
    },
  ];

  const starterPuppets: Record<string, number> = {
    [getPuppetKey('NHANH_NHEN', 5)]: 3,
    [getPuppetKey('BEN_BI', 5)]: 2,
    [getPuppetKey('CHINH_XAC', 5)]: 2,
    [getPuppetKey('SINH_KHI', 5)]: 2,
    [getPuppetKey('THONG_MINH', 5)]: 1,
    [getPuppetKey('MINH_MAN', 5)]: 1,
    [getPuppetKey('NHANH_NHEN', 6)]: 2,
    [getPuppetKey('BEN_BI', 6)]: 1,
    [getPuppetKey('ALL', 6)]: 2,
    [getPuppetKey('ALL', 9)]: 2,
    [getPuppetKey('ALL', 10)]: 2,
  };

  const freeSkins = HERO_SKINS.filter((s) => s.unlockDiamonds === 0).map((s) => s.id);
  const initialAfkTime = Date.now() - 60 * 60 * 1000;

  return {
    version: 4,
    captainName: 'Thuyền Trưởng Mũ Rơm',
    captainLevel: 35,
    vipLevel: 6,
    heroBagCapacity: 150,
    soundEnabled: true,
    musicEnabled: true,
    adminUnlocked: false,
    resources: {
      beli: 850_000,
      diamonds: 15_000,
      heroExp: 450_000,
      breakStones: 650,
      beerMugs: 30,
      luffySandals: 20,
      normalTickets: 25,
      friendHearts: 160,
      wheelCoins: 20,
      treasureStones: 120,
      hakiStones: 100,
      shipStones: 120,
      pirateSouls: 1200,
      arenaCoins: 500,
      guildCoins: 800,
      mazeCoins: 600,
      greatPirateCoins: 400,
      universalShards: 150,
      l1Chests: 2,
      l2Chests: 1,
      l3Chests: 3,
      soulRefineStones: 180,
    },
    puppets: starterPuppets,
    ownedTreasures: ['mu_mihawk', 'nhan_hoa_robin'],
    shards: {
      luffy_snakeman: 50,
      sanji_germa: 35,
      coby_marine: 30,
      mihawk: 20,
    },
    duplicates: {
      tan_binh_hai_quan: 3,
      thuy_thu_hai_tac: 2,
      alvida_iron: 2,
      coby_marine: 3,
    },
    ownedHeroes,
    devilFruits: starterFruits,
    unlockedSkins: freeSkins,
    pets: {
      unlockedLevels: {
        u_linh_ma: 0,
        blue_dragon: 0,
        ca_sau_chuoi: 0,
        laboon_chien_giap: 0,
        hoa_dieu_south_bird: 1,
      },
      activePetId: 'hoa_dieu_south_bird',
    },
    balancedPvp: {
      selectedTeam: [
        'rocks_d_xebec',
        'emeth_joyboy',
        'loki_elbaf',
        'imu_sama',
        'dragon_revo',
        'whitebeard_prime',
      ],
      wins: 0,
    },
    customHeroes: [],
    customGiftcodes: [],
    claimedGiftcodes: [],
    claimedQuests: [],
    claimedAchievements: [],
    lobbyEvents: {
      claimedServer7Days: [],
      claimedLogin7Days: [],
      claimedMonthlyDays: [],
      cakeWishSelectedReward: 'PUPPET_6',
      cakeWishClaimedDate: '',
      dicePosition: 0,
      diceLaps: 0,
      diceFreeDate: '',
      opExploreSteps: 0,
      bigMomCandies: 15,
      lobbyTheme: 'SUNNY_BEACH',
      welcomeCaptainClaimed: false,
    },
    mails: createInitialMails(),
    dispatchQuests: generateDispatchBountyQuests(),
    chatHistory: createInitialChatHistory(),
    equipment: starterGear,
    formation: [
      'jinbe_wano',
      'luffy_snakeman',
      'sanji_germa',
      'brook',
      'god_usopp',
      'nami_zeus',
    ],
    ships: {
      unlockedLevels: {
        going_merry: 1,
        thousand_sunny: 1,
        polar_tang: 0,
        moby_dick: 0,
        ark_maxim: 0,
        red_force: 0,
        oro_jackson: 0,
        perfume_yuda: 0,
        germa_66: 0,
      },
      activeShipId: 'thousand_sunny',
    },
    guildTech: {
      KIEM_SI: { hpLv: 1, atkLv: 1, spdLv: 0 },
      DAU_SI: { hpLv: 1, atkLv: 1, spdLv: 0 },
      XA_THU: { hpLv: 0, atkLv: 0, spdLv: 0 },
      CHI_HUY: { hpLv: 0, atkLv: 0, spdLv: 0 },
      HO_TRO: { hpLv: 0, atkLv: 0, spdLv: 0 },
    },
    campaign: {
      chapter: 1,
      stage: 1,
      maxClearedGlobalStage: 0,
      lastAfkTimestamp: initialAfkTime,
      quickAfkDate: todayIsoDate(),
      quickAfkUsedToday: 0,
    },
    gacha: {
      advPity: 0,
      factionPity: 0,
      totalPulls: 0,
      recentHistory: [],
    },
    impelDown: {
      floor: 1,
    },
    arena: {
      points: 1000,
      challengesToday: 0,
      challengeDate: todayIsoDate(),
    },
    dailyDungeons: {
      date: todayIsoDate(),
      beliRaidsUsed: 0,
      expRaidsUsed: 0,
      shardRaidsUsed: 0,
      worldBossAttemptsUsed: 0,
      worldBossTotalDamage: 0,
    },
    luckyWheel: {
      seedOffset: 1,
    },
  };
}

export function loadSaveState(): GameSaveState {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    return validateAndNormalizeSave(parsed);
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: GameSaveState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // safe ignore on storage quota
  }
}

export function validateAndNormalizeSave(parsed: Partial<GameSaveState>): GameSaveState {
  const fallback = createInitialSaveState();
  if (!parsed || typeof parsed !== 'object' || !parsed.resources || !parsed.ownedHeroes) {
    throw new Error('Mã Save JSON không hợp lệ hoặc thiếu dữ liệu cốt lõi.');
  }

  const customHeroes = Array.isArray(parsed.customHeroes) ? parsed.customHeroes : [];
  const heroMap = getHeroMap(customHeroes);

  const normalizedOwned: Record<string, OwnedHero> = {};
  for (const [id, oh] of Object.entries(parsed.ownedHeroes)) {
    if (!heroMap[id] || !oh) continue;
    const def = makeDefaultOwnedHero(id, oh.level ?? 1, oh.stars);
    normalizedOwned[id] = {
      ...def,
      ...oh,
      soulRefineLevel: oh.soulRefineLevel ?? 0,
      voidImprint: oh.voidImprint ?? makeDefaultVoidImprint(),
      talentBook: oh.talentBook ?? makeDefaultTalentBook(),
      equippedTreasureId: oh.equippedTreasureId ?? null,
      equippedSkinId: oh.equippedSkinId ?? null,
      locked: Boolean(oh.locked),
      favorite: Boolean(oh.favorite),
      spentSoulRefineStones: oh.spentSoulRefineStones ?? 0,
      eTalents: oh.eTalents ?? {},
      haki: oh.haki ?? def.haki,
    };
  }

  if (Object.keys(normalizedOwned).length === 0) {
    Object.assign(normalizedOwned, fallback.ownedHeroes);
  }

  const formation: (string | null)[] = Array.isArray(parsed.formation)
    ? [0, 1, 2, 3, 4, 5].map((i) => {
        const id = parsed.formation?.[i] ?? null;
        return id && heroMap[id] && normalizedOwned[id] ? id : null;
      })
    : fallback.formation;

  if (!formation.some(Boolean)) {
    const firstId = Object.keys(normalizedOwned)[0];
    if (firstId) formation[0] = firstId;
  }

  const mergedUnlockedSkins = Array.from(
    new Set([
      ...fallback.unlockedSkins,
      ...(Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : []),
    ])
  );

  const balancedTeam =
    Array.isArray(parsed.balancedPvp?.selectedTeam) &&
    parsed.balancedPvp.selectedTeam.filter((id) => Boolean(heroMap[id])).length === 6
      ? parsed.balancedPvp.selectedTeam
      : fallback.balancedPvp.selectedTeam;

  return {
    version: 4,
    captainName: typeof parsed.captainName === 'string' ? parsed.captainName : fallback.captainName,
    captainLevel: parsed.captainLevel ?? fallback.captainLevel,
    vipLevel: parsed.vipLevel ?? fallback.vipLevel,
    heroBagCapacity: parsed.heroBagCapacity ?? fallback.heroBagCapacity,
    soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
    adminUnlocked: Boolean(parsed.adminUnlocked),
    resources: {
      ...fallback.resources,
      ...parsed.resources,
    },
    puppets: parsed.puppets ? { ...fallback.puppets, ...parsed.puppets } : fallback.puppets,
    ownedTreasures: Array.isArray(parsed.ownedTreasures)
      ? parsed.ownedTreasures
      : fallback.ownedTreasures,
    shards: parsed.shards ?? {},
    duplicates: parsed.duplicates ?? {},
    ownedHeroes: normalizedOwned,
    devilFruits: Array.isArray(parsed.devilFruits) ? parsed.devilFruits : fallback.devilFruits,
    unlockedSkins: mergedUnlockedSkins,
    pets: {
      ...fallback.pets,
      ...(parsed.pets ?? {}),
      unlockedLevels: {
        ...fallback.pets.unlockedLevels,
        ...(parsed.pets?.unlockedLevels ?? {}),
      },
    },
    balancedPvp: {
      selectedTeam: balancedTeam,
      wins: parsed.balancedPvp?.wins ?? 0,
    },
    customHeroes,
    customGiftcodes: Array.isArray(parsed.customGiftcodes) ? parsed.customGiftcodes : [],
    claimedGiftcodes: Array.isArray(parsed.claimedGiftcodes) ? parsed.claimedGiftcodes : [],
    claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : [],
    claimedAchievements: Array.isArray(parsed.claimedAchievements)
      ? parsed.claimedAchievements
      : [],
    lobbyEvents: {
      ...fallback.lobbyEvents,
      ...(parsed.lobbyEvents ?? {}),
    },
    mails: Array.isArray(parsed.mails) ? parsed.mails : fallback.mails,
    dispatchQuests:
      Array.isArray(parsed.dispatchQuests) && parsed.dispatchQuests.length > 0
        ? parsed.dispatchQuests
        : fallback.dispatchQuests,
    chatHistory:
      Array.isArray(parsed.chatHistory) && parsed.chatHistory.length > 0
        ? parsed.chatHistory
        : fallback.chatHistory,
    equipment: Array.isArray(parsed.equipment) ? parsed.equipment : fallback.equipment,
    formation,
    ships: {
      ...fallback.ships,
      ...(parsed.ships ?? {}),
      unlockedLevels: {
        ...fallback.ships.unlockedLevels,
        ...(parsed.ships?.unlockedLevels ?? {}),
      },
    },
    guildTech: {
      ...fallback.guildTech,
      ...(parsed.guildTech ?? {}),
    },
    campaign: {
      ...fallback.campaign,
      ...(parsed.campaign ?? {}),
    },
    gacha: {
      ...fallback.gacha,
      ...(parsed.gacha ?? {}),
    },
    impelDown: {
      ...fallback.impelDown,
      ...(parsed.impelDown ?? {}),
    },
    arena: {
      ...fallback.arena,
      ...(parsed.arena ?? {}),
    },
    dailyDungeons: {
      ...fallback.dailyDungeons,
      ...(parsed.dailyDungeons ?? {}),
    },
    luckyWheel: {
      ...fallback.luckyWheel,
      ...(parsed.luckyWheel ?? {}),
    },
  };
}

// ==================== 4-GATE TAVERN GACHA ENGINE (1★–5★: C -> SP) ====================

export type GachaGateType = 'NORMAL' | 'ADVANCED' | 'FACTION' | 'FRIENDSHIP';

export interface GachaPullItem {
  heroId: string;
  rarity: Rarity;
  isNew: boolean;
  shardsConverted: number;
  triggeredPity: boolean;
}

export function rollTavernGacha(
  gate: GachaGateType,
  advPity: number,
  factionPity: number,
  ownedMap: Record<string, OwnedHero>,
  customHeroes: HeroTemplate[],
  selectedFaction?: FactionType
): { result: GachaPullItem; nextAdvPity: number; nextFactionPity: number } {
  const allHeroes = getAllHeroes(customHeroes);
  let nextAdv = advPity;
  let nextFac = factionPity;
  let triggeredPity = false;
  let chosenRarity: Rarity = 'S';

  if (gate === 'ADVANCED') {
    nextAdv += 1;
    if (nextAdv >= 50) {
      triggeredPity = true;
      const pRoll = Math.random();
      chosenRarity = pRoll < 0.14 ? 'SP' : pRoll < 0.45 ? 'UR' : 'SSS';
      nextAdv = 0;
    } else {
      const r = Math.random() * 100;
      if (r < 1.2) {
        chosenRarity = 'SP';
        nextAdv = 0;
      } else if (r < 4.5) {
        chosenRarity = 'UR';
        nextAdv = 0;
      } else if (r < 16.0) {
        chosenRarity = 'SSS';
        nextAdv = 0;
      } else if (r < 24.0) {
        chosenRarity = 'SS+';
      } else if (r < 54.0) {
        chosenRarity = 'SS';
      } else if (r < 78.0) {
        chosenRarity = 'S';
      } else if (r < 92.0) {
        chosenRarity = 'A';
      } else {
        chosenRarity = 'B';
      }
    }
  } else if (gate === 'FACTION') {
    nextFac += 1;
    const isVipFaction = selectedFaction === 'THONG_MINH' || selectedFaction === 'MINH_MAN';
    if (nextFac >= 40) {
      triggeredPity = true;
      const pRoll = Math.random();
      chosenRarity =
        isVipFaction && pRoll < 0.22
          ? 'SP'
          : pRoll < (isVipFaction ? 0.55 : 0.35)
            ? 'UR'
            : 'SSS';
      nextFac = 0;
    } else {
      const r = Math.random() * 100;
      if (isVipFaction && r < 2.2) {
        chosenRarity = 'SP';
        nextFac = 0;
      } else if (r < (isVipFaction ? 7.0 : 3.5)) {
        chosenRarity = 'UR';
        nextFac = 0;
      } else if (r < 22.0) {
        chosenRarity = 'SSS';
        nextFac = 0;
      } else if (r < 32.0) {
        chosenRarity = 'SS+';
      } else if (r < 68.0) {
        chosenRarity = 'SS';
      } else if (r < 88.0) {
        chosenRarity = 'S';
      } else {
        chosenRarity = 'A';
      }
    }
  } else if (gate === 'FRIENDSHIP') {
    const r = Math.random() * 100;
    if (r < 2.5) chosenRarity = 'SSS';
    else if (r < 16.0) chosenRarity = 'SS';
    else if (r < 36.0) chosenRarity = 'S';
    else if (r < 65.0) chosenRarity = 'A';
    else if (r < 86.0) chosenRarity = 'B';
    else chosenRarity = 'C';
  } else {
    // Chiêu mộ Thường: chuẩn game gốc rơi tướng 1★–4★ (C/B/A) & may mắn ra 5★ (S/SS)!
    const r = Math.random() * 100;
    if (r < 3.0) chosenRarity = 'SS';
    else if (r < 12.0) chosenRarity = 'S';
    else if (r < 34.0) chosenRarity = 'A';
    else if (r < 64.0) chosenRarity = 'B';
    else chosenRarity = 'C';
  }

  let candidates = allHeroes.filter((h) => {
    if (gate === 'FACTION' && selectedFaction && h.faction !== selectedFaction) {
      return false;
    }
    return h.rarity === chosenRarity;
  });

  if (candidates.length === 0) {
    const factionPool = allHeroes.filter((h) =>
      gate === 'FACTION' && selectedFaction ? h.faction === selectedFaction : true
    );
    const highPool = factionPool.filter(
      (h) => h.rarity === 'UR' || h.rarity === 'SSS' || h.rarity === 'SS'
    );
    candidates = highPool.length > 0 ? highPool : factionPool;
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? allHeroes[0];
  const isNew = !ownedMap[picked.id];
  const shardsConverted = isNew ? 0 : RARITY_META[picked.rarity].shardDuplicate;

  return {
    result: {
      heroId: picked.id,
      rarity: picked.rarity,
      isNew,
      shardsConverted,
      triggeredPity,
    },
    nextAdvPity: nextAdv,
    nextFactionPity: nextFac,
  };
}

export function createForgedEquipment(rarity: Rarity, slot?: EquipSlot): EquipmentItem {
  const slots: EquipSlot[] = ['WEAPON', 'CLOAK', 'RING', 'BOOTS'];
  const chosenSlot = slot ?? slots[Math.floor(Math.random() * slots.length)];

  const namesBySlot: Record<EquipSlot, Record<Rarity, string>> = {
    WEAPON: {
      C: 'Đao Sắt Tân Binh',
      B: 'Đao Thủy Thủ Đông Hải',
      A: 'Trường Đao Tinh Anh',
      S: 'Đao Hải Quân Tinh Luyện',
      SS: 'Danh Kiếm Đại Khoái Đao',
      'SS+': 'Quang Kiếm Công Nghệ Egghead',
      SSS: 'Cực Phẩm Hắc Đao Wano',
      UR: 'Vô Thượng Đại Khoái Đao Haki',
      SP: 'Thần Khí Ragnir & Mother Flame',
    },
    CLOAK: {
      C: 'Áo Vải Thuyền Viên',
      B: 'Áo Thủy Thủ Tân Binh',
      A: 'Giáp Hải Quân Tinh Anh',
      S: 'Áo Choàng Thủy Thủ',
      SS: 'Chiến Bào Thất Vũ Hải',
      'SS+': 'Giáp Phản Lực Frontier Dome',
      SSS: 'Hoàng Bào Đô Đốc Tổng Bộ',
      UR: 'Bá Vương Bào Tứ Hoàng',
      SP: 'Thánh Bào Ngai Vàng Hư Không',
    },
    RING: {
      C: 'Nhẫn Đồng Biển Đông',
      B: 'Nhẫn Bạc Hải Trình',
      A: 'Nhẫn San Hô Tinh Anh',
      S: 'Nhẫn La Bàn Grand Line',
      SS: 'Nhẫn Hải Lâu Thạch Tinh Khiết',
      'SS+': 'Ấn Nhẫn Seraphim Lunaria',
      SSS: 'Ấn Nhẫn Poneglyph Đỏ',
      UR: 'Thánh Nhẫn Vua Hải Tặc Laugh Tale',
      SP: 'Nút Thắt Bá Vương Joy Boy',
    },
    BOOTS: {
      C: 'Giày Vải Boong Tàu',
      B: 'Ủng Da Thủy Thủ',
      A: 'Giày Đạp Sóng Tinh Anh',
      S: 'Ủng Chiến Lướt Sóng',
      SS: 'Giày Nguyệt Bộ CP0',
      'SS+': 'Giày Đệm Quang Tử Egghead',
      SSS: 'Chiến Hài Lôi Minh Thần Tốc',
      UR: 'Thần Hài Mặt Trời Nika',
      SP: 'Chiến Hài Thần Tị Vượt Thời Không',
    },
  };

  return {
    uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: namesBySlot[chosenSlot][rarity],
    slot: chosenSlot,
    rarity,
    enhanceLevel: 0,
    equippedHeroId: null,
  };
}
