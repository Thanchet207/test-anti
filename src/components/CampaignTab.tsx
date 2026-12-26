import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  MapPin,
  Skull,
  Swords,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CAMPAIGN_CHAPTERS,
  getAfkRatesPerHour,
  getCampaignStageConfig,
} from '../data/campaigns';
import { computeTeamPower } from '../engine/stats';
import type { GameSaveState } from '../types/game';
import { PirateAvatar, StarDisplay } from './PirateAvatar';

interface CampaignTabProps {
  save: GameSaveState;
  onStartCampaignBattle: (chapter: number, stage: number) => void;
  onOpenFormation: () => void;
  onClaimAfk: () => void;
}

export const CampaignTab: React.FC<CampaignTabProps> = ({
  save,
  onStartCampaignBattle,
  onOpenFormation,
  onClaimAfk,
}) => {
  const [selectedChapter, setSelectedChapter] = useState(save.campaign.chapter);
  const [selectedStage, setSelectedStage] = useState(save.campaign.stage);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setSelectedChapter(save.campaign.chapter);
    setSelectedStage(save.campaign.stage);
  }, [save.campaign.chapter, save.campaign.stage]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const chapterMeta =
    CAMPAIGN_CHAPTERS.find((c) => c.id === selectedChapter) ?? CAMPAIGN_CHAPTERS[0];
  const stageCfg = getCampaignStageConfig(selectedChapter, selectedStage);
  const maxUnlockedGlobal = Math.min(80, save.campaign.maxClearedGlobalStage + 1);
  const isStageUnlocked = stageCfg.globalStage <= maxUnlockedGlobal;
  const isStageCleared = stageCfg.globalStage <= save.campaign.maxClearedGlobalStage;

  const teamPower = computeTeamPower(
    save.formation,
    save.ownedHeroes,
    save.equipment,
    save.customHeroes,
    save.guildTech,
    save.devilFruits
  );
  const rates = getAfkRatesPerHour(save.campaign.maxClearedGlobalStage);
  const elapsedSec = Math.max(
    0,
    Math.min(24 * 3600, Math.floor((nowMs - save.campaign.lastAfkTimestamp) / 1000))
  );
  const pendingBeli = Math.floor((rates.beliPerHour * elapsedSec) / 3600);

  return (
    <div className="h-full pirate-scroll p-2.5">
      <div className="grid grid-cols-12 gap-2.5 h-full items-start">
        {/* Left Column: 8 Chapters Map & 10 Stage Nodes + AFK Strip */}
        <div className="col-span-6 space-y-2.5">
          <div
            className={`rounded-2xl border border-amber-500/40 bg-gradient-to-b ${chapterMeta.oceanGradient} p-2.5 shadow-lg`}
          >
            <div className="flex items-center justify-between">
              <button
                disabled={selectedChapter <= 1}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedChapter((c) => Math.max(1, c - 1));
                  setSelectedStage(1);
                }}
                className="p-1.5 rounded-xl bg-ocean-950/75 border border-slate-700 disabled:opacity-30 text-amber-300"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center px-2 min-w-0">
                <div className="text-xs font-black text-amber-300 uppercase tracking-wide truncate">
                  {chapterMeta.name}
                </div>
                <div className="text-[10px] text-slate-300 truncate">{chapterMeta.subtitle}</div>
              </div>

              <button
                disabled={selectedChapter >= CAMPAIGN_CHAPTERS.length}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedChapter((c) => Math.min(CAMPAIGN_CHAPTERS.length, c + 1));
                  setSelectedStage(1);
                }}
                className="p-1.5 rounded-xl bg-ocean-950/75 border border-slate-700 disabled:opacity-30 text-amber-300"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* 10 Stage Nodes */}
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((st) => {
                const gIdx = (selectedChapter - 1) * 10 + st;
                const unlocked = gIdx <= maxUnlockedGlobal;
                const cleared = gIdx <= save.campaign.maxClearedGlobalStage;
                const isCurrent = selectedStage === st;
                const isBoss = st === 5 || st === 10;

                return (
                  <button
                    key={st}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedStage(st);
                    }}
                    className={`relative rounded-xl py-1.5 px-1 flex flex-col items-center justify-center border transition active:scale-95 ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 border-amber-200 font-black shadow-md'
                        : cleared
                          ? 'bg-emerald-950/70 border-emerald-500/45 text-emerald-200'
                          : unlocked
                            ? 'bg-ocean-900 border-amber-400/50 text-white'
                            : 'bg-ocean-950/60 border-slate-800 text-slate-500'
                    }`}
                  >
                    {isBoss ? (
                      <Skull className={`w-3.5 h-3.5 ${isCurrent ? 'text-slate-950' : 'text-red-400'}`} />
                    ) : cleared ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${isCurrent ? 'text-slate-950' : 'text-emerald-400'}`}
                      />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" />
                    )}
                    <span className="text-[11px] font-extrabold mt-0.5">
                      {selectedChapter}-{st}
                    </span>
                    {st === 10 && (
                      <span
                        className={`text-[8px] font-black uppercase ${
                          isCurrent ? 'text-red-900' : 'text-amber-300'
                        }`}
                      >
                        BOSS
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* AFK Strip */}
          <div className="rounded-xl ocean-panel border border-amber-500/30 p-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <Gift className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black text-amber-300 truncate">
                  Rương AFK: +{pendingBeli.toLocaleString('vi-VN')} Beli
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {rates.beliPerHour.toLocaleString('vi-VN')} Beli/h • {rates.shipStonesPerHour} Đá Tàu/h
                </div>
              </div>
            </div>
            <button
              onClick={onClaimAfk}
              disabled={pendingBeli <= 0}
              className="px-3 py-1.5 rounded-lg bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-black active:scale-95 transition shrink-0"
            >
              Nhận Ngay
            </button>
          </div>
        </div>

        {/* Right Column: Stage Enemy Preview & Battle Trigger */}
        <div className="col-span-6 rounded-2xl wood-panel border border-amber-500/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-white">
                  Ải {selectedChapter}-{selectedStage}
                </span>
                {stageCfg.isBossStage && (
                  <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black">
                    ẢI BOSS
                  </span>
                )}
                {isStageCleared && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                    Đã Vượt
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                LC đề nghị:{' '}
                <strong
                  className={
                    teamPower >= stageCfg.recommendedPower ? 'text-emerald-300' : 'text-red-300'
                  }
                >
                  {stageCfg.recommendedPower.toLocaleString('vi-VN')}
                </strong>{' '}
                (Bạn: {teamPower.toLocaleString('vi-VN')})
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">
              Đội Hình Trấn Giữ ({stageCfg.enemies.length} Tướng)
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {stageCfg.enemies.map((e) => (
                <div
                  key={e.uid}
                  className="rounded-xl bg-ocean-950/80 border border-slate-700/70 p-1 flex flex-col items-center"
                >
                  <PirateAvatar heroId={e.heroId} size={38} />
                  <span className="text-[9px] font-bold text-slate-200 mt-0.5">Lv.{e.level}</span>
                  <StarDisplay stars={e.stars} compact />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-ocean-950/75 border border-amber-500/20 p-2 flex flex-wrap items-center justify-between gap-1 text-[10px]">
            <span className="text-slate-400 font-semibold">Thưởng:</span>
            <div className="flex flex-wrap items-center gap-1.5 font-bold">
              <span className="text-amber-300">
                +{stageCfg.rewards.beli?.toLocaleString('vi-VN')} Beli
              </span>
              <span className="text-emerald-300">
                +{stageCfg.rewards.heroExp?.toLocaleString('vi-VN')} EXP
              </span>
              <span className="text-red-300">+{stageCfg.rewards.breakStones} Đá ĐP</span>
              <span className="text-sky-300">+{stageCfg.rewards.diamonds} KC</span>
              {stageCfg.rewards.soulRefineStones && (
                <span className="text-fuchsia-300">+{stageCfg.rewards.soulRefineStones} Đá LH</span>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-0.5">
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenFormation();
              }}
              className="px-3 py-2.5 rounded-xl bg-ocean-800 border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
            >
              <Users className="w-4 h-4" />
              <span>Đội Hình</span>
            </button>

            <button
              id="btn-campaign-fight"
              disabled={!isStageUnlocked}
              onClick={() => {
                soundEngine.playClick();
                onStartCampaignBattle(selectedChapter, selectedStage);
              }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-amber-400 disabled:opacity-35 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition shadow-lg"
            >
              <Swords className="w-4 h-4" />
              <span>
                {isStageUnlocked
                  ? `KHIÊU CHIẾN ẢI ${selectedChapter}-${selectedStage}`
                  : 'Vượt Ải Trước Để Mở'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
