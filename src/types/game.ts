export type Rarity = 'S' | 'SS' | 'SS+' | 'SSS' | 'UR' | 'SP';

/** 6 Hệ Chuẩn Huyền Thoại Hải Tặc */
export type FactionType =
  | 'NHANH_NHEN'
  | 'BEN_BI'
  | 'CHINH_XAC'
  | 'SINH_KHI'
  | 'THONG_MINH'
  | 'MINH_MAN';

/** 5 Lớp Nhân Vật Chuẩn */
export type HeroClass = 'KIEM_SI' | 'DAU_SI' | 'XA_THU' | 'CHI_HUY' | 'HO_TRO';

export type EquipSlot = 'WEAPON' | 'CLOAK' | 'RING' | 'BOOTS';

export type HakiType = 'VU_TRANG' | 'QUAN_SAT' | 'BA_VUONG';

export type NavTab = 'HARBOR' | 'HEROES' | 'BATTLE' | 'GACHA' | 'ACTIVITIES';

// ==================== MODULAR SKILL BUILDER TYPES ====================

export type SkillCategory = 'NORMAL' | 'ULTIMATE' | 'PASSIVE' | 'E_TALENT';

export type SkillTargetModule =
  | 'SINGLE_FRONT'
  | 'FRONT_ROW'
  | 'BACK_ROW'
  | 'ALL_ENEMIES'
  | 'LOWEST_HP_ENEMY'
  | 'HIGHEST_ATK_ENEMY'
  | 'SELF'
  | 'LOWEST_HP_ALLY'
  | 'ALL_ALLIES'
  | 'DEAD_ALLY';

export type PrimaryEffectType =
  | 'PHYS_DMG'
  | 'MAGIC_DMG'
  | 'TRUE_DMG_MAX_HP'
  | 'HEAL_ATK'
  | 'HEAL_LOST_HP'
  | 'SHIELD_HP'
  | 'NONE';

export type StatusEffectType =
  | 'STUN'
  | 'FREEZE'
  | 'PETRIFY'
  | 'SILENCE'
  | 'BURN'
  | 'POISON'
  | 'BLEED'
  | 'DEF_DOWN'
  | 'ATK_DOWN'
  | 'NO_REVIVE'
  | 'INVINCIBLE'
  | 'UNDYING'
  | 'RAGE_GAIN'
  | 'SPD_UP'
  | 'ATK_UP'
  | 'REVIVE'
  | 'VULNERABLE' // Đánh dấu / Truy Nã (+35% sát thương nhận vào)
  | 'SUPER_SHIELD' // Giáp Siêu Haki dày
  | 'CURSE_EOT' // Ấn chú Ngũ Lão Tinh gây sát thương chuẩn cuối lượt
  | 'STEALTH'; // Lặn / Ẩn thân / Né đòn

export type VfxPreset =
  | 'HAKI_SLASH'
  | 'MAGMA_FIRE'
  | 'LIGHTNING'
  | 'TSUNAMI'
  | 'TORNADO'
  | 'CONQUEROR_BLAST'
  | 'LASER_BEAM'
  | 'HEAL_AURA'
  | 'METEOR_RAIN'
  | 'MOTHER_FLAME' // Imu Hủy Diệt Lulusia
  | 'ABYSS_PENTAGRAM' // Vòng Tròn Ma Pháp Ngũ Lão Tinh
  | 'JOYBOY_KNOT'; // Nút Thắt Haki Bá Vương Emeth

export interface StatusAttachment {
  type: StatusEffectType;
  chance: number; // 0..1
  duration: number;
  value: number;
  applyToSelfOrAllies?: boolean;
  ignoreImmunity?: boolean; // Đóng Băng Tuyệt Đối / Thiêu Đốt Không Thể Giải
}

