import type {
  HeroTemplate,
  ModularBasicAttackModifier,
  ModularSkillConfig,
  PassiveStatModifier,
  PrimaryEffectType,
  SkillCategory,
  SkillTargetModule,
  StatusAttachment,
  StatusEffectType,
  VfxPreset,
} from '../types/game';

export const SKILL_TARGET_LABELS: Record<SkillTargetModule, string> = {
  SINGLE_FRONT: 'Đơn mục tiêu (Ưu tiên Hàng trước)',
  FRONT_ROW: 'Toàn bộ Hàng trước địch',
  BACK_ROW: 'Đột kích Hàng sau địch',
  ALL_ENEMIES: 'Toàn bộ đội hình địch',
  LOWEST_HP_ENEMY: 'Kẻ địch có HP thấp nhất',
  HIGHEST_ATK_ENEMY: 'Kẻ địch có ATK cao nhất',
  SELF: 'Bản thân',
  LOWEST_HP_ALLY: 'Đồng đội có HP thấp nhất',
  ALL_ALLIES: 'Toàn bộ đồng đội phe ta',
  DEAD_ALLY: 'Đồng đội đã tử trận',
};

export const PRIMARY_EFFECT_LABELS: Record<PrimaryEffectType, string> = {
  PHYS_DMG: 'Sát thương vật lý (% ATK)',
  MAGIC_DMG: 'Sát thương phép / Haki (% ATK)',
  TRUE_DMG_MAX_HP: 'Sát thương chuẩn (% Max HP mục tiêu)',
  HEAL_ATK: 'Hồi máu (% ATK)',
  HEAL_LOST_HP: 'Hồi máu (% HP đã mất)',
  SHIELD_HP: 'Tạo Khiên (% Max HP)',
  NONE: 'Không gây sát thương trực tiếp',
};

export const STATUS_EFFECT_META: Record<
  StatusEffectType,
  {
    label: string;
    short: string;
    colorClass: string;
    isControl?: boolean;
    isDoT?: boolean;
    isBuff?: boolean;
  }
> = {
  STUN: { label: 'Choáng', short: 'CHOÁNG', colorClass: 'bg-amber-500 text-slate-950', isControl: true },
  FREEZE: { label: 'Đóng Băng', short: 'BĂNG', colorClass: 'bg-sky-400 text-slate-950', isControl: true },
  PETRIFY: { label: 'Hóa Đá', short: 'HÓA ĐÁ', colorClass: 'bg-stone-400 text-slate-950', isControl: true },
  SILENCE: { label: 'Câm Lặng', short: 'CÂM', colorClass: 'bg-rose-500 text-white', isControl: true },
  BURN: { label: 'Thiêu Đốt', short: 'LỬA', colorClass: 'bg-red-600 text-white', isDoT: true },
  POISON: { label: 'Trúng Độc', short: 'ĐỘC', colorClass: 'bg-emerald-600 text-white', isDoT: true },
  BLEED: { label: 'Chảy Máu', short: 'MÁU', colorClass: 'bg-red-800 text-amber-200', isDoT: true },
  DEF_DOWN: { label: 'Giảm Giáp', short: '-GIÁP', colorClass: 'bg-slate-600 text-amber-200' },
  ATK_DOWN: { label: 'Giảm Công', short: '-CÔNG', colorClass: 'bg-slate-700 text-sky-200' },
  NO_REVIVE: {
    label: 'Cấm Hồi Sinh',
    short: 'CẤM HS',
    colorClass: 'bg-red-950 text-red-300 border border-red-500',
  },
  INVINCIBLE: {
    label: 'Bất Hoại',
    short: 'BẤT HOẠI',
    colorClass: 'bg-amber-300 text-slate-950',
    isBuff: true,
  },
  UNDYING: { label: 'Bất Tử', short: 'BẤT TỬ', colorClass: 'bg-orange-500 text-white', isBuff: true },
  RAGE_GAIN: {
    label: 'Hồi Nộ',
    short: '+NỘ',
    colorClass: 'bg-yellow-400 text-slate-950',
    isBuff: true,
  },
  SPD_UP: { label: 'Tăng Tốc', short: '+TỐC', colorClass: 'bg-cyan-400 text-slate-950', isBuff: true },
  ATK_UP: { label: 'Tăng Công', short: '+CÔNG', colorClass: 'bg-amber-400 text-slate-950', isBuff: true },
  REVIVE: {
    label: 'Hồi Sinh',
    short: 'HỒI SINH',
    colorClass: 'bg-emerald-400 text-slate-950',
    isBuff: true,
  },
  VULNERABLE: {
    label: 'Đánh Dấu (+35% ST)',
    short: 'TRUY NÃ',
    colorClass: 'bg-red-500 text-yellow-200',
  },
  SUPER_SHIELD: {
    label: 'Giáp Siêu Haki',
    short: 'GIÁP SIÊU',
    colorClass: 'bg-cyan-300 text-slate-950',
    isBuff: true,
  },
  CURSE_EOT: {
    label: 'Ấn Chú Cuối Lượt',
    short: 'ẤN QUỶ',
    colorClass: 'bg-red-900 text-amber-300 border border-amber-400',
    isDoT: true,
  },
  STEALTH: {
    label: 'Ẩn Thân / Lặn Sàn',
    short: 'ẨN THÂN',
    colorClass: 'bg-sky-700 text-sky-100',
    isBuff: true,
  },
};

