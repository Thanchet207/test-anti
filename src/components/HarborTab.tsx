import React, { useEffect, useState } from 'react';
import {
  Anchor,
  Backpack,
  CheckCircle2,
  Clock,
  Compass,
  Disc,
  Gift,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getAfkRatesPerHour } from '../data/campaigns';
import {
  computeDevilFruitBonuses,
  DEVIL_FRUIT_MAP,
  getDevilFruitEnhanceCost,
} from '../data/devilFruits';
import { CLASS_META, FACTION_META, getAllHeroes, getHeroMap } from '../data/heroes';
import { getPetUpgradeCost, PET_MAP, PET_TEMPLATES } from '../data/pets';
import { getShipUpgradeCost, WARSHIP_MAP, WARSHIP_TEMPLATES } from '../data/ships';
import { computeTeamPower, evaluateTeamAura } from '../engine/stats';
import type {
  GameSaveState,
  HeroClass,
  NavTab,
  PetId,
  Rarity,
  WarshipId,
} from '../types/game';
import { PetAvatarSvg, PirateAvatar, RarityBadge } from './PirateAvatar';

interface HarborTabProps {
  save: GameSaveState;
  onClaimAfk: () => void;
  onQuickAfk: () => void;
  onOpenFormation: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onUnlockOrUpgradeShip: (shipId: WarshipId) => void;
  onSelectActiveShip: (shipId: WarshipId) => void;
  onUnlockOrUpgradePet: (petId: PetId) => void;
  onSelectActivePet: (petId: PetId) => void;
  onOpenL3Chest: (chosenHeroId: string) => void;
  onEnhanceDevilFruit: (fruitUid: string) => void;
  onRollNewDevilFruit: () => void;
  onSpinWheel: (tier: 'NORMAL' | 'SUPER', count: 1 | 5) => string[];
  onRefreshWheel: () => void;
  onUpgradeGuildTech: (cls: HeroClass, stat: 'hpLv' | 'atkLv' | 'spdLv') => void;
  onBuySoulHero: (heroId: string, soulCost: number) => void;
  onBuyMarketPack: (packId: 'BEER_5' | 'SANDAL_5' | 'WHEEL_5') => void;
  onForgeGear: (rarity: Rarity) => void;
  onRedeemGiftcode: (code: string) => void;
  onClaimQuest: (questId: string, diamondReward: number, beerReward: number) => void;
}

type HarborBuildingModal =
  | null
  | 'PETS'
  | 'INVENTORY'
  | 'SHIPS'
  | 'WHEEL'
  | 'GUILD_TECH'
  | 'SHOP'
  | 'QUESTS'
  | 'GIFTCODE';