export interface PassiveStatModifier {
  hpPct?: number;
  atkPct?: number;
  defPct?: number;
  spd?: number;
  crit?: number;
  dmgRedPct?: number;
  ccImmunePct?: number;
  startRage?: number;
  lifestealPct?: number;
  counterChancePct?: number;
  regenHpPct?: number;
  dodgeChargesPerRound?: number; // Katakuri V2 / Buggy
  reviveSelfOncePct?: number; // Saturn Gyuki tái sinh 1 lần
  stealAtkOnDeathPct?: number; // Imu hút 10% công khi có đơn vị tử trận
  protectLowestAlly?: boolean; // Kuma Egghead đỡ đòn cho đồng đội yếu nhất
}

export interface ModularSkillConfig {
  id: string;
  name: string;
  category: SkillCategory;
  target: SkillTargetModule;
  primaryEffect: PrimaryEffectType;
  powerPct: number;
  lifestealPct?: number;
  splashPct?: number;
  pursuitChancePct?: number;
  shieldMaxHpPct?: number;
  /** SP / Expansion Advanced Skill Modules */
  ignoreDefPct?: number; // Bỏ qua % giáp (Roger & Râu Trắng 50%)
  pierceImmortal?: boolean; // Xuyên Bất Tử
  breakShield?: boolean; // Xóa sạch Khiên mục tiêu (Imu, Punk-05 Atlas)
  dispelEnemyBuffs?: boolean; // Xóa sạch Buff / Ẩn thân địch (Emeth, Shanks Red)
  drainRageAmount?: number; // Trừ / hút Nộ địch (100 = đẩy về 0 cho Emeth)
  neverMiss?: boolean; // 100% Chính xác không thể né (Saint Gunko, Shanks Red)
  statuses: StatusAttachment[];
  passiveStats?: PassiveStatModifier;
  unlockAscension?: number;
  vfx: VfxPreset;
  cutInSubtitle?: string; // Phụ đề cắt cảnh đặc biệt (VD: Kuma & Ivankov hỗ trợ / 5 Ngũ Lão Tinh)
  description: string;
}

// ==================== HERO VISUAL, SKIN & DATA ====================

export interface HeroVisualConfig {
  skinColor: string;
  hairColor: string;
  hairStyle:
    | 'spiky'
    | 'long'
    | 'wavy'
    | 'short'
    | 'twin'
    | 'afro'
    | 'bald_mustache'
    | 'cloud_god'
    | 'horned';
  hatType:
    | 'straw'
    | 'captain'
    | 'admiral'
    | 'bandana'
    | 'crown'
    | 'hood'
    | 'visor'
    | 'chopper'
    | 'mihawk'
    | 'law'
    | 'none';
  hatColor: string;
  coatColor: string;
  pantsColor?: string;
  accentColor: string;
  weaponType:
    | 'cutlass'
    | 'three_swords'
    | 'bisento'
    | 'kanabo'
    | 'fist_haki'
    | 'kick_flame'
    | 'pistols'
    | 'slingshot'
    | 'climatact'
    | 'scythe'
    | 'staff'
    | 'griffon'
    | 'hammer_lightning'
    | 'arrows';
  scar?: boolean;
  eyepatch?: boolean;
  capeColor?: string;
  auraColor?: string;
  isDuo?: boolean; // Tướng đôi (Roger & Râu Trắng, Garp & Koby, Luffy & Bonney)
  duoPartnerColor?: string;
}

export interface HeroSkinDefinition {
  id: string;
  heroId: string;
  name: string;
  themeLabel: 'TIEC_BE_BOI' | 'EGGHEAD' | 'BA_VUONG_SP';
  bonusHpPct: number;
  bonusAtkPct: number;
  bonusSpd: number;
  visualOverride: Partial<HeroVisualConfig>;
  cutInGradient: string;
  vfxOverride: VfxPreset;
  unlockDiamonds: number; // 0 = miễn phí / mở sẵn
}

export interface BaseStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
}

