import React, { useEffect, useState } from 'react';
import { ArrowLeft, Compass, Heart, Sparkles, Ticket } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { FACTION_META, getAllHeroes, getHeroMap } from '../data/heroes';
import type { GachaGateType, GachaPullItem } from '../engine/saveStore';
import type { FactionType, GameSaveState } from '../types/game';
import { FactionIcon, PirateAvatar, StarDisplay } from './PirateAvatar';

export interface GachaTabProps {
  save: GameSaveState;
  initialMode?: 'NORMAL_TAVERN' | 'SPECIAL_FACTION';
  onBackToLobby: () => void;
  onPullGacha: (
    gate: GachaGateType,
    count: 1 | 10,
    selectedFaction?: FactionType
  ) => GachaPullItem[] | null;
}

export const GachaTab: React.FC<GachaTabProps> = ({
  save,
  initialMode = 'NORMAL_TAVERN',
  onBackToLobby,
  onPullGacha,
}) => {
  const [gate, setGate] = useState<GachaGateType>(
    initialMode === 'SPECIAL_FACTION' ? 'FACTION' : 'ADVANCED'
  );
  const [selectedFaction, setSelectedFaction] = useState<FactionType>('THONG_MINH');
  const [results, setResults] = useState<GachaPullItem[] | null>(null);

  useEffect(() => {
    setGate(initialMode === 'SPECIAL_FACTION' ? 'FACTION' : 'ADVANCED');
  }, [initialMode]);

  const allHeroes = getAllHeroes(save.customHeroes);
  const heroMap = getHeroMap(save.customHeroes);

  const handleSummon = (count: 1 | 10) => {
    const pulled = onPullGacha(gate, count, gate === 'FACTION' ? selectedFaction : undefined);
    if (!pulled) return;
    const best = pulled.some((p) => p.rarity === 'SP')
      ? 'SP'
      : pulled.some((p) => p.rarity === 'UR')
        ? 'UR'
        : pulled.some((p) => p.rarity === 'SSS')
          ? 'SSS'
          : 'SS';
    soundEngine.playGachaOpen(best);
    setResults(pulled);
  };

  return (
    <div className="w-full h-full bg-[#2e180b] pt-safe pb-safe px-safe flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="px-3 py-1.5 htht-wood-frame rounded-t-xl flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBackToLobby();
            }}
            className="px-2.5 py-1 rounded-lg htht-btn-gold text-[10px] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Sảnh Chính
          </button>
          <span className="text-xs font-black text-amber-200 uppercase">
            Quán Rượu & Cây Ác Quỷ ({allHeroes.length} Tướng 1★ ➔ SP)
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-black text-amber-200">
          <span>🎫 Vé Thường: {save.resources.normalTickets}</span>
          <span>💖 Tim: {save.resources.friendHearts}</span>
          <span>🍺 Bia: {save.resources.beerMugs}</span>
          <span>🩴 Dép: {save.resources.luffySandals}</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 htht-parchment rounded-b-xl p-2.5 grid grid-cols-12 gap-2.5 overflow-hidden">
        {/* Left 4 Gates Selector */}
        <div className="col-span-4 flex flex-col gap-2">
          {(
            [
              {
                id: 'NORMAL' as const,
                title: 'Chiêu Mộ Thường',
                sub: 'Rơi tướng 1★–4★ (C/B/A) & 5★',
                icon: Ticket,
              },
              {
                id: 'FRIENDSHIP' as const,
                title: 'Chiêu Mộ Tình Bạn',
                sub: 'Dùng Tim Tình Bạn gọi 2★–5★',
                icon: Heart,
              },
              {
                id: 'ADVANCED' as const,
                title: 'Chiêu Mộ Cao Cấp (Thùng Bia)',
                sub: `Bảo hiểm SSS/UR/SP: ${save.gacha.advPity}/50`,
                icon: Sparkles,
              },
              {
                id: 'FACTION' as const,
                title: 'Chiêu Mộ Đặc Biệt (Dép Luffy)',
                sub: `Chọn 1 trong 6 Hệ (${save.gacha.factionPity}/40)`,
                icon: Compass,
              },
            ]
          ).map((g) => {
            const Icon = g.icon;
            const active = gate === g.id;
            return (
              <button
                key={g.id}
                onClick={() => {
                  soundEngine.playClick();
                  setGate(g.id);
                  setResults(null);
                }}
                className={`flex-1 rounded-xl p-2.5 text-left border transition flex items-center gap-2.5 ${
                  active
                    ? 'htht-btn-gold border-amber-800 scale-[1.01]'
                    : 'htht-parchment-card hover:bg-amber-100'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0 text-red-800" />
                <div className="min-w-0">
                  <div className="text-xs font-black text-wood-900 truncate">{g.title}</div>
                  <div className="text-[9px] font-bold text-wood-700 truncate">{g.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Banner Showcase & Pull Results */}
        <div className="col-span-8 rounded-xl htht-parchment-card p-3 flex flex-col justify-between overflow-hidden">
          {gate === 'FACTION' && (
            <div className="flex items-center justify-between gap-1 pb-2 border-b border-amber-700/25 shrink-0">
              <span className="text-[10px] font-black text-wood-900">Chọn Hệ Triệu Tập:</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    'NHANH_NHEN',
                    'BEN_BI',
                    'CHINH_XAC',
                    'SINH_KHI',
                    'THONG_MINH',
                    'MINH_MAN',
                  ] as FactionType[]
                ).map((fac) => (
                  <button
                    key={fac}
                    onClick={() => setSelectedFaction(fac)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-black flex items-center gap-1 ${
                      selectedFaction === fac
                        ? 'htht-btn-orange'
                        : 'bg-amber-100 text-wood-800 border border-amber-400'
                    }`}
                  >
                    <FactionIcon faction={fac} size={13} selected={selectedFaction === fac} />
                    <span>{FACTION_META[fac].short}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Center Result 5x2 Grid or Featured Chibi Heroes */}
          <div className="flex-1 min-h-0 pirate-scroll py-2 flex items-center justify-center">
            {results ? (
              <div className="w-full grid grid-cols-5 gap-2">
                {results.map((item, idx) => {
                  const tpl = heroMap[item.heroId];
                  if (!tpl) return null;
                  const isRainbow =
                    tpl.rarity === 'SP' || tpl.rarity === 'UR' || tpl.epithet.includes('[S???]');
                  return (
                    <div
                      key={`${item.heroId}_${idx}`}
                      className={`rounded-xl shadow ${
                        isRainbow ? 'htht-rainbow-frame p-[2px]' : ''
                      }`}
                    >
                      <div
                        className={`w-full h-full rounded-[10px] bg-amber-50 p-1.5 flex flex-col items-center text-center ${
                          isRainbow ? '' : 'border-2 border-amber-500'
                        }`}
                      >
                        <PirateAvatar heroId={item.heroId} size={46} />
                        <div className="text-[9px] font-black text-wood-900 truncate w-full mt-0.5">
                          {tpl.name}
                        </div>
                        <StarDisplay stars={tpl.initialStars ?? 5} compact />
                        <span className="text-[8px] font-bold text-emerald-800 mt-0.5">
                          {item.isNew ? 'Tướng Mới!' : `+${item.shardsConverted} Mảnh`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center gap-3">
                  {(gate === 'NORMAL'
                    ? ['coby_marine', 'arlong_saw', 'buggy_east', 'alvida_iron', 'luffy_snakeman']
                    : gate === 'FACTION'
                      ? allHeroes
                          .filter((h) => h.faction === selectedFaction && (h.rarity === 'SP' || h.rarity === 'UR' || h.rarity === 'SSS'))
                          .slice(0, 5)
                          .map((h) => h.id)
                      : ['imu_sama', 'luffy_gear5', 'gol_d_roger', 'emeth_joyboy', 'shanks_red']
                  ).map((id) => (
                    <PirateAvatar key={id} heroId={id} size={56} />
                  ))}
                </div>
                <div className="text-xs font-black text-wood-900">
                  {gate === 'NORMAL' && 'Chiêu Mộ Thường: Thu thập Hải Tặc 1★–4★ dùng Huyết Tế & Luyện Tướng lên 5★!'}
                  {gate === 'FRIENDSHIP' && 'Chiêu Mộ Tình Bạn: Triệu hồi đồng đội 2★–5★ bằng Tim Tình Bạn!'}
                  {gate === 'ADVANCED' && 'Chiêu Mộ Cao Cấp: Tỷ lệ cao ra Tứ Hoàng, Đô Đốc & 25 Tướng SP/UR Mới!'}
                  {gate === 'FACTION' && `Cây Ác Quỷ Hệ ${FACTION_META[selectedFaction].name}: 100% ra đúng Hệ đã chọn!`}
                </div>
              </div>
            )}
          </div>

          {/* Summon x1 / x10 Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-amber-700/25 shrink-0">
            <button
              id="btn-gacha-pull-1"
              onClick={() => handleSummon(1)}
              className="py-2 rounded-xl htht-btn-gold text-xs active:scale-95 transition"
            >
              Chiêu Mộ x1{' '}
              {gate === 'ADVANCED'
                ? '(1 Bia / 280 KC)'
                : gate === 'FACTION'
                  ? '(1 Dép Luffy)'
                  : gate === 'FRIENDSHIP'
                    ? '(20 Tim)'
                    : '(1 Vé / 20K Beli)'}
            </button>
            <button
              id="btn-gacha-pull-10"
              onClick={() => handleSummon(10)}
              className="py-2 rounded-xl htht-btn-orange text-xs active:scale-95 transition"
            >
              Chiêu Mộ x10{' '}
              {gate === 'ADVANCED'
                ? '(10 Bia / 2500 KC)'
                : gate === 'FACTION'
                  ? '(10 Dép Luffy)'
                  : gate === 'FRIENDSHIP'
                    ? '(200 Tim)'
                    : '(10 Vé / 180K Beli)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
