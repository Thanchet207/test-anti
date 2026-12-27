import type {
  FactionType,
  HeroTalentBookState,
  NamedTreasureId,
  NamedTreasureTemplate,
  PuppetFactionKey,
  PuppetStarTier,
  TalentBookBranch,
  VoidImprintState,
} from '../types/game';

// ==================== PHÔI HÌNH NHÂN "LÍNH CHÌ" (5★ / 6★ / 9★ / 10★) ====================

export const PUPPET_STAR_TIERS: PuppetStarTier[] = [5, 6, 9, 10];

export const ALL_PUPPET_FACTIONS: PuppetFactionKey[] = [
  'NHANH_NHEN',
  'BEN_BI',
  'CHINH_XAC',
  'SINH_KHI',
  'THONG_MINH',
  'MINH_MAN',
  'ALL',
];

export function getPuppetKey(faction: PuppetFactionKey, stars: PuppetStarTier): string {
  return `${faction}_${stars}`;
}

export function getPuppetDisplayName(faction: PuppetFactionKey, stars: PuppetStarTier): string {
  const facNames: Record<PuppetFactionKey, string> = {
    NHANH_NHEN: 'Nhanh Nhẹn',
    BEN_BI: 'Bền Bỉ',
    CHINH_XAC: 'Chính Xác',
    SINH_KHI: 'Sinh Khí',
    THONG_MINH: 'Thông Minh',
    MINH_MAN: 'Minh Mẫn',
    ALL: 'Vạn Năng',
  };
  return `Lính Chì ${stars}★ (${facNames[faction]})`;
}

/** Counts total usable Lính Chì of a given star tier matching heroFaction (or ALL universal) */
export function getUsablePuppetCount(
  puppets: Record<string, number>,
  heroFaction: FactionType,
  stars: PuppetStarTier
): number {
  const sameFac = puppets[getPuppetKey(heroFaction, stars)] ?? 0;
  const uni = puppets[getPuppetKey('ALL', stars)] ?? 0;
  return sameFac + uni;
}

/** Deducts `amount` Lính Chì of `stars` (preferring faction-specific first, then ALL universal) */
export function consumeUsablePuppets(
  puppets: Record<string, number>,
  heroFaction: FactionType,
  stars: PuppetStarTier,
  amount: number
): Record<string, number> | null {
  const total = getUsablePuppetCount(puppets, heroFaction, stars);
  if (total < amount) return null;

  const next = { ...puppets };
  const facKey = getPuppetKey(heroFaction, stars);
  const uniKey = getPuppetKey('ALL', stars);

  const useFac = Math.min(next[facKey] ?? 0, amount);
  next[facKey] = Math.max(0, (next[facKey] ?? 0) - useFac);
  const rem = amount - useFac;
  if (rem > 0) {
    next[uniKey] = Math.max(0, (next[uniKey] ?? 0) - rem);
  }
  return next;
}

export function getTotalTenStarPuppets(puppets: Record<string, number>): number {
  let sum = 0;
  for (const fac of ALL_PUPPET_FACTIONS) {
    sum += puppets[getPuppetKey(fac, 10)] ?? 0;
  }
  return sum;
}

/** Consume 1 Lính Chì 10★ from any available faction (prefer ALL, then normal factions) */
export function consumeAnyTenStarPuppet(
  puppets: Record<string, number>,
  preferredFaction?: FactionType
): Record<string, number> | null {
  const order: PuppetFactionKey[] = preferredFaction
    ? [preferredFaction, 'ALL', ...ALL_PUPPET_FACTIONS]
    : ['ALL', ...ALL_PUPPET_FACTIONS];

  for (const fac of order) {
    const k = getPuppetKey(fac, 10);
    if ((puppets[k] ?? 0) > 0) {
      return { ...puppets, [k]: (puppets[k] ?? 0) - 1 };
    }
  }
  return null;
}

// ==================== BẢO VẬT KINH ĐIỂN (NAMED TREASURES) ====================

