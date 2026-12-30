/** Đầy đủ Phẩm Chất từ Tướng Hạng Thấp 1★–4★ (C/B/A) đến Tướng 5★+ (S -> SP) */
export type Rarity = 'C' | 'B' | 'A' | 'S' | 'SS' | 'SS+' | 'SSS' | 'UR' | 'SP';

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

export type NavTab =
  | 'HARBOR'
  | 'HEROES'
  | 'BATTLE'
  | 'GACHA'
  | 'ACTIVITIES'
  | 'SHOP'
  | 'SHIPS'
  | 'BAG';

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
  | 'VULNERABLE'
  | 'SUPER_SHIELD'
  | 'CURSE_EOT'
  | 'STEALTH';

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
  | 'MOTHER_FLAME'
  | 'ABYSS_PENTAGRAM'
  | 'JOYBOY_KNOT';

export interface StatusAttachment {
  type: StatusEffectType;
  chance: number; // 0..1
  duration: number;
  value: number;
  applyToSelfOrAllies?: boolean;
  ignoreImmunity?: boolean;
}

export interface ModularBasicAttackModifier {
  name?: string;
  target?: SkillTargetModule;
  primaryEffect?: PrimaryEffectType;
  powerPct?: number;
  lifestealPct?: number;
  splashPct?: number;
  pursuitChancePct?: number;
  ignoreDefPct?: number;
  drainRageAmount?: number;
  dispelEnemyBuffs?: boolean;
  neverMiss?: boolean;
  healAlliesMaxHpPct?: number;
  selfRageGain?: number;
  statuses?: StatusAttachment[];
  vfx?: VfxPreset;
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
  dodgeChargesPerRound?: number;
  reviveSelfOncePct?: number;
  stealAtkOnDeathPct?: number;
  protectLowestAlly?: boolean;
  // Authentic HTHT / APK Passive Triggers & Modifiers
  ignoreDefPct?: number;
  ultDmgBonusPct?: number;
  openingTeamShieldPct?: number;
  openingEnemySpdDown?: number;
  openingEnemyVulnerable?: boolean;
  soulLinkAllies?: number;
  assistChancePct?: number;
  onKillPursuitPct?: number;
  cheatDeathUndyingRounds?: number;
  lowHpBurstRageAndCleanse?: boolean;
  reviveAllyOncePct?: number;
  turnStartCleanseSelf?: boolean;
  onHitInflictStatus?: StatusEffectType;
  onHitHealMaxHpPct?: number;
  endOfRoundAoEPct?: number;
  stackingAtkPerTurnPct?: number;
  onDeathExplosionStatus?: StatusEffectType;
  onAllyDeathAtkAndRage?: number;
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
  ignoreDefPct?: number;
  pierceImmortal?: boolean;
  breakShield?: boolean;
  dispelEnemyBuffs?: boolean;
  drainRageAmount?: number;
  neverMiss?: boolean;
  statuses: StatusAttachment[];
  passiveStats?: PassiveStatModifier;
  basicAttack?: ModularBasicAttackModifier;
  voidUpgradeDesc?: string;
  unlockAscension?: number;
  vfx: VfxPreset;
  cutInSubtitle?: string;
  description: string;
}

// ==================== 3D CHIBI MANNEQUIN HERO VISUAL SPEC ====================

export type ChibiFaceTrait =
  | 'standard'
  | 'luffy_scar'
  | 'zoro_eye_scar'
  | 'mihawk_hawk_eyes'
  | 'doffy_pink_glasses'
  | 'kizaru_dark_glasses'
  | 'crocodile_stitch_cigar'
  | 'shanks_triple_scar'
  | 'whitebeard_crescent'
  | 'blackbeard_braids'
  | 'roger_mustache'
  | 'sanji_curly_cig'
  | 'arlong_shark'
  | 'sogeking_mask'
  | 'usopp_long_nose'
  | 'brook_skull'
  | 'imu_crimson_eyes'
  | 'buggy_clown_nose'
  | 'chopper_reindeer'
  | 'franky_cyborg'
  | 'tin_soldier_mustache';

