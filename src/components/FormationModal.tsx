import React, { useState } from 'react';
import { Anchor, ArrowLeftRight, Flame, Shield, Sparkles, Swords, Wand2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { FACTION_META, getHeroMap } from '../data/heroes';
import { PET_TEMPLATES } from '../data/pets';
import { WARSHIP_TEMPLATES } from '../data/ships';
import { computeHeroStats, computeTeamPower, evaluateTeamAura } from '../engine/stats';
import type {
  EquipmentItem,
  FactionType,
  HeroClass,
  HeroTemplate,
  OwnedDevilFruit,
  OwnedHero,
  PetId,
  WarshipId,
} from '../types/game';
import { FactionIcon, PetAvatarSvg, PirateAvatar, PirateSprite2D, StarDisplay } from './PirateAvatar';

interface FormationModalProps {
  formation: (string | null)[];
  ownedHeroes: Record<string, OwnedHero>;
  equipment: EquipmentItem[];
  devilFruits: OwnedDevilFruit[];
  customHeroes: HeroTemplate[];
  guildTech: Record<HeroClass, { hpLv: number; atkLv: number; spdLv: number }>;
  activeShipId: WarshipId;
  unlockedShips: Record<WarshipId, number>;
  activePetId: PetId | null;
  unlockedPets: Record<PetId, number>;
  onSelectShip: (id: WarshipId) => void;
  onSelectPet: (id: PetId) => void;
  onChangeFormation: (nextFormation: (string | null)[]) => void;
  onStartBattleNow?: () => void;
  onClose: () => void;
}

/**
 * Màn Hình Xếp Đội Hình Chuẩn Bản Gốc (Nền Giấy Da Cổ + Khung Gỗ Vàng Đồng):
 * - Chia Hàng Sau (4 ô) – Hàng Trước (2 ô) – Chiến Hạm (1 ô) & Pet
 * - Dòng Buff Hệ tự tính (+% Máu, +% Công, +% Miễn khống, +% Giảm sát thương)
 * - Thanh chọn tướng ngang phía dưới và nút "Chiến đấu"
 */
export const FormationModal: React.FC<FormationModalProps> = ({
  formation,
  ownedHeroes,
  equipment,
  devilFruits,
  customHeroes,
  guildTech,
  activeShipId,
  unlockedShips,
  activePetId,
  unlockedPets,
  onSelectShip,
  onSelectPet,
  onChangeFormation,
  onStartBattleNow,
  onClose,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [factionFilter, setFactionFilter] = useState<FactionType | 'ALL'>('ALL');

  const heroMap = getHeroMap(customHeroes);
  const aura = evaluateTeamAura(formation, customHeroes);
  const totalPower = computeTeamPower(
    formation,
    ownedHeroes,
    equipment,
    customHeroes,
    guildTech,
    devilFruits
  );

  const handleSlotTap = (slotIndex: number) => {
    soundEngine.playClick();
    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }
    if (selectedSlot === slotIndex) {
      const activeCount = formation.filter(Boolean).length;
      if (formation[slotIndex] && activeCount > 1) {
        const next = [...formation];
        next[slotIndex] = null;
        onChangeFormation(next);
      }
      setSelectedSlot(null);
      return;
    }
    const next = [...formation];
    const tmp = next[selectedSlot];
    next[selectedSlot] = next[slotIndex];
    next[slotIndex] = tmp;
    onChangeFormation(next);
    setSelectedSlot(null);
  };

  const handleHeroRosterTap = (heroId: string) => {
    soundEngine.playClick();
    const existingIdx = formation.indexOf(heroId);

    if (selectedSlot !== null) {
      const next = [...formation];
      if (existingIdx !== -1) next[existingIdx] = next[selectedSlot];
      next[selectedSlot] = heroId;
      onChangeFormation(next);
      setSelectedSlot(null);
      return;
    }

    if (existingIdx !== -1) {
      const activeCount = formation.filter(Boolean).length;
      if (activeCount <= 1) return;
      const next = [...formation];
      next[existingIdx] = null;
      onChangeFormation(next);
      return;
    }

    const tpl = heroMap[heroId];
    if (!tpl) return;
    const preferredOrder =
      tpl.heroClass === 'DAU_SI'
        ? [0, 1, 2, 3, 4, 5]
        : tpl.heroClass === 'KIEM_SI'
          ? [1, 0, 2, 3, 4, 5]
          : [2, 3, 4, 5, 0, 1];

    const emptySlot = preferredOrder.find((idx) => formation[idx] === null);
    if (emptySlot !== undefined) {
      const next = [...formation];
      next[emptySlot] = heroId;
      onChangeFormation(next);
    }
  };

  const handleAutoDeploy = () => {
    soundEngine.playUpgrade();
    const list = Object.values(ownedHeroes)
      .filter((oh) => Boolean(heroMap[oh.heroId]))
      .map((oh) => ({
        owned: oh,
        tpl: heroMap[oh.heroId],
        stats: computeHeroStats(oh, equipment, customHeroes, undefined, guildTech, devilFruits),
      }))
      .sort((a, b) => b.stats.power - a.stats.power);

    const top6 = list.slice(0, 6);
    const frontliners = top6.filter(
      (x) => x.tpl.heroClass === 'DAU_SI' || x.tpl.heroClass === 'KIEM_SI'
    );
    const backliners = top6.filter(
      (x) => x.tpl.heroClass !== 'DAU_SI' && x.tpl.heroClass !== 'KIEM_SI'
    );
    const ordered = [...frontliners, ...backliners];
    const next: (string | null)[] = [null, null, null, null, null, null];
    ordered.forEach((item, idx) => {
      if (idx < 6) next[idx] = item.owned.heroId;
    });
    onChangeFormation(next);
    setSelectedSlot(null);
  };

  const renderSlotBox = (slotIndex: number) => {
    const heroId = formation[slotIndex];
    const owned = heroId ? ownedHeroes[heroId] : undefined;
    const tpl = heroId ? heroMap[heroId] : undefined;
    const isSelected = selectedSlot === slotIndex;

    return (
      <button
        key={slotIndex}
        type="button"
        onClick={() => handleSlotTap(slotIndex)}
        className={`relative rounded-xl p-1 flex items-center gap-1.5 text-left transition min-h-[54px] ${
          isSelected
            ? 'bg-amber-200 border-2 border-red-700 shadow-lg'
            : heroId
              ? 'htht-parchment-card'
              : 'bg-amber-950/10 border-2 border-dashed border-amber-700/45 justify-center'
        }`}
      >
        <span className="absolute top-0.5 right-1 text-[8px] font-black text-amber-800">
          #{slotIndex + 1}
        </span>

        {owned && tpl ? (
          <>
            <PirateSprite2D heroId={owned.heroId} skinId={owned.equippedSkinId} width={34} height={44} />
            <div className="min-w-0 flex-1">
              <div className="text-[9px] font-black text-wood-900 truncate">{tpl.name}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[8px] font-black text-amber-800">Lv.{owned.level}</span>
                <StarDisplay stars={owned.stars} compact />
              </div>
            </div>
          </>
        ) : (
          <span className="text-[9px] font-bold text-wood-600">
            + {slotIndex < 2 ? 'Hàng Trước' : 'Hàng Sau'}
          </span>
        )}
      </button>
    );
  };

  const rosterList = Object.values(ownedHeroes)
    .filter((oh) => {
      const tpl = heroMap[oh.heroId];
      if (!tpl) return false;
      return factionFilter === 'ALL' ? true : tpl.faction === factionFilter;
    })
    .sort(
      (a, b) =>
        computeHeroStats(b, equipment, customHeroes, undefined, guildTech, devilFruits).power -
        computeHeroStats(a, equipment, customHeroes, undefined, guildTech, devilFruits).power
    );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 px-safe pt-safe pb-safe">
      <div className="w-full h-full max-w-[890px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
        {/* Header + Live Faction Aura Buff Line */}
        <div className="px-3 py-1 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black text-amber-200 uppercase shrink-0">
              Xếp Đội Hình Xuất Chiến
            </span>
            <span className="px-2 py-0.5 rounded-full bg-black/50 border border-amber-400/60 text-[10px] font-black text-amber-300 shrink-0">
              LC: {totalPower.toLocaleString('vi-VN')}
            </span>
            <span className="text-[10px] font-bold text-emerald-300 truncate flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              {aura.active
                ? `${aura.name}: +${aura.hpBonusPct}% Máu, +${aura.atkBonusPct}% Công, +${aura.ccImmunePct}% Miễn khống, +${aura.dmgRedPct}% Giảm ST`
                : 'Xếp từ 3 tướng cùng Hệ hoặc đủ 6 Hệ để nhận Buff Hệ'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="btn-auto-deploy"
              onClick={handleAutoDeploy}
              className="px-2.5 py-1 rounded-lg htht-btn-gold text-[10px] flex items-center gap-1"
            >
              <Wand2 className="w-3 h-3" /> Ra Trận Nhanh
            </button>
            <button
              id="btn-close-formation"
              onClick={onClose}
              className="p-1 rounded-lg bg-red-700 border border-amber-300 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Top Parchment Formation Board (Back 4 - Front 2 - Warship 1) + Bottom Hero Strip */}
        <div className="flex-1 min-h-0 htht-parchment p-2 flex flex-col justify-between gap-2 overflow-hidden">
          {/* Top Section: Hàng Sau (4 ô) | Hàng Trước (2 ô) | Chiến Hạm (1 ô) + Pet */}
          <div className="grid grid-cols-12 gap-2 items-stretch">
            {/* Hàng Sau (4 ô - 2x2) */}
            <div className="col-span-5 rounded-xl bg-amber-900/10 border border-amber-700/35 p-1.5 space-y-1">
              <div className="flex items-center justify-between text-[9px] font-black text-wood-900">
                <span className="flex items-center gap-1">
                  <Flame className="w-3 h-3 text-red-700" /> Hàng sau (4 ô)
                </span>
                <span className="text-[8px] text-wood-600 flex items-center gap-0.5">
                  <ArrowLeftRight className="w-2.5 h-2.5" /> Chạm 2 ô đổi chỗ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[2, 3, 4, 5].map((idx) => renderSlotBox(idx))}
              </div>
            </div>

            {/* Hàng Trước (2 ô) */}
            <div className="col-span-3 rounded-xl bg-amber-900/10 border border-amber-700/35 p-1.5 space-y-1">
              <div className="text-[9px] font-black text-wood-900 flex items-center gap-1">
                <Shield className="w-3 h-3 text-amber-800" /> Hàng trước (2 ô)
              </div>
              <div className="space-y-1.5">
                {renderSlotBox(0)}
                {renderSlotBox(1)}
              </div>
            </div>

            {/* Chiến Hạm (1 ô) & Thú Cưng */}
            <div className="col-span-4 rounded-xl bg-amber-900/10 border border-amber-700/35 p-1.5 flex flex-col justify-between gap-1">
              <div>
                <div className="text-[9px] font-black text-wood-900 flex items-center gap-1 mb-1">
                  <Anchor className="w-3 h-3 text-blue-800" /> Chiến hạm (1 ô) & Pet
                </div>
                <div className="flex flex-wrap gap-1">
                  {WARSHIP_TEMPLATES.map((ship) => {
                    const lv = unlockedShips[ship.id] ?? 0;
                    const active = activeShipId === ship.id;
                    return (
                      <button
                        key={ship.id}
                        disabled={lv <= 0}
                        onClick={() => onSelectShip(ship.id)}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black border ${
                          active
                            ? 'htht-btn-gold'
                            : lv > 0
                              ? 'bg-white/80 text-wood-800 border-amber-500'
                              : 'bg-slate-300 text-slate-500 opacity-50'
                        }`}
                      >
                        ⛵ {ship.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-1">
                {PET_TEMPLATES.map((pet) => {
                  const lv = unlockedPets[pet.id] ?? 0;
                  const active = activePetId === pet.id;
                  return (
                    <button
                      key={pet.id}
                      disabled={lv <= 0}
                      onClick={() => onSelectPet(pet.id)}
                      className={`flex-1 p-1 rounded-lg border flex items-center gap-1 ${
                        active
                          ? 'bg-amber-200 border-red-800'
                          : 'bg-white/75 border-amber-500/50 disabled:opacity-45'
                      }`}
                    >
                      <PetAvatarSvg petId={pet.id} size={22} />
                      <span className="text-[8px] font-black text-wood-900 truncate">
                        {pet.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  if (onStartBattleNow) onStartBattleNow();
                  else onClose();
                }}
                className="w-full py-1.5 rounded-xl htht-btn-orange text-xs flex items-center justify-center gap-1.5"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{onStartBattleNow ? 'Chiến đấu!' : 'Lưu Đội Hình'}</span>
              </button>
            </div>
          </div>

          {/* Bottom Section: Faction Filter + Horizontal / Grid Hero Selector */}
          <div className="flex-1 min-h-0 rounded-xl htht-parchment-card p-1.5 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-1 border-b border-amber-700/20 shrink-0">
              <div className="flex items-center gap-1">
                {(
                  [
                    'ALL',
                    'NHANH_NHEN',
                    'BEN_BI',
                    'CHINH_XAC',
                    'SINH_KHI',
                    'THONG_MINH',
                    'MINH_MAN',
                  ] as const
                ).map((fac) => (
                  <button
                    key={fac}
                    onClick={() => setFactionFilter(fac)}
                    className={`px-2 py-0.5 rounded text-[9px] font-black flex items-center gap-1 ${
                      factionFilter === fac
                        ? 'htht-btn-gold'
                        : 'bg-amber-100/80 text-wood-800 border border-amber-400/50'
                    }`}
                  >
                    {fac !== 'ALL' && <FactionIcon faction={fac} size={11} />}
                    <span>{fac === 'ALL' ? 'Tất Cả' : FACTION_META[fac].short}</span>
                  </button>
                ))}
              </div>
              <span className="text-[9px] font-black text-wood-700">
                Đã chọn: {formation.filter(Boolean).length}/6
              </span>
            </div>

            <div className="flex-1 pirate-scroll pt-1.5 grid grid-cols-6 md:grid-cols-8 gap-1.5">
              {rosterList.map((oh) => {
                const tpl = heroMap[oh.heroId];
                const inTeam = formation.includes(oh.heroId);
                return (
                  <button
                    key={oh.heroId}
                    onClick={() => handleHeroRosterTap(oh.heroId)}
                    className={`relative rounded-lg p-1 flex flex-col items-center border transition active:scale-95 ${
                      inTeam
                        ? 'bg-emerald-100 border-2 border-emerald-700'
                        : 'bg-white/80 border-amber-400/60'
                    }`}
                  >
                    <PirateAvatar
                      heroId={oh.heroId}
                      skinId={oh.equippedSkinId}
                      size={44}
                      levelBadge={oh.level}
                    />
                    <span className="text-[8px] font-black text-wood-900 truncate w-full text-center mt-0.5">
                      {tpl.name.split(' (')[0]}
                    </span>
                    {inTeam && (
                      <span className="absolute top-0.5 left-0.5 px-1 rounded bg-emerald-600 text-white text-[7px] font-black">
                        ✓
                      </span>
                    )}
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
