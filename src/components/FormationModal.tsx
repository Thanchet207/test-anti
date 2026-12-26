import React, { useState } from 'react';
import { Anchor, ArrowLeftRight, Flame, Shield, Sparkles, Wand2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CLASS_META, FACTION_META, getHeroMap } from '../data/heroes';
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
import { FactionIcon, PetAvatarSvg, PirateAvatar, StarDisplay } from './PirateAvatar';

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
  onClose: () => void;
}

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
  onClose,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [dragFromSlot, setDragFromSlot] = useState<number | null>(null);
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

  const renderDeckSlot = (slotIndex: number) => {
    const heroId = formation[slotIndex];
    const owned = heroId ? ownedHeroes[heroId] : undefined;
    const tpl = heroId ? heroMap[heroId] : undefined;
    const isSelected = selectedSlot === slotIndex;

    return (
      <div
        key={slotIndex}
        draggable={Boolean(heroId)}
        onDragStart={() => setDragFromSlot(slotIndex)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (dragFromSlot !== null && dragFromSlot !== slotIndex) {
            soundEngine.playClick();
            const next = [...formation];
            const tmp = next[dragFromSlot];
            next[dragFromSlot] = next[slotIndex];
            next[slotIndex] = tmp;
            onChangeFormation(next);
          }
          setDragFromSlot(null);
        }}
        onClick={() => handleSlotTap(slotIndex)}
        className={`relative rounded-xl p-1.5 flex items-center gap-2 cursor-pointer transition select-none min-h-[54px] ${
          isSelected
            ? 'bg-amber-500/25 border-2 border-amber-300 shadow-lg'
            : heroId
              ? 'bg-ocean-900/90 border border-amber-500/35'
              : 'bg-ocean-950/60 border border-dashed border-slate-600 justify-center'
        }`}
      >
        <span className="absolute top-0.5 right-1 text-[8px] font-black text-amber-400/80">
          #{slotIndex + 1}
        </span>

        {owned && tpl ? (
          <>
            <PirateAvatar heroId={owned.heroId} skinId={owned.equippedSkinId} size={38} />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold text-white truncate">{tpl.name}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[9px] font-bold text-amber-300">Lv.{owned.level}</span>
                <StarDisplay stars={owned.stars} compact />
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-[9px] text-slate-400 font-semibold">
            + {slotIndex < 2 ? 'Hàng Trước' : 'Hàng Sau'}
          </div>
        )}
      </div>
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
    <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
      <div className="px-3 py-1.5 border-b border-amber-500/25 bg-ocean-900 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-xs font-black text-amber-300 uppercase">
            Đội Hình 6v6 Ngang • Tàu Chiến & Thú Cưng
          </h2>
          <span className="text-xs text-slate-300">
            Tổng LC: <strong className="text-amber-300">{totalPower.toLocaleString('vi-VN')}</strong>
          </span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
              aura.active
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Sparkles className="w-3 h-3" /> {aura.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            id="btn-auto-deploy"
            onClick={handleAutoDeploy}
            className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 active:scale-95 transition"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Tối Ưu</span>
          </button>
          <button
            id="btn-close-formation"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-2.5 grid grid-cols-12 gap-2.5 overflow-hidden">
        {/* LEFT COLUMN (5 cols): Left-to-Right 2-Column Formation Board + Pet & Ship */}
        <div className="col-span-5 pirate-scroll space-y-2 pr-1">
          <div className="rounded-2xl wood-panel border border-amber-500/35 p-2.5">
            <div className="flex items-center justify-between text-[10px] text-amber-200 mb-1.5">
              <span className="font-bold flex items-center gap-1">
                <ArrowLeftRight className="w-3 h-3 text-amber-400" />
                Chạm 2 ô để đổi chỗ
              </span>
              <span className="font-black text-amber-300">
                {formation.filter(Boolean).length}/6 Tướng
              </span>
            </div>

            {/* True Landscape Battlefield Orientation: Back Column (Left) & Front Column (Right) */}
            <div className="grid grid-cols-2 gap-2 items-center">
              <div className="space-y-1.5">
                <div className="text-[9px] font-black text-sky-300 uppercase flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Hàng Sau (Slot 3–6)
                </div>
                {[2, 3, 4, 5].map((idx) => renderDeckSlot(idx))}
              </div>

              <div className="space-y-2">
                <div className="text-[9px] font-black text-amber-300 uppercase flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Hàng Trước (Slot 1–2)
                </div>
                {renderDeckSlot(0)}
                {renderDeckSlot(1)}
              </div>
            </div>
          </div>

          {/* Pet Selector */}
          <div className="rounded-xl ocean-panel border border-red-400/35 p-2">
            <div className="text-[10px] font-black text-amber-300 uppercase mb-1 flex items-center gap-1">
              <Flame className="w-3 h-3 text-red-400" /> Thú Cưng Chiến Đấu
            </div>
            <div className="grid grid-cols-3 gap-1">
              {PET_TEMPLATES.map((pet) => {
                const lv = unlockedPets[pet.id] ?? 0;
                const isSelected = activePetId === pet.id;
                return (
                  <button
                    key={pet.id}
                    disabled={lv <= 0}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectPet(pet.id);
                    }}
                    className={`p-1 rounded-lg text-left border flex items-center gap-1 transition ${
                      isSelected
                        ? 'bg-amber-500/25 border-amber-300'
                        : lv > 0
                          ? 'bg-ocean-950 border-slate-700'
                          : 'bg-ocean-950/40 border-slate-800 opacity-50'
                    }`}
                  >
                    <PetAvatarSvg petId={pet.id} size={26} />
                    <div className="min-w-0">
                      <div className="text-[8px] font-black text-white truncate">{pet.name}</div>
                      <div className="text-[8px] font-bold text-amber-300">
                        {lv > 0 ? `Lv.${lv}` : 'Khóa'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Warship Selector */}
          <div className="rounded-xl ocean-panel border border-amber-500/25 p-2">
            <div className="text-[10px] font-black text-amber-300 uppercase mb-1 flex items-center gap-1">
              <Anchor className="w-3 h-3" /> Thuyền Chiến
            </div>
            <div className="flex flex-wrap gap-1">
              {WARSHIP_TEMPLATES.map((ship) => {
                const lv = unlockedShips[ship.id] ?? 0;
                const isSelected = activeShipId === ship.id;
                return (
                  <button
                    key={ship.id}
                    disabled={lv <= 0}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectShip(ship.id);
                    }}
                    className={`px-2 py-1 rounded-lg text-[9px] font-bold border transition ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-200 font-black'
                        : lv > 0
                          ? 'bg-ocean-950 text-slate-200 border-slate-700'
                          : 'bg-ocean-950/40 text-slate-600 border-slate-800'
                    }`}
                  >
                    {ship.name} {lv > 0 ? `Lv.${lv}` : '(Khóa)'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Faction Filter + 3-Column Hero Roster */}
        <div className="col-span-7 flex flex-col min-h-0 overflow-hidden">
          <div className="flex items-center gap-1 overflow-x-auto pb-1.5 shrink-0">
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
                className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 transition ${
                  factionFilter === fac
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : 'bg-ocean-900 text-slate-300 border border-slate-700/70'
                }`}
              >
                {fac === 'ALL' ? 'Tất Cả' : FACTION_META[fac].short}
              </button>
            ))}
          </div>

          <div className="flex-1 pirate-scroll grid grid-cols-3 gap-2 content-start pr-1">
            {rosterList.map((oh) => {
              const tpl = heroMap[oh.heroId];
              const stats = computeHeroStats(
                oh,
                equipment,
                customHeroes,
                undefined,
                guildTech,
                devilFruits
              );
              const slotIdx = formation.indexOf(oh.heroId);
              const inTeam = slotIdx !== -1;

              return (
                <button
                  key={oh.heroId}
                  onClick={() => handleHeroRosterTap(oh.heroId)}
                  className={`relative rounded-xl p-2 text-left transition active:scale-95 border ${
                    inTeam
                      ? 'bg-amber-950/40 border-amber-400'
                      : 'bg-ocean-900/80 border-slate-700/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <PirateAvatar heroId={oh.heroId} skinId={oh.equippedSkinId} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] text-slate-300 flex items-center gap-1 truncate">
                        <FactionIcon faction={tpl.faction} size={10} />
                        <span className="truncate">{CLASS_META[tpl.heroClass].short}</span>
                      </div>
                      <div className="text-[10px] font-bold text-amber-300">Lv.{oh.level}</div>
                      <StarDisplay stars={oh.stars} compact />
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] font-bold text-white truncate">{tpl.name}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-1">
                    <span className="text-[9px] text-slate-400 truncate">
                      LC {stats.power.toLocaleString('vi-VN')}
                    </span>
                    {inTeam && (
                      <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 text-[8px] font-black shrink-0">
                        #{slotIdx + 1}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
