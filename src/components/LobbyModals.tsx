import React, { useState } from 'react';
import {
  Anchor,
  Award,
  Cake,
  Calendar,
  CheckCircle2,
  Flame,
  Gift,
  Hammer,
  Mail,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { computeDevilFruitBonuses, DEVIL_FRUIT_MAP } from '../data/devilFruits';
import { CLASS_META, FACTION_META, getAllHeroes, getHeroMap, RARITY_META } from '../data/heroes';
import { getPetUpgradeCost, PET_TEMPLATES } from '../data/pets';
import { getShipUpgradeCost, WARSHIP_TEMPLATES } from '../data/ships';
import {
  ALL_PUPPET_FACTIONS,
  getPuppetKey,
  NAMED_TREASURES,
  PUPPET_STAR_TIERS,
} from '../data/treasuresAndPuppets';
import { BUILTIN_GIFTCODES, recalculateHeroRefund } from '../engine/saveStore';
import {
  EQUIP_FORGE_CHAIN,
  EQUIP_SLOT_META,
  getEquipmentStats,
  getEquipTierColorLabel,
} from '../engine/stats';
import type {
  GameSaveState,
  NamedTreasureId,
  PetId,
  Rarity,
  WarshipId,
} from '../types/game';
import { APK_CANONICAL_UI } from '../data/apkAssetManifest';
import {
  ChibiMannequinHero,
  NamedTreasureIcon,
  PetAvatarSvg,
  PirateAvatar,
  RarityBadge,
  StarDisplay,
  ToySoldierPuppetCard,
} from './PirateAvatar';

// ==================== 1. CỬA HÀNG NAMI NGỒI ĐỐNG VÀNG + 7 TAB DỌC BÊN PHẢI ====================

type ShopTabId =
  | 'CHO_DEN'
  | 'VONG_QUAY'
  | 'HUYET_TE'
  | 'HAM_DOI'
  | 'DAU_TRUONG'
  | 'ME_CUNG'
  | 'DAI_HAI_TAC';

export const NamiShopModal: React.FC<{
  save: GameSaveState;
  onBuyShopOffer: (
    currency:
      | 'beli'
      | 'diamonds'
      | 'wheelCoins'
      | 'pirateSouls'
      | 'guildCoins'
      | 'arenaCoins'
      | 'mazeCoins'
      | 'greatPirateCoins',
    cost: number,
    grant: {
      heroId?: string;
      beerMugs?: number;
      luffySandals?: number;
      wheelCoins?: number;
      breakStones?: number;
      heroExp?: number;
      soulRefineStones?: number;
      treasureStones?: number;
      puppet6Star?: number;
      puppet10Star?: number;
      l1Chests?: number;
      l2Chests?: number;
      l3Chests?: number;
    },
    label: string
  ) => void;
  onClose: () => void;
}> = ({ save, onBuyShopOffer, onClose }) => {
  const [tab, setTab] = useState<ShopTabId>('CHO_DEN');
  const heroMap = getHeroMap(save.customHeroes);

  const tabs: { id: ShopTabId; label: string; currencyLabel: string; balance: number }[] = [
    { id: 'CHO_DEN', label: 'Chợ đen', currencyLabel: 'Kim Cương', balance: save.resources.diamonds },
    { id: 'VONG_QUAY', label: 'Vòng quay', currencyLabel: 'Xu VQ', balance: save.resources.wheelCoins },
    { id: 'HUYET_TE', label: 'Huyết tế', currencyLabel: 'Đá Huyết Tế', balance: save.resources.pirateSouls },
    { id: 'HAM_DOI', label: 'Hạm đội', currencyLabel: 'Xu Hạm Đội', balance: save.resources.guildCoins },
    { id: 'DAU_TRUONG', label: 'Đấu trường', currencyLabel: 'Xu ĐT', balance: save.resources.arenaCoins },
    { id: 'ME_CUNG', label: 'Mê cung', currencyLabel: 'Xu Mê Cung', balance: save.resources.mazeCoins },
    { id: 'DAI_HAI_TAC', label: 'Đại hải tặc', currencyLabel: 'Xu ĐHT', balance: save.resources.greatPirateCoins },
  ];

  const activeMeta = tabs.find((t) => t.id === tab)!;

  const offersByTab: Record<
    ShopTabId,
    {
      id: string;
      title: string;
      subtitle: string;
      heroId?: string;
      emoji?: string;
      currency:
        | 'beli'
        | 'diamonds'
        | 'wheelCoins'
        | 'pirateSouls'
        | 'guildCoins'
        | 'arenaCoins'
        | 'mazeCoins'
        | 'greatPirateCoins';
      cost: number;
      costUnit: string;
      grant: Parameters<typeof onBuyShopOffer>[2];
    }[]
  > = {
    CHO_DEN: [
      { id: 'cd1', title: 'Thùng Bia x5', subtitle: 'Chiêu mộ Cao cấp', emoji: '🍺', currency: 'diamonds', cost: 1000, costUnit: 'KC', grant: { beerMugs: 5 } },
      { id: 'cd2', title: 'Dép Luffy x5', subtitle: 'Chiêu mộ Đặc biệt Hệ', emoji: '🩴', currency: 'diamonds', cost: 1800, costUnit: 'KC', grant: { luffySandals: 5 } },
      { id: 'cd3', title: 'Đá Đột Phá x500', subtitle: 'Mua nhanh bằng Beli', emoji: '💎', currency: 'beli', cost: 250000, costUnit: 'Beli', grant: { breakStones: 500 } },
      { id: 'cd4', title: 'Đá EXP x300K', subtitle: 'Tăng cấp tướng', emoji: '🧪', currency: 'beli', cost: 180000, costUnit: 'Beli', grant: { heroExp: 300000 } },
      { id: 'cd5', title: 'Lính Chì 6★', subtitle: 'Phôi thức tỉnh vạn năng', emoji: '💂', currency: 'diamonds', cost: 1500, costUnit: 'KC', grant: { puppet6Star: 1 } },
      { id: 'cd6', title: 'Rương Tướng L2', subtitle: 'Chọn tướng SSS/UR', emoji: '🎁', currency: 'diamonds', cost: 3200, costUnit: 'KC', grant: { l2Chests: 1 } },
    ],
    VONG_QUAY: [
      { id: 'vq1', title: 'Dracule Mihawk', subtitle: 'Tướng SSS Kiếm Sĩ', heroId: 'mihawk', currency: 'wheelCoins', cost: 25, costUnit: 'Xu VQ', grant: { heroId: 'mihawk' } },
      { id: 'vq2', title: 'Boa Hancock', subtitle: 'Tướng SS Chỉ Huy', heroId: 'boa_hancock', currency: 'wheelCoins', cost: 15, costUnit: 'Xu VQ', grant: { heroId: 'boa_hancock' } },
      { id: 'vq3', title: 'Đá Bảo Vật x80', subtitle: 'Nâng sao Bảo vật', emoji: '🔮', currency: 'wheelCoins', cost: 8, costUnit: 'Xu VQ', grant: { treasureStones: 80 } },
      { id: 'vq4', title: 'Lính Chì 6★', subtitle: 'Phôi nâng sao nhanh', emoji: '💂', currency: 'wheelCoins', cost: 12, costUnit: 'Xu VQ', grant: { puppet6Star: 1 } },
    ],
    HUYET_TE: [
      { id: 'ht1', title: 'Charlotte Katakuri', subtitle: 'Đấu Sĩ SSS Nhanh Nhẹn', heroId: 'katakuri', currency: 'pirateSouls', cost: 2000, costUnit: 'Huyết Tế', grant: { heroId: 'katakuri' } },
      { id: 'ht2', title: 'Kaido Long Thần', subtitle: 'Đấu Sĩ SSS Bền Bỉ', heroId: 'kaido_hybrid', currency: 'pirateSouls', cost: 2200, costUnit: 'Huyết Tế', grant: { heroId: 'kaido_hybrid' } },
      { id: 'ht3', title: 'Kozuki Oden', subtitle: 'Kiếm Sĩ SSS Thông Minh', heroId: 'kozuki_oden', currency: 'pirateSouls', cost: 2600, costUnit: 'Huyết Tế', grant: { heroId: 'kozuki_oden' } },
      { id: 'ht4', title: 'Silvers Rayleigh', subtitle: 'Kiếm Sĩ SSS Minh Mẫn', heroId: 'rayleigh', currency: 'pirateSouls', cost: 2600, costUnit: 'Huyết Tế', grant: { heroId: 'rayleigh' } },
      { id: 'ht5', title: 'Lính Chì 10★', subtitle: 'Phôi mở Ấn Ký V1–V4', emoji: '👑', currency: 'pirateSouls', cost: 3000, costUnit: 'Huyết Tế', grant: { puppet10Star: 1 } },
      { id: 'ht6', title: 'Rương L1 Tự Chọn', subtitle: 'Tự chọn tướng SS', emoji: '🧰', currency: 'pirateSouls', cost: 1200, costUnit: 'Huyết Tế', grant: { l1Chests: 1 } },
    ],
    HAM_DOI: [
      { id: 'hd1', title: 'Monkey D. Garp', subtitle: 'Anh Hùng Hải Quân SSS', heroId: 'garp', currency: 'guildCoins', cost: 1200, costUnit: 'Xu HĐ', grant: { heroId: 'garp' } },
      { id: 'hd2', title: 'Marco Phượng Hoàng', subtitle: 'Hỗ Trợ SS Sinh Khí', heroId: 'marco', currency: 'guildCoins', cost: 800, costUnit: 'Xu HĐ', grant: { heroId: 'marco' } },
      { id: 'hd3', title: 'Đá Luyện Hồn x60', subtitle: 'Nâng Ấn Ký xoắn ốc', emoji: '🔥', currency: 'guildCoins', cost: 350, costUnit: 'Xu HĐ', grant: { soulRefineStones: 60 } },
      { id: 'hd4', title: 'Lính Chì 6★', subtitle: 'Phôi Hạm Đội', emoji: '💂', currency: 'guildCoins', cost: 600, costUnit: 'Xu HĐ', grant: { puppet6Star: 1 } },
    ],
    DAU_TRUONG: [
      { id: 'dt1', title: 'Luffy Gear 5 Nika', subtitle: 'Đấu Sĩ UR Thông Minh', heroId: 'luffy_gear5', currency: 'arenaCoins', cost: 1800, costUnit: 'Xu ĐT', grant: { heroId: 'luffy_gear5' } },
      { id: 'dt2', title: 'Zoro King Of Hell', subtitle: 'Kiếm Sĩ UR Minh Mẫn', heroId: 'zoro_koh', currency: 'arenaCoins', cost: 1800, costUnit: 'Xu ĐT', grant: { heroId: 'zoro_koh' } },
      { id: 'dt3', title: 'Dép Luffy x5', subtitle: 'Triệu tập Hệ VIP', emoji: '🩴', currency: 'arenaCoins', cost: 400, costUnit: 'Xu ĐT', grant: { luffySandals: 5 } },
      { id: 'dt4', title: 'Lính Chì 10★', subtitle: 'Phôi Đấu Trường Tối Thượng', emoji: '👑', currency: 'arenaCoins', cost: 1200, costUnit: 'Xu ĐT', grant: { puppet10Star: 1 } },
    ],
    ME_CUNG: [
      { id: 'mc1', title: 'Edward Newgate', subtitle: 'Râu Trắng UR Thông Minh', heroId: 'whitebeard', currency: 'mazeCoins', cost: 1500, costUnit: 'Xu MC', grant: { heroId: 'whitebeard' } },
      { id: 'mc2', title: 'S-Snake', subtitle: 'Chỉ Huy SSS Chính Xác', heroId: 's_snake', currency: 'mazeCoins', cost: 900, costUnit: 'Xu MC', grant: { heroId: 's_snake' } },
      { id: 'mc3', title: 'Đá Luyện Hồn x100', subtitle: 'Nâng Ấn Ký V1–V4', emoji: '🔥', currency: 'mazeCoins', cost: 300, costUnit: 'Xu MC', grant: { soulRefineStones: 100 } },
      { id: 'mc4', title: 'Rương L2 Tự Chọn', subtitle: 'Chọn tướng SSS/UR', emoji: '🎁', currency: 'mazeCoins', cost: 1100, costUnit: 'Xu MC', grant: { l2Chests: 1 } },
    ],
    DAI_HAI_TAC: [
      { id: 'dht1', title: 'Gol D. Roger', subtitle: 'Vua Hải Tặc UR Minh Mẫn', heroId: 'gol_d_roger', currency: 'greatPirateCoins', cost: 1200, costUnit: 'Xu ĐHT', grant: { heroId: 'gol_d_roger' } },
      { id: 'dht2', title: 'Yonko Shanks', subtitle: 'Tứ Hoàng UR Minh Mẫn', heroId: 'yonko_shanks', currency: 'greatPirateCoins', cost: 1200, costUnit: 'Xu ĐHT', grant: { heroId: 'yonko_shanks' } },
      { id: 'dht3', title: 'Rương L3 Tự Chọn', subtitle: 'Chọn 1 trong 25 tướng SP/UR mới', emoji: '👑', currency: 'greatPirateCoins', cost: 800, costUnit: 'Xu ĐHT', grant: { l3Chests: 1 } },
      { id: 'dht4', title: 'Lính Chì 10★', subtitle: 'Phôi Lính Chì 10 Sao', emoji: '💂', currency: 'greatPirateCoins', cost: 600, costUnit: 'Xu ĐHT', grant: { puppet10Star: 1 } },
    ],
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe pt-safe pb-safe">
      <div className="w-full h-full max-w-[880px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-3 py-1.5 bg-gradient-to-r from-[#5a3216] via-[#784520] to-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-black text-amber-200 uppercase tracking-wide">
              Thương Hội Nami • {activeMeta.label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-black/50 border border-amber-400/60 text-[11px] font-black text-amber-300">
              {activeMeta.currencyLabel}: {activeMeta.balance.toLocaleString('vi-VN')}
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg bg-red-700 border border-amber-300 text-white active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Nami on Gold Pile + Center Parchment Shelf + Right 7 Vertical Tabs */}
        <div className="flex-1 min-h-0 flex overflow-hidden p-2 gap-2">
          {/* Left Illustration: Nami Sitting on Pile of Gold Coins & Treasure */}
          <div className="w-[156px] shrink-0 rounded-xl htht-parchment relative overflow-hidden flex flex-col items-center justify-end p-2">
            <div className="absolute top-1.5 inset-x-2 text-center">
              <div className="text-[10px] font-black text-amber-900 bg-amber-300/80 rounded-full px-2 py-0.5 border border-amber-600">
                Hoa Tiêu Nami
              </div>
              <div className="text-[9px] font-bold text-wood-700 mt-0.5 leading-tight">
                &ldquo;Giảm giá đặc biệt cho Thuyền Trưởng đó nha!&rdquo;
              </div>
            </div>

            {/* Golden Coin Mountain SVG */}
            <svg viewBox="0 0 140 65" className="w-full h-14 shrink-0">
              <ellipse cx="70" cy="52" rx="64" ry="13" fill="#d97706" />
              <path d="M12 52 Q70 8 128 52 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
              {[28, 46, 65, 84, 102, 54, 76].map((cx, idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={36 + (idx % 3) * 6}
                  r="5.5"
                  fill="#fde047"
                  stroke="#b45309"
                  strokeWidth="1"
                />
              ))}
              <rect x="20" y="34" width="22" height="15" rx="2" fill="#92400e" stroke="#fde047" strokeWidth="1.4" />
            </svg>

            {/* Nami 3D Chibi Mannequin Perched on the Treasure */}
            <div className="w-24 h-28 -mt-16 z-10 pointer-events-none">
              {heroMap.nami_zeus && (
                <ChibiMannequinHero
                  heroId="nami_zeus"
                  faction="CHINH_XAC"
                  rarity="SS"
                  visual={heroMap.nami_zeus.visual}
                />
              )}
            </div>
          </div>

          {/* Center Shelf: Multi-Column Parchment Item Cards */}
          <div className="flex-1 min-w-0 htht-parchment rounded-xl p-2 pirate-scroll">
            <div className="grid grid-cols-3 gap-2">
              {offersByTab[tab].map((item) => {
                const bal = save.resources[item.currency] ?? 0;
                const canAfford = bal >= item.cost;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl htht-parchment-card p-2 flex flex-col items-center justify-between text-center gap-1"
                  >
                    <div className="text-[10px] font-black text-wood-900 truncate w-full">
                      {item.title}
                    </div>
                    {item.heroId ? (
                      <PirateAvatar heroId={item.heroId} size={50} />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-amber-200/80 border-2 border-amber-600 flex items-center justify-center text-2xl shadow-inner">
                        {item.emoji}
                      </div>
                    )}
                    <div className="text-[9px] text-wood-700 font-semibold truncate w-full">
                      {item.subtitle}
                    </div>
                    <button
                      disabled={!canAfford}
                      onClick={() =>
                        onBuyShopOffer(item.currency, item.cost, item.grant, item.title)
                      }
                      className="w-full py-1 rounded-lg htht-btn-gold disabled:opacity-45 text-[10px] active:scale-95 transition"
                    >
                      {item.cost.toLocaleString('vi-VN')} {item.costUnit}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: 7 Vertical Shop Tabs (Chuẩn 100% Bản Gốc) */}
          <div className="w-[96px] shrink-0 flex flex-col justify-between gap-1">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setTab(t.id);
                  }}
                  className={`flex-1 px-1.5 rounded-r-xl rounded-l-md text-[10px] font-black border transition active:scale-95 ${
                    active
                      ? 'htht-btn-gold border-amber-200 scale-[1.02]'
                      : 'bg-[#4e2b13] text-amber-100/85 border-[#8a5528] hover:bg-[#613719]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. TÚI ĐỒ (4 TAB DỌC BÊN PHẢI: TRANG BỊ, VẬT PHẨM, MẢNH TƯỚNG, BẢO VẬT) ====================

export const BagFourTabModal: React.FC<{
  save: GameSaveState;
  onOpenSelectChest: (tier: 'L1' | 'L2' | 'L3', heroId: string) => void;
  onCombineHeroShards: (heroId: string, reqShards: number) => void;
  onCraftTreasure: (treasureId: NamedTreasureId) => void;
  onClose: () => void;
}> = ({ save, onOpenSelectChest, onCombineHeroShards, onCraftTreasure, onClose }) => {
  const [tab, setTab] = useState<'TRANG_BI' | 'VAT_PHAM' | 'MANH_TUONG' | 'BAO_VAT'>('VAT_PHAM');
  const [activeChestPicker, setActiveChestPicker] = useState<'L1' | 'L2' | 'L3' | null>(null);
  const allHeroes = getAllHeroes(save.customHeroes);
  const heroMap = getHeroMap(save.customHeroes);

  const chestCandidates =
    activeChestPicker === 'L1'
      ? allHeroes.filter((h) => h.rarity === 'SS' || h.rarity === 'S')
      : activeChestPicker === 'L2'
        ? allHeroes.filter((h) => h.rarity === 'SSS' || (h.rarity === 'UR' && !h.isExpansionL3))
        : allHeroes.filter((h) => h.isExpansionL3);

  const shardEntries = Object.entries(save.shards).filter(([, c]) => c > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe pt-safe pb-safe">
      <div className="w-full h-full max-w-[860px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-gradient-to-r from-[#5a3216] via-[#784520] to-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between shrink-0">
          <span className="text-xs font-black text-amber-200 uppercase">
            Túi Đồ Hải Tặc • Rương L1/L2/L3, Phôi Lính Chì & Mảnh Tướng
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-red-700 border border-amber-300 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex p-2 gap-2 overflow-hidden">
          {/* Main Parchment Content */}
          <div className="flex-1 min-w-0 htht-parchment rounded-xl p-2.5 pirate-scroll">
            {tab === 'TRANG_BI' && (
              <div className="grid grid-cols-4 gap-2">
                {save.equipment.map((eq) => {
                  const st = getEquipmentStats(eq);
                  const tierMeta = getEquipTierColorLabel(eq.rarity);
                  return (
                    <div key={eq.uid} className="rounded-xl htht-parchment-card p-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-black ${tierMeta.badgeClass}`}>
                          {tierMeta.tierName} • {eq.rarity}
                        </span>
                        <span className="text-[9px] font-black text-amber-800">+{eq.enhanceLevel}</span>
                      </div>
                      <div className="text-[10px] font-black text-wood-900 truncate">{eq.name}</div>
                      <div className="text-[9px] text-emerald-800 font-bold">
                        {EQUIP_SLOT_META[eq.slot].short}:{' '}
                        {st.atk ? `+${st.atk} Công ` : ''}
                        {st.hp ? `+${st.hp} Máu ` : ''}
                        {st.spd ? `+${st.spd} Tốc` : ''}
                      </div>
                      {eq.equippedHeroId && heroMap[eq.equippedHeroId] && (
                        <div className="text-[8px] font-bold text-amber-700 truncate">
                          Đang gắn: {heroMap[eq.equippedHeroId].name}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'VAT_PHAM' && (
              <div className="space-y-2.5">
                {/* Rương L1 / L2 / L3 Tự Chọn */}
                <div>
                  <div className="text-[10px] font-black text-wood-800 uppercase mb-1">
                    Rương Tự Chọn Tướng (Bấm Mở Để Chọn Tướng)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          tier: 'L1' as const,
                          name: 'Rương Tướng L1 (SS)',
                          count: save.resources.l1Chests,
                          desc: 'Tự chọn tướng SS chủ lực',
                        },
                        {
                          tier: 'L2' as const,
                          name: 'Rương Tướng L2 (SSS/UR)',
                          count: save.resources.l2Chests,
                          desc: 'Tự chọn Tứ Hoàng / Đô Đốc SSS–UR',
                        },
                        {
                          tier: 'L3' as const,
                          name: 'Rương Mở Rộng L3 (SP/UR)',
                          count: save.resources.l3Chests,
                          desc: 'Tự chọn 25 tướng SP/UR mới',
                        },
                      ]
                    ).map((ch) => (
                      <div
                        key={ch.tier}
                        className="rounded-xl htht-parchment-card p-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-black text-wood-900 truncate">
                            🎁 {ch.name}
                          </div>
                          <div className="text-[9px] text-wood-700 truncate">{ch.desc}</div>
                          <div className="text-[9px] font-black text-red-700">
                            Số lượng: x{ch.count}
                          </div>
                        </div>
                        <button
                          disabled={ch.count <= 0}
                          onClick={() => setActiveChestPicker(ch.tier)}
                          className="px-2.5 py-1.5 rounded-lg htht-btn-green disabled:opacity-40 text-[10px] shrink-0"
                        >
                          Mở
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Kho Phôi Hình Nhân Lính Chì 3D (5★ / 6★ / 9★ / 10★) */}
                <div>
                  <div className="text-[10px] font-black text-wood-800 uppercase mb-1">
                    Kho Phôi Hình Nhân &ldquo;Lính Chì&rdquo; 3D (Dùng Thức Tỉnh Sao & Ấn Ký V1–V4)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PUPPET_STAR_TIERS.flatMap((st) =>
                      ALL_PUPPET_FACTIONS.map((fac) => {
                        const cnt = save.puppets[getPuppetKey(fac, st)] ?? 0;
                        if (cnt <= 0) return null;
                        return (
                          <ToySoldierPuppetCard
                            key={`${fac}_${st}`}
                            faction={fac}
                            stars={st}
                            count={cnt}
                            size={66}
                          />
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Tài Nguyên Khác */}
                <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-amber-700/25 text-[10px] font-bold text-wood-900">
                  <div className="htht-parchment-card rounded-lg p-1.5">🍺 Thùng Bia: {save.resources.beerMugs}</div>
                  <div className="htht-parchment-card rounded-lg p-1.5">🩴 Dép Luffy: {save.resources.luffySandals}</div>
                  <div className="htht-parchment-card rounded-lg p-1.5">🔥 Đá Luyện Hồn: {save.resources.soulRefineStones}</div>
                  <div className="htht-parchment-card rounded-lg p-1.5">🧩 Mảnh Vạn Năng: {save.resources.universalShards}</div>
                </div>
              </div>
            )}

            {tab === 'MANH_TUONG' && (
              <div className="space-y-2">
                <div className="text-[10px] font-black text-wood-800">
                  Ghép Mảnh Triệu Hồi Tướng (Tướng 1–3★ cần 20 mảnh • 4★ cần 30 mảnh • 5★+ cần 50 mảnh)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {shardEntries.map(([hId, count]) => {
                    const tpl = heroMap[hId];
                    if (!tpl) return null;
                    const req =
                      tpl.rarity === 'C' || tpl.rarity === 'B'
                        ? 20
                        : tpl.rarity === 'A'
                          ? 30
                          : 50;
                    const canSummon = count >= req;
                    return (
                      <div
                        key={hId}
                        className="rounded-xl htht-parchment-card p-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PirateAvatar heroId={hId} size={44} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-black text-wood-900 truncate">
                              {tpl.name}
                            </div>
                            <div className="text-[9px] font-bold text-amber-800">
                              Mảnh: {count}/{req}
                            </div>
                          </div>
                        </div>
                        <button
                          disabled={!canSummon}
                          onClick={() => onCombineHeroShards(hId, req)}
                          className="px-2 py-1.5 rounded-lg htht-btn-green disabled:opacity-40 text-[10px] shrink-0"
                        >
                          Ghép
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'BAO_VAT' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-black text-wood-800">
                  <span>Bảo Vật Hải Tặc Kinh Điển (Đá Bảo Vật hiện có: {save.resources.treasureStones})</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {NAMED_TREASURES.map((tr) => {
                    const owned = save.ownedTreasures.includes(tr.id);
                    return (
                      <div
                        key={tr.id}
                        className="rounded-xl htht-parchment-card p-2 flex flex-col justify-between gap-1"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-9 h-9 rounded-lg bg-amber-200 border border-amber-600 flex items-center justify-center text-lg">
                            <NamedTreasureIcon treasure={tr} size={26} />
                          </span>
                          <div className="min-w-0">
                            <RarityBadge rarity={tr.rarity} />
                            <div className="text-[10px] font-black text-wood-900 truncate">
                              {tr.name}
                            </div>
                          </div>
                        </div>
                        <div className="text-[9px] text-emerald-800 font-bold leading-tight">
                          {tr.desc}
                        </div>
                        {owned ? (
                          <span className="py-1 rounded bg-emerald-700/15 text-emerald-800 text-[9px] font-black text-center">
                            Đã Sở Hữu (Gắn ở Chi tiết Tướng)
                          </span>
                        ) : (
                          <button
                            disabled={save.resources.treasureStones < 60}
                            onClick={() => onCraftTreasure(tr.id)}
                            className="py-1 rounded-lg htht-btn-gold disabled:opacity-40 text-[9px]"
                          >
                            Rèn Bảo Vật (60 Đá BV)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1 border-t border-amber-700/25">
                  <div className="text-[10px] font-black text-wood-800 mb-1">
                    Kho Trái Ác Quỷ ({save.devilFruits.length})
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {save.devilFruits.map((df) => {
                      const tpl = DEVIL_FRUIT_MAP[df.templateId];
                      const bonus = computeDevilFruitBonuses(df);
                      return (
                        <div key={df.uid} className="rounded-xl htht-parchment-card p-2">
                          <div className="text-[10px] font-black text-wood-900">
                            {tpl.iconEmoji} {tpl.name} (+{df.level})
                          </div>
                          <div className="text-[9px] text-emerald-800 font-bold">
                            +{bonus.hpPct}% Máu • +{bonus.atkPct}% Công • +{bonus.spd} Tốc
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right 4 Vertical Bag Tabs */}
          <div className="w-[96px] shrink-0 flex flex-col gap-1.5">
            {(
              [
                { id: 'TRANG_BI', label: 'Trang bị' },
                { id: 'VAT_PHAM', label: 'Vật phẩm' },
                { id: 'MANH_TUONG', label: 'Mảnh tướng' },
                { id: 'BAO_VAT', label: 'Bảo vật' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id);
                }}
                className={`flex-1 rounded-r-xl rounded-l-md text-[10px] font-black border transition ${
                  tab === t.id
                    ? 'htht-btn-gold border-amber-200'
                    : 'bg-[#4e2b13] text-amber-100/85 border-[#8a5528]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-Popup for Selecting Hero from Rương L1 / L2 / L3 */}
        {activeChestPicker && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 px-safe">
            <div className="w-full max-w-[760px] max-h-[360px] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
              <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
                <span className="text-xs font-black text-amber-200">
                  Chọn Tướng Từ Rương {activeChestPicker}
                </span>
                <button
                  onClick={() => setActiveChestPicker(null)}
                  className="p-1 rounded bg-red-700 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 htht-parchment p-2.5 pirate-scroll grid grid-cols-4 gap-2">
                {chestCandidates.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl htht-parchment-card p-2 flex flex-col items-center gap-1 text-center"
                  >
                    <PirateAvatar heroId={h.id} size={46} />
                    <div className="text-[10px] font-black text-wood-900 truncate w-full">
                      {h.name}
                    </div>
                    <button
                      onClick={() => {
                        onOpenSelectChest(activeChestPicker, h.id);
                        setActiveChestPicker(null);
                      }}
                      className="w-full py-1 rounded-lg htht-btn-green text-[9px]"
                    >
                      {save.ownedHeroes[h.id] ? '+80 Mảnh' : 'Chọn Ngay'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== 3. TIỆM ĐỒ (LÒ RÈN GHÉP 3 TRANG BỊ XANH -> TÍM -> VÀNG -> ĐỎ -> CAM) ====================

export const BlacksmithForgeModal: React.FC<{
  save: GameSaveState;
  onFuseThreeGears: (fromRarity: Rarity, toRarity: Rarity, allAtOnce: boolean) => void;
  onClose: () => void;
}> = ({ save, onFuseThreeGears, onClose }) => {
  const steps: { from: Rarity; to: Rarity; label: string; beliCost: number }[] = [
    { from: 'B', to: 'A', label: '3 Đồ Xanh → 1 Đồ Tím', beliCost: 15000 },
    { from: 'A', to: 'SS', label: '3 Đồ Tím → 1 Đồ Vàng', beliCost: 35000 },
    { from: 'SS', to: 'UR', label: '3 Đồ Vàng → 1 Đồ Đỏ', beliCost: 85000 },
    { from: 'UR', to: 'SP', label: '3 Đồ Đỏ → 1 Thần Khí Cam', beliCost: 180000 },
  ];
  void EQUIP_FORGE_CHAIN;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 px-safe">
      <div className="w-full max-w-[760px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
            <Hammer className="w-4 h-4 text-amber-300" />
            Tiệm Đồ Lò Rèn • Ghép 3 Trang Bị Lên Phẩm Cao Hơn (Xanh → Tím → Vàng → Đỏ → Cam)
          </span>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 htht-parchment p-3 pirate-scroll grid grid-cols-2 gap-2.5">
          {steps.map((st) => {
            const unequippedCount = save.equipment.filter(
              (e) =>
                !e.equippedHeroId &&
                (st.from === 'B'
                  ? e.rarity === 'B' || e.rarity === 'C'
                  : st.from === 'A'
                    ? e.rarity === 'A' || e.rarity === 'S'
                    : st.from === 'SS'
                      ? e.rarity === 'SS' || e.rarity === 'SS+'
                      : e.rarity === 'UR' || e.rarity === 'SSS')
            ).length;
            const fromMeta = getEquipTierColorLabel(st.from);
            const toMeta = getEquipTierColorLabel(st.to);
            const canCraft = unequippedCount >= 3 && save.resources.beli >= st.beliCost;

            return (
              <div
                key={st.label}
                className="rounded-xl htht-parchment-card p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-wood-900">{st.label}</span>
                  <span className="text-[10px] font-bold text-amber-800">
                    Kho rảnh: {unequippedCount}/3
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2 py-1">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${fromMeta.badgeClass}`}>
                    {fromMeta.tierName} x3
                  </span>
                  <span className="font-black text-wood-800">➔</span>
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${toMeta.badgeClass}`}>
                    {toMeta.tierName} x1
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    disabled={!canCraft}
                    onClick={() => onFuseThreeGears(st.from, st.to, false)}
                    className="py-1.5 rounded-lg htht-btn-gold disabled:opacity-40 text-[10px]"
                  >
                    Rèn 1 Món ({(st.beliCost / 1000).toFixed(0)}K)
                  </button>
                  <button
                    disabled={!canCraft}
                    onClick={() => onFuseThreeGears(st.from, st.to, true)}
                    className="py-1.5 rounded-lg htht-btn-green disabled:opacity-40 text-[10px]"
                  >
                    Ghép Nhanh Hết
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==================== 4. LUYỆN TƯỚNG (VÒNG TRÒN GHÉP 4★->5★, 5★->6★ & NÂNG SAO NHANH) ====================

export const HeroFusionCircleModal: React.FC<{
  save: GameSaveState;
  onFuseHeroStar: (heroId: string) => void;
  onClose: () => void;
}> = ({ save, onFuseHeroStar, onClose }) => {
  const [tierFilter, setTierFilter] = useState<'ALL' | 'TO_5' | 'TO_6'>('ALL');
  const heroMap = getHeroMap(save.customHeroes);

  const candidates = Object.values(save.ownedHeroes)
    .filter((oh) => {
      if (!heroMap[oh.heroId]) return false;
      if (tierFilter === 'TO_5') return oh.stars === 4;
      if (tierFilter === 'TO_6') return oh.stars === 5;
      return oh.stars >= 1 && oh.stars < 10;
    })
    .sort((a, b) => a.stars - b.stars);

  const [selectedId, setSelectedId] = useState<string | null>(candidates[0]?.heroId ?? null);
  const activeHero = selectedId ? save.ownedHeroes[selectedId] : candidates[0];
  const activeTpl = activeHero ? heroMap[activeHero.heroId] : undefined;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe">
      <div className="w-full max-w-[820px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-300" />
            Đàn Luyện Tướng • Ghép 4★ ➔ 5★, 5★ ➔ 6★ & Nâng Sao Nhanh
          </span>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 htht-parchment p-2.5 grid grid-cols-12 gap-2.5 overflow-hidden">
          {/* Left Golden Dragon Star-Up Altar (apk_ui_06_fusing_starup) */}
          <div className="col-span-5 rounded-xl htht-golden-dragon-altar p-3 flex flex-col items-center justify-between text-center relative overflow-hidden">
            {APK_CANONICAL_UI.fusingDragonBg && (
              <img
                src={APK_CANONICAL_UI.fusingDragonBg}
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-40 pointer-events-none select-none"
              />
            )}
            <div className="relative z-10 text-[10px] font-black text-amber-200 tracking-wide">
              🐉 ĐÀN RỒNG VÀNG THỨC TỈNH SAO
            </div>
            <div className="w-36 h-36 rounded-full border-2 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.45)] flex items-center justify-center relative bg-amber-950/35">
              <svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full pointer-events-none opacity-55"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <circle cx="60" cy="60" r="42" fill="none" stroke="#f59e0b" strokeWidth="1.2" />
                <polygon
                  points="60,10 73,44 109,44 80,66 91,102 60,80 29,102 40,66 11,44 47,44"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1"
                  opacity="0.65"
                />
              </svg>
              {activeHero && activeTpl ? (
                <div className="w-20 h-28 z-10">
                  <ChibiMannequinHero
                    heroId={activeTpl.id}
                    faction={activeTpl.faction}
                    rarity={activeTpl.rarity}
                    visual={activeTpl.visual}
                  />
                </div>
              ) : (
                <span className="text-xs text-amber-200/70 z-10">Chọn tướng bên phải</span>
              )}
            </div>

            {activeHero && activeTpl && (
              <div className="w-full space-y-1.5 z-10">
                <div className="text-xs font-black text-amber-200">
                  {activeTpl.name} ({activeHero.stars}★ ➔ {activeHero.stars + 1}★)
                </div>
                <div className="text-[10px] text-emerald-300 font-bold">
                  Dùng Phôi Lính Chì hoặc Mảnh Tướng cùng hệ để luyện thành {activeHero.stars + 1}★!
                </div>
                <button
                  type="button"
                  onClick={() => onFuseHeroStar(activeHero.heroId)}
                  className="w-full py-2 rounded-xl htht-btn-orange text-xs active:scale-95 transition"
                >
                  ⚡ Luyện Lên {activeHero.stars + 1} Sao Ngay
                </button>
              </div>
            )}
          </div>

          {/* Right Candidate Grid */}
          <div className="col-span-7 flex flex-col min-h-0">
            <div className="flex items-center gap-1.5 mb-2 shrink-0">
              {(
                [
                  { id: 'ALL', label: 'Tất Cả (1★–9★)' },
                  { id: 'TO_5', label: 'Ghép 4★ ➔ 5★' },
                  { id: 'TO_6', label: 'Ghép 5★ ➔ 6★' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setTierFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                    tierFilter === f.id ? 'htht-btn-gold' : 'htht-parchment-card'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex-1 pirate-scroll grid grid-cols-3 gap-2 pr-1">
              {candidates.map((oh) => {
                const tpl = heroMap[oh.heroId];
                const isSel = activeHero?.heroId === oh.heroId;
                return (
                  <button
                    key={oh.heroId}
                    onClick={() => setSelectedId(oh.heroId)}
                    className={`rounded-xl p-2 flex items-center gap-2 text-left transition ${
                      isSel
                        ? 'bg-amber-200 border-2 border-amber-700 shadow'
                        : 'htht-parchment-card'
                    }`}
                  >
                    <PirateAvatar heroId={oh.heroId} size={42} />
                    <div className="min-w-0">
                      <div className="text-[10px] font-black text-wood-900 truncate">
                        {tpl.name}
                      </div>
                      <StarDisplay stars={oh.stars} compact />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 5. HUYẾT TẾ (2 TAB DỌC TRÁI: HUYẾT TẾ 1★–5★ & TƯỚNG HOÀN TRẢ) ====================

export const BloodAltarModal: React.FC<{
  save: GameSaveState;
  onSacrificeByStars: (selectedHeroIds: string[]) => void;
  onRebirthHero: (heroId: string) => void;
  onClose: () => void;
}> = ({ save, onSacrificeByStars, onRebirthHero, onClose }) => {
  const [tab, setTab] = useState<'SACRIFICE' | 'REBIRTH'>('SACRIFICE');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const heroMap = getHeroMap(save.customHeroes);

  // Sacrificable heroes: not in active 6-hero formation and not locked
  const sacrificable = Object.values(save.ownedHeroes).filter(
    (oh) =>
      Boolean(heroMap[oh.heroId]) &&
      !oh.locked &&
      !save.formation.includes(oh.heroId) &&
      oh.stars <= 5
  );

  const rebirthable = Object.values(save.ownedHeroes).filter((oh) => {
    if (!heroMap[oh.heroId]) return false;
    const vi = oh.voidImprint;
    const hasVoid =
      Boolean(vi) &&
      ((vi?.atkNode ?? 0) > 0 ||
        (vi?.defNode ?? 0) > 0 ||
        (vi?.powerNode ?? 0) > 0 ||
        (vi?.windNode ?? 0) > 0 ||
        (vi?.coreVLevel ?? 0) > 0);
    const hasTalent =
      Boolean(oh.talentBook) &&
      (oh.talentBook!.page1Levels.some((v) => v > 0) || oh.talentBook!.page2Level > 0);
    return (
      oh.level > 1 ||
      oh.ascension > 0 ||
      oh.treasureStars > 0 ||
      (oh.soulRefineLevel ?? 0) > 0 ||
      hasVoid ||
      hasTalent
    );
  });

  const handleQuickSelectStar = (star: number) => {
    soundEngine.playClick();
    const matching = sacrificable.filter((oh) => oh.stars === star).map((oh) => oh.heroId);
    const allAlready = matching.length > 0 && matching.every((id) => selectedIds.includes(id));
    if (allAlready) {
      setSelectedIds(selectedIds.filter((id) => !matching.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...matching])));
    }
  };

  const previewSouls = selectedIds.reduce((sum, id) => {
    const tpl = heroMap[id];
    return sum + (tpl ? RARITY_META[tpl.rarity].soulDecompose : 50);
  }, 0);
  const previewStones = selectedIds.length * 45;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe">
      <div className="w-full max-w-[840px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-red-400" />
            Đàn Huyết Tế & Hoàn Trả Hải Tặc • Đá Huyết Tế: {save.resources.pirateSouls.toLocaleString('vi-VN')}
          </span>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex p-2 gap-2 overflow-hidden">
          {/* Left 2 Vertical Tabs (Chuẩn Bản Gốc) */}
          <div className="w-[104px] shrink-0 flex flex-col gap-2">
            <button
              onClick={() => setTab('SACRIFICE')}
              className={`py-4 px-2 rounded-l-xl rounded-r-md text-[11px] font-black border ${
                tab === 'SACRIFICE'
                  ? 'htht-btn-gold border-amber-200'
                  : 'bg-[#4e2b13] text-amber-100 border-[#8a5528]'
              }`}
            >
              🔥 Huyết tế
              <div className="text-[8px] font-semibold mt-0.5 opacity-85">Phân giải 1★–5★</div>
            </button>
            <button
              onClick={() => setTab('REBIRTH')}
              className={`py-4 px-2 rounded-l-xl rounded-r-md text-[11px] font-black border ${
                tab === 'REBIRTH'
                  ? 'htht-btn-gold border-amber-200'
                  : 'bg-[#4e2b13] text-amber-100 border-[#8a5528]'
              }`}
            >
              ♻ Hoàn trả
              <div className="text-[8px] font-semibold mt-0.5 opacity-85">Tái sinh Lv.1</div>
            </button>
          </div>

          {/* Right Parchment Panel */}
          <div className="flex-1 min-w-0 htht-parchment rounded-xl p-2.5 flex flex-col overflow-hidden">
            {tab === 'SACRIFICE' ? (
              <>
                {/* Quick Select by Star 1★ / 2★ / 3★ / 4★ / 5★ */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-700/25 shrink-0 flex-wrap">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-black text-wood-800 mr-1">Chọn nhanh:</span>
                    {[1, 2, 3, 4, 5].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleQuickSelectStar(st)}
                        className="px-2 py-1 rounded-lg htht-parchment-card hover:bg-amber-200 text-[10px] font-black text-wood-900"
                      >
                        {st}★
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-red-800">
                      Nhận: +{previewSouls} Huyết Tế, +{previewStones} Đá ĐP
                    </span>
                    <button
                      disabled={selectedIds.length === 0}
                      onClick={() => {
                        onSacrificeByStars(selectedIds);
                        setSelectedIds([]);
                      }}
                      className="px-3 py-1 rounded-lg htht-btn-orange disabled:opacity-40 text-[10px]"
                    >
                      Huyết Tế ({selectedIds.length})
                    </button>
                  </div>
                </div>

                <div className="flex-1 pirate-scroll pt-2 grid grid-cols-4 gap-2">
                  {sacrificable.length === 0 ? (
                    <div className="col-span-4 text-center py-10 text-xs font-bold text-wood-700">
                      Không có tướng 1★–5★ rảnh rỗi (ngoài đội hình & không khóa). Hãy Chiêu mộ Thường để gọi thêm lính 1★–4★!
                    </div>
                  ) : (
                    sacrificable.map((oh) => {
                      const tpl = heroMap[oh.heroId];
                      const checked = selectedIds.includes(oh.heroId);
                      return (
                        <button
                          key={oh.heroId}
                          onClick={() =>
                            setSelectedIds((prev) =>
                              prev.includes(oh.heroId)
                                ? prev.filter((x) => x !== oh.heroId)
                                : [...prev, oh.heroId]
                            )
                          }
                          className={`rounded-xl p-2 flex items-center gap-2 text-left transition ${
                            checked
                              ? 'bg-red-100 border-2 border-red-600 shadow'
                              : 'htht-parchment-card'
                          }`}
                        >
                          <PirateAvatar heroId={oh.heroId} size={42} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-black text-wood-900 truncate">
                              {tpl.name}
                            </div>
                            <StarDisplay stars={oh.stars} compact />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 pirate-scroll grid grid-cols-3 gap-2">
                {rebirthable.length === 0 ? (
                  <div className="col-span-3 text-center py-10 text-xs font-bold text-wood-700">
                    Chưa có tướng nào đã nâng cấp (Lv &gt; 1 hoặc đã nâng Ấn Ký/Thiên Phú).
                  </div>
                ) : (
                  rebirthable.map((oh) => {
                    const tpl = heroMap[oh.heroId];
                    const refund = recalculateHeroRefund(oh);
                    return (
                      <div
                        key={oh.heroId}
                        className="rounded-xl htht-parchment-card p-2 flex flex-col justify-between gap-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <PirateAvatar heroId={oh.heroId} size={44} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-black text-wood-900 truncate">
                              {tpl.name}
                            </div>
                            <div className="text-[9px] font-bold text-amber-800">
                              Lv.{oh.level} • +{oh.ascension}
                              {(oh.voidImprint?.coreVLevel ?? 0) > 0
                                ? ` • V${oh.voidImprint?.coreVLevel}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-[8.5px] font-bold text-emerald-900 bg-emerald-50/90 border border-emerald-400/50 rounded-lg px-1.5 py-1 leading-tight">
                          Hoàn: +{(refund.beli / 1000).toFixed(0)}K Beli • +{(refund.heroExp / 1000).toFixed(0)}K EXP
                          {refund.breakStones > 0 ? ` • +${refund.breakStones} ĐP` : ''}
                          {refund.soulRefineStones > 0 ? ` • +${refund.soulRefineStones} LH` : ''}
                          {refund.tenStarPuppets > 0 ? ` • +${refund.tenStarPuppets} LC 10★` : ''}
                        </div>
                        <button
                          onClick={() => onRebirthHero(oh.heroId)}
                          className="w-full py-1 rounded-lg htht-btn-green text-[10px] flex items-center justify-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> Hoàn Trả 100%
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 6. CỤM SỰ KIỆN SẢNH CHÍNH & HÒM THƯ & NHIỆM VỤ & CHIẾN HẠM ====================

export type LobbyEventModalType =
  | 'SERVER_7D'
  | 'LOGIN_7D'
  | 'MONTHLY'
  | 'CAKE_WISH'
  | 'EVENTS_HUB';

export const LobbyEventsModal: React.FC<{
  mode: LobbyEventModalType;
  save: GameSaveState;
  onClaimServer7Day: (day: number) => void;
  onClaimLogin7Day: (day: number) => void;
  onClaimMonthlyDay: (day: number) => void;
  onSelectAndClaimCakeWish: (
    choice: GameSaveState['lobbyEvents']['cakeWishSelectedReward']
  ) => void;
  onConvertHighPuppetTo6Star: (fromStar: 9 | 10) => void;
  onRedeemGiftcode: (code: string) => void;
  onNavigateGacha: () => void;
  onChallengeEventBoss: () => void;
  onClose: () => void;
}> = ({
  mode,
  save,
  onClaimServer7Day,
  onClaimLogin7Day,
  onClaimMonthlyDay,
  onSelectAndClaimCakeWish,
  onConvertHighPuppetTo6Star,
  onRedeemGiftcode,
  onNavigateGacha,
  onChallengeEventBoss,
  onClose,
}) => {
  const [hubTab, setHubTab] = useState<'WEEKLY' | 'MONTHLY' | 'DEALS'>('WEEKLY');
  const [gcInput, setGcInput] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe">
      <div className="w-full max-w-[820px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
            {mode === 'SERVER_7D' && '🎉 7 Ngày Mở Server • Nhận Thưởng & Ưu Đãi Rương L1/L2'}
            {mode === 'LOGIN_7D' && '📅 Đăng Nhập 7 Ngày Liên Tiếp'}
            {mode === 'MONTHLY' && '🗓 Điểm Danh Tháng Hải Tặc (30 Ngày)'}
            {mode === 'CAKE_WISH' && '🎂 Điều Ước Bánh Kem Đám Cưới Big Mom'}
            {mode === 'EVENTS_HUB' && '🎊 Trung Tâm Sự Kiện • Đổi Lính Chì & Nhập Giftcode'}
          </span>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 htht-parchment p-2.5 pirate-scroll">
          {mode === 'SERVER_7D' && (
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const claimed = save.lobbyEvents.claimedServer7Days.includes(d);
                return (
                  <div
                    key={d}
                    className="rounded-xl htht-parchment-card p-2.5 flex flex-col justify-between gap-1.5 text-center"
                  >
                    <div className="text-xs font-black text-amber-900">Ngày Thứ {d}</div>
                    <div className="text-[10px] font-bold text-emerald-800">
                      {d === 7
                        ? '🎁 Rương L2 + Lính Chì 10★'
                        : d === 3
                          ? '🧰 Rương L1 + 10 Bia'
                          : `+${d * 500} KC & +${d * 3} Bia`}
                    </div>
                    <button
                      disabled={claimed}
                      onClick={() => onClaimServer7Day(d)}
                      className="py-1 rounded-lg htht-btn-green disabled:opacity-45 text-[10px]"
                    >
                      {claimed ? 'Đã Nhận' : 'Nhận Ngay'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'LOGIN_7D' && (
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const claimed = save.lobbyEvents.claimedLogin7Days.includes(d);
                return (
                  <div
                    key={d}
                    className="rounded-xl htht-parchment-card p-2.5 flex flex-col justify-between gap-1.5 text-center"
                  >
                    <div className="text-xs font-black text-wood-900">Đăng Nhập Ngày {d}</div>
                    <div className="text-[10px] font-bold text-amber-800">
                      {d === 7 ? '💂 Lính Chì 9★ + 5 Dép' : `+${d * 300} KC & +5 Xu VQ`}
                    </div>
                    <button
                      disabled={claimed}
                      onClick={() => onClaimLogin7Day(d)}
                      className="py-1 rounded-lg htht-btn-gold disabled:opacity-45 text-[10px]"
                    >
                      {claimed ? 'Đã Ký' : 'Điểm Danh'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'MONTHLY' && (
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 30 }).map((_, idx) => {
                const day = idx + 1;
                const claimed = save.lobbyEvents.claimedMonthlyDays.includes(day);
                return (
                  <button
                    key={day}
                    disabled={claimed}
                    onClick={() => onClaimMonthlyDay(day)}
                    className={`rounded-lg p-1.5 text-center border transition ${
                      claimed
                        ? 'bg-emerald-200/70 border-emerald-600 opacity-70'
                        : 'htht-parchment-card hover:border-amber-600'
                    }`}
                  >
                    <div className="text-[9px] font-black text-wood-800">Ngày {day}</div>
                    <div className="text-[9px] font-bold text-amber-800">
                      {day % 7 === 0 ? '💂 LC 6★' : '💎 +250'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'CAKE_WISH' && (
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-4 rounded-xl htht-parchment-card p-3 text-center space-y-1.5">
                <Cake className="w-12 h-12 mx-auto text-pink-600" />
                <div className="text-xs font-black text-wood-900">Bánh Kem Tiệc Trà</div>
                <p className="text-[10px] text-wood-700">
                  Mỗi ngày chọn 1 điều ước ngọt ngào để nhận ngay quà hiếm miễn phí!
                </p>
              </div>
              <div className="col-span-8 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'PUPPET_6', label: '💂 2 Phôi Lính Chì 6★ Vạn Năng' },
                    { id: 'L3_CHEST', label: '👑 1 Rương L3 Tự Chọn Tướng SP/UR' },
                    { id: 'SOUL_STONES', label: '🔥 120 Đá Luyện Hồn Ấn Ký' },
                    { id: 'BEER_10', label: '🍺 15 Thùng Bia + 10 Dép Luffy' },
                    { id: 'DIAMONDS_2000', label: '💎 2.500 Kim Cương Tươi' },
                  ] as const
                ).map((w) => {
                  const wishedToday = save.lobbyEvents.cakeWishClaimedDate === today;
                  return (
                    <button
                      key={w.id}
                      disabled={wishedToday}
                      onClick={() => onSelectAndClaimCakeWish(w.id)}
                      className="p-2.5 rounded-xl htht-parchment-card hover:bg-amber-100 disabled:opacity-50 text-left space-y-1"
                    >
                      <div className="text-[11px] font-black text-wood-900">{w.label}</div>
                      <div className="text-[9px] font-bold text-emerald-700">
                        {wishedToday ? 'Đã ước hôm nay' : 'Bấm để Ước & Nhận Ngay!'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'EVENTS_HUB' && (
            <div className="space-y-2.5">
              {/* 3 Event Tabs: Sự kiện tuần / Sự kiện tháng / Ưu đãi */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'WEEKLY', label: 'Sự kiện tuần (Giftcode & Chiêu Mộ)' },
                    { id: 'MONTHLY', label: 'Sự kiện tháng (Đổi Lính Chì 9★/10★)' },
                    { id: 'DEALS', label: 'Ưu đãi & Boss Sự Kiện' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setHubTab(t.id)}
                    className={`py-1.5 px-2 rounded-xl text-[10px] font-black ${
                      hubTab === t.id ? 'htht-btn-gold' : 'htht-parchment-card'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {hubTab === 'WEEKLY' && (
                <div className="grid grid-cols-12 gap-2.5">
                  {/* Nhập Giftcode */}
                  <div className="col-span-7 rounded-xl htht-parchment-card p-2.5 space-y-2">
                    <div className="text-xs font-black text-wood-900 flex items-center gap-1">
                      <Gift className="w-4 h-4 text-red-600" /> Nhập Mã Giftcode Toàn Server
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        id="input-giftcode"
                        value={gcInput}
                        onChange={(e) => setGcInput(e.target.value)}
                        placeholder="Nhập mã (VD: LINHCHI2026, BAKHITUDO...)"
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-amber-600 text-xs font-black text-wood-900 uppercase"
                      />
                      <button
                        id="btn-redeem-giftcode"
                        onClick={() => {
                          if (gcInput.trim()) {
                            onRedeemGiftcode(gcInput);
                            setGcInput('');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg htht-btn-green text-xs"
                      >
                        Đổi Quà
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {[...BUILTIN_GIFTCODES, ...save.customGiftcodes].map((g) => {
                        const used = save.claimedGiftcodes.includes(g.code.toUpperCase());
                        return (
                          <button
                            key={g.code}
                            disabled={used}
                            onClick={() => onRedeemGiftcode(g.code)}
                            className={`px-2 py-0.5 rounded text-[9px] font-black border ${
                              used
                                ? 'bg-slate-200 text-slate-500 border-slate-300 line-through'
                                : 'bg-amber-200 text-amber-950 border-amber-600 hover:bg-amber-300'
                            }`}
                          >
                            {g.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Links to Chiêu Mộ Đặc Biệt & Đại Hải Tặc */}
                  <div className="col-span-5 space-y-2">
                    <div className="rounded-xl htht-parchment-card p-2.5 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-black text-wood-900">
                          Chiêu Mộ Đặc Biệt & Đại Hải Tặc
                        </div>
                        <div className="text-[9px] text-wood-700">
                          Dép Luffy: {save.resources.luffySandals} • Bia: {save.resources.beerMugs}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onClose();
                          onNavigateGacha();
                        }}
                        className="px-2.5 py-1.5 rounded-lg htht-btn-orange text-[10px]"
                      >
                        Tới Ngay
                      </button>
                    </div>

                    <div className="rounded-xl htht-parchment-card p-2.5 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-black text-wood-900">
                          Sự Kiện Xu Vòng Quay
                        </div>
                        <div className="text-[9px] text-wood-700">
                          Đang có: {save.resources.wheelCoins} Xu Vòng Quay
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded bg-emerald-600/15 text-emerald-800 text-[9px] font-black">
                        Đang Mở
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {hubTab === 'MONTHLY' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl htht-parchment-card p-3 flex items-center justify-between gap-2">
                    <ToySoldierPuppetCard
                      faction="ALL"
                      stars={9}
                      count={save.puppets[getPuppetKey('ALL', 9)] ?? 0}
                      size={64}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-wood-900">
                        Tách Lính Chì 9★ ➔ 3 Lính Chì 6★
                      </div>
                      <div className="text-[10px] text-wood-700">
                        Đổi phôi 9★ dư sang 3 phôi Lính Chì 6★ Vạn Năng để nâng sao linh hoạt.
                      </div>
                    </div>
                    <button
                      onClick={() => onConvertHighPuppetTo6Star(9)}
                      className="px-2.5 py-2 rounded-lg htht-btn-green text-[10px] shrink-0"
                    >
                      Đổi Ngay
                    </button>
                  </div>

                  <div className="rounded-xl htht-parchment-card p-3 flex items-center justify-between gap-2">
                    <ToySoldierPuppetCard
                      faction="ALL"
                      stars={10}
                      count={save.puppets[getPuppetKey('ALL', 10)] ?? 0}
                      size={64}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-wood-900">
                        Tách Lính Chì 10★ ➔ 5 Lính Chì 6★
                      </div>
                      <div className="text-[10px] text-wood-700">
                        Đổi 1 phôi Lính Chì 10★ nhận ngay 5 phôi Lính Chì 6★ Vạn Năng!
                      </div>
                    </div>
                    <button
                      onClick={() => onConvertHighPuppetTo6Star(10)}
                      className="px-2.5 py-2 rounded-lg htht-btn-orange text-[10px] shrink-0"
                    >
                      Đổi Ngay
                    </button>
                  </div>
                </div>
              )}

              {hubTab === 'DEALS' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl htht-parchment-card p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-red-800">
                        🐉 Boss Sự Kiện: Liên Minh Tứ Hoàng
                      </div>
                      <div className="text-[10px] text-wood-700">
                        Khiêu chiến nhận Kim Cương, Xu Đại Hải Tặc & Đá Luyện Hồn!
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onClose();
                        onChallengeEventBoss();
                      }}
                      className="px-3 py-2 rounded-xl htht-btn-orange text-[10px]"
                    >
                      Khiêu Chiến
                    </button>
                  </div>

                  <div className="rounded-xl htht-parchment-card p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-wood-900">
                        Shop Quy Đổi Đại Hải Tặc
                      </div>
                      <div className="text-[10px] text-wood-700">
                        Xu Đại Hải Tặc hiện có: {save.resources.greatPirateCoins}
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded bg-amber-300 text-wood-900 text-[9px] font-black">
                      Xem ở Cửa Hàng
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 7. HÒM THƯ (NHẬN NHANH & XÓA ĐÃ ĐỌC) ====================

export const MailboxModal: React.FC<{
  save: GameSaveState;
  onClaimAllMails: () => void;
  onDeleteReadMails: () => void;
  onClaimSingleMail: (mailId: string) => void;
  onClose: () => void;
}> = ({ save, onClaimAllMails, onDeleteReadMails, onClaimSingleMail, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 px-safe">
      <div className="w-full max-w-[740px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-amber-300" /> Hòm Thư Hải Tặc ({save.mails.length})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onClaimAllMails}
              className="px-2.5 py-1 rounded-lg htht-btn-green text-[10px]"
            >
              Nhận Nhanh Tất Cả
            </button>
            <button
              onClick={onDeleteReadMails}
              className="px-2.5 py-1 rounded-lg htht-btn-gold text-[10px] flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Xóa Đã Đọc
            </button>
            <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 htht-parchment p-2.5 pirate-scroll space-y-2">
          {save.mails.length === 0 ? (
            <div className="text-center py-12 text-xs font-bold text-wood-700">
              Hòm thư hiện đang trống.
            </div>
          ) : (
            save.mails.map((m) => (
              <div
                key={m.id}
                className="rounded-xl htht-parchment-card p-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-wood-900 flex items-center gap-1.5">
                    {!m.claimed && (
                      <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[8px]">
                        MỚI
                      </span>
                    )}
                    <span className="truncate">{m.title}</span>
                  </div>
                  <div className="text-[10px] text-wood-700 mt-0.5">{m.body}</div>
                </div>
                <button
                  disabled={m.claimed}
                  onClick={() => onClaimSingleMail(m.id)}
                  className="px-3 py-1.5 rounded-lg htht-btn-green disabled:opacity-45 text-[10px] shrink-0"
                >
                  {m.claimed ? 'Đã Nhận' : 'Nhận Quà'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 8. NHIỆM VỤ & THÀNH TỰU & CHIẾN HẠM ====================

export const QuestsAndAchievementsModal: React.FC<{
  initialTab: 'QUESTS' | 'ACHIEVEMENTS';
  save: GameSaveState;
  onClaimQuest: (questId: string, diamonds: number, beers: number) => void;
  onClose: () => void;
}> = ({ initialTab, save, onClaimQuest, onClose }) => {
  const [tab, setTab] = useState<'QUESTS' | 'ACHIEVEMENTS'>(initialTab);
  const items =
    tab === 'QUESTS'
      ? [
          { id: 'q_daily_1', title: 'Nhận thưởng Rương AFK hoặc Vượt ải 1 lần', done: true, kc: 300, beer: 2 },
          { id: 'q_daily_2', title: 'Chiêu mộ Hải Tặc 1 lần tại Quán Rượu', done: save.gacha.totalPulls >= 1, kc: 400, beer: 3 },
          { id: 'q_daily_3', title: 'Sở hữu từ 6 tướng trong danh sách', done: Object.keys(save.ownedHeroes).length >= 6, kc: 500, beer: 3 },
          { id: 'q_main_1', title: 'Chính Tuyến: Vượt qua Ải 1-1 Biển Đông', done: save.campaign.maxClearedGlobalStage >= 1, kc: 800, beer: 5 },
        ]
      : [
          { id: 'ach_1', title: 'Thành Tựu: Tập hợp 10 Hải Tặc khác nhau', done: Object.keys(save.ownedHeroes).length >= 10, kc: 1000, beer: 5 },
          { id: 'ach_2', title: 'Thành Tựu: Chiêu mộ tổng cộng 10 lần', done: save.gacha.totalPulls >= 10, kc: 1200, beer: 5 },
          { id: 'ach_3', title: 'Thành Tựu: Leo Nhà Ngục Impel Down Tầng 2+', done: save.impelDown.floor >= 2, kc: 1000, beer: 4 },
          { id: 'ach_4', title: 'Thành Tựu: Chiến thắng 1 trận Đấu Trường / PvP', done: save.arena.points > 1000 || save.balancedPvp.wins > 0, kc: 1500, beer: 6 },
        ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 px-safe">
      <div className="w-full max-w-[740px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('QUESTS')}
              className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                tab === 'QUESTS' ? 'htht-btn-gold' : 'bg-[#3d200d] text-amber-200'
              }`}
            >
              📜 Nhiệm Vụ Ngày & Chính Tuyến
            </button>
            <button
              onClick={() => setTab('ACHIEVEMENTS')}
              className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                tab === 'ACHIEVEMENTS' ? 'htht-btn-gold' : 'bg-[#3d200d] text-amber-200'
              }`}
            >
              🏆 Thành Tựu Đại Hải Trình
            </button>
          </div>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 htht-parchment p-2.5 pirate-scroll grid grid-cols-2 gap-2">
          {items.map((it) => {
            const claimed = save.claimedQuests.includes(it.id);
            return (
              <div
                key={it.id}
                className="rounded-xl htht-parchment-card p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-wood-900">{it.title}</div>
                  <div className="text-[10px] font-bold text-emerald-800 mt-0.5">
                    Thưởng: +{it.kc} KC, +{it.beer} Thùng Bia
                  </div>
                </div>
                <button
                  disabled={!it.done || claimed}
                  onClick={() => onClaimQuest(it.id, it.kc, it.beer)}
                  className="px-2.5 py-1.5 rounded-lg htht-btn-green disabled:opacity-40 text-[10px] shrink-0"
                >
                  {claimed ? 'Đã Nhận' : it.done ? 'Nhận' : 'Chưa Đạt'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const WarshipsAndPetsModal: React.FC<{
  save: GameSaveState;
  onUnlockOrUpgradeShip: (shipId: WarshipId) => void;
  onSelectActiveShip: (shipId: WarshipId) => void;
  onUnlockOrUpgradePet: (petId: PetId) => void;
  onSelectActivePet: (petId: PetId) => void;
  onClose: () => void;
}> = ({
  save,
  onUnlockOrUpgradeShip,
  onSelectActiveShip,
  onUnlockOrUpgradePet,
  onSelectActivePet,
  onClose,
}) => {
  const [sub, setSub] = useState<'SHIPS' | 'PETS'>('SHIPS');
  void Award;
  void Calendar;
  void CheckCircle2;
  void RefreshCw;
  void Star;
  void CLASS_META;
  void FACTION_META;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 px-safe">
      <div className="w-full max-w-[840px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSub('SHIPS')}
              className={`px-3 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
                sub === 'SHIPS' ? 'htht-btn-gold' : 'bg-[#3d200d] text-amber-200'
              }`}
            >
              <Anchor className="w-3.5 h-3.5" /> 5 Chiến Hạm Huyền Thoại (Đá Tàu: {save.resources.shipStones})
            </button>
            <button
              onClick={() => setSub('PETS')}
              className={`px-3 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
                sub === 'PETS' ? 'htht-btn-gold' : 'bg-[#3d200d] text-amber-200'
              }`}
            >
              🐴 Thú Cưng Chiến Đấu (U Linh Mã SP)
            </button>
          </div>
          <button onClick={onClose} className="p-1 rounded bg-red-700 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 htht-parchment p-2.5 pirate-scroll">
          {sub === 'SHIPS' ? (
            <div className="grid grid-cols-3 gap-2">
              {WARSHIP_TEMPLATES.map((ship) => {
                const lv = save.ships.unlockedLevels[ship.id] ?? 0;
                const isAct = save.ships.activeShipId === ship.id;
                const cost =
                  lv === 0
                    ? { beli: ship.unlockBeli, shipStones: ship.unlockShipStones }
                    : getShipUpgradeCost(lv);
                return (
                  <div
                    key={ship.id}
                    className={`rounded-xl p-2.5 flex flex-col justify-between gap-1.5 ${
                      isAct
                        ? 'bg-amber-100 border-2 border-amber-700 shadow'
                        : 'htht-parchment-card'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-wood-900">⛵ {ship.name}</span>
                        <span className="text-[10px] font-black text-amber-800">
                          {lv > 0 ? `Lv.${lv}` : 'Chưa Đóng'}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-red-800 mt-0.5">
                        {ship.skillName}
                      </div>
                      <div className="text-[9px] text-wood-700 leading-tight mt-0.5">
                        {ship.skillDescription}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {lv > 0 && !isAct && (
                        <button
                          onClick={() => onSelectActiveShip(ship.id)}
                          className="flex-1 py-1 rounded-lg htht-btn-green text-[9px]"
                        >
                          Ra Khơi
                        </button>
                      )}
                      {lv < 20 && (
                        <button
                          onClick={() => onUnlockOrUpgradeShip(ship.id)}
                          className="flex-1 py-1 rounded-lg htht-btn-gold text-[9px]"
                        >
                          {lv === 0 ? 'Đóng Tàu' : `Nâng (${cost.shipStones} Đá)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {PET_TEMPLATES.map((pet) => {
                const lv = save.pets.unlockedLevels[pet.id] ?? 0;
                const isAct = save.pets.activePetId === pet.id;
                const cost = getPetUpgradeCost(Math.max(1, lv));
                return (
                  <div
                    key={pet.id}
                    className={`rounded-xl p-2.5 flex flex-col justify-between gap-1.5 ${
                      isAct
                        ? 'bg-amber-100 border-2 border-amber-700 shadow'
                        : 'htht-parchment-card'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <PetAvatarSvg petId={pet.id} size={46} />
                      <div className="min-w-0">
                        <div className="text-xs font-black text-wood-900 truncate">{pet.name}</div>
                        <div className="text-[10px] font-bold text-amber-800">
                          {lv > 0 ? `Lv.${lv}/20` : `Mở: ${pet.unlockDiamonds} KC`}
                        </div>
                      </div>
                    </div>
                    <div className="text-[9px] text-wood-800 space-y-0.5 leading-snug">
                      <div>• {pet.openingDesc}</div>
                      <div>• {pet.pursuitDesc}</div>
                      <div>• {pet.guardianDesc}</div>
                    </div>
                    <div className="flex gap-1.5">
                      {lv > 0 && !isAct && (
                        <button
                          onClick={() => onSelectActivePet(pet.id)}
                          className="flex-1 py-1 rounded-lg htht-btn-green text-[9px]"
                        >
                          Xuất Trận
                        </button>
                      )}
                      {lv < 20 && (
                        <button
                          onClick={() => onUnlockOrUpgradePet(pet.id)}
                          className="flex-1 py-1 rounded-lg htht-btn-orange text-[9px]"
                        >
                          {lv === 0 ? 'Thu Phục' : `Nâng (${cost.soulRefineStones} LH)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
