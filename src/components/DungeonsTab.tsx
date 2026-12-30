import React, { useEffect, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  Cloud,
  Coins,
  Compass,
  Crown,
  Flame,
  RefreshCw,
  Scale,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BALANCED_PVP_META_PRESETS,
  getArenaOpponents,
  getImpelDownFloorConfig,
  getWorldBossConfig,
  type ArenaOpponent,
  type BalancedPvpMetaPreset,
} from '../data/campaigns';
import { CLASS_META, FACTION_META, getAllHeroes, getHeroMap } from '../data/heroes';
import { getPetUpgradeCost, PET_TEMPLATES } from '../data/pets';
import { computeTeamPower, evaluateTeamAura } from '../engine/stats';
import { fetchCloudArenaLeaderboardSafely } from '../services/storage';
import type { FactionType, GameSaveState, HeroClass, PetId } from '../types/game';
import { FactionIcon, PetAvatarSvg, PirateAvatar, RarityBadge, StarDisplay } from './PirateAvatar';

export interface DungeonsTabProps {
  save: GameSaveState;
  onBackToLobby: () => void;
  onChallengeImpelDown: () => void;
  onChallengeArena: (opponent: ArenaOpponent) => void;
  onUpdateBalancedTeam: (nextTeam: string[]) => void;
  onChallengeBalancedPvp: (preset: BalancedPvpMetaPreset) => void;
  onChallengeResourceDungeon: (kind: 'BELI' | 'EXP' | 'SHARD') => void;
  onChallengeWorldBoss: () => void;
  onUpgradeGuildTech: (cls: HeroClass, stat: 'hpLv' | 'atkLv' | 'spdLv') => void;
  onRefreshDispatchQuests: () => void;
  onCompleteDispatchQuest: (questId: string) => void;
  onUnlockOrUpgradePet: (petId: PetId) => void;
  onSelectActivePet: (petId: PetId) => void;
  onSpinWheel: (tier: 'NORMAL' | 'SUPER', count: 1 | 5) => string[];
  onRefreshWheel: () => void;
}

type IslandId =
  | 'MAP_HOME'
  | 'HAM_DOI'
  | 'TONG_BO'
  | 'DAO_LUYEN_TAP'
  | 'IMPEL_DOWN'
  | 'DAU_TRUONG'
  | 'DAO_HOANG_PET'
  | 'VONG_QUAY';

/**
 * Phụ Bản — Bản Đồ Đảo Đại Dương 16:9 Chuẩn Bản Gốc:
 * 7 Hòn Đảo bấm vào được: Hạm Đội, Tổng Bộ (Ủy thác 1★–7★), Đảo Luyện Tập,
 * Impel Down / Leo Đậu Thần, Đấu Trường (Đại Chiến / Marineford / Corrida / PvP Cân Bằng),
 * Đảo Hoang (Pet), Vòng Quay Thường & Siêu Cấp.
 */