export type ChibiHeadAccessory =
  | 'none'
  | 'ace_beads_hat'
  | 'sabo_top_hat'
  | 'marine_cap'
  | 'tomoe_drums'
  | 'buggy_bicorne'
  | 'sol_shako'
  | 'oni_horns'
  | 'crown_shadow'
  | 'bandit_headband';

export type ChibiBodyStyle =
  | 'pirate_coat'
  | 'luffy_vest_xscar'
  | 'sanji_suit'
  | 'feather_coat'
  | 'admiral_justice'
  | 'mech_cyborg'
  | 'mermaid_tail'
  | 'marine_sailor_stripes'
  | 'sol_nutcracker';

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
    | 'sol_shako'
    | 'ace_hat'
    | 'sabo_hat'
    | 'buggy_hat'
    | 'none';
  hatColor: string;
  coatColor: string;
  pantsColor?: string;
  accentColor: string;
  weaponType:
    | 'cutlass'
    | 'three_swords'
    | 'yoru_greatsword'
    | 'kikoku_nodachi'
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
    | 'arrows'
    | 'golden_hook'
    | 'kiribachi_saw'
    | 'axe_hand'
    | 'sol_saber';
  scar?: boolean;
  eyepatch?: boolean;
  capeColor?: string;
  auraColor?: string;
  isDuo?: boolean;
  duoPartnerColor?: string;
  /** V4 Chibi 3D Mannequin signature overrides */
  faceTrait?: ChibiFaceTrait;
  headAccessory?: ChibiHeadAccessory;
  bodyStyle?: ChibiBodyStyle;
  elementalAura?:
    | 'NONE'
    | 'FIRE_RED'
    | 'PHOENIX_BLUE'
    | 'LIGHTNING_GOLD'
    | 'CONQUEROR_BLACK_RED'
    | 'ICE_FROST'
    | 'DARK_YAMI'
    | 'NIKA_CLOUDS';
}

export type HeroVisualSpec = HeroVisualConfig;