export const NAMED_TREASURES: NamedTreasureTemplate[] = [
  {
    id: 'mu_mihawk',
    name: 'Mũ Kiếm Khách Mihawk',
    rarity: 'SSS',
    iconEmoji: '🎩',
    atkPct: 18,
    hpPct: 10,
    critBonus: 12,
    spdBonus: 8,
    desc: 'Tăng +18% Công, +12% Bạo Kích & +8 Tốc độ cho kiếm khách chủ lực.',
  },
  {
    id: 'nhan_hoa_robin',
    name: 'Nhẫn Hoa Hana Hana',
    rarity: 'SS',
    iconEmoji: '🌸',
    atkPct: 12,
    hpPct: 16,
    critBonus: 6,
    spdBonus: 10,
    desc: 'Tăng +16% Máu, +12% Công & +10 Tốc độ ra đòn khống chế.',
  },
  {
    id: 'chan_lua_sanji',
    name: 'Chân Lửa Diable Jambe',
    rarity: 'SSS',
    iconEmoji: '🔥',
    atkPct: 16,
    hpPct: 14,
    critBonus: 10,
    spdBonus: 14,
    desc: 'Tăng +14 Tốc độ, +16% Công & +10% Bạo Kích tiên phong.',
  },
  {
    id: 'ao_choang_rau_trang',
    name: 'Áo Choàng Đại Hải Tặc Râu Trắng',
    rarity: 'UR',
    iconEmoji: '🧥',
    atkPct: 20,
    hpPct: 28,
    critBonus: 8,
    spdBonus: 8,
    desc: 'Tăng +28% Máu tối đa & +20% Công chấn động Đại Hải Trình.',
  },
  {
    id: 'vanh_dai_nika',
    name: 'Vành Đai Thần Mặt Trời Nika',
    rarity: 'SP',
    iconEmoji: '☀️',
    atkPct: 26,
    hpPct: 26,
    critBonus: 15,
    spdBonus: 16,
    desc: 'Thần vật Tự Do: +26% Công, +26% Máu, +15% Bạo Kích, +16 Tốc độ.',
  },
  {
    id: 'la_ban_laugh_tale',
    name: 'La Bàn Vĩnh Cửu Laugh Tale',
    rarity: 'UR',
    iconEmoji: '🧭',
    atkPct: 22,
    hpPct: 20,
    critBonus: 12,
    spdBonus: 12,
    desc: 'Kim chỉ nam Vua Hải Tặc: +22% Công, +20% Máu, +12% Bạo Kích, +12 Tốc độ.',
  },
];

export const NAMED_TREASURE_MAP: Record<NamedTreasureId, NamedTreasureTemplate> =
  Object.fromEntries(NAMED_TREASURES.map((t) => [t.id, t])) as Record<
    NamedTreasureId,
    NamedTreasureTemplate
  >;

// ==================== CUỐN SÁCH THIÊN PHÚ 2 TRANG ====================

export const TALENT_BOOK_META: Record<
  TalentBookBranch,
  {
    name: string;
    subtitle: string;
    badgeColor: string;
    page1Nodes: [
      { title: string; perLvDesc: string },
      { title: string; perLvDesc: string },
      { title: string; perLvDesc: string },
    ];
    page2Skills: [
      { name: string; desc: string },
      { name: string; desc: string },
      { name: string; desc: string },
    ];
  }