export const HarborTab: React.FC<HarborTabProps> = ({
  save,
  onClaimAfk,
  onQuickAfk,
  onOpenFormation,
  onNavigateTab,
  onUnlockOrUpgradeShip,
  onSelectActiveShip,
  onUnlockOrUpgradePet,
  onSelectActivePet,
  onOpenL3Chest,
  onEnhanceDevilFruit,
  onRollNewDevilFruit,
  onSpinWheel,
  onRefreshWheel,
  onUpgradeGuildTech,
  onBuySoulHero,
  onBuyMarketPack,
  onForgeGear,
  onRedeemGiftcode,
  onClaimQuest,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [buildingModal, setBuildingModal] = useState<HarborBuildingModal>(null);
  const [wheelTier, setWheelTier] = useState<'NORMAL' | 'SUPER'>('NORMAL');
  const [wheelLogs, setWheelLogs] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [giftcodeInput, setGiftcodeInput] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const heroMap = getHeroMap(save.customHeroes);
  const allHeroes = getAllHeroes(save.customHeroes);
  const expansionL3Heroes = allHeroes.filter((h) => h.isExpansionL3);

  const activeShip = WARSHIP_MAP[save.ships.activeShipId] ?? WARSHIP_MAP.going_merry;
  const activeShipLv = save.ships.unlockedLevels[activeShip.id] ?? 1;
  const activePet = save.pets.activePetId ? PET_MAP[save.pets.activePetId] : null;
  const activePetLv = save.pets.activePetId
    ? save.pets.unlockedLevels[save.pets.activePetId] ?? 1
    : 0;

  const maxAfkSeconds = 24 * 3600;
  const elapsedSec = Math.max(
    0,
    Math.min(maxAfkSeconds, Math.floor((nowMs - save.campaign.lastAfkTimestamp) / 1000))
  );
  const rates = getAfkRatesPerHour(save.campaign.maxClearedGlobalStage);
  const pendingBeli = Math.floor((rates.beliPerHour * elapsedSec) / 3600);
  const pendingExp = Math.floor((rates.expPerHour * elapsedSec) / 3600);
  const pendingStones = Math.floor((rates.stonesPerHour * elapsedSec) / 3600);

  const hh = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  const todayStr = new Date().toISOString().slice(0, 10);
  const usedQuickToday =
    save.campaign.quickAfkDate === todayStr ? save.campaign.quickAfkUsedToday : 0;
  const freeQuickLeft = Math.max(0, 3 - usedQuickToday);

  const teamPower = computeTeamPower(
    save.formation,
    save.ownedHeroes,
    save.equipment,
    save.customHeroes,
    save.guildTech,
    save.devilFruits
  );
  const aura = evaluateTeamAura(save.formation, save.customHeroes);

  const quests = [
    {
      id: 'q_pull_10',
      title: 'Triệu tập 10 lượt tại Quán Rượu',
      done: save.gacha.totalPulls >= 10,
      progress: `${Math.min(10, save.gacha.totalPulls)}/10`,
      diamonds: 500,
      beers: 3,
    },
    {
      id: 'q_stage_5',
      title: 'Vượt ải Chiến Dịch Chương 1-5',
      done: save.campaign.maxClearedGlobalStage >= 5,
      progress: `${Math.min(5, save.campaign.maxClearedGlobalStage)}/5`,
      diamonds: 800,
      beers: 5,
    },
    {
      id: 'q_impel_5',
      title: 'Vượt Tầng 5 Nhà Ngục Impel Down',
      done: save.impelDown.floor > 5,
      progress: `${Math.min(5, save.impelDown.floor - 1)}/5`,
      diamonds: 1000,
      beers: 5,
    },
    {
      id: 'q_heroes_12',
      title: 'Sở hữu 12 Tướng Hải Tặc khác nhau',
      done: Object.keys(save.ownedHeroes).length >= 12,
      progress: `${Math.min(12, Object.keys(save.ownedHeroes).length)}/12`,
      diamonds: 1200,
      beers: 8,
    },
  ];

  const soulShopOffers = [
    { heroId: 'marco', cost: 800 },
    { heroId: 'katakuri_v2', cost: 2200 },
    { heroId: 'luffy_gear5', cost: 3400 },
    { heroId: 'gol_d_roger', cost: 3600 },
    { heroId: 'shanks_red', cost: 5200 },
    { heroId: 'emeth_joyboy', cost: 5500 },
    { heroId: 'loki_elbaf', cost: 5500 },
    { heroId: 'imu_sama', cost: 5800 },
  ];

  return (
    <div className="h-full pirate-scroll p-2.5">
      <div className="grid grid-cols-12 gap-2.5 items-start">
        {/* LEFT PANE (5 cols): Flagship Panorama + Active 6-Hero Lineup Strip */}
        <div className="col-span-5 space-y-2">
          <div className="relative rounded-2xl overflow-hidden border border-amber-500/45 shadow-xl">
            <svg viewBox="0 0 400 156" className="w-full h-32 block">
              <defs>
                <linearGradient id="harborSkyV2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#071d36" />
                  <stop offset="55%" stopColor="#1d3e66" />
                  <stop offset="86%" stopColor="#92400e" />
                  <stop offset="100%" stopColor="#082038" />
                </linearGradient>
              </defs>
              <rect width="400" height="156" fill="url(#harborSkyV2)" />
              <circle cx="318" cy="82" r="22" fill="#fbbf24" opacity="0.85" />
              <path d="M0 112 Q55 82 108 112 Z" fill="#081728" />
              <path d="M292 112 Q348 78 400 112 Z" fill="#081728" />

              <g className="animate-breathe" transform="translate(0, -10)">
                <path
                  d="M110 120 L256 120 L236 142 L130 142 Z"
                  fill={activeShip.hullColor}
                  stroke={activeShip.accentColor}
                  strokeWidth="1.8"
                />
                <path d="M250 120 L282 106 L254 130 Z" fill={activeShip.accentColor} />
                <rect x="180" y="44" width="4" height="76" fill="#78350f" />
                <path
                  d="M142 56 Q184 48 224 60 Q234 86 218 106 Q180 100 142 106 Q152 82 142 56 Z"
                  fill={activeShip.sailColor}
                  stroke={activeShip.accentColor}
                  strokeWidth="1.3"
                />
                <circle cx="184" cy="80" r="7.5" fill="#0f172a" />
                <ellipse cx="184" cy="75" rx="11" ry="2.8" fill="#f59e0b" />
                <polygon points="184,44 208,49 184,55" fill="#dc2626" />
              </g>

              <path
                d="M-20 124 Q35 116 90 124 T200 124 T310 124 T420 124 L420 156 L-20 156 Z"
                fill="#0a2744"
                opacity="0.92"
              />
            </svg>

            <div className="absolute inset-x-0 top-0 p-2 flex items-start justify-between">
              <div className="rounded-lg bg-ocean-950/85 backdrop-blur-sm border border-amber-400/35 px-2 py-0.5">
                <div className="text-[9px] font-bold text-amber-300 uppercase flex items-center gap-1">
                  <Anchor className="w-2.5 h-2.5" /> {activeShip.name} Lv.{activeShipLv}
                  {activePet && ` • 🐾 Lv.${activePetLv}`}
                </div>
              </div>

              <div className="rounded-lg bg-ocean-950/85 border border-amber-400/45 px-2 py-0.5 text-right">
                <div className="text-[10px] font-black text-amber-300">
                  LC {teamPower.toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-ocean-950 via-ocean-950/80 to-transparent flex items-center justify-between">
              <div className="text-[10px] text-slate-200">
                Ải <strong className="text-amber-300">{save.campaign.chapter}-{save.campaign.stage}</strong> •
                Tháp <strong className="text-sky-300">T{save.impelDown.floor}</strong>
              </div>
              <button
                id="btn-harbor-formation"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenFormation();
                }}
                className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black flex items-center gap-1 active:scale-95 transition shadow"
              >
                <Users className="w-3 h-3" />
                <span>Đội Hình 6v6</span>
              </button>
            </div>
          </div>

          {/* Active 6-Hero Lineup Strip */}
          <div className="rounded-2xl ocean-panel border border-amber-500/25 p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black text-white uppercase flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Đội Hình Ra Trận
              </span>
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-full truncate max-w-[140px] ${
                  aura.active
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {aura.name}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {save.formation.map((heroId, idx) => {
                const owned = heroId ? save.ownedHeroes[heroId] : undefined;
                const tpl = heroId ? heroMap[heroId] : undefined;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenFormation();
                    }}
                    className="rounded-lg bg-ocean-950/75 border border-slate-700/70 p-1 flex flex-col items-center active:scale-95 transition"
                  >
                    {owned && tpl ? (
                      <>
                        <PirateAvatar heroId={owned.heroId} skinId={owned.equippedSkinId} size={34} />
                        <span className="mt-0.5 text-[8px] font-bold text-amber-300">
                          Lv.{owned.level}
                        </span>
                      </>
                    ) : (
                      <div className="h-[46px] flex flex-col items-center justify-center text-slate-500 text-xs font-bold">
                        +
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tavern Shortcut */}
          <button
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('GACHA');
            }}
            className="w-full rounded-xl ocean-panel border border-amber-400/40 p-2.5 flex items-center justify-between active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="text-left min-w-0">
                <div className="text-[11px] font-black text-white truncate">
                  Quán Rượu 4 Cổng ({allHeroes.length} Tướng S → SP)
                </div>
                <div className="text-[9px] text-slate-300">
                  🍺 {save.resources.beerMugs} Bia • 🩴 {save.resources.luffySandals} Dép
                </div>
              </div>
            </div>
            <span className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black shrink-0">
              Triệu Tập
            </span>
          </button>
        </div>

        {/* RIGHT PANE (7 cols): AFK Chest + 8 Harbor Buildings in 4x2 Grid */}
        <div className="col-span-7 space-y-2">
          {/* Compact Horizontal AFK Treasure Chest */}
          <div className="rounded-2xl wood-panel border border-amber-400/45 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
                  <Gift className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-[11px] font-black text-amber-300 uppercase">
                    Rương Treo Máy Tân Thế Giới
                  </h2>
                  <div className="text-[10px] text-slate-300 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" />
                    <strong className="text-white">{hh}:{mm}:{ss}</strong>
                    <span>• +{rates.beliPerHour.toLocaleString('vi-VN')} Beli/h</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-black">
                <span className="px-2 py-0.5 rounded bg-ocean-950 text-amber-300">
                  +{pendingBeli.toLocaleString('vi-VN')} Beli
                </span>
                <span className="px-2 py-0.5 rounded bg-ocean-950 text-emerald-300">
                  +{pendingExp.toLocaleString('vi-VN')} EXP
                </span>
                <span className="px-2 py-0.5 rounded bg-ocean-950 text-red-300">
                  +{pendingStones} Đá
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-harbor-claim-afk"
                onClick={onClaimAfk}
                disabled={pendingBeli <= 0 && pendingExp <= 0}
                className="py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 disabled:opacity-45 text-slate-950 text-xs font-black active:scale-95 transition shadow"
              >
                Nhận Rương AFK
              </button>
              <button
                id="btn-harbor-quick-afk"
                onClick={onQuickAfk}
                className="py-2 px-3 rounded-xl bg-ocean-800 border border-amber-400/50 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1 active:scale-95 transition"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Nhận Nhanh ({freeQuickLeft > 0 ? `Free ${freeQuickLeft}` : '50 KC'})
                </span>
              </button>
            </div>
          </div>

          {/* 8 Harbor Buildings in Widescreen 4x2 Grid */}
          <div className="grid grid-cols-4 gap-2">
            <button
              id="btn-building-pets"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('PETS');
              }}
              className="rounded-xl wood-panel border border-red-400/60 p-2 text-left active:scale-95 transition"
            >
              <PetAvatarSvg petId={save.pets.activePetId ?? 'u_linh_ma'} size={28} />
              <div className="text-[11px] font-black text-amber-300 mt-1 truncate">Đảo Thú Cưng</div>
              <div className="text-[9px] text-slate-200 truncate">U Linh Mã SP</div>
            </button>

            <button
              id="btn-building-inventory"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('INVENTORY');
              }}
              className="rounded-xl wood-panel border border-fuchsia-400/60 p-2 text-left active:scale-95 transition"
            >
              <Backpack className="w-5 h-5 text-fuchsia-300" />
              <div className="text-[11px] font-black text-fuchsia-200 mt-1.5 truncate">Túi Đồ & L3</div>
              <div className="text-[9px] text-amber-300 font-bold truncate">
                {save.resources.l3Chests} Rương L3
              </div>
            </button>

            <button
              id="btn-building-ships"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('SHIPS');
              }}
              className="rounded-xl ocean-panel border border-sky-400/40 p-2 text-left active:scale-95 transition"
            >
              <Anchor className="w-5 h-5 text-sky-300" />
              <div className="text-[11px] font-black text-white mt-1.5 truncate">Thuyền Chiến</div>
              <div className="text-[9px] text-sky-300">5 Tàu Kinh Điển</div>
            </button>

            <button
              id="btn-building-wheel"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('WHEEL');
              }}
              className="rounded-xl ocean-panel border border-amber-400/40 p-2 text-left active:scale-95 transition"
            >
              <Disc className="w-5 h-5 text-amber-300" />
              <div className="text-[11px] font-black text-white mt-1.5 truncate">Vòng Quay</div>
              <div className="text-[9px] text-amber-300">{save.resources.wheelCoins} Xu Quay</div>
            </button>

            <button
              id="btn-building-guild"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('GUILD_TECH');
              }}
              className="rounded-xl ocean-panel border border-emerald-400/40 p-2 text-left active:scale-95 transition"
            >
              <Shield className="w-5 h-5 text-emerald-300" />
              <div className="text-[11px] font-black text-white mt-1.5 truncate">Băng Hải Tặc</div>
              <div className="text-[9px] text-emerald-300">Kỹ Năng 5 Lớp</div>
            </button>

            <button
              id="btn-building-shop"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('SHOP');
              }}
              className="rounded-xl ocean-panel border border-amber-500/40 p-2 text-left active:scale-95 transition"
            >
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              <div className="text-[11px] font-black text-white mt-1.5 truncate">Cửa Hàng Hồn</div>
              <div className="text-[9px] text-amber-200 truncate">
                {save.resources.pirateSouls.toLocaleString('vi-VN')} Hồn
              </div>
            </button>

            <button
              id="btn-building-quests"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('QUESTS');
              }}
              className="rounded-xl ocean-panel border border-slate-600 p-2 text-left active:scale-95 transition"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <div className="text-[11px] font-black text-white mt-1.5 truncate">Nhiệm Vụ</div>
              <div className="text-[9px] text-slate-300">Thưởng Kim Cương</div>
            </button>

            <button
              id="btn-building-giftcode"
              onClick={() => {
                soundEngine.playClick();
                setBuildingModal('GIFTCODE');
              }}
              className="rounded-xl wood-panel border border-red-400/60 p-2 text-left active:scale-95 transition"
            >
              <Ticket className="w-5 h-5 text-amber-300" />
              <div className="text-[11px] font-black text-amber-300 mt-1.5 truncate">Nhập Giftcode</div>
              <div className="text-[9px] text-amber-100">BAKHITUDO</div>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== WIDESCREEN HARBOR BUILDING MODALS ==================== */}

      {/* 0A. ĐẢO HOANG THÚ CƯNG (3-COLUMN GRID) */}
      {buildingModal === 'PETS' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Đảo Hoang Thú Cưng Chiến Đấu
              </h3>
              <span className="text-[11px] text-slate-300">
                KC: <strong className="text-sky-300">{save.resources.diamonds.toLocaleString('vi-VN')}</strong> • Đá LH:{' '}
                <strong className="text-fuchsia-300">{save.resources.soulRefineStones}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll p-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-2.5">
              {PET_TEMPLATES.map((pet) => {
                const lv = save.pets.unlockedLevels[pet.id] ?? 0;
                const isActive = save.pets.activePetId === pet.id;
                const upCost = getPetUpgradeCost(Math.max(1, lv));

                return (
                  <div
                    key={pet.id}
                    className={`rounded-2xl p-2.5 border flex flex-col justify-between space-y-2 ${
                      isActive ? 'wood-panel border-amber-400' : 'ocean-panel border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <PetAvatarSvg petId={pet.id} size={46} />
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{pet.name}</div>
                            <div className="text-[10px] text-amber-300 font-bold">
                              {lv > 0 ? `Lv.${lv}/20` : 'Chưa mở'}
                            </div>
                          </div>
                        </div>
                        {lv > 0 && (
                          <button
                            onClick={() => onSelectActivePet(pet.id)}
                            className={`px-2 py-1 rounded-lg text-[9px] font-black shrink-0 ${
                              isActive
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-ocean-800 text-amber-200 border border-amber-400/40'
                            }`}
                          >
                            {isActive ? 'Đang Dùng' : 'Chọn'}
                          </button>
                        )}
                      </div>

                      <div className="rounded-xl bg-ocean-950/85 border border-slate-800 p-2 space-y-1 text-[10px] text-slate-200">
                        <div className="text-amber-300">✦ {pet.openingDesc}</div>
                        <div className="text-red-300">✦ {pet.pursuitDesc}</div>
                        <div className="text-cyan-300">✦ {pet.guardianDesc}</div>
                      </div>
                    </div>

                    {lv === 0 ? (
                      <button
                        onClick={() => onUnlockOrUpgradePet(pet.id)}
                        disabled={save.resources.diamonds < pet.unlockDiamonds}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 disabled:opacity-40 text-white text-[11px] font-black"
                      >
                        Mở Khóa ({pet.unlockDiamonds.toLocaleString('vi-VN')} KC)
                      </button>
                    ) : lv < 20 ? (
                      <button
                        onClick={() => onUnlockOrUpgradePet(pet.id)}
                        disabled={
                          save.resources.beli < upCost.beli ||
                          save.resources.soulRefineStones < upCost.soulRefineStones
                        }
                        className="w-full py-2 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 text-[11px] font-black"
                      >
                        Lên Lv.{lv + 1} ({upCost.soulRefineStones} Đá LH)
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 0B. TÚI ĐỒ: RƯƠNG L3 TỰ CHỌN (3-COLUMN GRID) & TRÁI ÁC QUỶ */}
      {buildingModal === 'INVENTORY' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Túi Đồ Hải Tặc • Rương L3 Tự Chọn & Trái Ác Quỷ
              </h3>
              <span className="text-[11px] text-slate-300">
                Rương L3: <strong className="text-fuchsia-300">{save.resources.l3Chests}</strong> • Đá LH:{' '}
                <strong className="text-amber-300">{save.resources.soulRefineStones}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll p-3 space-y-3">
            {/* Devil Fruits Multi-column */}
            <div className="rounded-2xl ocean-panel border border-fuchsia-400/45 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-fuchsia-300 uppercase">
                  Kho Trái Ác Quỷ ({save.devilFruits.length})
                </span>
                <button
                  onClick={onRollNewDevilFruit}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black"
                >
                  + Tầm Bảo Trái (800 KC)
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {save.devilFruits.map((df) => {
                  const tpl = DEVIL_FRUIT_MAP[df.templateId];
                  const bonus = computeDevilFruitBonuses(df);
                  const cost = getDevilFruitEnhanceCost(df.level);
                  return (
                    <div
                      key={df.uid}
                      className="rounded-xl bg-ocean-950/90 border border-slate-700 p-2 flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="text-[11px] font-black text-white flex items-center gap-1">
                          <span>{tpl.iconEmoji}</span>
                          <RarityBadge rarity={tpl.rarity} />
                          <span className="truncate">
                            {tpl.name} (+{df.level})
                          </span>
                        </div>
                        <div className="text-[9px] text-emerald-300 mt-0.5">
                          +{bonus.hpPct}% HP, +{bonus.atkPct}% ATK, +{bonus.spd} SPD
                          {bonus.sleepChancePct > 0 ? `, ${bonus.sleepChancePct}% Ngủ` : ''}
                        </div>
                      </div>
                      {df.level < 20 && (
                        <button
                          onClick={() => onEnhanceDevilFruit(df.uid)}
                          disabled={
                            save.resources.beli < cost.beli ||
                            save.resources.hakiStones < cost.hakiStones
                          }
                          className="w-full py-1 rounded-lg bg-fuchsia-600 disabled:opacity-40 text-white text-[10px] font-black"
                        >
                          Cường Hóa +{df.level + 1} ({cost.hakiStones} Đá Haki)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rương L3 Tự Chọn 25 Tướng Mới in 3-Column Grid */}
            <div className="rounded-2xl wood-panel border-2 border-amber-400/55 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-300 uppercase flex items-center gap-1">
                  <Gift className="w-4 h-4 text-fuchsia-300" /> Rương L3 Tự Chọn (25 Tướng Mới SP/UR/SS+)
                </span>
                <span className="px-2 py-0.5 rounded bg-fuchsia-600 text-white text-[11px] font-black">
                  Đang có: {save.resources.l3Chests} Rương
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {expansionL3Heroes.map((h) => {
                  const owned = Boolean(save.ownedHeroes[h.id]);
                  return (
                    <div
                      key={h.id}
                      className="rounded-xl bg-ocean-950/90 border border-slate-700 p-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PirateAvatar heroId={h.id} size={40} />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-white truncate">{h.name}</div>
                          <div className="text-[9px] text-amber-300 truncate">
                            {FACTION_META[h.faction].short} • {CLASS_META[h.heroClass].short}
                          </div>
                        </div>
                      </div>

                      <button
                        disabled={save.resources.l3Chests <= 0}
                        onClick={() => onOpenL3Chest(h.id)}
                        className="px-2 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 disabled:opacity-35 text-white text-[9px] font-black shrink-0"
                      >
                        {owned ? '+100M' : 'Chọn'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. XƯỞNG THUYỀN CHIẾN (3-COLUMN GRID) */}
      {buildingModal === 'SHIPS' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Xưởng Thuyền Chiến (5 Tàu Kinh Điển)
              </h3>
              <span className="text-[11px] text-slate-300">
                Đá Tàu: <strong className="text-sky-300">{save.resources.shipStones}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll p-3 grid grid-cols-3 gap-2.5">
            {WARSHIP_TEMPLATES.map((ship) => {
              const lv = save.ships.unlockedLevels[ship.id] ?? 0;
              const isActive = save.ships.activeShipId === ship.id;
              const cost =
                lv === 0
                  ? { beli: ship.unlockBeli, shipStones: ship.unlockShipStones }
                  : getShipUpgradeCost(lv);

              return (
                <div
                  key={ship.id}
                  className={`rounded-2xl p-2.5 border flex flex-col justify-between space-y-2 ${
                    isActive ? 'wood-panel border-amber-400' : 'ocean-panel border-slate-700'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <div className="text-xs font-black text-white flex items-center gap-1 truncate">
                        <Anchor className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{ship.name}</span>
                        {lv > 0 && <span className="text-amber-300">Lv.{lv}</span>}
                      </div>
                      {lv > 0 && (
                        <button
                          onClick={() => onSelectActiveShip(ship.id)}
                          className={`px-2 py-0.5 rounded text-[9px] font-black shrink-0 ${
                            isActive
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-ocean-800 text-amber-200 border border-amber-400/40'
                          }`}
                        >
                          {isActive ? 'Đang Dùng' : 'Chọn'}
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-300">
                      <strong className="text-sky-300">[{ship.skillName}]:</strong>{' '}
                      {ship.skillDescription}
                    </p>
                  </div>

                  {lv < 20 && (
                    <button
                      onClick={() => onUnlockOrUpgradeShip(ship.id)}
                      disabled={
                        save.resources.beli < cost.beli ||
                        save.resources.shipStones < cost.shipStones
                      }
                      className="w-full py-1.5 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 text-[10px] font-black"
                    >
                      {lv === 0 ? 'Đóng Tàu' : `Lên Lv.${lv + 1}`} ({cost.shipStones} Đá Tàu)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. VÒNG QUAY MAY MẮN (2-COLUMN LANDSCAPE) */}
      {buildingModal === 'WHEEL' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Vòng Quay Kho Báu May Mắn
              </h3>
              <span className="text-[11px] text-slate-300">
                Xu Vòng Quay: <strong className="text-amber-300">{save.resources.wheelCoins}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 pirate-scroll grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 rounded-2xl wood-panel border border-amber-400/50 p-3 flex flex-col items-center">
              <div className="flex items-center justify-between w-full mb-2">
                <span className="text-[10px] font-bold text-amber-200">
                  Kỳ #{save.luckyWheel.seedOffset}
                </span>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onRefreshWheel();
                  }}
                  className="px-2 py-1 rounded-lg bg-ocean-800 border border-amber-400/40 text-amber-300 text-[10px] font-black flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Làm Mới
                </button>
              </div>
              <div
                className={`w-32 h-32 rounded-full border-4 border-amber-400 bg-gradient-to-tr from-red-900 via-ocean-800 to-amber-700 flex items-center justify-center shadow-2xl ${
                  spinning ? 'animate-spin' : ''
                }`}
              >
                <div className="w-14 h-14 rounded-full bg-ocean-950 border-2 border-amber-300 flex items-center justify-center text-amber-300 font-black text-[10px] text-center">
                  KHO BÁU
                </div>
              </div>
            </div>

            <div className="col-span-7 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setWheelTier('NORMAL')}
                  className={`py-2 rounded-xl text-xs font-black border ${
                    wheelTier === 'NORMAL'
                      ? 'bg-amber-500 text-slate-950 border-amber-200'
                      : 'bg-ocean-900 text-slate-300 border-slate-700'
                  }`}
                >
                  Vòng Quay Thường (1 Xu)
                </button>
                <button
                  onClick={() => setWheelTier('SUPER')}
                  className={`py-2 rounded-xl text-xs font-black border ${
                    wheelTier === 'SUPER'
                      ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white border-amber-300'
                      : 'bg-ocean-900 text-slate-300 border-slate-700'
                  }`}
                >
                  Vòng Quay Siêu Cấp (3 Xu)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px] text-center">
                {(wheelTier === 'SUPER'
                  ? [
                      '50 Mảnh Vạn Năng',
                      '5 Dép Luffy',
                      '5 Thùng Bia',
                      '1.000 Kim Cương',
                      '42 Đá Luyện Hồn',
                      '300.000 Beli',
                    ]
                  : [
                      '15 Mảnh Vạn Năng',
                      '1 Thùng Bia',
                      '250 Kim Cương',
                      '12 Đá Luyện Hồn',
                      '85.000 Beli',
                      '25 Đá Bảo Vật',
                    ]
                ).map((prize, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-ocean-950/85 border border-amber-500/25 py-1.5 px-2 font-bold text-amber-100"
                  >
                    {prize}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setSpinning(true);
                    const logs = onSpinWheel(wheelTier, 1);
                    setWheelLogs(logs);
                    window.setTimeout(() => setSpinning(false), 450);
                  }}
                  className="py-2 rounded-xl bg-ocean-800 border border-amber-400 text-amber-300 text-xs font-black"
                >
                  Quay x1 ({wheelTier === 'SUPER' ? 3 : 1} Xu)
                </button>
                <button
                  onClick={() => {
                    setSpinning(true);
                    const logs = onSpinWheel(wheelTier, 5);
                    setWheelLogs(logs);
                    window.setTimeout(() => setSpinning(false), 450);
                  }}
                  className="py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
                >
                  Quay x5 ({wheelTier === 'SUPER' ? 15 : 5} Xu)
                </button>
              </div>

              {wheelLogs.length > 0 && (
                <div className="rounded-xl bg-ocean-950 p-2 border border-emerald-500/40 flex flex-wrap gap-2">
                  {wheelLogs.map((l, i) => (
                    <span key={i} className="text-[10px] font-bold text-emerald-300">
                      • {l}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. BĂNG HẢI TẶC (3-COLUMN GRID) */}
      {buildingModal === 'GUILD_TECH' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Học Viện Băng Hải Tặc (Kỹ Năng 5 Lớp)
              </h3>
              <span className="text-[11px] text-slate-300">
                Xu Băng: <strong className="text-emerald-300">{save.resources.guildCoins}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll p-3 grid grid-cols-3 gap-2.5">
            {(['KIEM_SI', 'DAU_SI', 'XA_THU', 'CHI_HUY', 'HO_TRO'] as const).map((cls) => {
              const tech = save.guildTech[cls] ?? { hpLv: 0, atkLv: 0, spdLv: 0 };
              return (
                <div
                  key={cls}
                  className="rounded-2xl ocean-panel border border-slate-700 p-2.5 space-y-2"
                >
                  <div className="text-xs font-black text-amber-300">
                    Lớp {CLASS_META[cls].name}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => onUpgradeGuildTech(cls, 'hpLv')}
                      className="p-1.5 rounded-xl bg-ocean-950 border border-emerald-500/40 text-center"
                    >
                      <div className="text-[9px] text-emerald-300 font-bold">HP Lv.{tech.hpLv}</div>
                      <div className="text-[8px] text-amber-300 font-bold">80 Xu</div>
                    </button>
                    <button
                      onClick={() => onUpgradeGuildTech(cls, 'atkLv')}
                      className="p-1.5 rounded-xl bg-ocean-950 border border-red-500/40 text-center"
                    >
                      <div className="text-[9px] text-red-300 font-bold">ATK Lv.{tech.atkLv}</div>
                      <div className="text-[8px] text-amber-300 font-bold">80 Xu</div>
                    </button>
                    <button
                      onClick={() => onUpgradeGuildTech(cls, 'spdLv')}
                      className="p-1.5 rounded-xl bg-ocean-950 border border-sky-500/40 text-center"
                    >
                      <div className="text-[9px] text-sky-300 font-bold">SPD Lv.{tech.spdLv}</div>
                      <div className="text-[8px] text-amber-300 font-bold">100 Xu</div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. CỬA HÀNG HỒN HẢI TẶC (4-COLUMN SOUL SHOP GRID) */}
      {buildingModal === 'SHOP' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <h3 className="text-xs font-black text-amber-300 uppercase">
                Cửa Hàng Hồn Hải Tặc & Xưởng Rèn
              </h3>
              <span className="text-[11px] text-slate-300">
                Hồn: <strong className="text-amber-300">{save.resources.pirateSouls.toLocaleString('vi-VN')}</strong> • KC:{' '}
                <strong className="text-sky-300">{save.resources.diamonds.toLocaleString('vi-VN')}</strong>
              </span>
            </div>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 pirate-scroll p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 space-y-1.5">
                <div className="text-[11px] font-black text-amber-300 uppercase">Chợ Đen</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => onBuyMarketPack('BEER_5')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-amber-400/40 text-center"
                  >
                    <div className="text-[10px] font-black text-white">5 Bia</div>
                    <div className="text-[9px] text-sky-300 font-bold">1.100 KC</div>
                  </button>
                  <button
                    onClick={() => onBuyMarketPack('SANDAL_5')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-red-400/40 text-center"
                  >
                    <div className="text-[10px] font-black text-white">5 Dép</div>
                    <div className="text-[9px] text-sky-300 font-bold">2.000 KC</div>
                  </button>
                  <button
                    onClick={() => onBuyMarketPack('WHEEL_5')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-emerald-400/40 text-center"
                  >
                    <div className="text-[10px] font-black text-white">5 Xu</div>
                    <div className="text-[9px] text-sky-300 font-bold">450 KC</div>
                  </button>
                </div>
              </div>

              <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 space-y-1.5">
                <div className="text-[11px] font-black text-amber-300 uppercase">Xưởng Rèn Vũ Khí</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => onForgeGear('SS')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-amber-500/40 text-center"
                  >
                    <RarityBadge rarity="SS" />
                    <div className="text-[9px] text-amber-300 mt-0.5">35K Beli</div>
                  </button>
                  <button
                    onClick={() => onForgeGear('UR')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-red-400/50 text-center"
                  >
                    <RarityBadge rarity="UR" />
                    <div className="text-[9px] text-sky-300 mt-0.5">950 KC</div>
                  </button>
                  <button
                    onClick={() => onForgeGear('SP')}
                    className="p-1.5 rounded-xl bg-ocean-950 border border-fuchsia-400/60 text-center"
                  >
                    <RarityBadge rarity="SP" />
                    <div className="text-[9px] text-sky-300 mt-0.5">1.800 KC</div>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl wood-panel border border-amber-400/45 p-2.5 space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase">
                Đền Đổi Hồn Hải Tặc (Tướng SS / UR / SP)
              </div>
              <div className="grid grid-cols-4 gap-2">
                {soulShopOffers.map((off) => {
                  const tpl = heroMap[off.heroId];
                  if (!tpl) return null;
                  return (
                    <div
                      key={off.heroId}
                      className="rounded-xl bg-ocean-950/90 border border-slate-700 p-2 flex flex-col justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <PirateAvatar heroId={off.heroId} size={40} />
                        <div className="min-w-0">
                          <div className="text-[10px] font-black text-white truncate">
                            {tpl.name}
                          </div>
                          <div className="text-[9px] text-amber-300">
                            {save.ownedHeroes[off.heroId] ? '+50 Mảnh' : 'Chiêu Mộ'}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => onBuySoulHero(off.heroId, off.cost)}
                        disabled={save.resources.pirateSouls < off.cost}
                        className="mt-1.5 w-full py-1 rounded-lg bg-amber-500 disabled:opacity-40 text-slate-950 text-[10px] font-black"
                      >
                        {off.cost.toLocaleString('vi-VN')} Hồn
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. NHIỆM VỤ HẢI TRÌNH (2-COLUMN GRID) */}
      {buildingModal === 'QUESTS' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <h3 className="text-xs font-black text-amber-300 uppercase">
              Nhiệm Vụ & Thành Tựu Hải Trình
            </h3>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 pirate-scroll p-3 grid grid-cols-2 gap-2.5 items-start">
            {quests.map((q) => {
              const claimed = save.claimedQuests.includes(q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-xl ocean-panel border border-slate-700 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-black text-white">{q.title}</div>
                    <div className="text-[11px] text-amber-300 mt-0.5">
                      Tiến độ: {q.progress} • +{q.diamonds} KC, +{q.beers} Bia
                    </div>
                  </div>
                  <button
                    disabled={!q.done || claimed}
                    onClick={() => onClaimQuest(q.id, q.diamonds, q.beers)}
                    className="px-3 py-2 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-black shrink-0"
                  >
                    {claimed ? 'Đã Nhận' : 'Nhận'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. NHẬP GIFTCODE VIP (2-COLUMN LANDSCAPE) */}
      {buildingModal === 'GIFTCODE' && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <h3 className="text-xs font-black text-amber-300 uppercase">
              Đổi Mã Giftcode Bản Mở Rộng Bá Khí Tự Do
            </h3>
            <button
              onClick={() => setBuildingModal(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 pirate-scroll grid grid-cols-12 gap-3 items-start">
            <div className="col-span-7 rounded-2xl wood-panel border border-amber-400/50 p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-amber-200">
                Nhập hoặc chạm nhanh vào mã bên dưới để nhận quà VIP lập tức:
              </div>
              <div className="flex gap-2">
                <input
                  id="input-giftcode"
                  type="text"
                  value={giftcodeInput}
                  onChange={(e) => setGiftcodeInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã (VD: BAKHITUDO)..."
                  className="flex-1 rounded-xl bg-ocean-950 border border-amber-400/50 px-3 py-2 text-xs font-black text-white uppercase select-text focus:outline-none"
                />
                <button
                  id="btn-submit-giftcode"
                  onClick={() => {
                    if (giftcodeInput.trim()) {
                      onRedeemGiftcode(giftcodeInput.trim().toUpperCase());
                      setGiftcodeInput('');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 text-xs font-black active:scale-95 transition"
                >
                  Nhận Quà
                </button>
              </div>

              <div className="pt-2 border-t border-amber-500/20 flex flex-wrap gap-1.5">
                {[
                  'BAKHITUDO',
                  'BKTD2511',
                  'NGULAOTINH',
                  'HTHTVIP',
                  'LUFFYNIKA',
                  'VUAAHITAC',
                  'TANTHU2026',
                  ...save.customGiftcodes.map((g) => g.code),
                ].map((code) => {
                  const used = save.claimedGiftcodes.includes(code);
                  const isExpansionCode =
                    code === 'BAKHITUDO' || code === 'BKTD2511' || code === 'NGULAOTINH';
                  return (
                    <button
                      key={code}
                      onClick={() => setGiftcodeInput(code)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black border ${
                        used
                          ? 'bg-slate-900 text-slate-500 border-slate-800 line-through'
                          : isExpansionCode
                            ? 'bg-fuchsia-950 text-amber-300 border-fuchsia-400'
                            : 'bg-ocean-900 text-amber-300 border-amber-400/50'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-span-5 rounded-xl ocean-panel border border-slate-700 p-3 space-y-1.5 text-[11px] text-slate-300">
              <div className="font-black text-amber-300">Chi Tiết 3 Mã Bản Mở Rộng Mới:</div>
              <div>• <strong className="text-fuchsia-300">BAKHITUDO</strong>: 15 Rương L3 Tự Chọn + 500 Bia + 200 Dép + 50.000 KC</div>
              <div>• <strong className="text-fuchsia-300">BKTD2511</strong>: Pet U Linh Mã (SP) + Trái Ngủ (+10) + 500 Đá Luyện Hồn</div>
              <div>• <strong className="text-fuchsia-300">NGULAOTINH</strong>: Mở khóa Bộ 5 Ngũ Lão Tinh + 100.000.000 Beli</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