export interface HeroTemplate {
  id: string;
  name: string;
  epithet: string;
  rarity: Rarity;
  faction: FactionType;
  heroClass: HeroClass;
  /** Default canonical asset path: assets/heroes/<id>.png */
  avatarUrl: string;
  battleSpriteUrl?: string;
  cutInUrl?: string;
  baseStats: BaseStats;
  skills: [
    ModularSkillConfig,
    ModularSkillConfig,
    ModularSkillConfig,
    ModularSkillConfig,
  ];
  visual: HeroVisualConfig;
  pixaiPromptHint: string;
  /** Marks the 25 unreleased expansion heroes selectable in Rương L3 */
  isExpansionL3?: boolean;
  isCustom?: boolean;
}

export interface HeroArtOverride {
  heroId: string;
  avatarUrl?: string;
  battleSpriteUrl?: string;
  cutInUrl?: string;
  updatedAt: number;
}

// ==================== DEVIL FRUITS (+1 -> +20) & PETS ====================

export type DevilFruitTemplateId =
  | 'trai_ngu_con_mat'
  | 'trai_nika_than_thoai'
  | 'trai_chan_dong'
  | 'trai_am_thuy'
  | 'trai_loi_than';

export interface DevilFruitTemplate {
  id: DevilFruitTemplateId;
  name: string;
  rarity: Rarity;
  iconEmoji: string;
  baseHpPct: number;
  baseAtkPct: number;
  baseSpd: number;
  /** Chance % at +1 (scales up to +20) to inflict Sleep/Stun on random enemy at turn start */
  turnStartSleepChancePct: number;
  description: string;
}

export interface OwnedDevilFruit {
  uid: string;
  templateId: DevilFruitTemplateId;
  level: number; // 1..20
  equippedHeroId: string | null;
}

export type PetId = 'u_linh_ma' | 'laboon_chien_giap' | 'hoa_dieu_south_bird';

export interface PetTemplate {
  id: PetId;
  name: string;
  title: string;
  rarity: Rarity;
  unlockDiamonds: number;
  primaryColor: string;
  accentColor: string;
  openingDesc: string;
  pursuitDesc: string;
  guardianDesc: string;
}

// ==================== OWNED HERO, TREASURE, HAKI, SOUL REFINE & SKIN ====================

export interface HakiStoneData {
  unlocked: boolean;
  type: HakiType;
  rarity: Rarity;
  atkPct: number;
  hpPct: number;
  extraStat: 'CRIT' | 'SPD' | 'DMG_RED' | 'CC_IMMUNE';
  extraVal: number;
}

export interface OwnedHero {
  heroId: string;
  level: number;
  ascension: number; // 0..6
  /** 1..5 Gold Stars, 6..10 Crimson Stars, 11..15 = E1..E5 */
  stars: number;
  eTalents: Record<number, number>;
  treasureStars: number;
  haki: HakiStoneData;
  /** Hệ Thống Luyện Hồn (Cấp 1 -> Cấp 5): tăng hệ số % sát thương & mở hiệu ứng ẩn */
  soulRefineLevel: number; // 0..5 (0 = chưa luyện, 1..5 = Cấp 1..5)
  equippedSkinId?: string | null;
  spentBeli: number;
  spentExp: number;
  spentStones: number;
  spentTreasureStones: number;
  spentHakiStones: number;
  spentSoulRefineStones: number;
}

export interface EquipmentItem {
  uid: string;
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  enhanceLevel: number;
  equippedHeroId: string | null;
}

// ==================== WARSHIPS (THUYỀN CHIẾN) ====================

export type WarshipId =
  | 'going_merry'
  | 'thousand_sunny'
  | 'moby_dick'
  | 'red_force'
  | 'oro_jackson';

export interface WarshipTemplate {
  id: WarshipId;
  name: string;
  title: string;
  unlockBeli: number;
  unlockShipStones: number;
  skillName: string;
  skillDescription: string;
  hullColor: string;
  sailColor: string;
  accentColor: string;
  vfx: VfxPreset;
  effectType:
    | 'HEAL_AND_DEF'
    | 'TRUE_DMG_AND_SPD'
    | 'TRUE_DMG_AND_SHIELD'
    | 'RAGE_AND_CRIT'
    | 'ULTIMATE_GOL_D_ROGER';
  basePowerVal: number;
}

