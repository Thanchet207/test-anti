import type { DevilFruitTemplate, DevilFruitTemplateId, OwnedDevilFruit } from '../types/game';

export const DEVIL_FRUIT_TEMPLATES: DevilFruitTemplate[] = [
  {
    id: 'trai_ngu_con_mat',
    name: 'Trái Ngủ (Con Mắt Mộng Cảnh)',
    rarity: 'SP',
    iconEmoji: '👁️',
    baseHpPct: 12,
    baseAtkPct: 12,
    baseSpd: 8,
    turnStartSleepChancePct: 15, // scales up to 53% at +20!
    description:
      'Trái Ác Quỷ đặc biệt hệ Mộng Cảnh: Tăng mạnh %HP, %ATK, Tốc Độ và tỷ lệ ru Ngủ/Choáng kẻ địch ngay đầu lượt hành động!',
  },
  {
    id: 'trai_nika_than_thoai',
    name: 'Trái Hito Hito: Thần Mặt Trời Nika',
    rarity: 'UR',
    iconEmoji: '☀️',
    baseHpPct: 10,
    baseAtkPct: 11,
    baseSpd: 6,
    turnStartSleepChancePct: 0,
    description: 'Nhịp trống tự do tăng bạo phát %ATK, %HP và tốc độ xuất chiêu.',
  },
  {
    id: 'trai_chan_dong',
    name: 'Trái Gura Gura: Chấn Động',
    rarity: 'UR',
    iconEmoji: '🌐',
    baseHpPct: 9,
    baseAtkPct: 13,
    baseSpd: 3,
    turnStartSleepChancePct: 0,
    description: 'Sức mạnh hủy diệt thế giới gia tăng cực đại hỏa lực ATK.',
  },
  {
    id: 'trai_am_thuy',
    name: 'Trái Yami Yami: Bóng Tối',
    rarity: 'UR',
    iconEmoji: '🌑',
    baseHpPct: 11,
    baseAtkPct: 10,
    baseSpd: 4,
    turnStartSleepChancePct: 6,
    description: 'Lỗ đen hấp thụ gia tăng sinh lực và tỷ lệ khống chế nhẹ đầu lượt.',
  },
  {
    id: 'trai_loi_than',
    name: 'Trái Goro Goro: Sấm Sét',
    rarity: 'SSS',
    iconEmoji: '⚡',
    baseHpPct: 7,
    baseAtkPct: 9,
    baseSpd: 9,
    turnStartSleepChancePct: 0,
    description: 'Tốc độ tia chớp giúp cướp lượt hành động trong giao tranh.',
  },
];

export const DEVIL_FRUIT_MAP: Record<DevilFruitTemplateId, DevilFruitTemplate> = Object.fromEntries(
  DEVIL_FRUIT_TEMPLATES.map((f) => [f.id, f])
) as Record<DevilFruitTemplateId, DevilFruitTemplate>;

export function computeDevilFruitBonuses(fruit: OwnedDevilFruit): {
  hpPct: number;
  atkPct: number;
  spd: number;
  sleepChancePct: number;
} {
  const tpl = DEVIL_FRUIT_MAP[fruit.templateId];
  if (!tpl) return { hpPct: 0, atkPct: 0, spd: 0, sleepChancePct: 0 };

  const lv = Math.min(20, Math.max(1, fruit.level));
  const scale = 1 + (lv - 1) * 0.12;
  return {
    hpPct: Math.round(tpl.baseHpPct * scale),
    atkPct: Math.round(tpl.baseAtkPct * scale),
    spd: Math.round(tpl.baseSpd + (lv - 1) * 1.3),
    sleepChancePct:
      tpl.turnStartSleepChancePct > 0
        ? Math.min(60, Math.round(tpl.turnStartSleepChancePct + (lv - 1) * 2))
        : 0,
  };
}

export function getDevilFruitEnhanceCost(currentLevel: number): {
  beli: number;
  hakiStones: number;
} {
  return {
    beli: 18000 + currentLevel * 14000,
    hakiStones: 8 + currentLevel * 4,
  };
}
