import type { WarshipId, WarshipTemplate } from '../types/game';

export const WARSHIP_TEMPLATES: WarshipTemplate[] = [
  {
    id: 'going_merry',
    name: 'Going Merry',
    title: 'Tàu Cừu Vui Vẻ Biển Đông',
    unlockBeli: 0,
    unlockShipStones: 0,
    skillName: 'Tinh Thần Klabautermann',
    skillDescription: 'Hồi máu toàn đội bằng 14% Max HP và tạo Khiên bảo vệ 10% Max HP.',
    hullColor: '#78350f',
    sailColor: '#fef3c7',
    accentColor: '#fbbf24',
    vfx: 'HEAL_AURA',
    effectType: 'HEAL_AND_DEF',
    basePowerVal: 14,
  },
  {
    id: 'thousand_sunny',
    name: 'Thousand Sunny',
    title: 'Chiến Hạm Mặt Trời Ngàn Nắng',
    unlockBeli: 150000,
    unlockShipStones: 60,
    skillName: 'Đại Bác Gaon (Gaon Cannon)',
    skillDescription: 'Bắn pháo Gaon gây sát thương chuẩn bằng 12% Max HP toàn địch và Tăng Tốc toàn đội.',
    hullColor: '#991b1b',
    sailColor: '#fffbeb',
    accentColor: '#f59e0b',
    vfx: 'LASER_BEAM',
    effectType: 'TRUE_DMG_AND_SPD',
    basePowerVal: 12,
  },
  {
    id: 'moby_dick',
    name: 'Moby Dick',
    title: 'Kỳ Hạm Bạch Kình Râu Trắng',
    unlockBeli: 350000,
    unlockShipStones: 150,
    skillName: 'Sóng Thần Chấn Hải',
    skillDescription: 'Gây sát thương chuẩn 14% Max HP toàn địch và tạo Khiên chắn 18% Max HP cho toàn đội.',
    hullColor: '#e2e8f0',
    sailColor: '#bae6fd',
    accentColor: '#0284c7',
    vfx: 'TSUNAMI',
    effectType: 'TRUE_DMG_AND_SHIELD',
    basePowerVal: 14,
  },
  {
    id: 'red_force',
    name: 'Red Force',
    title: 'Chiến Hạm Hồng Long Tóc Đỏ',
    unlockBeli: 650000,
    unlockShipStones: 280,
    skillName: 'Uy Áp Haki Tứ Hoàng',
    skillDescription: 'Hồi ngay +25 Nộ & tăng +25% Công cho toàn phe ta, 25% cơ hội làm Choáng địch.',
    hullColor: '#7f1d1d',
    sailColor: '#fecaca',
    accentColor: '#ef4444',
    vfx: 'CONQUEROR_BLAST',
    effectType: 'RAGE_AND_CRIT',
    basePowerVal: 25,
  },
  {
    id: 'oro_jackson',
    name: 'Oro Jackson',
    title: 'Thuyền Huyền Thoại Vua Hải Tặc',
    unlockBeli: 1200000,
    unlockShipStones: 500,
    skillName: 'Đại Hải Pháo Laugh Tale',
    skillDescription: 'Gây sát thương chuẩn 18% Max HP toàn địch, hồi 16% Max HP & +20 Nộ cho toàn phe ta!',
    hullColor: '#451a03',
    sailColor: '#fde68a',
    accentColor: '#f59e0b',
    vfx: 'CONQUEROR_BLAST',
    effectType: 'ULTIMATE_GOL_D_ROGER',
    basePowerVal: 18,
  },
];

export const WARSHIP_MAP: Record<WarshipId, WarshipTemplate> = Object.fromEntries(
  WARSHIP_TEMPLATES.map((w) => [w.id, w])
) as Record<WarshipId, WarshipTemplate>;

export function getShipUpgradeCost(currentLevel: number): { beli: number; shipStones: number } {
  return {
    beli: 25000 + currentLevel * 18000,
    shipStones: 15 + currentLevel * 12,
  };
}
