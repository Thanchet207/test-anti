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
    id: 'blue_dragon',
    name: 'Thanh Long (Hỏa Vân Long)',
    title: 'Thần Long Đại Hải Trình',
    rarity: 'SP',
    unlockDiamonds: 3800,
    primaryColor: '#0284c7',
    accentColor: '#facc15',
    openingDesc: 'Khai trận: Ban +20% Công & +20 Nộ cho toàn đội ta, giáng Lôi Hỏa gây Thiêu Đốt toàn địch!',
    pursuitDesc: 'Long Tức Bão Tố: Cuối hiệp gầm chấn thiên tăng +12% Bạo kích cho chủ lực.',
    guardianDesc: 'Long Lân Hộ Thể: Tăng +12% Giảm sát thương & +15% Kháng khống chế toàn đội.',
  },
  {
    id: 'ca_sau_chuoi',
    name: 'Cá Sấu Chuối (Bananawani)',
    title: 'Chiến Thú Sa Mạc Alabasta',
    rarity: 'UR',
    unlockDiamonds: 2200,
    primaryColor: '#ca8a04',
    accentColor: '#fef08a',
    openingDesc: 'Khai trận: Ban Bất Tử (1 lượt) & Khiên Cát 22% Max HP cho chủ lực ATK cao nhất, giảm giáp hàng trước địch!',
    pursuitDesc: 'Cú Đớp Sa Mạc: Phá vỡ lớp lá chắn mỏng và làm chậm mục tiêu bị thương.',
    guardianDesc: 'Hộ chủ Tuyệt Đối: Combo bất tử kinh điển bảo kê Ace Cerberus / Akainu xả sát thương.',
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
