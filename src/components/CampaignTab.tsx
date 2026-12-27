import React, { useEffect, useState } from 'react';
import { ArrowLeft, Gift, Skull, Sparkles, Swords, Users, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CAMPAIGN_CHAPTERS,
  getAfkRatesPerHour,
  getCampaignStageConfig,
} from '../data/campaigns';
import { getHeroMap } from '../data/heroes';
import type { GameSaveState } from '../types/game';
import { PirateSprite2D } from './PirateAvatar';

export interface CampaignTabProps {
  save: GameSaveState;
  onBackToLobby: () => void;
  onStartCampaignBattle: (chapter: number, stage: number) => void;
  onOpenFormation: () => void;
  onClaimAfk: () => void;
  onQuickAfk: () => void;
}

/**
 * Màn Hình Vượt Ải Chuẩn Bản Gốc (Boong Tàu Gỗ 16:9):
 * - Boong tàu gỗ phối cảnh trên đại dương với 3 tướng chạy liên tục trên boong
 * - Rương AFK bên góc phải hiển thị tốc độ +Beli/phút, +Đá EXP/phút, +EXP/phút
 * - Dải bản đồ ải ngang bên dưới (X-1 -> X-2 -> ... -> X-10)
 * - Nút vàng nổi "Vượt ải" ở chính giữa đáy
 */
