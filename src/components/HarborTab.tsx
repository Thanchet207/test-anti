import React, { useState } from 'react';
import {
  Anchor,
  Award,
  Backpack,
  Bell,
  Cake,
  Calendar,
  CalendarDays,
  Compass,
  Flame,
  Gift,
  Globe,
  Hammer,
  Mail,
  Map,
  MessageSquare,
  Plus,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getHeroMap } from '../data/heroes';
import type {
  GameSaveState,
  NamedTreasureId,
  NavTab,
  PetId,
  Rarity,
  WarshipId,
} from '../types/game';
import {
  BagFourTabModal,
  BlacksmithForgeModal,
  BloodAltarModal,
  HeroFusionCircleModal,
  LobbyEventsModal,
  MailboxModal,
  NamiShopModal,
  QuestsAndAchievementsModal,
  WarshipsAndPetsModal,
  type LobbyEventModalType,
} from './LobbyModals';
import { FactionIcon, PirateAvatar, PirateSprite2D } from './PirateAvatar';

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('vi-VN');
}

export interface HarborTabProps {
  save: GameSaveState;
  hasAdminAccess: boolean;
  onNavigateTab: (tab: NavTab, gachaMode?: 'NORMAL_TAVERN' | 'SPECIAL_FACTION') => void;
  onInspectHero: (heroId: string) => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onOpenFormation: () => void;
  onBuyShopOffer: Parameters<typeof NamiShopModal>[0]['onBuyShopOffer'];
  onOpenSelectChest: (tier: 'L1' | 'L2' | 'L3', heroId: string) => void;
  onCombineHeroShards: (heroId: string, reqShards: number) => void;
  onCraftTreasure: (treasureId: NamedTreasureId) => void;
  onFuseThreeGears: (fromRarity: Rarity, toRarity: Rarity, allAtOnce: boolean) => void;
  onFuseHeroStar: (heroId: string) => void;
  onSacrificeByStars: (heroIds: string[]) => void;
  onRebirthHero: (heroId: string) => void;
  onClaimServer7Day: (day: number) => void;
  onClaimLogin7Day: (day: number) => void;
  onClaimMonthlyDay: (day: number) => void;
  onSelectAndClaimCakeWish: (
    choice: GameSaveState['lobbyEvents']['cakeWishSelectedReward']
  ) => void;
  onConvertHighPuppetTo6Star: (fromStar: 9 | 10) => void;
  onRedeemGiftcode: (code: string) => void;
  onChallengeEventBoss: () => void;
  onClaimAllMails: () => void;
  onDeleteReadMails: () => void;
  onClaimSingleMail: (mailId: string) => void;
  onClaimQuest: (questId: string, diamonds: number, beers: number) => void;
  onUnlockOrUpgradeShip: (shipId: WarshipId) => void;
  onSelectActiveShip: (shipId: WarshipId) => void;
  onUnlockOrUpgradePet: (petId: PetId) => void;
  onSelectActivePet: (petId: PetId) => void;
  onSendChatMessage: (text: string) => void;
  onQuickAddCurrency: (kind: 'BELI' | 'DIAMONDS') => void;
}

/**
 * Sảnh Chính Chuẩn 100% Bản Gốc Huyền Thoại Hải Tặc (16:9 Toàn Màn Hình):
 * - Bầu trời xanh mây trôi, sóng biển xanh biếc, bãi cát vàng chiếm nửa dưới
 * - Tàu Thousand Sunny neo đậu bên trái, mỏm đá cắm Cờ Hải Tặc đen bên phải
 * - Đội hình 6 tướng đang chọn đứng trực tiếp trên bãi cát bằng Phôi Chibi 3D
 */
