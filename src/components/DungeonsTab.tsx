import React, { useEffect, useState } from 'react';
import {
  Cloud,
  Coins,
  Crown,
  Flame,
  Scale,
  Skull,
  Sparkles,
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
import { computeTeamPower, evaluateTeamAura } from '../engine/stats';
import { fetchCloudArenaLeaderboardSafely } from '../services/storage';
import type { FactionType, GameSaveState } from '../types/game';
import { FactionIcon, PirateAvatar, RarityBadge, StarDisplay } from './PirateAvatar';

interface DungeonsTabProps {
  save: GameSaveState;
  onChallengeImpelDown: () => void;
  onChallengeArena: (opponent: ArenaOpponent) => void;
  onUpdateBalancedTeam: (nextTeam: string[]) => void;
  onChallengeBalancedPvp: (preset: BalancedPvpMetaPreset) => void;
  onChallengeResourceDungeon: (kind: 'BELI' | 'EXP' | 'SHARD') => void;
  onChallengeWorldBoss: () => void;
}

export const DungeonsTab: React.FC<DungeonsTabProps> = ({
  save,
  onChallengeImpelDown,
  onChallengeArena,
  onUpdateBalancedTeam,
  onChallengeBalancedPvp,
  onChallengeResourceDungeon,
  onChallengeWorldBoss,
}) => {
  const [subTab, setSubTab] = useState<'IMPEL_DOWN' | 'ARENA' | 'DAILY' | 'WORLD_BOSS'>('IMPEL_DOWN');
  const [arenaMode, setArenaMode] = useState<'RANKED' | 'BALANCED'>('RANKED');
  const [showBalancedPicker, setShowBalancedPicker] = useState(false);
  const [balFactionFilter, setBalFactionFilter] = useState<FactionType | 'ALL'>('ALL');
  const [cloudRanks, setCloudRanks] = useState<{ id: string; captainName: string; points: number }[]>(
    []
  );

  useEffect(() => {
    if (subTab === 'ARENA') {
      void fetchCloudArenaLeaderboardSafely().then(setCloudRanks);
    }
  }, [subTab]);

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

  const leaderboard = [
    ...opponents.map((o) => ({
      id: o.id,
      name: o.captainName,
      points: o.points,
      isPlayer: false,
    })),
    ...cloudRanks.map((c) => ({
      id: `cloud_${c.id}`,
      name: `[Cloud] ${c.captainName}`,
      points: c.points,
      isPlayer: false,
    })),
    {
      id: 'player',
      name: save.captainName,
      points: save.arena.points,
      isPlayer: true,
    },
  ].sort((a, b) => b.points - a.points);

  const playerRank = leaderboard.findIndex((x) => x.isPlayer) + 1;
  const balancedTeam = save.balancedPvp.selectedTeam;
  const balancedAura = evaluateTeamAura(balancedTeam, save.customHeroes);

  const handleToggleBalancedHero = (heroId: string) => {
    soundEngine.playClick();
    if (balancedTeam.includes(heroId)) {
      if (balancedTeam.length <= 1) return;
      onUpdateBalancedTeam(balancedTeam.filter((id) => id !== heroId));
    } else {
      if (balancedTeam.length >= 6) {
        onUpdateBalancedTeam([...balancedTeam.slice(0, 5), heroId]);
      } else {
        onUpdateBalancedTeam([...balancedTeam, heroId]);
      }
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Slim Landscape 4 Sub-Activities Bar */}
      <div className="px-3 py-1.5 bg-ocean-900/80 border-b border-slate-800 grid grid-cols-4 gap-2 shrink-0">
        <button
          id="btn-subtab-impel"
          onClick={() => {
            soundEngine.playClick();
            setSubTab('IMPEL_DOWN');
          }}
          className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            subTab === 'IMPEL_DOWN'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'bg-ocean-950 text-slate-300 border border-slate-800'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>Impel Down</span>
        </button>

        <button
          id="btn-subtab-arena"
          onClick={() => {
            soundEngine.playClick();
            setSubTab('ARENA');
          }}
          className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            subTab === 'ARENA'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'bg-ocean-950 text-slate-300 border border-slate-800'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          <span>Đấu Trường</span>
        </button>

        <button
          id="btn-subtab-daily"
          onClick={() => {
            soundEngine.playClick();
            setSubTab('DAILY');
          }}
          className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            subTab === 'DAILY'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'bg-ocean-950 text-slate-300 border border-slate-800'
          }`}
        >
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>PB Tài Nguyên</span>
        </button>

        <button
          id="btn-subtab-boss"
          onClick={() => {
            soundEngine.playClick();
            setSubTab('WORLD_BOSS');
          }}
          className={`py-1.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            subTab === 'WORLD_BOSS'
              ? 'bg-red-600 text-white shadow'
              : 'bg-ocean-950 text-slate-300 border border-slate-800'
          }`}
        >
          <Skull className="w-3.5 h-3.5 shrink-0" />
          <span>Boss Thế Giới</span>
        </button>
      </div>

      <div className="flex-1 pirate-scroll p-2.5">
        {/* 1. NHÀ NGỤC IMPEL DOWN (2-COLUMN LANDSCAPE) */}
        {subTab === 'IMPEL_DOWN' && (
          <div className="rounded-2xl wood-panel border border-red-500/45 p-3 grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black text-red-300 uppercase">
                    Đại Ngục Ngầm Vô Tận
                  </span>
                  <h2 className="text-sm font-black text-white">
                    Impel Down • Tầng {save.impelDown.floor}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-[9px] text-slate-300">LC Đề Nghị</div>
                  <div
                    className={`text-xs font-black ${
                      teamPower >= impelCfg.recommendedPower ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {impelCfg.recommendedPower.toLocaleString('vi-VN')}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {[save.impelDown.floor + 2, save.impelDown.floor + 1, save.impelDown.floor].map(
                  (fl) => {
                    const isCurrent = fl === save.impelDown.floor;
                    const isMilestone = fl % 5 === 0;
                    return (
                      <div
                        key={fl}
                        className={`rounded-xl px-2.5 py-1.5 flex items-center justify-between border ${
                          isCurrent
                            ? 'bg-red-950/60 border-amber-400'
                            : 'bg-ocean-950/60 border-slate-800 opacity-65'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                              isCurrent
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {fl}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-white truncate">
                              Địa Ngục Tầng {fl} {isMilestone ? '• Boss Magellan' : ''}
                            </div>
                            <div className="text-[9px] text-amber-200 truncate">
                              KC, Đá ĐP, Đá Luyện Hồn, Đá Haki & Rương L3
                            </div>
                          </div>
                        </div>
                        {isMilestone && (
                          <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[8px] font-black shrink-0">
                            MỐC 5
                          </span>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            <div className="col-span-7 space-y-2.5">
              <div>
                <div className="text-[10px] font-bold text-slate-300 uppercase mb-1.5">
                  Đội Cai Ngục Trấn Giữ Tầng {save.impelDown.floor}
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {impelCfg.enemies.map((e) => (
                    <div
                      key={e.uid}
                      className="rounded-xl bg-ocean-950/85 border border-slate-700/70 p-1.5 flex flex-col items-center"
                    >
                      <PirateAvatar heroId={e.heroId} size={44} />
                      <span className="text-[9px] font-bold text-slate-200 mt-1">
                        Lv.{e.level}
                      </span>
                      <StarDisplay stars={e.stars} compact />
                    </div>
                  ))}
                </div>
              </div>

              <button
                id="btn-impel-fight"
                onClick={() => {
                  soundEngine.playClick();
                  onChallengeImpelDown();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-2 active:scale-95 transition shadow-lg"
              >
                <Swords className="w-4 h-4" />
                <span>ĐỘT PHÁ TẦNG {save.impelDown.floor}</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. ĐẤU TRƯỜNG HẢI TẶC (XẾP HẠNG + CHẾ ĐỘ PVP CÂN BẰNG E5 Lv.350) */}
        {subTab === 'ARENA' && (
          <div className="space-y-2">
            {/* Compact Top Row: Mode Switcher + Summary */}
            <div className="rounded-xl wood-panel border border-amber-400/45 px-3 py-2 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setArenaMode('RANKED');
                  }}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-black border flex items-center gap-1.5 transition ${
                    arenaMode === 'RANKED'
                      ? 'bg-amber-500 text-slate-950 border-amber-200 shadow'
                      : 'bg-ocean-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Đấu Xếp Hạng</span>
                </button>

                <button
                  id="btn-arena-balanced-mode"
                  onClick={() => {
                    soundEngine.playClick();
                    setArenaMode('BALANCED');
                  }}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-black border flex items-center gap-1.5 transition ${
                    arenaMode === 'BALANCED'
                      ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white border-amber-200 shadow'
                      : 'bg-ocean-950 text-fuchsia-200 border-fuchsia-500/40'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>PvP Cân Bằng (E5 Lv.350)</span>
                </button>
              </div>

              {arenaMode === 'RANKED' ? (
                <div className="flex items-center gap-2 text-[11px]">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span className="text-slate-200">
                    Hạng <strong className="text-amber-300">#{playerRank}</strong> • Điểm:{' '}
                    <strong className="text-amber-300">{save.arena.points}</strong> • Xu ĐT:{' '}
                    <strong className="text-emerald-300">{save.resources.arenaCoins}</strong>
                  </span>
                  {cloudRanks.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold flex items-center gap-1">
                      <Cloud className="w-3 h-3" /> Cloud
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-amber-200 font-bold">
                  Chuẩn Hóa {allHeroes.length} Tướng E5 Lv.350 • Đã Thắng:{' '}
                  <strong className="text-amber-300">{save.balancedPvp.wins} Trận</strong>
                </div>
              )}
            </div>

            {arenaMode === 'RANKED' ? (
              <div className="grid grid-cols-2 gap-2">
                {opponents.map((opp, index) => (
                  <div
                    key={opp.id}
                    className="rounded-xl ocean-panel border border-slate-700/80 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black shrink-0">
                            #{opponents.length - index}
                          </span>
                          <span className="text-xs font-black text-white truncate">
                            {opp.captainName}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {opp.crewName} • <strong className="text-amber-200">{opp.points} Điểm</strong>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          onChallengeArena(opp);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 text-white text-[11px] font-black flex items-center gap-1 shrink-0 active:scale-95 transition shadow"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Đấu</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800">
                      <div className="flex items-center gap-1">
                        {opp.enemies.slice(0, 6).map((u) => (
                          <PirateAvatar key={u.uid} heroId={u.heroId} size={28} />
                        ))}
                      </div>
                      <div className="text-right text-[9px]">
                        <div className="font-black text-amber-300">
                          LC {opp.power.toLocaleString('vi-VN')}
                        </div>
                        <div className="text-emerald-300">
                          +{opp.rewardDiamonds} KC, +{opp.rewardArenaCoins} Xu
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* CHẾ ĐỘ ĐẤU TRÍ CÂN BẰNG (2-COLUMN WIDESCREEN) */
              <div className="grid grid-cols-12 gap-2.5">
                {/* Left (5 cols): Free 6-Hero Lineup + Quick Meta Presets */}
                <div className="col-span-5 rounded-xl wood-panel border border-fuchsia-400/60 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black text-amber-300 flex items-center gap-1 truncate">
                      <Sparkles className="w-3 h-3 shrink-0" /> {balancedAura.name}
                    </span>
                    <button
                      id="btn-open-balanced-picker"
                      onClick={() => setShowBalancedPicker(true)}
                      className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-1 shrink-0 active:scale-95"
                    >
                      <Users className="w-3 h-3" /> Chọn 6 Tướng ({balancedTeam.length}/6)
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((slot) => {
                      const hId = balancedTeam[slot];
                      return (
                        <button
                          key={slot}
                          onClick={() => setShowBalancedPicker(true)}
                          className="rounded-xl bg-ocean-950/90 border border-fuchsia-400/40 p-1.5 flex items-center gap-1.5 text-left"
                        >
                          {hId && heroMap[hId] ? (
                            <>
                              <PirateAvatar heroId={hId} size={34} />
                              <div className="min-w-0">
                                <div className="text-[9px] font-black text-white truncate">
                                  {heroMap[hId].name}
                                </div>
                                <div className="text-[8px] font-bold text-amber-300">
                                  #{slot + 1} • E5•350
                                </div>
                              </div>
                            </>
                          ) : (
                            <div className="h-[34px] w-full flex items-center justify-center text-slate-500 text-xs font-bold">
                              + Ô #{slot + 1}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick 1-Tap Meta Loadouts */}
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800">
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
                      className="px-2 py-1 rounded bg-fuchsia-950 border border-fuchsia-400/50 text-[9px] font-black text-amber-200"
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
                      className="px-2 py-1 rounded bg-red-950 border border-red-400/50 text-[9px] font-black text-amber-200"
                    >
                      Full Ngũ Lão Tinh
                    </button>
                    <button
                      onClick={() =>
                        onUpdateBalancedTeam([
                          'garp_koby',
                          'katakuri_v2',
                          'shanks_red',
                          'saint_gunko',
                          'roger_whitebeard',
                          'vegapunk_stella',
                        ])
                      }
                      className="px-2 py-1 rounded bg-sky-950 border border-sky-400/50 text-[9px] font-black text-sky-200"
                    >
                      Meta Điểm Huyệt
                    </button>
                  </div>
                </div>

                {/* Right (7 cols): Smart AI Meta Opponents (2-col grid) */}
                <div className="col-span-7 grid grid-cols-2 gap-2">
                  {BALANCED_PVP_META_PRESETS.map((preset) => (
                    <div
                      key={preset.id}
                      className="rounded-xl ocean-panel border border-fuchsia-400/35 p-2.5 flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-black text-amber-300 truncate">
                            {preset.name}
                          </span>
                          <button
                            onClick={() => {
                              soundEngine.playClick();
                              onChallengeBalancedPvp(preset);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white text-[10px] font-black flex items-center gap-1 shrink-0 active:scale-95 transition shadow"
                          >
                            <Swords className="w-3 h-3" />
                            <span>Đấu Trí</span>
                          </button>
                        </div>
                        <div className="text-[9px] text-slate-300 mt-0.5 line-clamp-2">
                          {preset.strategyDesc}
                        </div>
                      </div>

                      <div className="pt-1 border-t border-slate-800 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-0.5 min-w-0">
                          {preset.teamIds.map((id) => (
                            <PirateAvatar key={id} heroId={id} size={22} />
                          ))}
                        </div>
                        <span className="text-[8px] font-bold text-emerald-300 shrink-0">
                          +{preset.rewardDiamonds} KC • +{preset.rewardSoulStones} LH
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. PHÓ BẢN TÀI NGUYÊN HẰNG NGÀY (3-COLUMN WIDESCREEN) */}
        {subTab === 'DAILY' && (
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                {
                  kind: 'BELI' as const,
                  title: 'Kho Vàng Gran Tesoro',
                  desc: 'Nhận lượng lớn Vàng Beli & Đá Bảo Vật mỗi ngày.',
                  used: beliUsed,
                  bossId: 'golden_tesoro',
                },
                {
                  kind: 'EXP' as const,
                  title: 'Trại Huấn Luyện Egghead',
                  desc: 'Nhận Đá EXP, Đá Đột Phá & Đá Luyện Hồn thăng cấp.',
                  used: expUsed,
                  bossId: 'vegapunk_stella',
                },
                {
                  kind: 'SHARD' as const,
                  title: 'Đảo Thử Thách Seraphim',
                  desc: 'Nhận Mảnh Tướng Vạn Năng, Đá Haki & Xu Băng.',
                  used: shardUsed,
                  bossId: 's_hawk',
                },
              ]
            ).map((d) => {
              const left = Math.max(0, 3 - d.used);
              return (
                <div
                  key={d.kind}
                  className="rounded-2xl ocean-panel border border-amber-500/35 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <PirateAvatar heroId={d.bossId} size={52} />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white">{d.title}</div>
                      <div className="text-[10px] text-amber-300 font-bold mt-0.5">
                        Lượt hôm nay: {left}/3
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-300 leading-snug">{d.desc}</div>
                  <button
                    disabled={left <= 0}
                    onClick={() => {
                      soundEngine.playClick();
                      onChallengeResourceDungeon(d.kind);
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500 disabled:opacity-35 text-slate-950 text-xs font-black active:scale-95 transition"
                  >
                    Càn Quét Ngay
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. SĂN BOSS THẾ GIỚI (2-COLUMN WIDESCREEN) */}
        {subTab === 'WORLD_BOSS' && (
          <div className="rounded-2xl wood-panel border-2 border-red-500/60 p-3 grid grid-cols-12 gap-3 items-center">
            <div className="col-span-6 space-y-2">
              <div>
                <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[9px] font-black uppercase">
                  Đêm Hội Lửa Onigashima
                </span>
                <h2 className="text-sm font-black text-white mt-1">
                  Liên Minh Tứ Hoàng: Kaido & Big Mom
                </h2>
              </div>

              <div className="flex items-center justify-around py-1 bg-ocean-950/60 rounded-xl border border-red-500/30 p-2">
                {bossCfg.enemies.map((b) => (
                  <div key={b.uid} className="flex flex-col items-center">
                    <PirateAvatar heroId={b.heroId} size={50} />
                    <span className="text-[9px] font-black text-red-300 mt-1 max-w-[68px] truncate">
                      {b.name.replace('[BOSS] ', '')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-6 space-y-2.5">
              <div className="rounded-xl bg-ocean-950/85 border border-amber-400/40 p-3 text-center">
                <div className="flex items-center justify-between text-[10px] text-slate-300 mb-1">
                  <span>Tổng Sát Thương Tích Lũy</span>
                  <span className="text-amber-300 font-black">
                    Lượt: {Math.max(0, 3 - bossUsed)}/3
                  </span>
                </div>
                <div className="text-xl font-black text-amber-300">
                  {save.dailyDungeons.worldBossTotalDamage.toLocaleString('vi-VN')}
                </div>
                <div className="text-[10px] text-emerald-300 mt-1">
                  Nhận Kim Cương, Beli, Đá Haki, Đá Tàu & Xu Băng theo sát thương!
                </div>
              </div>

              <button
                id="btn-worldboss-fight"
                disabled={bossUsed >= 3}
                onClick={() => {
                  soundEngine.playClick();
                  onChallengeWorldBoss();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 disabled:opacity-40 text-white text-xs font-black flex items-center justify-center gap-2 active:scale-95 transition shadow-xl"
              >
                <Swords className="w-4 h-4" />
                <span>{bossUsed < 3 ? 'TẤN CÔNG BOSS THẾ GIỚI' : 'ĐÃ HẾT LƯỢT HÔM NAY'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FULLSCREEN LANDSCAPE FREE PICK 6 HEROES MODAL FOR BALANCED PVP (ALL 77+ HEROES AT E5 Lv.350) */}
      {showBalancedPicker && (
        <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-1.5 bg-ocean-900 border-b border-fuchsia-400/40 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <h3 className="text-xs font-black text-amber-300 uppercase shrink-0">
                Chọn Tự Do 6 Tướng (E5 Lv.350)
              </h3>
              <span className="text-[10px] text-slate-300 truncate">
                Đã chọn: <strong className="text-fuchsia-300">{balancedTeam.length}/6</strong> (Ô 1–2 Hàng Trước, 3–6 Hàng Sau)
              </span>
            </div>
            <button
              onClick={() => setShowBalancedPicker(false)}
              className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1"
            >
              <span>Xong</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Top Bar: 6 Selected Slots + Faction Filter Inline */}
          <div className="px-3 py-1.5 bg-ocean-900/60 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const id = balancedTeam[idx];
                return (
                  <button
                    key={idx}
                    onClick={() => id && handleToggleBalancedHero(id)}
                    className="rounded-lg bg-ocean-950 px-1.5 py-1 flex items-center gap-1 border border-amber-400/40"
                  >
                    {id && heroMap[id] ? (
                      <>
                        <PirateAvatar heroId={id} size={28} />
                        <span className="text-[9px] font-black text-amber-300">#{idx + 1}</span>
                      </>
                    ) : (
                      <span className="h-[28px] px-2 flex items-center text-[9px] text-slate-500">
                        #{idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {(
                [
                  'ALL',
                  'THONG_MINH',
                  'MINH_MAN',
                  'NHANH_NHEN',
                  'BEN_BI',
                  'CHINH_XAC',
                  'SINH_KHI',
                ] as const
              ).map((fac) => (
                <button
                  key={fac}
                  onClick={() => setBalFactionFilter(fac)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black shrink-0 ${
                    balFactionFilter === fac
                      ? 'bg-fuchsia-500 text-white'
                      : 'bg-ocean-900 text-slate-300 border border-slate-800'
                  }`}
                >
                  {fac === 'ALL' ? 'Tất Cả' : FACTION_META[fac].short}
                </button>
              ))}
            </div>
          </div>

          {/* 5-Column Full Widescreen 77+ Hero Grid */}
          <div className="flex-1 pirate-scroll p-2.5">
            <div className="grid grid-cols-4 md:grid-cols-5 gap-2">
              {allHeroes
                .filter((h) =>
                  balFactionFilter === 'ALL' ? true : h.faction === balFactionFilter
                )
                .sort((a, b) => (a.isExpansionL3 === b.isExpansionL3 ? 0 : a.isExpansionL3 ? -1 : 1))
                .map((h) => {
                  const slotPos = balancedTeam.indexOf(h.id);
                  const picked = slotPos !== -1;
                  return (
                    <button
                      key={h.id}
                      onClick={() => handleToggleBalancedHero(h.id)}
                      className={`relative rounded-xl p-2 text-left border transition active:scale-95 ${
                        picked
                          ? 'bg-fuchsia-950/60 border-amber-300'
                          : 'bg-ocean-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <PirateAvatar heroId={h.id} size={38} />
                        <div className="min-w-0">
                          <RarityBadge rarity={h.rarity} />
                          <div className="text-[9px] text-slate-300 mt-0.5 flex items-center gap-0.5">
                            <FactionIcon faction={h.faction} size={10} />
                            <span className="truncate">{CLASS_META[h.heroClass].short}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] font-black text-white truncate mt-1">
                        {h.name}
                      </div>
                      {picked && (
                        <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black">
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