export const CampaignTab: React.FC<CampaignTabProps> = ({
  save,
  onBackToLobby,
  onStartCampaignBattle,
  onOpenFormation,
  onClaimAfk,
  onQuickAfk,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<number>(save.campaign.chapter);
  const [selectedStage, setSelectedStage] = useState<number>(save.campaign.stage);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    setSelectedChapter(save.campaign.chapter);
    setSelectedStage(save.campaign.stage);
  }, [save.campaign.chapter, save.campaign.stage]);

  useEffect(() => {
    const t = window.setInterval(() => setNowTs(Date.now()), 2000);
    return () => window.clearInterval(t);
  }, []);

  const heroMap = getHeroMap(save.customHeroes);
  const chMeta =
    CAMPAIGN_CHAPTERS.find((c) => c.id === selectedChapter) ?? CAMPAIGN_CHAPTERS[0];
  const stageCfg = getCampaignStageConfig(selectedChapter, selectedStage);

  const ratesHour = getAfkRatesPerHour(save.campaign.maxClearedGlobalStage);
  const beliPerMin = Math.max(12, Math.round(ratesHour.beliPerHour / 60));
  const heroExpPerMin = Math.max(10, Math.round(ratesHour.expPerHour / 60));
  const capExpPerMin = Math.max(6, Math.round(ratesHour.beliPerHour / 120));

  const elapsedSec = Math.max(
    0,
    Math.min(24 * 3600, Math.floor((nowTs - save.campaign.lastAfkTimestamp) / 1000))
  );
  const pendingBeli = Math.floor((ratesHour.beliPerHour * elapsedSec) / 3600);
  const pendingExp = Math.floor((ratesHour.expPerHour * elapsedSec) / 3600);

  // Pick 3 active heroes from formation to run continuously on the wooden ship deck!
  const runners = save.formation
    .filter((id): id is string => Boolean(id && heroMap[id]))
    .slice(0, 3);
  if (runners.length === 0) runners.push('luffy_snakeman');

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between select-none">
      {/* ==================== LAYER 0: MOVING OCEAN & WOODEN SHIP DECK BACKGROUND ==================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Ocean Sky */}
        <div
          className="absolute inset-x-0 top-0 h-[48%]"
          style={{
            background: 'linear-gradient(180deg, #1d74d8 0%, #38bdf8 65%, #bae6fd 100%)',
          }}
        />
        {/* Moving Sea Horizon */}
        <div
          className="absolute inset-x-0 top-[38%] h-[18%]"
          style={{
            background: 'linear-gradient(180deg, #0369a1 0%, #0284c7 60%, #38bdf8 100%)',
          }}
        />

        {/* Ship Wooden Railing & Mast */}
        <div className="absolute inset-x-0 top-[47%] h-[18px] bg-[#6b3e1e] border-y-2 border-[#3b1d09]" />
        <div className="absolute inset-x-0 top-[51%] h-[8px] bg-[#522e14]" />
        <div className="absolute left-[14%] top-0 w-4 h-[52%] bg-[#5a3216] border-x border-[#2e180b]" />

        {/* Wooden Plank Deck Floor */}
        <div
          className="absolute inset-x-0 bottom-0 h-[48%]"
          style={{
            backgroundImage:
              'linear-gradient(180deg, #9a6034 0%, #7c4923 55%, #5c3316 100%), repeating-linear-gradient(0deg, rgba(0,0,0,0.14) 0px, rgba(0,0,0,0.14) 2px, transparent 2px, transparent 22px)',
          }}
        />
      </div>

      {/* ==================== TOP BAR: BACK TO BEACH LOBBY + CHAPTER SELECTOR ==================== */}
      <div className="relative z-20 pt-safe px-safe flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            id="btn-campaign-back"
            onClick={() => {
              soundEngine.playClick();
              onBackToLobby();
            }}
            className="px-2.5 py-1 rounded-xl htht-wood-frame text-amber-100 text-xs font-black flex items-center gap-1 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Sảnh Chính</span>
          </button>

          <div className="px-3 py-1 rounded-xl htht-wood-frame text-xs font-black text-amber-200">
            {chMeta.name} • Ải {selectedChapter}-{selectedStage}
          </div>
        </div>

        {/* 8 Chapters Quick Selector */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {CAMPAIGN_CHAPTERS.map((ch) => {
            const unlocked = save.campaign.maxClearedGlobalStage >= (ch.id - 1) * 10;
            const active = ch.id === selectedChapter;
            return (
              <button
                key={ch.id}
                disabled={!unlocked}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedChapter(ch.id);
                  setSelectedStage(1);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black transition ${
                  active
                    ? 'htht-btn-gold'
                    : unlocked
                      ? 'bg-[#4e2b13] text-amber-100 border border-[#d9a441]'
                      : 'bg-black/50 text-slate-400 border border-slate-700 opacity-50'
                }`}
              >
                Ch.{ch.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== CENTER WOODEN DECK: 3 CONTINUOUSLY RUNNING HEROES + AFK CHEST RIGHT ==================== */}
      <div className="relative z-10 flex-1 min-h-0 px-safe flex items-center justify-between">
        {/* Left/Center Wooden Deck: 3 Chibi 3D Heroes Running Continuously Forward */}
        <div className="relative flex-1 h-full flex items-end justify-center pb-4 gap-5">
          {runners.map((hId, idx) => {
            const oh = save.ownedHeroes[hId];
            const tpl = heroMap[hId];
            return (
              <div
                key={`${hId}_${idx}`}
                style={{ animationDelay: `${idx * 140}ms` }}
                className="relative flex flex-col items-center animate-run-bob"
              >
                <span className="px-1.5 py-[1px] rounded-full bg-black/60 border border-amber-300/60 text-[8px] font-black text-amber-200 mb-0.5">
                  {tpl?.name.split(' (')[0]}
                </span>
                <PirateSprite2D
                  heroId={hId}
                  skinId={oh?.equippedSkinId}
                  width={62}
                  height={82}
                />
                {/* Running Dust Puffs on Deck */}
                <div className="flex items-center gap-1 -mt-1 opacity-70">
                  <span className="w-2.5 h-1.5 rounded-full bg-amber-100/80 animate-ping" />
                  <span className="w-4 h-1.5 rounded-full bg-black/35" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Corner: RƯƠNG AFK + LIVE RATES (+Beli/phút, +Đá EXP/phút, +EXP/phút) */}
        <div className="w-[218px] shrink-0 rounded-2xl htht-wood-frame p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-amber-200 flex items-center gap-1">
              <Gift className="w-4 h-4 text-amber-300 animate-chest-shake" />
              Rương Kho Báu AFK
            </span>
            <span className="text-[9px] font-bold text-emerald-300">
              {Math.floor(elapsedSec / 60)}p tích lũy
            </span>
          </div>

          <div className="rounded-xl htht-parchment p-2 space-y-0.5 text-[10px] font-black text-wood-900">
            <div className="flex justify-between">
              <span>🪙 Vàng Beli:</span>
              <span className="text-amber-800">+{beliPerMin.toLocaleString('vi-VN')}/phút</span>
            </div>
            <div className="flex justify-between">
              <span>🧪 Đá EXP Tướng:</span>
              <span className="text-emerald-800">+{heroExpPerMin.toLocaleString('vi-VN')}/phút</span>
            </div>
            <div className="flex justify-between">
              <span>⭐ EXP Cấp Độ:</span>
              <span className="text-blue-800">+{capExpPerMin.toLocaleString('vi-VN')}/phút</span>
            </div>
          </div>

          <div className="text-[9px] text-amber-100 font-bold flex justify-between px-0.5">
            <span>Chờ nhận:</span>
            <span className="text-amber-300">
              +{pendingBeli.toLocaleString('vi-VN')} B • +{pendingExp.toLocaleString('vi-VN')} EXP
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              id="btn-campaign-claim-afk"
              onClick={onClaimAfk}
              className="py-1.5 rounded-lg htht-btn-gold text-[10px] active:scale-95"
            >
              Nhận Rương
            </button>
            <button
              id="btn-campaign-quick-afk"
              onClick={onQuickAfk}
              className="py-1.5 rounded-lg htht-btn-green text-[10px] flex items-center justify-center gap-0.5 active:scale-95"
            >
              <Zap className="w-3 h-3" /> Nhanh 2H
            </button>
          </div>
        </div>
      </div>

      {/* ==================== BOTTOM STRIP: HORIZONTAL STAGE NODE MAP (X-1 -> X-10) + GOLD "VƯỢT ẢI" BUTTON ==================== */}
      <div className="relative z-20 pb-safe px-safe space-y-1.5">
        {/* Horizontal Stage Nodes Strip */}
        <div className="rounded-xl bg-black/55 backdrop-blur-[2px] border border-[#d9a441] px-3 py-1.5 flex items-center justify-between gap-1 overflow-x-auto">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((st) => {
            const gStage = (selectedChapter - 1) * 10 + st;
            const cleared = gStage <= save.campaign.maxClearedGlobalStage;
            const playable = gStage <= save.campaign.maxClearedGlobalStage + 1;
            const isSel = st === selectedStage;
            const isBoss = st === 5 || st === 10;

            return (
              <React.Fragment key={st}>
                <button
                  disabled={!playable}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedStage(st);
                  }}
                  className={`px-2 py-1 rounded-xl border flex items-center gap-1 shrink-0 transition active:scale-95 ${
                    isSel
                      ? 'htht-btn-gold border-white scale-105'
                      : cleared
                        ? 'bg-emerald-900/80 text-emerald-200 border-emerald-400/60'
                        : playable
                          ? 'bg-amber-900/80 text-amber-200 border-amber-400 animate-pulse'
                          : 'bg-slate-900/70 text-slate-500 border-slate-700 opacity-50'
                  }`}
                >
                  {isBoss && <Skull className="w-3 h-3 text-red-600 shrink-0" />}
                  <span className="text-[10px] font-black">
                    {selectedChapter}-{st}
                  </span>
                </button>
                {st < 10 && <span className="text-amber-400/60 text-[10px] font-black">➔</span>}
              </React.Fragment>
            );
          })}
        </div>

        {/* Bottom Center Action Row: Đội Hình + Nút Vàng Lớn "VƯỢT ẢI" + Preview Thưởng */}
        <div className="flex items-center justify-between gap-3 pb-1">
          <button
            onClick={onOpenFormation}
            className="px-3 py-2 rounded-xl htht-wood-frame text-amber-100 text-xs font-black flex items-center gap-1.5 active:scale-95"
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>Xếp Đội Hình</span>
          </button>

          <button
            id="btn-start-stage-battle"
            onClick={() => {
              soundEngine.playClick();
              onStartCampaignBattle(selectedChapter, selectedStage);
            }}
            className="px-10 py-2.5 rounded-2xl htht-btn-gold text-sm tracking-wide flex items-center gap-2 shadow-2xl active:scale-95 transition"
          >
            <Swords className="w-5 h-5 text-red-900" />
            <span>
              VƯỢT ẢI {selectedChapter}-{selectedStage}
              {stageCfg.isBossStage ? ' (BOSS)' : ''}
            </span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-black/60 border border-amber-400/50 text-[10px] font-bold text-amber-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              Thắng: +{stageCfg.rewards.diamonds} KC • +
              {(stageCfg.rewards.beli ?? 0).toLocaleString('vi-VN')} B
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