export const VFX_PRESET_META: Record<
  VfxPreset,
  { label: string; primaryColor: string; secondaryColor: string }
> = {
  HAKI_SLASH: { label: 'Chém kiếm Haki', primaryColor: '#ef4444', secondaryColor: '#111827' },
  MAGMA_FIRE: { label: 'Cầu lửa / Magma', primaryColor: '#f97316', secondaryColor: '#dc2626' },
  LIGHTNING: { label: 'Sét giật Lôi Thần', primaryColor: '#38bdf8', secondaryColor: '#fde047' },
  TSUNAMI: { label: 'Sóng thần / Băng hà', primaryColor: '#0ea5e9', secondaryColor: '#e0f2fe' },
  TORNADO: { label: 'Bão lốc phong trảm', primaryColor: '#10b981', secondaryColor: '#a7f3d0' },
  CONQUEROR_BLAST: { label: 'Nổ Haki Bá Vương', primaryColor: '#dc2626', secondaryColor: '#fbbf24' },
  LASER_BEAM: { label: 'Tia Laser Ánh Sáng', primaryColor: '#facc15', secondaryColor: '#fef9c3' },
  HEAL_AURA: { label: 'Hào quang hồi máu', primaryColor: '#34d399', secondaryColor: '#fde68a' },
  METEOR_RAIN: { label: 'Mưa thiên thạch', primaryColor: '#fb923c', secondaryColor: '#7c2d12' },
  MOTHER_FLAME: { label: 'Hủy Diệt Mother Flame', primaryColor: '#e11d48', secondaryColor: '#090d16' },
  ABYSS_PENTAGRAM: { label: 'Ma Trận Ngũ Lão Tinh', primaryColor: '#dc2626', secondaryColor: '#f59e0b' },
  JOYBOY_KNOT: { label: 'Nút Thắt Haki Joy Boy', primaryColor: '#ef4444', secondaryColor: '#fde047' },
};

export interface ETalentChoice {
  tier: 1 | 2 | 3 | 4 | 5;
  optionIndex: 0 | 1 | 2;
  name: string;
  description: string;
  bonus: PassiveStatModifier;
}