// ==================== GIFTCODES & SAVE STATE ====================

export interface GiftcodeReward {
  beli?: number;
  diamonds?: number;
  heroExp?: number;
  breakStones?: number;
  beerMugs?: number;
  luffySandals?: number;
  wheelCoins?: number;
  treasureStones?: number;
  hakiStones?: number;
  shipStones?: number;
  universalShards?: number;
  l3Chests?: number;
  soulRefineStones?: number;
  unlockPetId?: PetId;
  grantDevilFruit?: { templateId: DevilFruitTemplateId; level: number };
  grantGoroseiShards?: number;
}

export interface GiftcodeDefinition {
  code: string;
  description: string;
  rewards: GiftcodeReward;
  createdByAdmin?: boolean;
}

export interface GameResources {
  beli: number;
  diamonds: number;
  heroExp: number;
  breakStones: number;
  beerMugs: number;
  luffySandals: number;
  normalTickets: number;
  friendHearts: number;
  wheelCoins: number;
  treasureStones: number;
  hakiStones: number;
  shipStones: number;
  pirateSouls: number;
  arenaCoins: number;
  guildCoins: number;
  universalShards: number;
  /** Vật phẩm mới Bản Mở Rộng Bá Khí Tự Do */
  l3Chests: number; // Rương L3 Tự Chọn 25 tướng mới
  soulRefineStones: number; // Đá Luyện Hồn (nâng kỹ năng Lv.1 -> Lv.5)
}

export interface GameSaveState {
  version: number;
  captainName: string;
  soundEnabled: boolean;
  adminUnlocked: boolean;
  resources: GameResources;
  shards: Record<string, number>;
  duplicates: Record<string, number>;
  ownedHeroes: Record<string, OwnedHero>;
  devilFruits: OwnedDevilFruit[];
  unlockedSkins: string[];
  pets: {
    unlockedLevels: Record<PetId, number>; // 0 = locked, 1..20 = level
    activePetId: PetId | null;
  };
  balancedPvp: {
    selectedTeam: string[]; // 6 heroIds picked freely from all 77+ heroes
    wins: number;
  };
  customHeroes: HeroTemplate[];
  customGiftcodes: GiftcodeDefinition[];
  claimedGiftcodes: string[];
  claimedQuests: string[];
  equipment: EquipmentItem[];
  formation: (string | null)[];
  ships: {
    unlockedLevels: Record<WarshipId, number>;
    activeShipId: WarshipId;
  };
  guildTech: Record<HeroClass, { hpLv: number; atkLv: number; spdLv: number }>;
  campaign: {
    chapter: number;
    stage: number;
    maxClearedGlobalStage: number;
    lastAfkTimestamp: number;
    quickAfkDate: string;
    quickAfkUsedToday: number;
  };
  gacha: {
    advPity: number;
    factionPity: number;
    totalPulls: number;
    recentHistory: { heroId: string; banner: string; time: number }[];
  };
  impelDown: {
    floor: number;
  };
  arena: {
    points: number;
    challengesToday: number;
    challengeDate: string;
  };
  dailyDungeons: {
    date: string;
    beliRaidsUsed: number;
    expRaidsUsed: number;
    shardRaidsUsed: number;
    worldBossAttemptsUsed: number;
    worldBossTotalDamage: number;
  };
  luckyWheel: {
    seedOffset: number;
  };
}

// ==================== BATTLE & STATS TYPES ====================

export interface AuraInfo {
  id: string;
  name: string;
  description: string;
  hpBonusPct: number;
  atkBonusPct: number;
  dmgRedPct: number;
  ccImmunePct: number;
  critBonus: number;
  spdBonus: number;
  active: boolean;
}

export interface ComputedHeroStats extends BaseStats {
  power: number;
  dmgRedPct: number;
  ccImmunePct: number;
  startRage: number;
  lifestealPct: number;
  counterChancePct: number;
  regenHpPct: number;
  dodgeChargesPerRound: number;
  reviveSelfOncePct: number;
  stealAtkOnDeathPct: number;
  protectLowestAlly: boolean;
  turnStartSleepChancePct: number;
}