export interface HeroSkinDefinition {
  id: string;
  heroId: string;
  name: string;
  themeLabel: 'TIEC_BE_BOI' | 'EGGHEAD' | 'BA_VUONG_SP' | 'NOEL_LE_HOI';
  bonusHpPct: number;
  bonusAtkPct: number;
  bonusSpd: number;
  visualOverride: Partial<HeroVisualConfig>;
  cutInGradient: string;
  vfxOverride: VfxPreset;
  unlockDiamonds: number;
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
  /** Default initial star tier (1★..5★) */
  initialStars?: number;
  /** Marks Phôi Hình Nhân Lính Chì */
  isDummySoldiers?: boolean;
  dummyStars?: 5 | 6 | 9 | 10;
  /** Default canonical asset path: assets/heroes/<id>.png */
  avatarUrl: string;
  battleSpriteUrl?: string;
  cutInUrl?: string;
  baseStats: BaseStats;
  skills: ModularSkillConfig[];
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

// ==================== PHÔI HÌNH NHÂN "LÍNH CHÌ" (5★ / 6★ / 9★ / 10★) ====================

export type PuppetStarTier = 5 | 6 | 9 | 10;
export type PuppetFactionKey = FactionType | 'ALL';

export interface PuppetStackItem {
  id: string; // e.g. "linh_chi_NHANH_NHEN_5" or "linh_chi_ALL_10"
  name: string;
  faction: PuppetFactionKey;
  stars: PuppetStarTier;
  count: number;
}

// ==================== NAMED TREASURES (BẢO VẬT KINH ĐIỂN) ====================

export type NamedTreasureId =
  | 'mu_mihawk'
  | 'nhan_hoa_robin'
  | 'chan_lua_sanji'
  | 'ao_choang_rau_trang'
  | 'vanh_dai_nika'
  | 'la_ban_laugh_tale'
  | 'tay_carrot_sulong'
  | 'nhan_hai_tac'
  | 'non_bigmom_napoleon'
  | 'hac_dao_enma'
  | 'tam_kiem_zoro'
  | 'mu_ace'
  | 'mu_law'
  | 'ao_nami'
  | 'gay_thoi_tiet'
  | 'dong_ho_la_ban'
  | 'sieu_oc_dial'
  | 'donut_katakuri';

export interface NamedTreasureTemplate {
  id: NamedTreasureId;
  name: string;
  rarity: Rarity;
  iconEmoji: string;
  atkPct: number;
  hpPct: number;
  critBonus: number;
  spdBonus: number;
  startRageBonus?: number;
  dmgRedBonus?: number;
  ignoreDefBonus?: number;
  desc: string;
}

// ==================== 2-PAGE TALENT BOOK & VOID IMPRINT (ẤN KÝ LUYỆN HỒN) ====================

export type TalentBookBranch = 'CUONG_BAO' | 'THU_NGU' | 'VIEN_TRO';

export interface HeroTalentBookState {
  branch: TalentBookBranch;
  page1Levels: [number, number, number]; // 0..10 each
  page2EquippedSkillIdx: 0 | 1 | 2;
  page2Level: number; // 0..10
}

export interface VoidImprintState {
  atkNode: number; // Công Kích 0..30
  defNode: number; // Phòng Hộ 0..30
  powerNode: number; // Uy Lực 0..10
  windNode: number; // Cuồng Phong 0..10
  /** 0..4 unlocked Core V-Nodes (V1, V2, V3, V4 — requires Lính Chì 10★) */
  coreVLevel: number;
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
  turnStartSleepChancePct: number;
  description: string;
}

export interface OwnedDevilFruit {
  uid: string;
  templateId: DevilFruitTemplateId;
  level: number; // 1..20
  equippedHeroId: string | null;
}

export type PetId =
  | 'u_linh_ma'
  | 'laboon_chien_giap'
  | 'hoa_dieu_south_bird'
  | 'ca_sau_chuoi'
  | 'blue_dragon';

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

// ==================== OWNED HERO ====================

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
  ascension: number; // 0..6 (6 ô đột phá Phẩm)
  /** 1..5 Gold Stars, 6..10 Crimson Stars, 11..15 = E1..E5 */
  stars: number;
  eTalents: Record<number, number>;
  treasureStars: number;
  equippedTreasureId?: NamedTreasureId | null;
  haki: HakiStoneData;
  /** Hệ Thống Luyện Hồn (Cấp 0 -> Cấp 5) & Ấn Ký Luyện Hồn V1..V4 */
  soulRefineLevel: number;
  voidImprint?: VoidImprintState;
  talentBook?: HeroTalentBookState;
  equippedSkinId?: string | null;
  locked?: boolean;
  favorite?: boolean;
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

// ==================== WARSHIPS (CHIẾN HẠM) ====================

export type WarshipId =
  | 'going_merry'
  | 'thousand_sunny'
  | 'moby_dick'
  | 'red_force'
  | 'oro_jackson'
  | 'polar_tang'
  | 'ark_maxim'
  | 'perfume_yuda'
  | 'germa_66';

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
    | 'ULTIMATE_GOL_D_ROGER'
    | 'ROOM_CLEANSE_HEAL'
    | 'RAIGO_LIGHTNING_STUN'
    | 'CHARM_HEAL_SHIELD'
    | 'GERMA_TECH_BARRIER';
  basePowerVal: number;
}

// ==================== HÒM THƯ, TỔNG BỘ ỦY THÁC, SỰ KIỆN & CHAT ====================

export interface MailMessage {
  id: string;
  title: string;
  sender: string;
  body: string;
  createdAt: number;
  read: boolean;
  claimed: boolean;
  rewards?: GiftcodeReward;
}

export interface DispatchBountyQuest {
  id: string;
  title: string;
  stars: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rewardDiamonds?: number;
  rewardTreasureStones?: number;
  rewardBeerMugs?: number;
  rewardHeroShards?: number;
  completed: boolean;
}

export interface ChatLineItem {
  id: string;
  sender: string;
  vip: number;
  text: string;
  channel: 'THE_GIOI' | 'HAM_DOI' | 'HE_THONG';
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
  l1Chests?: number;
  l2Chests?: number;
  l3Chests?: number;
  soulRefineStones?: number;
  unlockPetId?: PetId;
  grantDevilFruit?: { templateId: DevilFruitTemplateId; level: number };
  grantGoroseiShards?: number;
  grantPuppet10Star?: number;
  grantPuppet6Star?: number;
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
  pirateSouls: number; // Đá Huyết Tế / Hồn Hải Tặc
  arenaCoins: number;
  guildCoins: number;
  mazeCoins: number; // Xu Mê Cung
  greatPirateCoins: number; // Xu Đại Hải Tặc
  universalShards: number;
  l1Chests: number; // Rương Tướng SS Tự Chọn
  l2Chests: number; // Rương Tướng SSS/UR Tự Chọn
  l3Chests: number; // Rương Tướng L3 Mở Rộng SP/UR Tự Chọn
  soulRefineStones: number; // Đá Luyện Hồn / Ấn Ký
}

