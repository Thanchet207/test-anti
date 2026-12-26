import React, { useState } from 'react';
import { Compass, Heart, HelpCircle, Sparkles, Star, Ticket, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { FACTION_META, getAllHeroes, getHeroMap, RARITY_META } from '../data/heroes';
import type { GachaGateType, GachaPullItem } from '../engine/saveStore';
import type { FactionType, GameSaveState, Rarity } from '../types/game';
import { FactionIcon, PirateAvatar, RarityBadge } from './PirateAvatar';

interface GachaTabProps {
  save: GameSaveState;
  onPullGacha: (
    gate: GachaGateType,
    count: 1 | 10,
    selectedFaction?: FactionType
  ) => GachaPullItem[] | null;
}

export const GachaTab: React.FC<GachaTabProps> = ({ save, onPullGacha }) => {
  const [gate, setGate] = useState<GachaGateType>('ADVANCED');
  const [selectedFaction, setSelectedFaction] = useState<FactionType>('THONG_MINH');
  const [pullResults, setPullResults] = useState<GachaPullItem[] | null>(null);
  const [chestStage, setChestStage] = useState<'IDLE' | 'SHAKING' | 'CARDS'>('IDLE');
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [showRates, setShowRates] = useState(false);

  const heroMap = getHeroMap(save.customHeroes);
  const allHeroes = getAllHeroes(save.customHeroes);

  const handleSummon = (count: 1 | 10) => {
    const res = onPullGacha(gate, count, gate === 'FACTION' ? selectedFaction : undefined);
    if (!res) return;

    setPullResults(res);
    setFlippedIndices([]);
    setChestStage('SHAKING');

    const rankOrder: Record<Rarity, number> = {
      S: 1,
      SS: 2,
      'SS+': 3,
      SSS: 4,
      UR: 5,
      SP: 6,
    };
    const highest = res.reduce(
      (best, cur) => (rankOrder[cur.rarity] > rankOrder[best] ? cur.rarity : best),
      'S' as GachaPullItem['rarity']
    );
    soundEngine.playGachaOpen(highest);

    window.setTimeout(() => {
      setChestStage('CARDS');
      if (count === 1) setFlippedIndices([0]);
    }, 620);
  };

  const toggleFlipCard = (idx: number) => {
    if (flippedIndices.includes(idx)) return;
    soundEngine.playClick();
    setFlippedIndices((prev) => [...prev, idx]);
  };

  const flipAllCards = () => {
    if (!pullResults) return;
    soundEngine.playUpgrade();
    setFlippedIndices(pullResults.map((_, i) => i));
  };

  const featuredHeroes =
    gate === 'FACTION'
      ? allHeroes.filter((h) => h.faction === selectedFaction).slice(-4)
      : gate === 'ADVANCED'
        ? ['imu_sama', 'emeth_joyboy', 'loki_elbaf', 'shanks_red']
            .map((id) => heroMap[id])
            .filter(Boolean)
        : ['katakuri_v2', 'roger_whitebeard', 'dragon_revo', 'garp_koby']
            .map((id) => heroMap[id])
            .filter(Boolean);

  const pityCur = gate === 'FACTION' ? save.gacha.factionPity : save.gacha.advPity;
  const pityMax = gate === 'FACTION' ? 40 : 50;
  const pityPct = Math.min(100, Math.round((pityCur / pityMax) * 100));

  return (
    <div className="h-full pirate-scroll p-2.5">
      <div className="grid grid-cols-12 gap-2.5 h-full items-start">
        {/* Left Column: 4 Summon Gates + Pity + Currency */}
        <div className="col-span-4 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => {
                soundEngine.playClick();
                setGate('ADVANCED');
              }}
              className={`p-2 rounded-xl border text-center transition ${
                gate === 'ADVANCED'
                  ? 'wood-panel border-amber-400 shadow'
                  : 'bg-ocean-900/70 border-slate-800 opacity-75'
              }`}
            >
              <div className="text-[11px] font-black text-amber-300">Cao Cấp</div>
              <div className="text-[9px] text-slate-300">Thùng Bia</div>
            </button>

            <button
              id="btn-gate-faction"
              onClick={() => {
                soundEngine.playClick();
                setGate('FACTION');
              }}
              className={`p-2 rounded-xl border text-center transition ${
                gate === 'FACTION'
                  ? 'wood-panel border-red-400 shadow'
                  : 'bg-ocean-900/70 border-slate-800 opacity-75'
              }`}
            >
              <div className="text-[11px] font-black text-red-300">Cây Ác Quỷ</div>
              <div className="text-[9px] text-slate-300">Dép Luffy</div>
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setGate('NORMAL');
              }}
              className={`p-2 rounded-xl border text-center transition ${
                gate === 'NORMAL'
                  ? 'ocean-panel border-sky-400 shadow'
                  : 'bg-ocean-900/70 border-slate-800 opacity-75'
              }`}
            >
              <div className="text-[11px] font-black text-sky-300">Thường</div>
              <div className="text-[9px] text-slate-300">Vé Thường</div>
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setGate('FRIENDSHIP');
              }}
              className={`p-2 rounded-xl border text-center transition ${
                gate === 'FRIENDSHIP'
                  ? 'ocean-panel border-emerald-400 shadow'
                  : 'bg-ocean-900/70 border-slate-800 opacity-75'
              }`}
            >
              <div className="text-[11px] font-black text-emerald-300">Tình Bạn</div>
              <div className="text-[9px] text-slate-300">Tim Bạn Bè</div>
            </button>
          </div>

          {(gate === 'ADVANCED' || gate === 'FACTION') && (
            <div className="rounded-xl ocean-panel border border-amber-500/35 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Bảo Hiểm SSS/UR/SP:
                </span>
                <span className="font-black text-amber-300">
                  {pityCur}/{pityMax}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                <div
                  style={{ width: `${pityPct}%` }}
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-fuchsia-500 transition-all duration-300"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl ocean-panel border border-slate-800 p-2.5 space-y-1 text-[11px]">
            {gate === 'ADVANCED' && (
              <>
                <div className="flex justify-between font-bold text-amber-300">
                  <span>🍺 Thùng Bia:</span>
                  <span>{save.resources.beerMugs}</span>
                </div>
                <div className="flex justify-between font-bold text-sky-300">
                  <span>Kim Cương:</span>
                  <span>{save.resources.diamonds.toLocaleString('vi-VN')}</span>
                </div>
              </>
            )}
            {gate === 'FACTION' && (
              <>
                <div className="flex justify-between font-bold text-red-300">
                  <span>🩴 Dép Luffy:</span>
                  <span>{save.resources.luffySandals}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-300">
                  <span>Hệ chọn:</span>
                  <span>{FACTION_META[selectedFaction].short}</span>
                </div>
              </>
            )}
            {gate === 'NORMAL' && (
              <>
                <div className="flex justify-between font-bold text-sky-300">
                  <span className="flex items-center gap-1"><Ticket className="w-3 h-3" /> Vé Thường:</span>
                  <span>{save.resources.normalTickets}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-300">
                  <span>Beli:</span>
                  <span>{save.resources.beli.toLocaleString('vi-VN')}</span>
                </div>
              </>
            )}
            {gate === 'FRIENDSHIP' && (
              <div className="flex justify-between font-bold text-emerald-300">
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> Tim Bạn Bè:</span>
                <span>{save.resources.friendHearts} (20/lượt)</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Main Tavern Showcase & Summon Actions */}
        <div className="col-span-8 rounded-2xl wood-panel border-2 border-amber-400/55 p-3 space-y-2.5">
          <div className="flex items-start justify-between">
            <div>
              <span className="px-2 py-0.5 rounded-full bg-fuchsia-600/25 border border-fuchsia-400/50 text-[10px] font-black text-amber-200 uppercase">
                Pool Đồng Bộ: {allHeroes.length} Tướng (S → SP)
              </span>
              <h2 className="text-sm font-black text-white mt-1">
                {gate === 'ADVANCED' && 'Đại Chiêu Mộ Tứ Hoàng, Ngũ Lão Tinh & Vũ Khí Cổ Đại'}
                {gate === 'FACTION' && `Cây Ác Quỷ • Triệu Tập Hệ ${FACTION_META[selectedFaction].name}`}
                {gate === 'NORMAL' && 'Chiêu Mộ Thủy Thủ Tân Thế Giới'}
                {gate === 'FRIENDSHIP' && 'Triệu Tập Đồng Minh Tình Bạn'}
              </h2>
            </div>

            <button
              onClick={() => setShowRates((v) => !v)}
              className="p-1.5 rounded-lg bg-ocean-900/80 border border-slate-700 text-amber-300"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

          {gate === 'FACTION' && (
            <div className="grid grid-cols-6 gap-1">
              {(
                [
                  'NHANH_NHEN',
                  'BEN_BI',
                  'CHINH_XAC',
                  'SINH_KHI',
                  'THONG_MINH',
                  'MINH_MAN',
                ] as const
              ).map((fac) => {
                const meta = FACTION_META[fac];
                const active = selectedFaction === fac;
                return (
                  <button
                    key={fac}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedFaction(fac);
                    }}
                    className={`py-1.5 px-1 rounded-xl border text-[9px] font-black flex items-center justify-center gap-1 transition ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-200'
                        : 'bg-ocean-950/80 text-slate-200 border-slate-700'
                    }`}
                  >
                    <FactionIcon faction={fac} size={11} />
                    <span className="truncate">{meta.short}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Featured Heroes */}
          <div className="flex items-center justify-around py-1">
            {featuredHeroes.map((h) => (
              <div key={h.id} className="flex flex-col items-center animate-breathe">
                <PirateAvatar heroId={h.id} size={58} />
                <span className="text-[10px] font-bold text-amber-200 mt-1 max-w-[95px] truncate">
                  {h.name}
                </span>
              </div>
            ))}
          </div>

          {showRates && (
            <div className="rounded-xl bg-ocean-950/90 border border-amber-400/30 p-2 text-[10px] text-slate-200 grid grid-cols-3 gap-1">
              <span className="text-fuchsia-300 font-bold">• Phẩm SP: 1.2% – 2.2%</span>
              <span className="text-red-300 font-bold">• Phẩm UR: 3.3% – 4.8%</span>
              <span className="text-amber-300 font-bold">• Phẩm SSS: 11.5% – 17%</span>
              <span>• Phẩm SS+: 8% – 10%</span>
              <span>• Phẩm SS: 38% – 42%</span>
              <span>• Phẩm S: 26% – 38%</span>
            </div>
          )}

          {/* Pull x1 / Pull x10 */}
          <div className="grid grid-cols-2 gap-2.5">
            {gate === 'ADVANCED' && (
              <>
                <button
                  id="btn-gacha-adv-1"
                  onClick={() => handleSummon(1)}
                  disabled={save.resources.beerMugs < 1 && save.resources.diamonds < 280}
                  className="py-2.5 px-3 rounded-xl bg-ocean-800 border border-amber-400/60 disabled:opacity-40 text-white active:scale-95 transition"
                >
                  <div className="text-xs font-black text-amber-300">Uống Bia x1</div>
                  <div className="text-[10px] text-slate-200">
                    {save.resources.beerMugs >= 1 ? '1 Thùng Bia' : '280 Kim Cương'}
                  </div>
                </button>

                <button
                  id="btn-gacha-adv-10"
                  onClick={() => handleSummon(10)}
                  disabled={save.resources.beerMugs < 10 && save.resources.diamonds < 2500}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-amber-400 disabled:opacity-40 text-slate-950 active:scale-95 transition shadow-lg"
                >
                  <div className="text-xs font-black">Đại Tiệc Bia x10</div>
                  <div className="text-[10px] font-extrabold">
                    {save.resources.beerMugs >= 10 ? '10 Thùng Bia' : '2.500 Kim Cương'}
                  </div>
                </button>
              </>
            )}

            {gate === 'FACTION' && (
              <>
                <button
                  onClick={() => handleSummon(1)}
                  disabled={save.resources.luffySandals < 1}
                  className="py-2.5 px-3 rounded-xl bg-ocean-800 border border-red-400/60 disabled:opacity-40 text-white active:scale-95 transition"
                >
                  <div className="text-xs font-black text-red-300">Triệu Tập Hệ x1</div>
                  <div className="text-[10px] text-slate-200">1 Dép Luffy</div>
                </button>
                <button
                  onClick={() => handleSummon(10)}
                  disabled={save.resources.luffySandals < 10}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 disabled:opacity-40 text-white active:scale-95 transition shadow-lg"
                >
                  <div className="text-xs font-black">Triệu Tập Hệ x10</div>
                  <div className="text-[10px] font-extrabold">10 Dép Luffy</div>
                </button>
              </>
            )}

            {gate === 'NORMAL' && (
              <>
                <button
                  onClick={() => handleSummon(1)}
                  disabled={save.resources.normalTickets < 1 && save.resources.beli < 20000}
                  className="py-2.5 px-3 rounded-xl bg-ocean-800 border border-sky-400/60 disabled:opacity-40 text-white active:scale-95 transition"
                >
                  <div className="text-xs font-black text-sky-300">Chiêu Mộ x1</div>
                  <div className="text-[10px] text-slate-200">
                    {save.resources.normalTickets >= 1 ? '1 Vé Thường' : '20.000 Beli'}
                  </div>
                </button>
                <button
                  onClick={() => handleSummon(10)}
                  disabled={save.resources.normalTickets < 10 && save.resources.beli < 180000}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-400 disabled:opacity-40 text-slate-950 active:scale-95 transition shadow-lg"
                >
                  <div className="text-xs font-black">Chiêu Mộ x10</div>
                  <div className="text-[10px] font-extrabold">
                    {save.resources.normalTickets >= 10 ? '10 Vé Thường' : '180.000 Beli'}
                  </div>
                </button>
              </>
            )}

            {gate === 'FRIENDSHIP' && (
              <>
                <button
                  onClick={() => handleSummon(1)}
                  disabled={save.resources.friendHearts < 20}
                  className="py-2.5 px-3 rounded-xl bg-ocean-800 border border-emerald-400/60 disabled:opacity-40 text-white active:scale-95 transition"
                >
                  <div className="text-xs font-black text-emerald-300">Kết Giao x1</div>
                  <div className="text-[10px] text-slate-200">20 Tim Tình Bạn</div>
                </button>
                <button
                  onClick={() => handleSummon(10)}
                  disabled={save.resources.friendHearts < 200}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 disabled:opacity-40 text-slate-950 active:scale-95 transition shadow-lg"
                >
                  <div className="text-xs font-black">Kết Giao x10</div>
                  <div className="text-[10px] font-extrabold">200 Tim Tình Bạn</div>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* WIDESCREEN 10-CARD (5x2) CHEST OPENING & CARD FLIP REVEAL */}
      {chestStage !== 'IDLE' && pullResults && (
        <div className="fixed inset-0 z-50 bg-black/92 flex flex-col justify-between p-3 pt-safe pb-safe px-safe">
          {chestStage === 'SHAKING' ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="w-32 h-32 animate-chest-shake">
                <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-2xl">
                  <circle cx="60" cy="60" r="54" fill="#f59e0b" opacity="0.24" />
                  <rect
                    x="20"
                    y="50"
                    width="80"
                    height="46"
                    rx="6"
                    fill="#78350f"
                    stroke="#fbbf24"
                    strokeWidth="4"
                  />
                  <path
                    d="M18 50 C18 26, 102 26, 102 50 Z"
                    fill="#92400e"
                    stroke="#fbbf24"
                    strokeWidth="4"
                  />
                  <rect x="53" y="44" width="14" height="18" rx="3" fill="#fde047" />
                  <circle cx="60" cy="53" r="3" fill="#78350f" />
                </svg>
              </div>
              <div className="mt-3 text-sm font-black text-amber-300 uppercase tracking-widest animate-pulse">
                Mở Rương Kho Báu One Piece...
              </div>
            </div>
          ) : (
            <>
              <div className="w-full flex items-center justify-between pb-1.5 border-b border-amber-500/30 shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-black text-amber-300 uppercase">
                    Kết Quả Triệu Tập Hải Tặc
                  </h3>
                  <span className="text-[11px] text-slate-300">
                    (Chạm thẻ bài để lật hoặc bấm Lật Tất Cả)
                  </span>
                </div>
                <button
                  onClick={() => {
                    setChestStage('IDLE');
                    setPullResults(null);
                  }}
                  className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 w-full flex items-center justify-center pirate-scroll py-2">
                <div
                  className={
                    pullResults.length === 1
                      ? 'w-52'
                      : 'w-full max-w-3xl grid grid-cols-5 gap-2'
                  }
                >
                  {pullResults.map((item, idx) => {
                    const isFlipped = flippedIndices.includes(idx);
                    const tpl = heroMap[item.heroId];
                    if (!tpl) return null;
                    const rMeta = RARITY_META[item.rarity];

                    if (!isFlipped) {
                      return (
                        <button
                          key={idx}
                          onClick={() => toggleFlipCard(idx)}
                          style={{ boxShadow: `0 0 16px ${rMeta.glowColor}55` }}
                          className={`rounded-2xl border-2 p-2.5 flex flex-col items-center justify-center min-h-[108px] bg-gradient-to-b ${rMeta.cardFrame} active:scale-95 transition`}
                        >
                          <Compass className="w-6 h-6 text-amber-300 animate-spin" />
                          <span className="mt-1.5 text-[9px] font-black text-amber-200 uppercase">
                            Chạm Lật
                          </span>
                          <div className="mt-1">
                            <RarityBadge rarity={item.rarity} />
                          </div>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={idx}
                        style={{
                          boxShadow:
                            item.rarity === 'SP' || item.rarity === 'UR' || item.rarity === 'SSS'
                              ? `0 0 22px ${rMeta.glowColor}88`
                              : undefined,
                        }}
                        className={`relative rounded-2xl border-2 p-2 flex flex-col items-center text-center bg-gradient-to-b ${rMeta.cardFrame}`}
                      >
                        {item.isNew ? (
                          <span className="absolute -top-2 right-1 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[8px] font-black shadow">
                            MỚI!
                          </span>
                        ) : (
                          <span className="absolute -top-2 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[8px] font-black shadow">
                            +{item.shardsConverted} Mảnh
                          </span>
                        )}

                        {item.triggeredPity && (
                          <span className="absolute -top-2 left-1 px-1.5 py-0.5 rounded bg-red-600 text-white text-[8px] font-black">
                            BẢO HIỂM
                          </span>
                        )}

                        <PirateAvatar
                          heroId={tpl.id}
                          size={pullResults.length === 1 ? 82 : 48}
                        />
                        <div className="mt-1 text-[10px] font-black text-white truncate w-full">
                          {tpl.name}
                        </div>
                        <div className="text-[9px] text-amber-200 flex items-center gap-1">
                          <span>{FACTION_META[tpl.faction].short}</span>
                          <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="w-full max-w-xl mx-auto flex gap-2 pt-1 shrink-0">
                {flippedIndices.length < pullResults.length ? (
                  <button
                    id="btn-gacha-flip-all"
                    onClick={flipAllCards}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black active:scale-95 transition shadow-lg"
                  >
                    Lật Tất Cả ({pullResults.length} Thẻ)
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() =>
                        handleSummon(pullResults.length === 10 ? 10 : 1)
                      }
                      className="flex-1 py-2.5 rounded-xl bg-ocean-800 border border-amber-400/50 text-amber-200 text-xs font-black active:scale-95 transition"
                    >
                      Triệu Tập Tiếp x{pullResults.length}
                    </button>
                    <button
                      id="btn-gacha-done"
                      onClick={() => {
                        soundEngine.playClick();
                        setChestStage('IDLE');
                        setPullResults(null);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black active:scale-95 transition"
                    >
                      Thu Nhận
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