export const E_TALENT_TREE: Record<1 | 2 | 3 | 4 | 5, [ETalentChoice, ETalentChoice, ETalentChoice]> = {
  1: [
    { tier: 1, optionIndex: 0, name: 'Thể Phách Hải Vương', description: 'Tăng +14% HP tối đa cho bản thân.', bonus: { hpPct: 14 } },
    { tier: 1, optionIndex: 1, name: 'Hỏa Lực Khai Chiến', description: 'Tăng +12% ATK cơ bản.', bonus: { atkPct: 12 } },
    { tier: 1, optionIndex: 2, name: 'Lướt Sóng Thần Tốc', description: 'Tăng +16 Tốc Độ (SPD) để cướp lượt.', bonus: { spd: 16 } },
  ],
  2: [
    { tier: 2, optionIndex: 0, name: 'Haki Vũ Trang Cứng Hóa', description: 'Tăng +12% Giảm Sát Thương nhận vào.', bonus: { dmgRedPct: 12 } },
    { tier: 2, optionIndex: 1, name: 'Nhát Chém Tử Huyệt', description: 'Tăng +15% Tỉ lệ Bạo Kích.', bonus: { crit: 15 } },
    { tier: 2, optionIndex: 2, name: 'Huyết Chiến Đại Hải Trình', description: 'Tăng +14% Hút Máu khi gây sát thương.', bonus: { lifestealPct: 14 } },
  ],
  3: [
    { tier: 3, optionIndex: 0, name: 'Tâm Nhãn Giải Khống', description: 'Tăng +25% Miễn Khống Chế (Choáng/Băng/Đá/Câm).', bonus: { ccImmunePct: 25 } },
    { tier: 3, optionIndex: 1, name: 'Sinh Khí Bất Tuyệt', description: 'Tự động hồi 8% Max HP mỗi khi đến lượt.', bonus: { regenHpPct: 8 } },
    { tier: 3, optionIndex: 2, name: 'Bá Khí Áp Đảo', description: 'Tăng +15% ATK và +10% HP.', bonus: { atkPct: 15, hpPct: 10 } },
  ],
  4: [
    { tier: 4, optionIndex: 0, name: 'Nộ Khí Tiên Phát', description: 'Vào trận nhận ngay +40 Nộ Khí.', bonus: { startRage: 40 } },
    { tier: 4, optionIndex: 1, name: 'Phản Kích Tức Thì', description: 'Tăng +25% tỉ lệ Phản Đòn khi bị tấn công.', bonus: { counterChancePct: 25 } },
    { tier: 4, optionIndex: 2, name: 'Kim Thân Thiết Giáp', description: 'Tăng +20% HP và +15% DEF.', bonus: { hpPct: 20, defPct: 15 } },
  ],
  5: [
    { tier: 5, optionIndex: 0, name: 'Ý Chí D. Bất Tử', description: 'Chịu đòn kết liễu lần đầu trong trận sẽ kích hoạt Bất Tử còn 1 HP và hồi ngay 30% HP!', bonus: { hpPct: 15, dmgRedPct: 10 } },
    { tier: 5, optionIndex: 1, name: 'Bá Vương Thức Tỉnh', description: 'Tăng +25% ATK, +15% Bạo Kích và +25 Nộ khởi đầu.', bonus: { atkPct: 25, crit: 15, startRage: 25 } },
    { tier: 5, optionIndex: 2, name: 'Thần Hộ Mệnh Tối Thượng', description: 'Tăng +35% Miễn Khống Chế, +20% HP và hồi 6% HP mỗi lượt.', bonus: { ccImmunePct: 35, hpPct: 20, regenHpPct: 6 } },
  ],
};