export interface GameSaveState {
  version: number;
  captainName: string;
  captainLevel: number;
  vipLevel: number;
  heroBagCapacity: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  adminUnlocked: boolean;
  resources: GameResources;
  /** Kho Phôi Hình Nhân Lính Chì: key = `${faction}_${stars}` (e.g. "NHANH_NHEN_5", "ALL_10") */
  puppets: Record<string, number>;
  /** Kho Bảo Vật đã chế tạo / sở hữu */
  ownedTreasures: NamedTreasureId[];
  shards: Record<string, number>;
  duplicates: Record<string, number>;
  ownedHeroes: Record<string, OwnedHero>;
  devilFruits: OwnedDevilFruit[];
  unlockedSkins: string[];
  pets: {
    unlockedLevels: Record<PetId, number>;
    activePetId: PetId | null;
  };
  balancedPvp: {
    selectedTeam: string[];
    wins: number;
  };
  customHeroes: HeroTemplate[];
  customGiftcodes: GiftcodeDefinition[];
  claimedGiftcodes: string[];
  claimedQuests: string[];
  claimedAchievements: string[];
  /** Các hoạt động Sự Kiện Sảnh Chính */
  lobbyEvents: {
    claimedServer7Days: number[];
    claimedLogin7Days: number[];
    claimedMonthlyDays: number[];
    cakeWishSelectedReward: 'PUPPET_6' | 'L3_CHEST' | 'SOUL_STONES' | 'BEER_10' | 'DIAMONDS_2000';
    cakeWishClaimedDate: string;
    /** Sự kiện tuần/tháng mở rộng: Xúc Xắc One Piece, Thám Hiểm OP, Tiệc Kẹo Big Mom & Bản Mod Bá Khí Tự Do */
    dicePosition?: number;
    diceLaps?: number;
    diceFreeDate?: string;
    opExploreSteps?: number;
    bigMomCandies?: number;
    lobbyTheme?: 'SUNNY_BEACH' | 'ONIGASHIMA_MOD';
    welcomeCaptainClaimed?: boolean;
  };
  mails: MailMessage[];
  dispatchQuests: DispatchBountyQuest[];
  chatHistory: ChatLineItem[];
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
  /** Optional Phase 1 combat modifiers from 2-Page Talent Book & Void Imprint */
  ultDmgBonusPct?: number;
  executeLowHpBonusPct?: number;
  killRageGain?: number;
  extraIgnoreDefPct?: number;
  openingShieldMaxHpPct?: number;
  healPowerBonusPct?: number;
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
  soulRefineLevel: number;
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
  petGuardianShield: boolean;
  undyingTriggered: boolean;
  ultDmgBonusPct?: number;
  executeLowHpBonusPct?: number;
  killRageGain?: number;
  extraIgnoreDefPct?: number;
  openingShieldMaxHpPct?: number;
  healPowerBonusPct?: number;
  soulLinked?: boolean;
  lowHpBurstUsed?: boolean;
  allyReviveUsed?: boolean;
  markStacks?: number;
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
  mazeCoins?: number;
  greatPirateCoins?: number;
  universalShards?: number;
  l1Chests?: number;
  l2Chests?: number;
  l3Chests?: number;
  soulRefineStones?: number;
  arenaPointsDelta?: number;
}

export interface BossComicDialogue {
  bossHeroId: string;
  bossName: string;
  bossLine: string;
  allyReply: string;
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
  overrideAllyUnits?: BattleUnit[];
  bossDialogue?: BossComicDialogue;
  rewardsOnWin: BattleRewardBundle;
  resourceDungeonKind?: 'BELI' | 'EXP' | 'SHARD';
}
