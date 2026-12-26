import type { PetId, PetTemplate } from '../types/game';

export const PET_TEMPLATES: PetTemplate[] = [
  {
    id: 'u_linh_ma',
    name: 'U Linh Mã (Haki Bá Vương)',
    title: 'Thần Thú Bóng Đêm Bá Vương',
    rarity: 'SP',
    unlockDiamonds: 3500,
    primaryColor: '#dc2626',
    accentColor: '#fde047',
    openingDesc: 'Khai trận: Lập tức đoạt 30 Nộ của kẻ địch có Tốc Độ cao nhất chuyển cho chủ lực!',
    pursuitDesc: 'Truy kích: Tự động lao ra tung vó Haki gây sát thương chuẩn khi địch tụt dưới 40% HP.',
    guardianDesc: 'Hộ chủ: Tạo Lá Chắn Hộ Chủ miễn 1 đòn chí tử cho đồng đội có ATK cao nhất!',
  },
  {
    id: 'laboon_chien_giap',
    name: 'Laboon Chiến Giáp',
    title: 'Kình Ngư Mũi Đôi Bất Khuất',
    rarity: 'UR',
    unlockDiamonds: 1500,
    primaryColor: '#0284c7',
    accentColor: '#bae6fd',
    openingDesc: 'Khai trận: Tạo lớp Khiên nước bằng 15% Max HP cho toàn bộ đồng minh Hàng Trước.',
    pursuitDesc: 'Tiếng Gầm Đảo Đôi: Hồi 10% Max HP cho đồng minh thấp máu nhất mỗi 2 hiệp.',
    guardianDesc: 'Hộ chủ: Tăng +10% Giảm Sát Thương cho toàn đội.',
  },
  {
    id: 'hoa_dieu_south_bird',
    name: 'Hỏa Điểu South Bird',
    title: 'Linh Điểu Dẫn Đường Skypiea',
    rarity: 'SS+',
    unlockDiamonds: 0,
    primaryColor: '#f97316',
    accentColor: '#fde68a',
    openingDesc: 'Khai trận: Tăng +14 Tốc Độ & +10% Bạo Kích cho toàn đội hình.',
    pursuitDesc: 'Cánh Lửa Phương Nam: Hỗ trợ rỉa sát thương vào mục tiêu thấp máu.',
    guardianDesc: 'Hộ chủ: Tăng +15% Chính xác cho phe ta.',
  },
];

export const PET_MAP: Record<PetId, PetTemplate> = Object.fromEntries(
  PET_TEMPLATES.map((p) => [p.id, p])
) as Record<PetId, PetTemplate>;

export function getPetUpgradeCost(currentLevel: number): { beli: number; soulRefineStones: number } {
  return {
    beli: 20000 + currentLevel * 15000,
    soulRefineStones: 10 + currentLevel * 6,
  };
}