export type StageThemeId =
  | 'EAST_BLUE'
  | 'ALABASTA'
  | 'SKYPIEA'
  | 'ENIES_LOBBY'
  | 'MARINEFORD'
  | 'DRESSROSA'
  | 'WANO'
  | 'EGGHEAD'
  | 'IMPEL_DOWN';

export interface ActiveStatusInstance {
  type: StatusEffectType;
  turns: number;
  value: number;
  unpurgable?: boolean;
}

export interface BattleUnit {
  uid: string;
  side: 'ALLY' | 'ENEMY';
  slotIndex: number;
  heroId: string;
  name: string;
  epithet: string;
  rarity: Rarity;
  faction: FactionType;
  heroClass: HeroClass;
  level: number;
  stars: number;
  soulRefineLevel: number; // 0..5
  skinId?: string | null;
  eTalents: Record<number, number>;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  dmgRedPct: number;
  ccImmunePct: number;
  rage: number;
  shield: number;
  lifestealPct: number;
  counterChancePct: number;
  regenHpPct: number;
  dodgeChargesLeft: number;
  dodgeChargesPerRound: number;
  reviveSelfOncePct: number;
  selfRevivedUsed: boolean;
  stealAtkOnDeathPct: number;
  protectLowestAlly: boolean;
  turnStartSleepChancePct: number;
  petGuardianShield: boolean; // U Linh Mã hộ chủ miễn 1 đòn chí tử cho đồng đội ATK cao nhất
  undyingTriggered: boolean;
  isBoss?: boolean;
  statuses: ActiveStatusInstance[];
  statsRecord: {
    damageDealt: number;
    healingDone: number;
    damageTaken: number;
    kills: number;
  };
}

export interface FloatingPopup {
  id: string;
  targetUid: string;
  text: string;
  kind: 'NORMAL' | 'CRIT' | 'TRUE_DMG' | 'HEAL' | 'COUNTER' | 'STATUS' | 'SHIELD';
}

export interface BattleActionEvent {
  round: number;
  actorUid: string;
  actorName: string;
  actorSide: 'ALLY' | 'ENEMY';
  actorHeroId: string;
  actorFaction: FactionType;
  actorClass: HeroClass;
  actorSkinId?: string | null;
  isUltimate: boolean;
  isWarship?: boolean;
  warshipId?: WarshipId;
  isPet?: boolean;
  petId?: PetId;
  skillName: string;
  cutInSubtitle?: string;
  vfx: VfxPreset;
  isMelee: boolean;
  targetUids: string[];
  popups: FloatingPopup[];
  hasCrit: boolean;
  isHeal: boolean;
  logText: string;
}

export interface BattleRewardBundle {
  beli?: number;
  heroExp?: number;
  breakStones?: number;
  diamonds?: number;
  beerMugs?: number;
  luffySandals?: number;
  wheelCoins?: number;
  treasureStones?: number;
  hakiStones?: number;
  shipStones?: number;
  arenaCoins?: number;
  guildCoins?: number;
  universalShards?: number;
  l3Chests?: number;
  soulRefineStones?: number;
  arenaPointsDelta?: number;
}

export interface BattleContextInfo {
  mode:
    | 'CAMPAIGN'
    | 'IMPEL_DOWN'
    | 'ARENA'
    | 'BALANCED_PVP'
    | 'RESOURCE_DUNGEON'
    | 'WORLD_BOSS';
  title: string;
  subtitle: string;
  theme: StageThemeId;
  enemyUnits: BattleUnit[];
  /** Optional custom pre-built ally units (used in Balanced PvP Lv.350!) */
  overrideAllyUnits?: BattleUnit[];
  rewardsOnWin: BattleRewardBundle;
  resourceDungeonKind?: 'BELI' | 'EXP' | 'SHARD';
}