export const HarborTab: React.FC<HarborTabProps> = ({
  save,
  hasAdminAccess,
  onNavigateTab,
  onInspectHero,
  onOpenSettings,
  onOpenAdmin,
  onOpenFormation,
  onBuyShopOffer,
  onOpenSelectChest,
  onCombineHeroShards,
  onCraftTreasure,
  onFuseThreeGears,
  onFuseHeroStar,
  onSacrificeByStars,
  onRebirthHero,
  onClaimServer7Day,
  onClaimLogin7Day,
  onClaimMonthlyDay,
  onSelectAndClaimCakeWish,
  onConvertHighPuppetTo6Star,
  onRedeemGiftcode,
  onChallengeEventBoss,
  onClaimAllMails,
  onDeleteReadMails,
  onClaimSingleMail,
  onClaimQuest,
  onUnlockOrUpgradeShip,
  onSelectActiveShip,
  onUnlockOrUpgradePet,
  onSelectActivePet,
  onSendChatMessage,
  onQuickAddCurrency,
}) => {
  const [activeModal, setActiveModal] = useState<
    | null
    | 'SHOP'
    | 'BAG'
    | 'FORGE'
    | 'FUSION'
    | 'ALTAR'
    | 'SHIPS'
    | 'MAIL'
    | 'QUESTS'
    | 'ACHIEVEMENTS'
    | 'CHAT'
    | 'COMMUNITY'
    | 'NOTICE'
    | 'VIP'
  >(null);
  const [eventModal, setEventModal] = useState<LobbyEventModalType | null>(null);
  const [showRecruitPopup, setShowRecruitPopup] = useState(false);
  const [chatDraft, setChatDraft] = useState('');

  const heroMap = getHeroMap(save.customHeroes);
  const unreadMailCount = save.mails.filter((m) => !m.claimed).length;

  // 6 Standing Beach Positions (Staggered 2-Row Beach Formation in Center Sand)
  const beachSlots: { slotIdx: number; leftPct: number; bottomPx: number; scale: number }[] = [
    { slotIdx: 2, leftPct: 27, bottomPx: 92, scale: 0.9 },
    { slotIdx: 3, leftPct: 40, bottomPx: 98, scale: 0.92 },
    { slotIdx: 4, leftPct: 54, bottomPx: 96, scale: 0.92 },
    { slotIdx: 5, leftPct: 68, bottomPx: 90, scale: 0.9 },
    { slotIdx: 0, leftPct: 35, bottomPx: 62, scale: 1.02 },
    { slotIdx: 1, leftPct: 59, bottomPx: 62, scale: 1.02 },
  ];

  const milestoneCompleted = Math.min(30, save.campaign.maxClearedGlobalStage % 30 || (save.campaign.maxClearedGlobalStage > 0 ? 30 : 0));

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* ==================== LAYER 0: ANIMATED 16:9 BEACH, OCEAN, THOUSAND SUNNY & PIRATE CLIFF ==================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Sunny Blue Sky Gradient */}
        <div
          className="absolute inset-x-0 top-0 h-[50%]"
          style={{
            background: 'linear-gradient(180deg, #2596ff 0%, #63c5ff 62%, #b5ecff 100%)',
          }}
        />

        {/* Drifting Fluffy Clouds */}
        <svg
          viewBox="0 0 844 140"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-3 w-full h-[34%] animate-cloud-drift opacity-90"
        >
          <g fill="#ffffff">
            <ellipse cx="150" cy="48" rx="46" ry="15" />
            <ellipse cx="172" cy="42" rx="30" ry="16" />
            <ellipse cx="430" cy="36" rx="54" ry="16" />
            <ellipse cx="458" cy="30" rx="32" ry="15" />
            <ellipse cx="690" cy="52" rx="48" ry="15" />
            <ellipse cx="715" cy="44" rx="28" ry="14" />
          </g>
        </svg>

        {/* Sparkling Turquoise Ocean & Rolling Whitecap Waves */}
        <div
          className="absolute inset-x-0 top-[44%] h-[18%]"
          style={{
            background: 'linear-gradient(180deg, #0284c7 0%, #06b6d4 58%, #67e8f9 100%)',
          }}
        />
        <svg
          viewBox="0 0 900 44"
          preserveAspectRatio="none"
          className="absolute left-[-20px] right-[-20px] top-[55.5%] w-[calc(100%+40px)] h-[28px] animate-wave"
        >
          <path
            d="M0 18 Q45 4 90 18 T180 18 T270 18 T360 18 T450 18 T540 18 T630 18 T720 18 T810 18 T900 18 L900 44 L0 44 Z"
            fill="#fef3c7"
            opacity="0.88"
          />
          <path
            d="M0 24 Q45 12 90 24 T180 24 T270 24 T360 24 T450 24 T540 24 T630 24 T720 24 T810 24 T900 24"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
          />
        </svg>

        {/* Warm Golden Sandy Beach Occupying Lower Half */}
        <div
          className="absolute inset-x-0 bottom-0 h-[42%]"
          style={{
            background:
              'linear-gradient(180deg, #fde68a 0%, #f7cb66 36%, #e7ae45 82%, #cf8f2a 100%)',
          }}
        />

        {/* LEFT LANDMARK: DOCKED THOUSAND SUNNY SHIP */}
        <svg
          viewBox="0 0 210 230"
          className="absolute left-[1%] bottom-[21%] w-[195px] h-[205px] animate-ship-bob drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]"
        >
          {/* Main Mast & Straw Hat Sail */}
          <rect x="98" y="20" width="6" height="122" fill="#78350f" />
          <path
            d="M42 42 Q102 32 162 42 Q170 82 156 116 Q102 106 46 116 Q34 82 42 42 Z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="2"
          />
          {/* Straw Hat Jolly Roger on Sail */}
          <circle cx="102" cy="79" r="14" fill="#0f172a" />
          <ellipse cx="102" cy="72" rx="18" ry="4.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1" />
          <rect x="90" y="69.5" width="24" height="2.6" fill="#dc2626" />
          {/* Red Crow's Nest & Pirate Flag */}
          <rect x="90" y="18" width="24" height="12" rx="3" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.5" />
          <polygon points="104,6 132,12 104,18" fill="#0f172a" />

          {/* Thousand Sunny Red/White/Gold Hull */}
          <path
            d="M28 136 L174 136 L156 184 Q102 196 46 184 Z"
            fill="#b91c1c"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          <rect x="38" y="146" width="126" height="11" rx="4" fill="#fef3c7" />
          <circle cx="72" cy="166" r="9" fill="#fde047" stroke="#92400e" strokeWidth="2" />
          <text x="72" y="169.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#78350f">
            1
          </text>

          {/* Iconic Smiling Sun-Lion Figurehead */}
          <g transform="translate(154, 134)">
            {/* Lion Sun Mane Petals */}
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-17"
                rx="5.5"
                ry="9"
                fill={deg % 72 === 0 ? '#ea580c' : '#facc15'}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="15" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
            <circle cx="-5" cy="-3" r="2.2" fill="#0f172a" />
            <circle cx="5" cy="-3" r="2.2" fill="#0f172a" />
            <ellipse cx="0" cy="2" rx="3.2" ry="2.2" fill="#78350f" />
            <path d="M-5 6 Q0 10 5 6" stroke="#78350f" strokeWidth="1.6" fill="none" />
          </g>
        </svg>

        {/* RIGHT LANDMARK: COASTAL ROCK CLIFF WITH BLACK PIRATE FLAG */}
        <svg
          viewBox="0 0 180 210"
          className="absolute right-[0.5%] bottom-[20%] w-[162px] h-[185px] drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
        >
          {/* Coastal Cliff Rocks */}
          <path
            d="M22 195 L46 112 L88 94 L132 108 L168 195 Z"
            fill="#854d0e"
            stroke="#451a03"
            strokeWidth="2"
          />
          <path d="M48 195 L74 126 L118 118 L148 195 Z" fill="#a16207" />
          {/* Flagpole & Waving Black Pirate Jolly Roger Flag */}
          <rect x="86" y="18" width="4.5" height="84" rx="2" fill="#451a03" />
          <path
            d="M90 22 Q118 14 142 26 Q160 34 172 24 L170 62 Q146 70 122 60 Q104 52 90 60 Z"
            fill="#0f172a"
            stroke="#fbbf24"
            strokeWidth="1.2"
          />
          {/* Skull & Crossbones on Flag */}
          <line x1="114" y1="32" x2="146" y2="52" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="146" y1="32" x2="114" y2="52" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="130" cy="41" r="7.5" fill="#f8fafc" />
          <circle cx="127.5" cy="40" r="1.6" fill="#0f172a" />
          <circle cx="132.5" cy="40" r="1.6" fill="#0f172a" />
        </svg>
      </div>

      {/* ==================== LAYER 1: CENTER BEACH 6 STANDING 3D CHIBI HEROES ==================== */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {beachSlots.map((bs) => {
          const heroId = save.formation[bs.slotIdx];
          if (!heroId) return null;
          const owned = save.ownedHeroes[heroId];
          const tpl = heroMap[heroId];
          if (!owned || !tpl) return null;

          return (
            <button
              key={bs.slotIdx}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onInspectHero(heroId);
              }}
              style={{
                left: `${bs.leftPct}%`,
                bottom: `${bs.bottomPx}px`,
                transform: `translateX(-50%) scale(${bs.scale})`,
              }}
              className="pointer-events-auto absolute flex flex-col items-center group active:scale-95 transition"
            >
              {/* Overhead: Icon Hệ + Lv.xxx */}
              <div className="mb-0.5 px-1.5 py-[1px] rounded-full bg-black/65 border border-amber-300/70 flex items-center gap-1 shadow">
                <FactionIcon faction={tpl.faction} size={12} />
                <span className="text-[9px] font-black text-amber-200 leading-none">
                  Lv.{owned.level}
                </span>
              </div>

              {/* 3D Chibi Mannequin Standing Directly on Sand with Breathing Animation */}
              <div className="animate-breathe">
                <PirateSprite2D
                  heroId={heroId}
                  skinId={owned.equippedSkinId}
                  width={56}
                  height={74}
                />
              </div>

              {/* Under Feet: Crisp Outlined Hero Name */}
              <div className="-mt-1 px-1.5 text-[10px] font-black htht-stroke-text whitespace-nowrap max-w-[108px] truncate">
                {tpl.name.split(' (')[0]}
              </div>
            </button>
          );
        })}
      </div>

      {/* ==================== LAYER 2: TOP BAR (THANH TRÊN CÙNG CHUẨN BẢN GỐC) ==================== */}
      <header className="relative z-20 pt-safe px-safe flex items-start justify-between gap-2 pointer-events-none">
        {/* Top-Left: Circular Avatar + Level Ring + Captain Name + VIP + Beli (+) + Diamonds (+) */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onOpenFormation}
            title="Chạm để xếp đội hình 6 tướng"
            className="relative flex items-center gap-1.5 pr-2.5 py-0.5 pl-0.5 rounded-full htht-wood-frame active:scale-95 transition"
          >
            <div className="relative w-10 h-10 rounded-full border-2 border-amber-300 bg-ocean-900 overflow-hidden shrink-0">
              <PirateAvatar heroId={save.formation[0] || 'luffy_snakeman'} size={38} showFrame={false} />
              <span className="absolute bottom-0 inset-x-0 bg-amber-500 text-slate-950 text-[8px] font-black text-center leading-tight">
                Lv.{save.captainLevel}
              </span>
            </div>
            <div className="text-left">
              <div className="text-[10px] font-black text-amber-100 truncate max-w-[104px] leading-tight">
                {save.captainName}
              </div>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveModal('VIP');
                }}
                className="inline-block px-1.5 py-[0.5px] rounded bg-gradient-to-r from-amber-400 to-yellow-200 text-red-950 text-[8px] font-black shadow"
              >
                VIP {save.vipLevel}
              </span>
            </div>
          </button>

          {/* Vàng Beli Bar (+) */}
          <div className="px-2 py-0.5 rounded-full bg-black/65 border-2 border-[#d9a441] flex items-center gap-1.5 shadow">
            <span className="w-4 h-4 rounded-full bg-amber-400 border border-amber-700 text-wood-950 text-[9px] font-black flex items-center justify-center">
              B
            </span>
            <span className="text-[11px] font-black text-amber-200 min-w-[46px]">
              {formatCompact(save.resources.beli)}
            </span>
            <button
              onClick={() => onQuickAddCurrency('BELI')}
              className="w-4 h-4 rounded-full htht-btn-green flex items-center justify-center"
              title="Nhận nhanh Beli"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>

          {/* Kim Cương Bar (+) */}
          <div className="px-2 py-0.5 rounded-full bg-black/65 border-2 border-[#d9a441] flex items-center gap-1.5 shadow">
            <span className="text-xs leading-none">💎</span>
            <span className="text-[11px] font-black text-sky-200 min-w-[42px]">
              {formatCompact(save.resources.diamonds)}
            </span>
            <button
              onClick={() => onQuickAddCurrency('DIAMONDS')}
              className="w-4 h-4 rounded-full htht-btn-green flex items-center justify-center"
              title=" Tới Ưu Đãi Kim Cương"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        {/* Top-Right: Cộng đồng, Chuông thông báo, Hòm Thư, Cài Đặt (+ GM) */}
        <div className="pointer-events-auto flex items-center gap-1.5 pt-0.5">
          {hasAdminAccess && (
            <button
              id="btn-hud-admin"
              onClick={onOpenAdmin}
              className="px-2 py-1 rounded-full htht-btn-orange text-[10px] flex items-center gap-0.5 shadow"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>GM</span>
            </button>
          )}

          <button
            onClick={() => setActiveModal('COMMUNITY')}
            title="Cộng đồng"
            className="w-8 h-8 rounded-full htht-wood-frame flex items-center justify-center text-amber-200 active:scale-95"
          >
            <Globe className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveModal('NOTICE')}
            title="Thông báo"
            className="w-8 h-8 rounded-full htht-wood-frame flex items-center justify-center text-amber-200 active:scale-95"
          >
            <Bell className="w-4 h-4" />
          </button>

          <button
            id="btn-lobby-mail"
            onClick={() => setActiveModal('MAIL')}
            title="Hòm Thư"
            className="relative w-8 h-8 rounded-full htht-wood-frame flex items-center justify-center text-amber-200 active:scale-95"
          >
            <Mail className="w-4 h-4" />
            {unreadMailCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-red-600 border border-white text-[8px] font-black text-white flex items-center justify-center">
                {unreadMailCount}
              </span>
            )}
          </button>

          <button
            id="btn-hud-settings"
            onClick={onOpenSettings}
            title="Cài đặt"
            className="w-8 h-8 rounded-full htht-wood-frame flex items-center justify-center text-amber-200 active:scale-95"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ==================== LAYER 3: CỤM ICON SỰ KIỆN TRÒN VIỀN VÀNG PHÍA TRÊN BÃI BIỂN ==================== */}
      <div className="relative z-20 px-safe mt-1.5 flex items-center justify-center gap-2.5 pointer-events-none">
        {(
          [
            { id: 'SERVER_7D' as const, label: '7 Ngày SV', icon: Sparkles, color: 'from-amber-400 to-orange-600' },
            { id: 'LOGIN_7D' as const, label: 'Đăng Nhập', icon: Calendar, color: 'from-sky-400 to-blue-700' },
            { id: 'MONTHLY' as const, label: 'Điểm Danh', icon: CalendarDays, color: 'from-emerald-400 to-teal-700' },
            { id: 'CAKE_WISH' as const, label: 'Bánh Kem', icon: Cake, color: 'from-pink-400 to-rose-700' },
            { id: 'EVENTS_HUB' as const, label: 'Sự Kiện', icon: Gift, color: 'from-red-500 to-amber-500' },
          ]
        ).map((ev) => {
          const Icon = ev.icon;
          return (
            <button
              key={ev.id}
              id={`btn-event-${ev.id.toLowerCase()}`}
              onClick={() => {
                soundEngine.playClick();
                setEventModal(ev.id);
              }}
              className="pointer-events-auto flex flex-col items-center group active:scale-95 transition"
            >
              <div
                className={`w-9 h-9 rounded-full bg-gradient-to-b ${ev.color} border-2 border-[#fde047] shadow-lg flex items-center justify-center text-white relative`}
              >
                <Icon className="w-4 h-4 drop-shadow" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-600 border border-white" />
              </div>
              <span className="mt-0.5 text-[9px] font-black htht-stroke-text leading-none">
                {ev.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== LAYER 4: CỘT BÊN TRÁI (TIẾN ĐỘ VƯỢT ẢI, THÀNH TỰU, NHIỆM VỤ, CHAT MINI) ==================== */}
      <div className="absolute left-0 top-[96px] bottom-[56px] pl-safe z-20 flex flex-col justify-between pointer-events-none">
        <div className="pointer-events-auto space-y-1.5">
          {/* Khung tiến độ Vượt ải X-Y (Hoàn thành: xx/30) */}
          <button
            onClick={() => onNavigateTab('BATTLE')}
            className="w-[126px] rounded-xl htht-wood-frame p-1.5 text-left active:scale-95 transition"
          >
            <div className="flex items-center justify-between text-[10px] font-black text-amber-200">
              <span>⚔ Vượt ải {save.campaign.chapter}-{save.campaign.stage}</span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-black/60 border border-amber-500/40 overflow-hidden relative">
              <div
                style={{ width: `${Math.max(8, (milestoneCompleted / 30) * 100)}%` }}
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-400"
              />
            </div>
            <div className="text-[8px] font-bold text-amber-100 mt-0.5">
              Hoàn thành: {milestoneCompleted}/30 ➔
            </div>
          </button>

          {/* Nút Thành tựu & Nhiệm vụ */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveModal('ACHIEVEMENTS')}
              className="px-2 py-1.5 rounded-xl htht-wood-frame flex flex-col items-center active:scale-95"
            >
              <Award className="w-4 h-4 text-amber-300" />
              <span className="text-[9px] font-black text-amber-100 mt-0.5">Thành tựu</span>
            </button>
            <button
              onClick={() => setActiveModal('QUESTS')}
              className="px-2 py-1.5 rounded-xl htht-wood-frame flex flex-col items-center active:scale-95"
            >
              <ScrollText className="w-4 h-4 text-emerald-300" />
              <span className="text-[9px] font-black text-amber-100 mt-0.5">Nhiệm vụ</span>
            </button>
          </div>
        </div>

        {/* Góc dưới trái: Nút Chat kèm Khung Chat Mini 3 Dòng */}
        <button
          onClick={() => setActiveModal('CHAT')}
          className="pointer-events-auto w-[190px] rounded-xl bg-black/60 backdrop-blur-[2px] border border-amber-400/50 p-1.5 text-left active:scale-95 transition"
        >
          <div className="flex items-center justify-between text-[9px] font-black text-amber-300 mb-0.5">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> Kênh Thế Giới
            </span>
            <span className="text-[8px] text-emerald-300">Chat ➔</span>
          </div>
          <div className="space-y-0.5">
            {save.chatHistory.slice(0, 3).map((line) => (
              <div key={line.id} className="text-[8px] text-slate-100 truncate leading-tight">
                <strong className="text-amber-300">[{line.sender}]:</strong> {line.text}
              </div>
            ))}
          </div>
        </button>
      </div>

      {/* ==================== LAYER 5: CỘT BÊN PHẢI (TIỆM ĐỒ, LUYỆN TƯỚNG, HUYẾT TẾ, PHỤ BẢN) ==================== */}
      <div className="absolute right-0 top-[92px] pr-safe z-20 flex flex-col gap-1.5 pointer-events-auto">
        {(
          [
            {
              id: 'btn-right-forge',
              label: 'Tiệm đồ',
              icon: Hammer,
              color: 'text-amber-300',
              onClick: () => setActiveModal('FORGE'),
            },
            {
              id: 'btn-right-fusion',
              label: 'Luyện tướng',
              icon: Sparkles,
              color: 'text-cyan-300',
              onClick: () => setActiveModal('FUSION'),
            },
            {
              id: 'btn-right-altar',
              label: 'Huyết tế',
              icon: Flame,
              color: 'text-red-400',
              onClick: () => setActiveModal('ALTAR'),
            },
            {
              id: 'btn-right-dungeons',
              label: 'Phụ bản',
              icon: Map,
              color: 'text-emerald-300',
              onClick: () => onNavigateTab('ACTIVITIES'),
            },
          ] as const
        ).map((b) => {
          const Icon = b.icon;
          return (
            <button
              key={b.id}
              id={b.id}
              onClick={() => {
                soundEngine.playClick();
                b.onClick();
              }}
              className="w-[70px] py-1.5 px-1 rounded-xl htht-wood-frame flex flex-col items-center active:scale-95 transition"
            >
              <Icon className={`w-4 h-4 ${b.color}`} />
              <span className="text-[9px] font-black text-amber-100 mt-0.5 leading-none">
                {b.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== LAYER 6: THANH ĐÁY (5 NÚT LỚN + NÚT TRÒN LỚN VƯỢT ẢI GÓC DƯỚI PHẢI) ==================== */}
      <footer className="absolute inset-x-0 bottom-0 pb-safe px-safe z-30 flex items-end justify-between pointer-events-none">
        {/* 5 Classic Bottom Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 pb-1">
          <button
            id="btn-bottom-shop"
            onClick={() => {
              soundEngine.playClick();
              setShowRecruitPopup(false);
              setActiveModal('SHOP');
            }}
            className="px-3 py-1.5 rounded-xl htht-wood-frame flex items-center gap-1.5 active:scale-95 transition"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span className="text-[11px] font-black text-amber-100">Cửa hàng</span>
          </button>

          <button
            id="btn-bottom-ships"
            onClick={() => {
              soundEngine.playClick();
              setShowRecruitPopup(false);
              setActiveModal('SHIPS');
            }}
            className="px-3 py-1.5 rounded-xl htht-wood-frame flex items-center gap-1.5 active:scale-95 transition"
          >
            <Anchor className="w-4 h-4 text-cyan-300" />
            <span className="text-[11px] font-black text-amber-100">Chiến hạm</span>
          </button>

          {/* CHIÊU MỘ BUTTON WITH 2 FLOATING CIRCULAR SUB-BUTTONS */}
          <div className="relative">
            {showRecruitPopup && (
              <div className="absolute bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-2.5 pb-1 animate-fade-in">
                <button
                  id="btn-recruit-normal-tavern"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowRecruitPopup(false);
                    onNavigateTab('GACHA', 'NORMAL_TAVERN');
                  }}
                  className="w-16 h-16 rounded-full bg-gradient-to-b from-amber-400 via-amber-600 to-wood-900 border-2 border-yellow-200 shadow-2xl flex flex-col items-center justify-center text-white active:scale-95"
                >
                  <span className="text-base leading-none">🍺</span>
                  <span className="text-[9px] font-black htht-stroke-text text-center leading-tight mt-0.5">
                    Chiêu mộ
                  </span>
                </button>

                <button
                  id="btn-recruit-special-faction"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowRecruitPopup(false);
                    onNavigateTab('GACHA', 'SPECIAL_FACTION');
                  }}
                  className="w-16 h-16 rounded-full bg-gradient-to-b from-fuchsia-500 via-red-600 to-wood-900 border-2 border-yellow-200 shadow-2xl flex flex-col items-center justify-center text-white active:scale-95"
                >
                  <span className="text-base leading-none">🩴</span>
                  <span className="text-[8.5px] font-black htht-stroke-text text-center leading-tight mt-0.5">
                    Chiêu mộ
                    <br />
                    đặc biệt
                  </span>
                </button>
              </div>
            )}

            <button
              id="btn-bottom-recruit"
              onClick={() => {
                soundEngine.playClick();
                setShowRecruitPopup((v) => !v);
              }}
              className="relative px-3 py-1.5 rounded-xl htht-wood-frame flex items-center gap-1.5 active:scale-95 transition"
            >
              <Compass className="w-4 h-4 text-orange-300" />
              <span className="text-[11px] font-black text-amber-100">Chiêu mộ</span>
              {(save.resources.beerMugs >= 10 || save.resources.luffySandals >= 10) && (
                <span className="w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
          </div>

          <button
            id="btn-bottom-heroes"
            onClick={() => {
              soundEngine.playClick();
              setShowRecruitPopup(false);
              onNavigateTab('HEROES');
            }}
            className="px-3 py-1.5 rounded-xl htht-wood-frame flex items-center gap-1.5 active:scale-95 transition"
          >
            <Users className="w-4 h-4 text-emerald-300" />
            <span className="text-[11px] font-black text-amber-100">Tướng</span>
          </button>

          <button
            id="btn-bottom-bag"
            onClick={() => {
              soundEngine.playClick();
              setShowRecruitPopup(false);
              setActiveModal('BAG');
            }}
            className="relative px-3 py-1.5 rounded-xl htht-wood-frame flex items-center gap-1.5 active:scale-95 transition"
          >
            <Backpack className="w-4 h-4 text-yellow-300" />
            <span className="text-[11px] font-black text-amber-100">Túi đồ</span>
            {(save.resources.l1Chests + save.resources.l2Chests + save.resources.l3Chests) > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>
        </div>

        {/* Giant Circular Bottom-Right "VƯỢT ẢI" Button */}
        <button
          id="btn-bottom-campaign"
          onClick={() => {
            soundEngine.playClick();
            setShowRecruitPopup(false);
            onNavigateTab('BATTLE');
          }}
          className="pointer-events-auto mb-1 w-[66px] h-[66px] rounded-full bg-gradient-to-b from-[#ffe474] via-[#f59e0b] to-[#b45309] border-[3px] border-[#fff7cc] shadow-[0_6px_18px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center active:scale-95 transition"
        >
          <Swords className="w-6 h-6 text-red-950 drop-shadow" />
          <span className="text-[11px] font-black text-red-950 leading-none mt-0.5">
            Vượt ải
          </span>
        </button>
      </footer>

      {/* ==================== LOBBY MODALS ==================== */}
      {activeModal === 'SHOP' && (
        <NamiShopModal
          save={save}
          onBuyShopOffer={onBuyShopOffer}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'BAG' && (
        <BagFourTabModal
          save={save}
          onOpenSelectChest={onOpenSelectChest}
          onCombineHeroShards={onCombineHeroShards}
          onCraftTreasure={onCraftTreasure}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'FORGE' && (
        <BlacksmithForgeModal
          save={save}
          onFuseThreeGears={onFuseThreeGears}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'FUSION' && (
        <HeroFusionCircleModal
          save={save}
          onFuseHeroStar={onFuseHeroStar}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'ALTAR' && (
        <BloodAltarModal
          save={save}
          onSacrificeByStars={onSacrificeByStars}
          onRebirthHero={onRebirthHero}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'SHIPS' && (
        <WarshipsAndPetsModal
          save={save}
          onUnlockOrUpgradeShip={onUnlockOrUpgradeShip}
          onSelectActiveShip={onSelectActiveShip}
          onUnlockOrUpgradePet={onUnlockOrUpgradePet}
          onSelectActivePet={onSelectActivePet}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'MAIL' && (
        <MailboxModal
          save={save}
          onClaimAllMails={onClaimAllMails}
          onDeleteReadMails={onDeleteReadMails}
          onClaimSingleMail={onClaimSingleMail}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'QUESTS' || activeModal === 'ACHIEVEMENTS') && (
        <QuestsAndAchievementsModal
          initialTab={activeModal}
          save={save}
          onClaimQuest={onClaimQuest}
          onClose={() => setActiveModal(null)}
        />
      )}

      {eventModal && (
        <LobbyEventsModal
          mode={eventModal}
          save={save}
          onClaimServer7Day={onClaimServer7Day}
          onClaimLogin7Day={onClaimLogin7Day}
          onClaimMonthlyDay={onClaimMonthlyDay}
          onSelectAndClaimCakeWish={onSelectAndClaimCakeWish}
          onConvertHighPuppetTo6Star={onConvertHighPuppetTo6Star}
          onRedeemGiftcode={onRedeemGiftcode}
          onNavigateGacha={() => onNavigateTab('GACHA', 'SPECIAL_FACTION')}
          onChallengeEventBoss={onChallengeEventBoss}
          onClose={() => setEventModal(null)}
        />
      )}

      {/* CHAT COMPOSER MODAL */}
      {activeModal === 'CHAT' && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 px-safe">
          <div className="w-full max-w-[640px] max-h-[360px] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
            <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
              <span className="text-xs font-black text-amber-200">💬 Tán Gẫu Thế Giới & Hạm Đội</span>
              <button onClick={() => setActiveModal(null)} className="p-1 rounded bg-red-700 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 htht-parchment p-2.5 pirate-scroll space-y-1.5">
              {save.chatHistory.map((c) => (
                <div key={c.id} className="rounded-lg htht-parchment-card px-2.5 py-1.5 text-[11px]">
                  <span className="px-1 py-0.5 rounded bg-amber-400 text-red-950 text-[8px] font-black mr-1.5">
                    VIP {c.vip}
                  </span>
                  <strong className="text-wood-900">{c.sender}: </strong>
                  <span className="text-wood-800">{c.text}</span>
                </div>
              ))}
            </div>
            <div className="p-2 bg-[#4e2b13] flex gap-1.5">
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && chatDraft.trim()) {
                    onSendChatMessage(chatDraft);
                    setChatDraft('');
                  }
                }}
                placeholder="Nhập tin nhắn gửi toàn server..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-parchment-100 text-xs font-bold text-wood-900"
              />
              <button
                onClick={() => {
                  if (chatDraft.trim()) {
                    onSendChatMessage(chatDraft);
                    setChatDraft('');
                  }
                }}
                className="px-3 py-1.5 rounded-lg htht-btn-green text-xs flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Gửi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMMUNITY / NOTICE / VIP COMPACT PARCHMENT POPUPS */}
      {(activeModal === 'COMMUNITY' || activeModal === 'NOTICE' || activeModal === 'VIP') && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 px-safe">
          <div className="w-full max-w-[540px] rounded-2xl htht-wood-frame overflow-hidden">
            <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
              <span className="text-xs font-black text-amber-200">
                {activeModal === 'VIP'
                  ? `👑 Đặc Quyền VIP ${save.vipLevel} (Tối Đa VIP 20)`
                  : activeModal === 'NOTICE'
                    ? '🔔 Thông Báo Phiên Bản Mới v4.0'
                    : '🌐 Cộng Đồng Huyền Thoại Hải Tặc'}
              </span>
              <button onClick={() => setActiveModal(null)} className="p-1 rounded bg-red-700 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="htht-parchment p-3 space-y-2 text-xs text-wood-900">
              {activeModal === 'VIP' && (
                <p className="font-semibold">
                  Đặc quyền <strong>VIP {save.vipLevel}</strong>: Tăng +35% Beli &amp; Đá EXP treo máy Rương AFK, mở khóa Nhảy Trận nhanh, Sức chứa Tướng rộng rãi và quà Hòm Thư VIP!
                </p>
              )}
              {activeModal === 'NOTICE' && (
                <p className="font-semibold">
                  Cập nhật <strong>Phôi Chibi 3D &amp; Giao Diện Chuẩn Bản Gốc 16:9</strong>: Bổ sung đầy đủ 103 tướng (1★–SP), Phôi Lính Chì 5★/6★/9★/10★, Sách Thiên Phú 2 Trang và Ấn Ký Luyện Hồn V1–V4!
                </p>
              )}
              {activeModal === 'COMMUNITY' && (
                <p className="font-semibold">
                  Hội quán Thuyền Trưởng Đại Hải Trình: Nhập mã <strong>LINHCHI2026</strong> và <strong>BAKHITUDO</strong> trong mục <em>Sự Kiện ➔ Giftcode</em> để nhận Lính Chì 10★ &amp; 15 Rương L3 miễn phí!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