export function describeModularSkill(
  cfg: Omit<ModularSkillConfig, 'description'> & { description?: string }
): string {
  if (cfg.description && cfg.description.trim().length > 0) {
    return cfg.description.trim();
  }

  if (cfg.category === 'PASSIVE' || cfg.category === 'E_TALENT') {
    const p = cfg.passiveStats ?? {};
    const parts: string[] = [];
    if (p.atkPct) parts.push(`+${p.atkPct}% Công`);
    if (p.hpPct) parts.push(`+${p.hpPct}% Máu`);
    if (p.defPct) parts.push(`+${p.defPct}% Thủ`);
    if (p.spd) parts.push(`+${p.spd} Tốc độ`);
    if (p.crit) parts.push(`+${p.crit}% Chí mạng`);
    if (p.ignoreDefPct) parts.push(`+${p.ignoreDefPct}% Xuyên thủ`);
    if (p.ultDmgBonusPct) parts.push(`+${p.ultDmgBonusPct}% ST Kỹ năng`);
    if (p.dmgRedPct) parts.push(`+${p.dmgRedPct}% Giảm ST`);
    if (p.ccImmunePct) parts.push(`+${p.ccImmunePct}% Miễn khống`);
    if (p.startRage) parts.push(`+${p.startRage} Nộ đầu trận`);
    if (p.lifestealPct) parts.push(`+${p.lifestealPct}% Hút máu`);
    if (p.counterChancePct) parts.push(`${p.counterChancePct}% Phản đòn`);
    if (p.regenHpPct) parts.push(`Hồi ${p.regenHpPct}% Máu đầu lượt`);
    if (p.dodgeChargesPerRound) parts.push(`Né ${p.dodgeChargesPerRound} đòn đầu mỗi hiệp`);
    if (p.openingTeamShieldPct) parts.push(`Đầu trận tạo Khiên ${p.openingTeamShieldPct}% Máu cho toàn đội`);
    if (p.openingEnemySpdDown) parts.push(`Đầu trận áp chế toàn địch -${p.openingEnemySpdDown} Tốc & Giảm giáp`);
    if (p.openingEnemyVulnerable) parts.push('Đầu trận đánh dấu Truy Nã kẻ địch Công cao nhất');
    if (p.soulLinkAllies) parts.push(`Liên Kết chia sẻ sát thương với ${p.soulLinkAllies} đồng đội`);
    if (p.assistChancePct) parts.push(`${p.assistChancePct}% Đánh ké khi đồng đội tung Nộ`);
    if (p.onKillPursuitPct) parts.push(`Hạ mục tiêu truy kích ngay ${p.onKillPursuitPct}% Công`);
    if (p.cheatDeathUndyingRounds) parts.push(`Miễn tử Bất tử ${p.cheatDeathUndyingRounds} lượt & hồi máu khi chịu đòn kết liễu`);
    if (p.lowHpBurstRageAndCleanse) parts.push('Dưới 50% Máu tự xóa hiệu ứng xấu & hồi +60 Nộ');
    if (p.reviveSelfOncePct) parts.push(`Tự hồi sinh 1 lần (${p.reviveSelfOncePct}% Máu)`);
    if (p.reviveAllyOncePct) parts.push(`Hồi sinh đồng đội tử trận đầu tiên (${p.reviveAllyOncePct}% Máu)`);
    if (p.turnStartCleanseSelf) parts.push('Đầu lượt tự thanh tẩy khống chế');
    if (p.onHitInflictStatus) parts.push(`Khi bị đánh phản hiệu ứng ${STATUS_EFFECT_META[p.onHitInflictStatus].label}`);
    if (p.onHitHealMaxHpPct) parts.push(`Khi bị đánh hồi ${p.onHitHealMaxHpPct}% Máu`);
    if (p.endOfRoundAoEPct) parts.push(`Cuối hiệp bùng nổ Bá Khí gây ${p.endOfRoundAoEPct}% Công toàn địch`);
    if (p.stackingAtkPerTurnPct) parts.push(`Mỗi lượt cộng dồn Ấn chú +${p.stackingAtkPerTurnPct}% Công & Xuyên thủ`);
    if (p.onDeathExplosionStatus) parts.push(`Tử trận phát nổ ${STATUS_EFFECT_META[p.onDeathExplosionStatus].label} toàn địch`);
    if (p.onAllyDeathAtkAndRage) parts.push(`Đồng đội ngã xuống tăng +${p.onAllyDeathAtkAndRage}% Công & +35 Nộ`);
    if (p.stealAtkOnDeathPct) parts.push(`Đoạt ${p.stealAtkOnDeathPct}% Công mỗi khi có kẻ tử trận`);
    if (p.protectLowestAlly) parts.push('Đỡ đòn thay đồng đội thấp máu nhất');
    if (cfg.basicAttack) {
      const ba = cfg.basicAttack;
      const baParts: string[] = [
        `Đánh thường tấn công ${SKILL_TARGET_LABELS[ba.target ?? 'SINGLE_FRONT'].toLowerCase()} (${ba.powerPct ?? 135}% Công)`,
      ];
      if (ba.healAlliesMaxHpPct) baParts.push(`hồi ${ba.healAlliesMaxHpPct}% Máu toàn đội`);
      if (ba.selfRageGain) baParts.push(`+${ba.selfRageGain} Nộ bản thân`);
      if (ba.drainRageAmount) baParts.push(`cướp ${ba.drainRageAmount} Nộ mục tiêu`);
      if (ba.dispelEnemyBuffs) baParts.push('xóa Buff mục tiêu');
      for (const st of ba.statuses ?? []) {
        baParts.push(
          `${Math.round(st.chance * 100)}% ${STATUS_EFFECT_META[st.type].label}${st.duration > 0 ? ` (${st.duration} lượt)` : ''}`
        );
      }
      parts.push(baParts.join(', '));
    }
    return parts.length > 0
      ? `Nội tại: ${parts.join('; ')}.`
      : 'Cường hóa bản năng chiến đấu Tân Thế Giới.';
  }

  const targetText = SKILL_TARGET_LABELS[cfg.target];
  const chunks: string[] = [];

  if (cfg.breakShield) chunks.push('Xóa sạch Khiên mục tiêu');
  if (cfg.dispelEnemyBuffs) chunks.push('Xóa sạch Buff & Ẩn Thân đối phương');

  switch (cfg.primaryEffect) {
    case 'PHYS_DMG':
      chunks.push(`tấn công ${targetText.toLowerCase()} gây ${cfg.powerPct}% ATK sát thương vật lý`);
      break;
    case 'MAGIC_DMG':
      chunks.push(`phóng thích Bá Khí lên ${targetText.toLowerCase()} gây ${cfg.powerPct}% ATK sát thương Haki`);
      break;
    case 'TRUE_DMG_MAX_HP':
      chunks.push(`giáng sát thương chuẩn lên ${targetText.toLowerCase()} bằng ${cfg.powerPct}% Max HP`);
      break;
    case 'HEAL_ATK':
      chunks.push(`hồi phục sinh lực cho ${targetText.toLowerCase()} bằng ${cfg.powerPct}% ATK`);
      break;
    case 'HEAL_LOST_HP':
      chunks.push(`chữa trị ${targetText.toLowerCase()} hồi ${cfg.powerPct}% HP đã mất`);
      break;
    case 'SHIELD_HP':
      chunks.push(`tạo Giáp Siêu bảo hộ ${targetText.toLowerCase()} bằng ${cfg.powerPct}% Max HP`);
      break;
    case 'NONE':
      chunks.push(`thi triển bí thuật lên ${targetText.toLowerCase()}`);
      break;
  }

  if (cfg.neverMiss) chunks.push('100% Chính xác không thể né');
  if (cfg.ignoreDefPct) chunks.push(`bỏ qua ${cfg.ignoreDefPct}% Giáp`);
  if (cfg.pierceImmortal) chunks.push('xuyên hiệu ứng Bất Tử');
  if (cfg.drainRageAmount) {
    chunks.push(cfg.drainRageAmount >= 100 ? 'đẩy lùi Nộ địch về 0' : `hút/trừ ${cfg.drainRageAmount} Nộ địch`);
  }
  if (cfg.lifestealPct) chunks.push(`hút ${cfg.lifestealPct}% máu`);
  if (cfg.splashPct) chunks.push(`đánh lan ${cfg.splashPct}% ST`);
  if (cfg.pursuitChancePct) chunks.push(`${cfg.pursuitChancePct}% truy kích`);
  if (cfg.shieldMaxHpPct) chunks.push(`tạo Giáp Siêu ${cfg.shieldMaxHpPct}% Max HP`);

  for (const st of cfg.statuses) {
    const meta = STATUS_EFFECT_META[st.type];
    const pct = Math.round(st.chance * 100);
    if (st.type === 'RAGE_GAIN') {
      chunks.push(`hồi +${st.value} Nộ`);
    } else if (st.type === 'REVIVE') {
      chunks.push(`hồi sinh đồng đội (${st.value}% HP)`);
    } else {
      chunks.push(
        `${pct < 100 ? `${pct}% ` : 'kèm '}${meta.label}${st.ignoreImmunity ? ' Tuyệt Đối' : ''}${
          st.duration > 0 ? ` (${st.duration} lượt)` : ''
        }`
      );
    }
  }

  const sentence = chunks.join(', ');
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

export function buildModularSkill(params: {
  id: string;
  name: string;
  category: SkillCategory;
  target?: SkillTargetModule;
  primaryEffect?: PrimaryEffectType;
  powerPct?: number;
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
  passiveStats?: PassiveStatModifier;
  basicAttack?: ModularBasicAttackModifier;
  voidUpgradeDesc?: string;
  unlockAscension?: number;
  vfx?: VfxPreset;
  cutInSubtitle?: string;
  description?: string;
}): ModularSkillConfig {
  const base: Omit<ModularSkillConfig, 'description'> = {
    id: params.id,
    name: params.name,
    category: params.category,
    target: params.target ?? (params.category === 'PASSIVE' ? 'SELF' : 'SINGLE_FRONT'),
    primaryEffect:
      params.primaryEffect ?? (params.category === 'PASSIVE' ? 'NONE' : 'PHYS_DMG'),
    powerPct: params.powerPct ?? (params.category === 'ULTIMATE' ? 230 : 140),
    lifestealPct: params.lifestealPct,
    splashPct: params.splashPct,
    pursuitChancePct: params.pursuitChancePct,
    shieldMaxHpPct: params.shieldMaxHpPct,
    ignoreDefPct: params.ignoreDefPct,
    pierceImmortal: params.pierceImmortal,
    breakShield: params.breakShield,
    dispelEnemyBuffs: params.dispelEnemyBuffs,
    drainRageAmount: params.drainRageAmount,
    neverMiss: params.neverMiss,
    statuses: params.statuses ?? [],
    passiveStats: params.passiveStats,
    basicAttack: params.basicAttack,
    voidUpgradeDesc: params.voidUpgradeDesc,
    unlockAscension: params.unlockAscension,
    vfx: params.vfx ?? 'HAKI_SLASH',
    cutInSubtitle: params.cutInSubtitle,
  };

  return {
    ...base,
    description: describeModularSkill({ ...base, description: params.description }),
  };
}

/**
 * Resolves a hero's Primary Active / Ultimate Rage Skill cleanly across both
 * canonical [ULTIMATE, PASSIVE, PASSIVE, PASSIVE] and legacy customHeroes [NORMAL, ULTIMATE, ...].
 */
export function getHeroUltimateSkill(tpl: HeroTemplate): ModularSkillConfig {
  return tpl.skills.find((s) => s.category === 'ULTIMATE') ?? tpl.skills[0];
}

/**
 * Resolves a hero's Basic Attack (incorporating any Passive basicAttack modifiers,
 * legacy NORMAL skill, or class-appropriate default attack).
 */
export function getHeroBasicAttackSkill(tpl: HeroTemplate): ModularSkillConfig {
  const legacyNormal = tpl.skills.find((s) => s.category === 'NORMAL');
  if (legacyNormal) return legacyNormal;

  const passiveWithBa = tpl.skills.find((s) => s.category === 'PASSIVE' && s.basicAttack);
  const ba = passiveWithBa?.basicAttack;
  const defaultEffect: PrimaryEffectType =
    tpl.heroClass === 'HO_TRO'
      ? 'HEAL_ATK'
      : tpl.heroClass === 'CHI_HUY'
        ? 'MAGIC_DMG'
        : 'PHYS_DMG';
  const defaultTarget: SkillTargetModule =
    tpl.heroClass === 'HO_TRO' ? 'LOWEST_HP_ALLY' : 'SINGLE_FRONT';

  return buildModularSkill({
    id: `${tpl.id}_basic`,
    name: ba?.name ?? (passiveWithBa ? passiveWithBa.name : 'Đánh Thường Bá Khí'),
    category: 'NORMAL',
    target: ba?.target ?? defaultTarget,
    primaryEffect: ba?.primaryEffect ?? defaultEffect,
    powerPct: ba?.powerPct ?? (tpl.heroClass === 'HO_TRO' ? 125 : 135),
    lifestealPct: ba?.lifestealPct,
    splashPct: ba?.splashPct,
    pursuitChancePct: ba?.pursuitChancePct,
    ignoreDefPct: ba?.ignoreDefPct,
    drainRageAmount: ba?.drainRageAmount,
    dispelEnemyBuffs: ba?.dispelEnemyBuffs,
    neverMiss: ba?.neverMiss,
    statuses: ba?.statuses ?? [],
    basicAttack: ba,
    vfx: ba?.vfx ?? (tpl.heroClass === 'HO_TRO' ? 'HEAL_AURA' : 'HAKI_SLASH'),
  });
}

/**
 * Aggregates all active passive trigger mechanics on a HeroTemplate for 6v6 combat execution.
 */
export function collectHeroPassiveMechanics(tpl?: HeroTemplate): PassiveStatModifier {
  const agg: PassiveStatModifier = {};
  if (!tpl) return agg;
  for (const sk of tpl.skills) {
    if ((sk.category === 'PASSIVE' || sk.category === 'E_TALENT') && sk.passiveStats) {
      const p = sk.passiveStats;
      if (p.openingTeamShieldPct)
        agg.openingTeamShieldPct = (agg.openingTeamShieldPct ?? 0) + p.openingTeamShieldPct;
      if (p.openingEnemySpdDown)
        agg.openingEnemySpdDown = (agg.openingEnemySpdDown ?? 0) + p.openingEnemySpdDown;
      if (p.openingEnemyVulnerable) agg.openingEnemyVulnerable = true;
      if (p.soulLinkAllies)
        agg.soulLinkAllies = Math.max(agg.soulLinkAllies ?? 0, p.soulLinkAllies);
      if (p.assistChancePct)
        agg.assistChancePct = Math.min(85, (agg.assistChancePct ?? 0) + p.assistChancePct);
      if (p.onKillPursuitPct)
        agg.onKillPursuitPct = Math.max(agg.onKillPursuitPct ?? 0, p.onKillPursuitPct);
      if (p.cheatDeathUndyingRounds)
        agg.cheatDeathUndyingRounds = Math.max(
          agg.cheatDeathUndyingRounds ?? 0,
          p.cheatDeathUndyingRounds
        );
      if (p.lowHpBurstRageAndCleanse) agg.lowHpBurstRageAndCleanse = true;
      if (p.reviveAllyOncePct)
        agg.reviveAllyOncePct = Math.max(agg.reviveAllyOncePct ?? 0, p.reviveAllyOncePct);
      if (p.turnStartCleanseSelf) agg.turnStartCleanseSelf = true;
      if (p.onHitInflictStatus) agg.onHitInflictStatus = p.onHitInflictStatus;
      if (p.onHitHealMaxHpPct)
        agg.onHitHealMaxHpPct = (agg.onHitHealMaxHpPct ?? 0) + p.onHitHealMaxHpPct;
      if (p.endOfRoundAoEPct)
        agg.endOfRoundAoEPct = (agg.endOfRoundAoEPct ?? 0) + p.endOfRoundAoEPct;
      if (p.stackingAtkPerTurnPct)
        agg.stackingAtkPerTurnPct = (agg.stackingAtkPerTurnPct ?? 0) + p.stackingAtkPerTurnPct;
      if (p.onDeathExplosionStatus) agg.onDeathExplosionStatus = p.onDeathExplosionStatus;
      if (p.onAllyDeathAtkAndRage)
        agg.onAllyDeathAtkAndRage = (agg.onAllyDeathAtkAndRage ?? 0) + p.onAllyDeathAtkAndRage;
    }
  }
  return agg;
}

/**
 * Combines direct Soul Refine level (0..5) and Void Imprint Core V-Level (0..4: V1->2, V2->3, V3->4, V4->5)
 * into a unified effective Soul Refine tier (0..5).
 */
export function resolveEffectiveSoulRefineLevel(
  soulRefineLevel = 0,
  coreVLevel = 0
): number {
  const mappedFromVoid =
    coreVLevel >= 4 ? 5 : coreVLevel === 3 ? 4 : coreVLevel === 2 ? 3 : coreVLevel === 1 ? 2 : 0;
  return Math.max(0, Math.min(5, Math.max(soulRefineLevel, mappedFromVoid)));
}

export interface ScaledSkillPreview {
  effectiveSoulLevel: number;
  scaledPowerPct: number;
  bonusIgnoreDefPct: number;
  extraSingleTargets: number;
  unlockedPierceImmortal: boolean;
  summaryTag: string;
}

/**
 * Computes exact skill coefficients after Soul Refine (Lv.1-5) & Void Imprint (V1-V4),
 * shared between 6v6 battle execution and Hero Detail / Admin UI previews.
 */
export function computeScaledSkillPreview(
  skill: ModularSkillConfig,
  soulRefineLevel = 0,
  coreVLevel = 0
): ScaledSkillPreview {
  const effectiveSoulLevel = resolveEffectiveSoulRefineLevel(soulRefineLevel, coreVLevel);
  const mult = 1 + effectiveSoulLevel * 0.1;
  const scaledPowerPct = Math.round(skill.powerPct * mult);
  const bonusIgnoreDefPct = effectiveSoulLevel >= 3 ? 15 : 0;
  const isSingleEnemySkill =
    skill.primaryEffect !== 'NONE' &&
    (skill.target === 'SINGLE_FRONT' ||
      skill.target === 'LOWEST_HP_ENEMY' ||
      skill.target === 'HIGHEST_ATK_ENEMY');
  const extraSingleTargets = effectiveSoulLevel >= 3 && isSingleEnemySkill ? 1 : 0;
  const unlockedPierceImmortal = Boolean(
    skill.pierceImmortal || (skill.category === 'ULTIMATE' && effectiveSoulLevel >= 5)
  );

  const tags: string[] = [];
  if (effectiveSoulLevel > 0) tags.push(`+${effectiveSoulLevel * 10}% Hệ số`);
  if (bonusIgnoreDefPct > 0) tags.push(`+${bonusIgnoreDefPct}% Xuyên Giáp`);
  if (extraSingleTargets > 0) tags.push(`+${extraSingleTargets} Mục tiêu`);
  if (unlockedPierceImmortal) tags.push('Xuyên Bất Tử');

  return {
    effectiveSoulLevel,
    scaledPowerPct,
    bonusIgnoreDefPct,
    extraSingleTargets,
    unlockedPierceImmortal,
    summaryTag: tags.join(' • '),
  };
}

/**
 * Validates and sanitizes a ModularSkillConfig created via Admin Hero & Skill Creator.
 */
export function validateModularSkillConfig(cfg: ModularSkillConfig): {
  valid: boolean;
  normalized: ModularSkillConfig;
  errors: string[];
} {
  const errors: string[] = [];
  if (!cfg.id || !cfg.id.trim()) errors.push('Thiếu mã ID kỹ năng.');
  if (!cfg.name || !cfg.name.trim()) errors.push('Thiếu tên kỹ năng.');

  const clampedPower = Math.max(0, Math.min(1200, Math.round(Number(cfg.powerPct) || 0)));
  const safeStatuses: StatusAttachment[] = Array.isArray(cfg.statuses)
    ? cfg.statuses.map((st) => ({
        ...st,
        chance: Math.max(0.05, Math.min(1, Number(st.chance) || 0.5)),
        duration: Math.max(0, Math.min(5, Math.round(Number(st.duration) || 1))),
        value: Math.max(0, Math.min(500, Math.round(Number(st.value) || 0))),
      }))
    : [];

  const normalizedBase: Omit<ModularSkillConfig, 'description'> = {
    ...cfg,
    id: cfg.id.trim() || `skill_${Date.now()}`,
    name: cfg.name.trim() || 'Chiêu Thức Hải Tặc',
    powerPct: clampedPower,
    statuses: safeStatuses,
  };

  return {
    valid: errors.length === 0,
    normalized: {
      ...normalizedBase,
      description: describeModularSkill({ ...normalizedBase, description: cfg.description }),
    },
    errors,
  };
}