export const DungeonsTab: React.FC<DungeonsTabProps> = ({
  save,
  onBackToLobby,
  onChallengeImpelDown,
  onChallengeArena,
  onUpdateBalancedTeam,
  onChallengeBalancedPvp,
  onChallengeResourceDungeon,
  onChallengeWorldBoss,
  onUpgradeGuildTech,
  onRefreshDispatchQuests,
  onCompleteDispatchQuest,
  onUnlockOrUpgradePet,
  onSelectActivePet,
  onSpinWheel,
  onRefreshWheel,
}) => {
  const [island, setIsland] = useState<IslandId>('MAP_HOME');
  const [arenaMode, setArenaMode] = useState<'DAI_CHIEN' | 'MARINEFORD' | 'CORRIDA' | 'BALANCED'>('DAI_CHIEN');
  const [showBalancedPicker, setShowBalancedPicker] = useState(false);
  const [balFactionFilter, setBalFactionFilter] = useState<FactionType | 'ALL'>('ALL');
  const [wheelTier, setWheelTier] = useState<'NORMAL' | 'SUPER'>('NORMAL');
  const [wheelLogs, setWheelLogs] = useState<string[]>([]);
  const [cloudRanks, setCloudRanks] = useState<{ id: string; captainName: string; points: number }[]>([]);

  useEffect(() => {
    if (island === 'DAU_TRUONG') {
      void fetchCloudArenaLeaderboardSafely().then(setCloudRanks);
    }
  }, [island]);

  const allHeroes = getAllHeroes(save.customHeroes);
  const heroMap = getHeroMap(save.customHeroes);

  const teamPower = computeTeamPower(
    save.formation,
    save.ownedHeroes,
    save.equipment,
    save.customHeroes,
    save.guildTech,
    save.devilFruits
  );
  const impelCfg = getImpelDownFloorConfig(save.impelDown.floor);
  const opponents = getArenaOpponents(save.arena.points);
  const bossCfg = getWorldBossConfig();

  const today = new Date().toISOString().slice(0, 10);
  const isToday = save.dailyDungeons.date === today;
  const beliUsed = isToday ? save.dailyDungeons.beliRaidsUsed : 0;
  const expUsed = isToday ? save.dailyDungeons.expRaidsUsed : 0;
  const shardUsed = isToday ? save.dailyDungeons.shardRaidsUsed : 0;
  const bossUsed = isToday ? save.dailyDungeons.worldBossAttemptsUsed : 0;

  const balancedTeam = save.balancedPvp.selectedTeam;
  const balancedAura = evaluateTeamAura(balancedTeam, save.customHeroes);

  const handleToggleBalancedHero = (heroId: string) => {
    soundEngine.playClick();
    if (balancedTeam.includes(heroId)) {
      if (balancedTeam.length <= 1) return;
      onUpdateBalancedTeam(balancedTeam.filter((id) => id !== heroId));
    } else if (balancedTeam.length >= 6) {
      onUpdateBalancedTeam([...balancedTeam.slice(0, 5), heroId]);
    } else {
      onUpdateBalancedTeam([...balancedTeam, heroId]);
    }
  };

  // ==================== VIEW 1: 16:9 OCEAN ISLAND MAP ====================
  if (island === 'MAP_HOME') {
    const islands: {
      id: IslandId;
      title: string;
      subtitle: string;
      emoji: string;
      leftPct: number;
      topPct: number;
      badge?: string;
    }[] = [
      { id: 'HAM_DOI', title: 'Hạm Đội', subtitle: 'Kỹ năng 5 Lớp & Boss', emoji: '🏴‍☠️', leftPct: 16, topPct: 28 },
      { id: 'TONG_BO', title: 'Tổng Bộ', subtitle: 'Ủy thác 1★–7★', emoji: '🏛️', leftPct: 40, topPct: 24, badge: `${save.dispatchQuests.filter((q) => !q.completed).length}` },
      { id: 'IMPEL_DOWN', title: 'Impel Down', subtitle: `Leo Tháp Tầng ${save.impelDown.floor}`, emoji: '⛓️', leftPct: 64, topPct: 27 },
      { id: 'VONG_QUAY', title: 'Vòng Quay', subtitle: 'Thường & Siêu Cấp', emoji: '🎡', leftPct: 85, topPct: 30, badge: `${save.resources.wheelCoins}` },
      { id: 'DAO_LUYEN_TAP', title: 'Đảo Thử Thách', subtitle: 'Cày Beli • EXP • Mảnh', emoji: '🏝️', leftPct: 24, topPct: 66 },
      { id: 'DAU_TRUONG', title: 'Đấu Trường', subtitle: 'Marineford & PvP 350', emoji: '⚔️', leftPct: 53, topPct: 65 },
      { id: 'DAO_HOANG_PET', title: 'Đảo Hoang (Pet)', subtitle: 'Thu phục U Linh Mã', emoji: '🐴', leftPct: 80, topPct: 68 },
    ];

    return (
      <div className="relative w-full h-full overflow-hidden select-none">
        {/* Panoramic Ocean Sea Chart Background */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #0ea5e9 0%, #0284c7 48%, #075985 85%, #0c4a6e 100%)',
          }}
        />
        {/* Sea Compass Navigation Dotted Routes */}
        <svg viewBox="0 0 844 390" className="absolute inset-0 z-0 w-full h-full pointer-events-none opacity-45">
          <path
            d="M135 115 Q240 80 340 96 T540 108 T715 120 M200 255 Q340 285 450 255 T675 265"
            stroke="#fef08a"
            strokeWidth="2.5"
            strokeDasharray="7 6"
            fill="none"
          />
          <circle cx="770" cy="325" r="42" stroke="#fde68a" strokeWidth="1.5" fill="none" />
        </svg>

        {/* Top Bar */}
        <div className="relative z-20 pt-safe px-safe flex items-center justify-between">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBackToLobby();
            }}
            className="px-3 py-1 rounded-xl htht-wood-frame text-amber-100 text-xs font-black flex items-center gap-1 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Sảnh Chính</span>
          </button>

          <div className="px-4 py-1 rounded-full htht-wood-frame text-xs font-black text-amber-200 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-amber-300" />
            <span>Bản Đồ Đảo Đại Dương • Phụ Bản & Hoạt Động</span>
          </div>

          <div className="px-2.5 py-1 rounded-xl bg-black/55 border border-amber-400/50 text-[10px] font-black text-amber-200">
            LC Đội: {teamPower.toLocaleString('vi-VN')}
          </div>
        </div>

        {/* 7 Clickable Illustrated Islands */}
        {islands.map((isl) => (
          <button
            key={isl.id}
            id={`btn-island-${isl.id.toLowerCase()}`}
            onClick={() => {
              soundEngine.playClick();
              setIsland(isl.id);
            }}
            style={{
              left: `${isl.leftPct}%`,
              top: `${isl.topPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute z-20 flex flex-col items-center group active:scale-95 transition"
          >
            {/* Island Sandy Atoll + Icon */}
            <div className="relative w-20 h-16 flex items-center justify-center">
              <ellipse cx="40" cy="48" rx="38" ry="13" className="w-20 h-7 rounded-full bg-cyan-200/55 absolute bottom-0 blur-[1px]" />
              <div className="w-16 h-11 rounded-full bg-gradient-to-b from-emerald-500 via-amber-300 to-amber-600 border-2 border-amber-100 shadow-xl flex items-center justify-center text-2xl relative">
                <span className="-mt-2 drop-shadow">{isl.emoji}</span>
                {isl.badge && (
                  <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-red-600 border border-white text-white text-[8px] font-black leading-none">
                    {isl.badge}
                  </span>
                )}
              </div>
            </div>
            <div className="px-2.5 py-0.5 rounded-full htht-wood-frame text-[11px] font-black text-amber-200 whitespace-nowrap">
              {isl.title}
            </div>
            <span className="text-[9px] font-black htht-stroke-text whitespace-nowrap">
              {isl.subtitle}
            </span>
          </button>
        ))}
      </div>
    );
  }

  // ==================== VIEW 2: SELECTED ISLAND PARCHMENT ACTIVITY ====================
  return (
    <div className="w-full h-full bg-[#2e180b] pt-safe pb-safe px-safe flex flex-col overflow-hidden">
      {/* Island Header */}
      <div className="px-3 py-1.5 htht-wood-frame rounded-t-xl flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              soundEngine.playClick();
              setIsland('MAP_HOME');
            }}
            className="px-2.5 py-1 rounded-lg htht-btn-gold text-[10px] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Bản Đồ Đảo
          </button>
          <button
            onClick={onBackToLobby}
            className="px-2 py-1 rounded-lg bg-[#3d200d] border border-amber-500/50 text-amber-200 text-[10px] font-bold"
          >
            Sảnh Chính
          </button>
        </div>

        {/* Quick Island Switcher Pills */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'HAM_DOI', label: 'Hạm Đội' },
              { id: 'TONG_BO', label: 'Tổng Bộ' },
              { id: 'DAO_LUYEN_TAP', label: 'Thử Thách' },
              { id: 'IMPEL_DOWN', label: 'Impel Down' },
              { id: 'DAU_TRUONG', label: 'Đấu Trường' },
              { id: 'DAO_HOANG_PET', label: 'Đảo Pet' },
              { id: 'VONG_QUAY', label: 'Vòng Quay' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setIsland(tab.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-black shrink-0 ${
                island === tab.id ? 'htht-btn-gold' : 'bg-[#462610] text-amber-100/85'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Island Body */}
      <div className="flex-1 min-h-0 htht-parchment rounded-b-xl p-2.5 pirate-scroll">
        {/* 1. HẠM ĐỘI (KỸ NĂNG 5 LỚP + BOSS BANG) */}
        {island === 'HAM_DOI' && (
          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-8 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-black text-wood-900">
                <span>🏴‍☠️ Kỹ Năng Hạm Đội 5 Lớp Nhân Vật</span>
                <span className="text-amber-800">Xu Hạm Đội: {save.resources.guildCoins}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['KIEM_SI', 'DAU_SI', 'XA_THU', 'CHI_HUY', 'HO_TRO'] as HeroClass[]).map((cls) => {
                  const gt = save.guildTech[cls];
                  return (
                    <div key={cls} className="rounded-xl htht-parchment-card p-2 space-y-1">
                      <div className="text-[11px] font-black text-wood-900">
                        {CLASS_META[cls].name}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { k: 'hpLv' as const, label: `Máu Lv.${gt.hpLv}` },
                            { k: 'atkLv' as const, label: `Công Lv.${gt.atkLv}` },
                            { k: 'spdLv' as const, label: `Tốc Lv.${gt.spdLv}` },
                          ]
                        ).map((st) => (
                          <button
                            key={st.k}
                            onClick={() => onUpgradeGuildTech(cls, st.k)}
                            className="py-1 px-1 rounded htht-btn-gold text-[9px]"
                          >
                            {st.label} +
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Boss Hạm Đội / Boss Thế Giới */}
            <div className="col-span-4 rounded-xl htht-parchment-card p-2.5 flex flex-col justify-between">
              <div>
                <div className="text-xs font-black text-red-800 flex items-center gap-1">
                  <Skull className="w-4 h-4" /> Boss Hạm Đội Onigashima
                </div>
                <div className="flex items-center justify-center gap-3 py-2">
                  {bossCfg.enemies.slice(0, 2).map((b) => (
                    <PirateAvatar key={b.uid} heroId={b.heroId} size={50} />
                  ))}
                </div>
                <div className="text-[10px] font-bold text-wood-800 text-center">
                  Tổng ST: {save.dailyDungeons.worldBossTotalDamage.toLocaleString('vi-VN')}
                </div>
                <div className="text-[9px] text-amber-800 font-bold text-center">
                  Lượt hôm nay: {Math.max(0, 3 - bossUsed)}/3
                </div>
              </div>
              <button
                id="btn-worldboss-fight"
                disabled={bossUsed >= 3}
                onClick={onChallengeWorldBoss}
                className="w-full py-2 rounded-xl htht-btn-orange disabled:opacity-40 text-xs"
              >
                Tấn Công Boss
              </button>
            </div>
          </div>
        )}

        {/* 2. TỔNG BỘ (NHIỆM VỤ ỦY THÁC 1★–7★ CÓ LÀM MỚI) */}
        {island === 'TONG_BO' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-black text-wood-900">
                  🏛️ Tổng Bộ Ủy Thác Hải Tặc (Nhiệm Vụ 1★ – 7★)
                </div>
                <div className="text-[10px] text-wood-700">
                  Làm mới bảng nhiệm vụ để săn Ủy Thác 6★–7★ thưởng nhiều Kim Cương & Đá Bảo Vật!
                </div>
              </div>
              <button
                onClick={onRefreshDispatchQuests}
                className="px-3 py-1.5 rounded-xl htht-btn-gold text-[10px] flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Làm Mới (50 KC)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {save.dispatchQuests.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl htht-parchment-card p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: q.stars }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-600" />
                      ))}
                    </div>
                    <div className="text-[11px] font-black text-wood-900 truncate mt-0.5">
                      {q.title}
                    </div>
                    <div className="text-[9px] font-bold text-emerald-800">
                      Thưởng:{' '}
                      {q.rewardDiamonds ? `+${q.rewardDiamonds} KC ` : ''}
                      {q.rewardTreasureStones ? `+${q.rewardTreasureStones} Đá BV ` : ''}
                      {q.rewardBeerMugs ? `+${q.rewardBeerMugs} Bia ` : ''}
                      {q.rewardHeroShards ? `+${q.rewardHeroShards} Mảnh` : ''}
                    </div>
                  </div>
                  <button
                    disabled={q.completed}
                    onClick={() => onCompleteDispatchQuest(q.id)}
                    className="px-2.5 py-1.5 rounded-lg htht-btn-green disabled:opacity-45 text-[10px] shrink-0"
                  >
                    {q.completed ? 'Hoàn Thành' : 'Ủy Thác'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. ĐẢO LUYỆN TẬP / THỬ THÁCH (3 ẢI CÀY BELI, ĐÁ EXP, MẢNH TƯỚNG) */}
        {island === 'DAO_LUYEN_TAP' && (
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { kind: 'BELI' as const, title: 'Kho Vàng Gran Tesoro', desc: 'Càn quét Vàng Beli & Đá Bảo Vật.', used: beliUsed, bossId: 'golden_tesoro' },
                { kind: 'EXP' as const, title: 'Trại Huấn Luyện Egghead', desc: 'Càn quét Đá EXP, Đá ĐP & Đá Luyện Hồn.', used: expUsed, bossId: 'vegapunk_stella' },
                { kind: 'SHARD' as const, title: 'Đảo Thử Thách Seraphim', desc: 'Càn quét Mảnh Vạn Năng & Đá Haki.', used: shardUsed, bossId: 's_hawk' },
              ]
            ).map((d) => {
              const left = Math.max(0, 3 - d.used);
              return (
                <div
                  key={d.kind}
                  className="rounded-xl htht-parchment-card p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <PirateAvatar heroId={d.bossId} size={50} />
                    <div>
                      <div className="text-xs font-black text-wood-900">{d.title}</div>
                      <div className="text-[10px] font-bold text-amber-800">Lượt: {left}/3</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-wood-700">{d.desc}</div>
                  <button
                    disabled={left <= 0}
                    onClick={() => onChallengeResourceDungeon(d.kind)}
                    className="w-full py-2 rounded-xl htht-btn-gold disabled:opacity-40 text-xs"
                  >
                    Khiêu Chiến
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. IMPEL DOWN / LEO ĐẬU THẦN */}
        {island === 'IMPEL_DOWN' && (
          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 space-y-2">
              <div className="text-sm font-black text-wood-900 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-red-600" />
                Nhà Ngục Impel Down • Tầng {save.impelDown.floor}
              </div>
              {[save.impelDown.floor + 2, save.impelDown.floor + 1, save.impelDown.floor].map((fl) => (
                <div
                  key={fl}
                  className={`rounded-xl px-3 py-2 border flex items-center justify-between ${
                    fl === save.impelDown.floor
                      ? 'bg-amber-200 border-amber-700 font-black'
                      : 'htht-parchment-card opacity-75'
                  }`}
                >
                  <span className="text-xs text-wood-900">Tầng {fl}</span>
                  <span className="text-[10px] text-emerald-800 font-bold">
                    +KC, Đá ĐP, Đá Luyện Hồn
                  </span>
                </div>
              ))}
            </div>

            <div className="col-span-7 rounded-xl htht-parchment-card p-3 space-y-2.5">
              <div className="text-xs font-black text-wood-900">
                Đội Cai Ngục Trấn Giữ Tầng {save.impelDown.floor} (LC: {impelCfg.recommendedPower.toLocaleString('vi-VN')})
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {impelCfg.enemies.map((e) => (
                  <div key={e.uid} className="flex flex-col items-center">
                    <PirateAvatar heroId={e.heroId} size={44} />
                    <span className="text-[9px] font-bold text-wood-800 mt-0.5">Lv.{e.level}</span>
                  </div>
                ))}
              </div>
              <button
                id="btn-impel-fight"
                onClick={onChallengeImpelDown}
                className="w-full py-2.5 rounded-xl htht-btn-orange text-xs flex items-center justify-center gap-1.5"
              >
                <Swords className="w-4 h-4" /> ĐỘT PHÁ TẦNG {save.impelDown.floor}
              </button>
            </div>
          </div>
        )}

        {/* 5. ĐẤU TRƯỜNG (ĐẠI CHIẾN HẢI TẶC, THÁNH CHIẾN MARINEFORD, ĐẤU TRƯỜNG CORRIDA & PVP CÂN BẰNG) */}
        {island === 'DAU_TRUONG' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'DAI_CHIEN', label: 'Đại Chiến Hải Tặc', icon: Trophy },
                    { id: 'MARINEFORD', label: 'Thánh Chiến Marineford', icon: Anchor },
                    { id: 'CORRIDA', label: 'Đấu Trường Corrida', icon: Crown },
                    { id: 'BALANCED', label: 'PvP Cân Bằng (E5•350)', icon: Scale },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      id={m.id === 'BALANCED' ? 'btn-arena-balanced-mode' : undefined}
                      onClick={() => setArenaMode(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
                        arenaMode === m.id ? 'htht-btn-gold' : 'htht-parchment-card'
                      }`}
                    >
                      <Icon className="w-3 h-3" /> {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="text-[10px] font-black text-wood-900 flex items-center gap-2">
                <span>Điểm: {save.arena.points} • Xu ĐT: {save.resources.arenaCoins}</span>
                {cloudRanks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] flex items-center gap-0.5">
                    <Cloud className="w-3 h-3" /> Cloud
                  </span>
                )}
              </div>
            </div>

            {arenaMode !== 'BALANCED' ? (
              <div className="grid grid-cols-2 gap-2">
                {opponents.map((opp) => (
                  <div
                    key={opp.id}
                    className="rounded-xl htht-parchment-card p-2.5 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-wood-900 truncate">
                          [{arenaMode === 'MARINEFORD' ? 'Marineford' : arenaMode === 'CORRIDA' ? 'Corrida' : 'Hạng'}] {opp.captainName}
                        </div>
                        <div className="text-[10px] text-wood-700">
                          {opp.crewName} • LC {opp.power.toLocaleString('vi-VN')}
                        </div>
                      </div>
                      <button
                        onClick={() => onChallengeArena(opp)}
                        className="px-3 py-1.5 rounded-lg htht-btn-orange text-[10px] shrink-0"
                      >
                        Khiêu Chiến
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-amber-700/20">
                      <div className="flex items-center gap-1">
                        {opp.enemies.slice(0, 6).map((u) => (
                          <PirateAvatar key={u.uid} heroId={u.heroId} size={28} />
                        ))}
                      </div>
                      <span className="text-[9px] font-black text-emerald-800">
                        +{opp.rewardDiamonds} KC
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-2.5">
                <div className="col-span-5 rounded-xl htht-parchment-card p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-wood-900 flex items-center gap-1 truncate">
                      <Sparkles className="w-3 h-3 text-amber-600" /> {balancedAura.name}
                    </span>
                    <button
                      id="btn-open-balanced-picker"
                      onClick={() => setShowBalancedPicker(true)}
                      className="px-2 py-1 rounded-lg htht-btn-gold text-[9px] flex items-center gap-1 shrink-0"
                    >
                      <Users className="w-3 h-3" /> Chọn ({balancedTeam.length}/6)
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((slot) => {
                      const hId = balancedTeam[slot];
                      return (
                        <button
                          key={slot}
                          onClick={() => setShowBalancedPicker(true)}
                          className="rounded-lg bg-amber-100/70 border border-amber-600/50 p-1 flex items-center gap-1 text-left"
                        >
                          {hId && heroMap[hId] ? (
                            <>
                              <PirateAvatar heroId={hId} size={32} />
                              <span className="text-[8px] font-black text-wood-900 truncate">
                                E5•350
                              </span>
                            </>
                          ) : (
                            <span className="text-[9px] text-wood-600">+ #{slot + 1}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      onClick={() =>
                        onUpdateBalancedTeam([
                          'emeth_joyboy',
                          'loki_elbaf',
                          'imu_sama',
                          'dragon_revo',
                          'garp_koby',
                          'nusjuro_bakotsu',
                        ])
                      }
                      className="px-2 py-0.5 rounded htht-btn-orange text-[9px]"
                    >
                      6 Tướng SP Mới
                    </button>
                    <button
                      onClick={() =>
                        onUpdateBalancedTeam([
                          'saturn_gyuki',
                          'warcury_fengxi',
                          'imu_sama',
                          'gorosei_five',
                          'mars_itsumade',
                          'jupeter_worm',
                        ])
                      }
                      className="px-2 py-0.5 rounded htht-btn-gold text-[9px]"
                    >
                      Full Ngũ Lão Tinh
                    </button>
                  </div>
                </div>

                <div className="col-span-7 grid grid-cols-2 gap-2">
                  {BALANCED_PVP_META_PRESETS.map((preset) => (
                    <div
                      key={preset.id}
                      className="rounded-xl htht-parchment-card p-2 flex flex-col justify-between gap-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black text-wood-900 truncate">
                          {preset.name}
                        </span>
                        <button
                          onClick={() => onChallengeBalancedPvp(preset)}
                          className="px-2.5 py-1 rounded-lg htht-btn-orange text-[9px] shrink-0"
                        >
                          Đấu Trí
                        </button>
                      </div>
                      <div className="text-[9px] text-wood-700 line-clamp-2">{preset.strategyDesc}</div>
                      <div className="flex items-center justify-between pt-1 border-t border-amber-700/20">
                        <div className="flex items-center gap-0.5">
                          {preset.teamIds.map((id) => (
                            <PirateAvatar key={id} heroId={id} size={22} />
                          ))}
                        </div>
                        <span className="text-[8px] font-black text-emerald-800">
                          +{preset.rewardDiamonds} KC
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. ĐẢO HOANG / PET */}
        {island === 'DAO_HOANG_PET' && (
          <div className="grid grid-cols-3 gap-2.5">
            {PET_TEMPLATES.map((pet) => {
              const lv = save.pets.unlockedLevels[pet.id] ?? 0;
              const isAct = save.pets.activePetId === pet.id;
              const cost = getPetUpgradeCost(Math.max(1, lv));
              return (
                <div
                  key={pet.id}
                  className="rounded-xl htht-parchment-card p-2.5 flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center gap-2">
                    <PetAvatarSvg petId={pet.id} size={46} />
                    <div>
                      <div className="text-xs font-black text-wood-900">{pet.name}</div>
                      <div className="text-[10px] font-bold text-amber-800">
                        {lv > 0 ? `Lv.${lv}/20` : `Mở: ${pet.unlockDiamonds} KC`}
                      </div>
                    </div>
                  </div>
                  <div className="text-[9px] text-wood-700 space-y-0.5">
                    <div>• {pet.openingDesc}</div>
                    <div>• {pet.pursuitDesc}</div>
                  </div>
                  <div className="flex gap-1.5">
                    {lv > 0 && !isAct && (
                      <button
                        onClick={() => onSelectActivePet(pet.id)}
                        className="flex-1 py-1 rounded-lg htht-btn-green text-[10px]"
                      >
                        Ra Trận
                      </button>
                    )}
                    <button
                      onClick={() => onUnlockOrUpgradePet(pet.id)}
                      className="flex-1 py-1 rounded-lg htht-btn-orange text-[10px]"
                    >
                      {lv === 0 ? 'Thu Phục' : `Nâng (${cost.soulRefineStones} LH)`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 7. VÒNG QUAY THƯỜNG & SIÊU CẤP */}
        {island === 'VONG_QUAY' && (
          <div className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 rounded-xl htht-parchment-card p-3 text-center space-y-2">
              <div className="flex justify-center gap-1.5">
                <button
                  onClick={() => setWheelTier('NORMAL')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                    wheelTier === 'NORMAL' ? 'htht-btn-gold' : 'bg-amber-100 text-wood-800'
                  }`}
                >
                  VQ Thường (1 Xu)
                </button>
                <button
                  onClick={() => setWheelTier('SUPER')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-black ${
                    wheelTier === 'SUPER' ? 'htht-btn-orange' : 'bg-amber-100 text-wood-800'
                  }`}
                >
                  VQ Siêu Cấp (3 Xu)
                </button>
              </div>
              <div className="text-xs font-black text-wood-900">
                Xu Vòng Quay Hiện Có: {save.resources.wheelCoins}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setWheelLogs(onSpinWheel(wheelTier, 1))}
                  className="py-2 rounded-xl htht-btn-gold text-xs"
                >
                  Quay x1
                </button>
                <button
                  onClick={() => setWheelLogs(onSpinWheel(wheelTier, 5))}
                  className="py-2 rounded-xl htht-btn-green text-xs"
                >
                  Quay x5
                </button>
              </div>
              <button
                onClick={onRefreshWheel}
                className="w-full py-1 rounded-lg bg-amber-200 border border-amber-600 text-[10px] font-black text-wood-900"
              >
                🔄 Làm Mới Bảng Thưởng
              </button>
            </div>

            <div className="col-span-7 rounded-xl htht-parchment-card p-3 space-y-2">
              <div className="text-xs font-black text-wood-900 flex items-center gap-1">
                <Coins className="w-4 h-4 text-amber-600" /> Bảng Thưởng & Lịch Sử Vòng Quay
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[9px] font-black text-center">
                <div className="p-2 rounded bg-amber-100 border border-amber-500">🧩 Mảnh Vạn Năng</div>
                <div className="p-2 rounded bg-amber-100 border border-amber-500">🩴 Dép / Bia</div>
                <div className="p-2 rounded bg-amber-100 border border-amber-500">💎 Kim Cương</div>
                <div className="p-2 rounded bg-amber-100 border border-amber-500">🔥 Đá Luyện Hồn</div>
              </div>
              {wheelLogs.length > 0 && (
                <div className="rounded-lg bg-emerald-100 border border-emerald-500 p-2 text-[10px] font-bold text-emerald-900 space-y-0.5">
                  {wheelLogs.map((l, idx) => (
                    <div key={idx}>✔ Nhận: {l}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Balanced PvP 6-Hero Free Picker Modal */}
      {showBalancedPicker && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col pt-safe pb-safe px-safe p-2">
          <div className="w-full h-full rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
            <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
              <span className="text-xs font-black text-amber-200">
                Chọn Tự Do 6 Tướng Đấu Trí Cân Bằng (E5 Lv.350) • {balancedTeam.length}/6
              </span>
              <button
                onClick={() => setShowBalancedPicker(false)}
                className="px-3 py-1 rounded-lg htht-btn-gold text-xs flex items-center gap-1"
              >
                <span>Xong</span> <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-3 py-1.5 bg-[#462610] flex items-center gap-1 overflow-x-auto">
              {(
                ['ALL', 'THONG_MINH', 'MINH_MAN', 'NHANH_NHEN', 'BEN_BI', 'CHINH_XAC', 'SINH_KHI'] as const
              ).map((fac) => (
                <button
                  key={fac}
                  onClick={() => setBalFactionFilter(fac)}
                  className={`px-2 py-0.5 rounded text-[10px] font-black ${
                    balFactionFilter === fac ? 'htht-btn-gold' : 'bg-[#2e180b] text-amber-100'
                  }`}
                >
                  {fac === 'ALL' ? 'Tất Cả' : FACTION_META[fac].short}
                </button>
              ))}
            </div>
            <div className="flex-1 htht-parchment p-2.5 pirate-scroll grid grid-cols-5 gap-2">
              {allHeroes
                .filter((h) => (balFactionFilter === 'ALL' ? true : h.faction === balFactionFilter))
                .map((h) => {
                  const slotPos = balancedTeam.indexOf(h.id);
                  const picked = slotPos !== -1;
                  return (
                    <button
                      key={h.id}
                      onClick={() => handleToggleBalancedHero(h.id)}
                      className={`relative rounded-xl p-1.5 text-left transition ${
                        picked
                          ? 'bg-amber-200 border-2 border-red-700 shadow'
                          : 'htht-parchment-card'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <PirateAvatar heroId={h.id} size={36} />
                        <div className="min-w-0">
                          <RarityBadge rarity={h.rarity} />
                          <div className="text-[8px] font-bold text-wood-700 flex items-center gap-0.5 mt-0.5">
                            <FactionIcon faction={h.faction} size={10} />
                            <StarDisplay stars={h.initialStars ?? 5} compact />
                          </div>
                        </div>
                      </div>
                      <div className="text-[9px] font-black text-wood-900 truncate mt-1">
                        {h.name}
                      </div>
                      {picked && (
                        <span className="absolute top-1 right-1 px-1 rounded bg-red-600 text-white text-[8px] font-black">
                          #{slotPos + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