> = {
  CUONG_BAO: {
    name: 'Cuồng Bạo',
    subtitle: 'Bạo Kích & Dồn Sát Thương Nộ',
    badgeColor: 'bg-red-700 text-amber-200 border-amber-400',
    page1Nodes: [
      { title: 'Haki Sát Phạt', perLvDesc: '+1.5% Công kích mỗi cấp (Tối đa +15%)' },
      { title: 'Bản Năng Chí Mạng', perLvDesc: '+1.2% Tỷ lệ Bạo kích mỗi cấp' },
      { title: 'Nộ Diễm Bùng Nổ', perLvDesc: '+2% Sát thương Tuyệt Kỹ mỗi cấp' },
    ],
    page2Skills: [
      { name: 'Thần Uy Trảm Quyết', desc: 'Đòn đánh lên kẻ địch <50% HP tăng +22% sát thương.' },
      { name: 'Khát Máu Chiến Trường', desc: 'Hạ gục mục tiêu hồi ngay 25 Nộ & +15% Hút máu.' },
      { name: 'Phá Giáp Bá Vương', desc: 'Bỏ qua thêm 18% Phòng thủ của mục tiêu.' },
    ],
  },
  THU_NGU: {
    name: 'Thủ Ngự',
    subtitle: 'Sinh Lực, Giảm Sát Thương & Bất Khuất',
    badgeColor: 'bg-sky-800 text-sky-100 border-sky-300',
    page1Nodes: [
      { title: 'Thể Phách Hải Vương', perLvDesc: '+2% Máu tối đa mỗi cấp (Tối đa +20%)' },
      { title: 'Thiết Khối Lục Thức', perLvDesc: '+1% Giảm sát thương mỗi cấp' },
      { title: 'Ý Chí Kiên Định', perLvDesc: '+1.5% Miễn khống chế mỗi cấp' },
    ],
    page2Skills: [
      { name: 'Giáp Hải Lâu Thạch', desc: 'Đầu trận nhận lớp Khiên bằng 18% HP tối đa.' },
      { name: 'Phản Chấn Haki', desc: '+15% tỷ lệ phản đòn khi bị tấn công cận chiến.' },
      { name: ' Sinh Mệnh Tái Tạo', desc: 'Cuối mỗi hiệp tự hồi 8% HP tối đa.' },
    ],
  },
  VIEN_TRO: {
    name: 'Viện Trợ',
    subtitle: 'Tốc Độ Tiên Phong, Hồi Nộ & Hộ Trợ',
    badgeColor: 'bg-emerald-800 text-emerald-100 border-emerald-300',
    page1Nodes: [
      { title: 'Hải Lưu Thần Tốc', perLvDesc: '+2 Tốc độ mỗi cấp (Tối đa +20 SPD)' },
      { title: 'Nguồn Sinh Khí', perLvDesc: '+1.6% Máu & Hiệu quả hồi phục mỗi cấp' },
      { title: 'Tụ Khí Khai Trận', perLvDesc: '+3 Nộ khởi đầu mỗi cấp (Tối đa +30 Nộ)' },
    ],
    page2Skills: [
      { name: 'Hải Phong Tiếp Sức', desc: 'Khai trận tăng +15 Nộ và +8 Tốc độ cho bản thân.' },
      { name: 'Ánh Sáng Chữa Lành', desc: 'Tăng +20% hiệu quả Hồi máu & Tạo khiên.' },
      { name: 'Thanh Tẩy Đại Dương', desc: '+20% Kháng hiệu ứng xấu cho bản thân.' },
    ],
  },
};

export function makeDefaultTalentBook(): HeroTalentBookState {
  return {
    branch: 'CUONG_BAO',
    page1Levels: [0, 0, 0],
    page2EquippedSkillIdx: 0,
    page2Level: 0,
  };
}

// ==================== ẤN KÝ LUYỆN HỒN (VOID IMPRINT SPIRAL V1–V4) ====================

export function makeDefaultVoidImprint(): VoidImprintState {
  return {
    atkNode: 0,
    defNode: 0,
    powerNode: 0,
    windNode: 0,
    coreVLevel: 0,
  };
}

export const VOID_CORE_V_DESCRIPTIONS: Record<
  1 | 2 | 3 | 4,
  { label: string; title: string; desc: string; reqPrevMax: string; soulStoneCost: number }
> = {
  1: {
    label: 'V1',
    title: 'Ấn Ký Lõi V1 • Thức Tỉnh Đánh Thường',
    desc: 'Cần 1 Lính Chì 10★: Cường hóa Đánh Thường +25% sát thương & +15% Công/Máu.',
    reqPrevMax: 'Công Kích ≥ 5 & Phòng Hộ ≥ 5',
    soulStoneCost: 40,
  },
  2: {
    label: 'V2',
    title: 'Ấn Ký Lõi V2 • Thức Tỉnh Bị Động Huyết Thống',
    desc: 'Cần 1 Lính Chì 10★: Tăng +20% Máu, +12% Giảm ST & mở rộng mục tiêu đánh đơn (+1 mục tiêu).',
    reqPrevMax: 'Mở xong V1 & Uy Lực ≥ 3',
    soulStoneCost: 75,
  },
  3: {
    label: 'V3',
    title: 'Ấn Ký Lõi V3 • Thức Tỉnh Nội Tại Bá Vương',
    desc: 'Cần 1 Lính Chì 10★: Khai trận +30 Nộ, +15% Xuyên Giáp & +18% Bạo Kích.',
    reqPrevMax: 'Mở xong V2 & Cuồng Phong ≥ 3',
    soulStoneCost: 110,
  },
  4: {
    label: 'V4',
    title: 'Ấn Ký Lõi V4 • Tuyệt Kỹ Tối Thượng Cực Hạn',
    desc: 'Cần 1 Lính Chì 10★: Tuyệt Kỹ Nộ 100 tăng +40% uy lực và mở khóa 【Xuyên Bất Tử & Xuyên Bất Hoại】!',
    reqPrevMax: 'Mở xong V3',
    soulStoneCost: 160,
  },
};
