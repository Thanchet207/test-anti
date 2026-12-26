import { getAllHeroes, getHeroMap, RARITY_META } from '../data/heroes';
import { HERO_SKINS } from '../data/skins';
import type {
  EquipSlot,
  EquipmentItem,
  FactionType,
  GameSaveState,
  GiftcodeDefinition,
  HeroTemplate,
  OwnedDevilFruit,
  OwnedHero,
  Rarity,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'htht_full_save_v2';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Built-in Official Giftcodes (V2 + V3 Bản Mở Rộng Bá Khí Tự Do):
 * - BAKHITUDO: 15 Rương L3 Tự Chọn + 500 Thùng Bia + 200 Dép Luffy + 50.000 Kim Cương
 * - BKTD2511: Pet U Linh Mã + Trái Ngủ (+10) + 500 Đá Luyện Hồn
 * - NGULAOTINH: Mở khóa ngay bộ 5 Ngũ Lão Tinh + 100.000.000 Beli
 * - HTHTVIP, LUFFYNIKA, VUAAHITAC, VUAHAITAC, TANTHU2026
 */
export const BUILTIN_GIFTCODES: GiftcodeDefinition[] = [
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
];

export function makeDefaultOwnedHero(heroId: string, level = 1, stars = 1): OwnedHero {
  return {
    heroId,
    level,
    ascension: 0,
    stars,
    eTalents: {},
    treasureStars: 0,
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
    equippedSkinId: null,
    spentBeli: 0,
    spentExp: 0,
    spentStones: 0,
    spentTreasureStones: 0,
    spentHakiStones: 0,
    spentSoulRefineStones: 0,
  };
}

export function createInitialSaveState(): GameSaveState {
  const starterIds = [
    'luffy_snakeman',
    'sanji_germa',
    'jinbe_wano',
    'nami_zeus',
    'brook',
    'god_usopp',
  ];
  const ownedHeroes: Record<string, OwnedHero> = {};
  for (const id of starterIds) {
    const isSS = id === 'luffy_snakeman' || id === 'sanji_germa' || id === 'jinbe_wano';
    ownedHeroes[id] = makeDefaultOwnedHero(id, isSS ? 12 : 6, isSS ? 3 : 1);
  }

  const starterGear: EquipmentItem[] = [
    {
      uid: 'eq_v2_1',
      name: 'Danh Kiếm Hòa Đạo Nhất Văn',
      slot: 'WEAPON',
      rarity: 'SS',
      enhanceLevel: 2,
      equippedHeroId: 'luffy_snakeman',
    },
    {
      uid: 'eq_v2_2',
      name: 'Áo Choàng Thuyền Trưởng Đỏ',
      slot: 'CLOAK',
      rarity: 'SS',
      enhanceLevel: 2,
      equippedHeroId: 'jinbe_wano',
    },
    {
      uid: 'eq_v2_3',
      name: 'Nhẫn La Bàn Log Pose',
      slot: 'RING',
      rarity: 'S',
      enhanceLevel: 1,
      equippedHeroId: 'sanji_germa',
    },
    {
      uid: 'eq_v2_4',
      name: 'Ủng Chiến Raid Suit',
      slot: 'BOOTS',
      rarity: 'SS',
      enhanceLevel: 1,
      equippedHeroId: 'sanji_germa',
    },
  ];

  const starterFruits: OwnedDevilFruit[] = [
    {
      uid: 'df_starter_1',
      templateId: 'trai_loi_than',
      level: 1,
      equippedHeroId: null,
    },
  ];

  const freeSkins = HERO_SKINS.filter((s) => s.unlockDiamonds === 0).map((s) => s.id);
  const initialAfkTime = Date.now() - 60 * 60 * 1000;

  return {
    version: 3,
    captainName: 'Thuyền Trưởng Mũ Rơm',
    soundEnabled: true,
    adminUnlocked: false,
    resources: {
      beli: 650_000,
      diamonds: 12_000,
      heroExp: 320_000,
      breakStones: 500,
      beerMugs: 25,
      luffySandals: 15,
      normalTickets: 15,
      friendHearts: 100,
      wheelCoins: 15,
      treasureStones: 80,
      hakiStones: 80,
      shipStones: 90,
      pirateSouls: 600,
      arenaCoins: 300,
      guildCoins: 500,
      universalShards: 100,
      l3Chests: 3,
      soulRefineStones: 120,
    },
    shards: {
      luffy_snakeman: 40,
      sanji_germa: 30,
    },
    duplicates: {
      brook: 2,
      god_usopp: 1,
    },
    ownedHeroes,
    devilFruits: starterFruits,
    unlockedSkins: freeSkins,
    pets: {
      unlockedLevels: {
        u_linh_ma: 0,
        laboon_chien_giap: 0,
        hoa_dieu_south_bird: 1,
      },
      activePetId: 'hoa_dieu_south_bird',
    },
    balancedPvp: {
      selectedTeam: [
        'emeth_joyboy',
        'loki_elbaf',
        'imu_sama',
        'dragon_revo',
        'garp_koby',
        'nusjuro_bakotsu',
      ],
      wins: 0,
    },
    customHeroes: [],
    customGiftcodes: [],
    claimedGiftcodes: [],
    claimedQuests: [],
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
        thousand_sunny: 0,
        moby_dick: 0,
        red_force: 0,
        oro_jackson: 0,
      },
      activeShipId: 'going_merry',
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
    normalizedOwned[id] = {
      ...makeDefaultOwnedHero(id, oh.level ?? 1, oh.stars ?? 1),
      ...oh,
      soulRefineLevel: oh.soulRefineLevel ?? 0,
      equippedSkinId: oh.equippedSkinId ?? null,
      spentSoulRefineStones: oh.spentSoulRefineStones ?? 0,
      eTalents: oh.eTalents ?? {},
      haki: oh.haki ?? makeDefaultOwnedHero(id).haki,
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
    version: 3,
    captainName: typeof parsed.captainName === 'string' ? parsed.captainName : fallback.captainName,
    soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    adminUnlocked: Boolean(parsed.adminUnlocked),
    resources: {
      ...fallback.resources,
      ...parsed.resources,
    },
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

// ==================== 4-GATE TAVERN GACHA ENGINE (77+ HEROES: S -> SP) ====================

export type GachaGateType = 'NORMAL' | 'ADVANCED' | 'FACTION' | 'FRIENDSHIP';

export interface GachaPullItem {
  heroId: string;
  rarity: Rarity;
  isNew: boolean;
  shardsConverted: number;
  triggeredPity: boolean;
}

/**
 * Dynamically pulls from ALL 77 built-in heroes (52 Base + 25 Expansion SP/UR/SS+) + Custom Heroes!
 */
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
      } else if (r < 62.0) {
        chosenRarity = 'SS';
      } else {
        chosenRarity = 'S';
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
      } else if (r < 24.0) {
        chosenRarity = 'SSS';
        nextFac = 0;
      } else if (r < 34.0) {
        chosenRarity = 'SS+';
      } else if (r < 74.0) {
        chosenRarity = 'SS';
      } else {
        chosenRarity = 'S';
      }
    }
  } else if (gate === 'FRIENDSHIP') {
    const r = Math.random() * 100;
    if (r < 1.2) chosenRarity = 'UR';
    else if (r < 8.0) chosenRarity = 'SSS';
    else if (r < 44.0) chosenRarity = 'SS';
    else chosenRarity = 'S';
  } else {
    const r = Math.random() * 100;
    if (r < 3.0) chosenRarity = 'SSS';
    else if (r < 32.0) chosenRarity = 'SS';
    else chosenRarity = 'S';
  }

  let candidates = allHeroes.filter((h) => {
    if (gate === 'FACTION' && selectedFaction && h.faction !== selectedFaction) {
      return false;
    }
    return h.rarity === chosenRarity;
  });

  if (candidates.length === 0) {
    // Try nearby rarity in same faction first
    const factionPool = allHeroes.filter((h) =>
      gate === 'FACTION' && selectedFaction ? h.faction === selectedFaction : true
    );
    const highPool = factionPool.filter(
      (h) => h.rarity === 'UR' || h.rarity === 'SSS' || h.rarity === 'SS'
    );
    candidates = highPool.length > 0 ? highPool : factionPool;
  }

  let picked = candidates[Math.floor(Math.random() * candidates.length)] ?? allHeroes[0];
  if (gate !== 'FACTION' && (picked.faction === 'THONG_MINH' || picked.faction === 'MINH_MAN')) {
    if (picked.rarity !== 'SP' && Math.random() < 0.3) {
      const normalFactionPool = candidates.filter(
        (h) => h.faction !== 'THONG_MINH' && h.faction !== 'MINH_MAN'
      );
      if (normalFactionPool.length > 0) {
        picked = normalFactionPool[Math.floor(Math.random() * normalFactionPool.length)];
      }
    }
  }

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
      S: 'Đao Hải Quân Tinh Luyện',
      SS: 'Danh Kiếm Đại Khoái Đao',
      'SS+': 'Quang Kiếm Công Nghệ Egghead',
      SSS: 'Cực Phẩm Hắc Đao Wano',
      UR: 'Vô Thượng Đại Khoái Đao Haki',
      SP: 'Thần Khí Ragnir & Mother Flame',
    },
    CLOAK: {
      S: 'Áo Choàng Thủy Thủ',
      SS: 'Chiến Bào Thất Vũ Hải',
      'SS+': 'Giáp Phản Lực Frontier Dome',
      SSS: 'Hoàng Bào Đô Đốc Tổng Bộ',
      UR: 'Bá Vương Bào Tứ Hoàng',
      SP: 'Thánh Bào Ngai Vàng Hư Không',
    },
    RING: {
      S: 'Nhẫn La Bàn Grand Line',
      SS: 'Nhẫn Hải Lâu Thạch Tinh Khiết',
      'SS+': 'Ấn Nhẫn Seraphim Lunaria',
      SSS: 'Ấn Nhẫn Poneglyph Đỏ',
      UR: 'Thánh Nhẫn Vua Hải Tặc Laugh Tale',
      SP: 'Nút Thắt Bá Vương Joy Boy',
    },
    BOOTS: {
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
