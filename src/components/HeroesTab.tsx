import React, { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Eye,
  Flame,
  Gem,
  Gift,
  Lock,
  Palette,
  Recycle,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  computeDevilFruitBonuses,
  DEVIL_FRUIT_MAP,
  getDevilFruitEnhanceCost,
} from '../data/devilFruits';
import { CLASS_META, FACTION_META, getAllHeroes, getHeroMap, RARITY_META } from '../data/heroes';
import { getSkinsForHero, SKIN_MAP } from '../data/skins';
import { E_TALENT_TREE, VFX_PRESET_META } from '../engine/skillBuilder';
import {
  computeHeroStats,
  EQUIP_SLOT_META,
  formatStarLabel,
  getAscensionCost,
  getEquipEnhanceCost,
  getEquipmentStats,
  getLevelUpCost,
  getMaxLevelForAscension,
  getSoulRefineCost,
  getStarUpCost,
  getTreasureUpgradeCost,
  HAKI_TYPE_META,
} from '../engine/stats';
import type { EquipSlot, FactionType, GameSaveState } from '../types/game';
import { FactionIcon, PirateAvatar, PirateSprite2D, RarityBadge, StarDisplay } from './PirateAvatar';

interface HeroesTabProps {
  save: GameSaveState;
  onLevelUpHero: (heroId: string, times: number) => void;
  onAscendHero: (heroId: string) => void;
  onStarUpHero: (heroId: string) => void;
  onSelectETalent: (heroId: string, tier: 1 | 2 | 3 | 4 | 5, optionIdx: 0 | 1 | 2) => void;
  onUpgradeTreasure: (heroId: string) => void;
  onUnlockOrRefineHaki: (heroId: string) => void;
  onQuickEquipHero: (heroId: string) => void;
  onUnequipAllHero: (heroId: string) => void;
  onEnhanceEquipment: (equipUid: string) => void;
  onRebirthHero: (heroId: string) => void;
  onDecomposeDuplicates: (heroId: string) => void;
  // V3 Expansion callbacks
  onOpenL3Chest: (chosenHeroId: string) => void;
  onSoulRefineHero: (heroId: string) => void;
  onEquipDevilFruit: (heroId: string, fruitUid: string | null) => void;
  onEnhanceDevilFruit: (fruitUid: string) => void;
  onRollNewDevilFruit: () => void;
  onUnlockOrEquipSkin: (heroId: string, skinId: string | null) => void;
}

export const HeroesTab: React.FC<HeroesTabProps> = ({
  save,
  onLevelUpHero,
  onAscendHero,
  onStarUpHero,
  onSelectETalent,
  onUpgradeTreasure,
  onUnlockOrRefineHaki,
  onQuickEquipHero,
  onUnequipAllHero,
  onEnhanceEquipment,
  onRebirthHero,
  onDecomposeDuplicates,
  onOpenL3Chest,
  onSoulRefineHero,
  onEquipDevilFruit,
  onEnhanceDevilFruit,
  onRollNewDevilFruit,
  onUnlockOrEquipSkin,
}) => {
  const [viewMode, setViewMode] = useState<'OWNED' | 'CODEX' | 'L3_CHEST' | 'ALTAR'>('OWNED');
  const [factionFilter, setFactionFilter] = useState<FactionType | 'ALL'>('ALL');
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [confirmRebirth, setConfirmRebirth] = useState(false);
  const [showSoulRefineDrawer, setShowSoulRefineDrawer] = useState(false);
  const [showFruitPicker, setShowFruitPicker] = useState(false);

  const allHeroes = getAllHeroes(save.customHeroes);
  const heroMap = getHeroMap(save.customHeroes);
  const expansionL3Heroes = allHeroes.filter((h) => h.isExpansionL3);

  const ownedList = Object.values(save.ownedHeroes)
    .filter((oh) => {
      const tpl = heroMap[oh.heroId];
      if (!tpl) return false;
      return factionFilter === 'ALL' ? true : tpl.faction === factionFilter;
    })
    .sort(
      (a, b) =>
        computeHeroStats(b, save.equipment, save.customHeroes, undefined, save.guildTech, save.devilFruits).power -
        computeHeroStats(a, save.equipment, save.customHeroes, undefined, save.guildTech, save.devilFruits).power
    );

  const codexList = allHeroes.filter((t) =>
    factionFilter === 'ALL' ? true : t.faction === factionFilter
  );

  const l3FilteredList = expansionL3Heroes.filter((t) =>
    factionFilter === 'ALL' ? true : t.faction === factionFilter
  );

  const selectedOwned = selectedHeroId ? save.ownedHeroes[selectedHeroId] : undefined;
  const selectedTpl = selectedHeroId ? heroMap[selectedHeroId] : undefined;

  const renderHeroDetailModal = () => {
    if (!selectedTpl) return null;

    // Read-only Codex Preview (Fullscreen Landscape 16:9 2-Column)
    if (!selectedOwned) {
      return (
        <div className="fixed inset-0 z-50 bg-ocean-950/98 flex flex-col pt-safe pb-safe px-safe">
          <div className="px-3 py-1.5 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <RarityBadge rarity={selectedTpl.rarity} />
              <span className="text-xs font-black text-white truncate">{selectedTpl.name}</span>
              <span className="text-[10px] text-amber-300 font-bold truncate">
                • {selectedTpl.epithet}
              </span>
            </div>
            <button
              onClick={() => setSelectedHeroId(null)}
              className="p-1.5 rounded-lg bg-ocean-800 text-slate-200 hover:bg-ocean-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 p-3 overflow-hidden">
            {/* Left Column: Hero Identity & Base Stats */}
            <div className="col-span-5 pirate-scroll space-y-2.5 pr-1">
              <div className="rounded-2xl wood-panel border border-amber-500/35 p-3 flex items-center gap-3">
                <PirateAvatar heroId={selectedTpl.id} size={74} />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-amber-300 font-bold truncate">
                    {selectedTpl.epithet}
                  </div>
                  <div className="text-sm font-black text-white truncate">{selectedTpl.name}</div>
                  <div className="text-[11px] text-slate-300 mt-1 flex items-center gap-1.5 flex-wrap">
                    <FactionIcon faction={selectedTpl.faction} size={14} />
                    <span>Hệ {FACTION_META[selectedTpl.faction].name}</span>
                    <span>•</span>
                    <span>{CLASS_META[selectedTpl.heroClass].name}</span>
                  </div>
                  <div className="mt-1.5 inline-block px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-200 font-bold">
                    Mảnh hiện có: {save.shards[selectedTpl.id] ?? 0}
                  </div>
                </div>
              </div>

              {selectedTpl.isExpansionL3 && save.resources.l3Chests > 0 && (
                <button
                  onClick={() => onOpenL3Chest(selectedTpl.id)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-red-600 to-amber-500 text-white text-xs font-black shadow-lg active:scale-95 transition flex items-center justify-center gap-1.5"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    DÙNG 1 RƯƠNG L3 TRIỆU TẬP NGAY (Còn {save.resources.l3Chests})
                  </span>
                </button>
              )}

              <div className="rounded-xl ocean-panel border border-slate-700/70 p-2.5 grid grid-cols-5 gap-1 text-center">
                <div>
                  <div className="text-[9px] text-slate-400">HP Gốc</div>
                  <div className="text-xs font-black text-emerald-300">{selectedTpl.baseStats.hp}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">ATK Gốc</div>
                  <div className="text-xs font-black text-red-300">{selectedTpl.baseStats.atk}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">DEF Gốc</div>
                  <div className="text-xs font-black text-sky-300">{selectedTpl.baseStats.def}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">SPD</div>
                  <div className="text-xs font-black text-amber-300">{selectedTpl.baseStats.spd}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">CRIT</div>
                  <div className="text-xs font-black text-amber-200">{selectedTpl.baseStats.crit}%</div>
                </div>
              </div>
            </div>

            {/* Right Column: 4 Modular Skills */}
            <div className="col-span-7 pirate-scroll pr-1">
              <div className="rounded-xl ocean-panel border border-slate-700/70 p-3 space-y-2">
                <div className="text-xs font-black text-amber-300 uppercase">
                  Bộ 4 Kỹ Năng Nguyên Tác (Modular Skill Builder)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedTpl.skills.map((sk, idx) => (
                    <div
                      key={sk.id}
                      className={`p-2.5 rounded-xl border ${
                        idx === 1
                          ? 'bg-amber-950/35 border-amber-500/45'
                          : 'bg-ocean-950/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-black gap-1">
                        <span className={idx === 1 ? 'text-amber-300' : 'text-white'}>
                          [{idx === 0 ? 'Thường' : idx === 1 ? 'Nộ 100' : `Bị Động ${idx - 1}`}] {sk.name}
                        </span>
                        {idx <= 1 && (
                          <span className="text-[9px] text-sky-300 font-semibold shrink-0">
                            {VFX_PRESET_META[sk.vfx].label}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-300 mt-1 leading-snug">
                        {sk.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Owned Hero Deep Upgrade View (Fullscreen Landscape 16:9 2-Column Split)
    const stats = computeHeroStats(
      selectedOwned,
      save.equipment,
      save.customHeroes,
      undefined,
      save.guildTech,
      save.devilFruits
    );
    const levelCap = getMaxLevelForAscension(selectedOwned.ascension);
    const atCap = selectedOwned.level >= levelCap;
    const lvCost = getLevelUpCost(selectedOwned.level);
    const ascCost = getAscensionCost(selectedOwned.ascension + 1);
    const starCost = getStarUpCost(selectedOwned.stars);
    const trCost = getTreasureUpgradeCost(selectedOwned.treasureStars);
    const soulLv = selectedOwned.soulRefineLevel ?? 0;
    const soulCost = getSoulRefineCost(soulLv);

    const equippedFruit = save.devilFruits.find(
      (f) => f.equippedHeroId === selectedOwned.heroId
    );
    const equippedFruitTpl = equippedFruit ? DEVIL_FRUIT_MAP[equippedFruit.templateId] : null;
    const equippedFruitBonuses = equippedFruit ? computeDevilFruitBonuses(equippedFruit) : null;
    const fruitEnhCost = equippedFruit ? getDevilFruitEnhanceCost(equippedFruit.level) : null;

    const heroSkins = getSkinsForHero(selectedOwned.heroId);
    const activeSkin = selectedOwned.equippedSkinId
      ? SKIN_MAP[selectedOwned.equippedSkinId]
      : undefined;

    const heroShards = save.shards[selectedOwned.heroId] ?? 0;
    const totalShards = heroShards + save.resources.universalShards;
    const eTier = Math.max(0, selectedOwned.stars - 10);
    const slots: EquipSlot[] = ['WEAPON', 'CLOAK', 'RING', 'BOOTS'];

    return (
      <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
        {/* Compact Landscape Header */}
        <div className="px-3 py-1.5 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <RarityBadge rarity={selectedTpl.rarity} />
            <span className="text-xs font-black text-white truncate">{selectedTpl.name}</span>
            <span className="text-xs font-bold text-amber-300 shrink-0">
              +{selectedOwned.ascension}
            </span>
            {soulLv > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-600 text-white text-[9px] font-black shrink-0">
                Hồn Cấp {soulLv}/5
              </span>
            )}
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black shrink-0">
              LC: {stats.power.toLocaleString('vi-VN')}
            </span>
          </div>
          <button
            id="btn-close-hero-detail"
            onClick={() => {
              setSelectedHeroId(null);
              setConfirmRebirth(false);
              setShowSoulRefineDrawer(false);
              setShowFruitPicker(false);
            }}
            className="p-1.5 rounded-lg bg-ocean-800 text-slate-200 hover:bg-ocean-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Landscape Content */}
        <div className="relative flex-1 min-h-0 grid grid-cols-12 gap-2.5 p-2.5 overflow-hidden">
          {/* LEFT COLUMN (5 cols): Summary, Stats, Level/Ascend, Star/E1-E5, Rebirth */}
          <div className="col-span-5 pirate-scroll space-y-2 pr-1 pb-6">
            {/* Hero Summary Banner */}
            <div className="rounded-xl wood-panel border border-amber-500/40 p-2.5 flex items-center gap-2.5">
              <PirateAvatar
                heroId={selectedOwned.heroId}
                skinId={selectedOwned.equippedSkinId}
                size={64}
              />
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold text-amber-300 truncate">
                  {selectedTpl.epithet}
                </div>
                <div className="text-sm font-black text-white truncate">{selectedTpl.name}</div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <StarDisplay stars={selectedOwned.stars} />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-300">
                  <span className="flex items-center gap-1">
                    <FactionIcon faction={selectedTpl.faction} size={13} />
                    <span>{FACTION_META[selectedTpl.faction].short}</span>
                    <span>•</span>
                    <span>{CLASS_META[selectedTpl.heroClass].short}</span>
                  </span>
                  <span className="font-bold text-slate-200">
                    Lv.<strong className="text-amber-300">{selectedOwned.level}</strong>/{levelCap}
                  </span>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="rounded-xl ocean-panel border border-slate-700/70 p-2 grid grid-cols-5 gap-1 text-center">
              <div>
                <div className="text-[8px] text-slate-400">HP</div>
                <div className="text-[10px] font-black text-emerald-300">
                  {stats.hp.toLocaleString('vi-VN')}
                </div>
              </div>
              <div>
                <div className="text-[8px] text-slate-400">ATK</div>
                <div className="text-[10px] font-black text-red-300">
                  {stats.atk.toLocaleString('vi-VN')}
                </div>
              </div>
              <div>
                <div className="text-[8px] text-slate-400">DEF</div>
                <div className="text-[10px] font-black text-sky-300">
                  {stats.def.toLocaleString('vi-VN')}
                </div>
              </div>
              <div>
                <div className="text-[8px] text-slate-400">SPD</div>
                <div className="text-[10px] font-black text-amber-300">{stats.spd}</div>
              </div>
              <div>
                <div className="text-[8px] text-slate-400">CRIT/Giảm</div>
                <div className="text-[10px] font-black text-amber-200">
                  {stats.crit}%/{stats.dmgRedPct}%
                </div>
              </div>
            </div>

            {/* Level Up & Ascension */}
            <div className="rounded-xl ocean-panel border border-amber-500/30 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-300 uppercase flex items-center gap-1">
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  {atCap ? 'Đột Phá Bậc Hải Tặc' : 'Tăng Cấp Tướng'}
                </span>
                <span className="text-[9px] text-slate-300">
                  EXP: <strong className="text-emerald-300">{save.resources.heroExp.toLocaleString('vi-VN')}</strong>
                </span>
              </div>

              {!atCap ? (
                <>
                  <div className="flex justify-between text-[10px] text-slate-300">
                    <span>Chi phí:</span>
                    <span>
                      <strong className="text-amber-300">{lvCost.beli.toLocaleString('vi-VN')} Beli</strong> +{' '}
                      <strong className="text-emerald-300">{lvCost.exp.toLocaleString('vi-VN')} EXP</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id="btn-hero-lv1"
                      onClick={() => onLevelUpHero(selectedOwned.heroId, 1)}
                      disabled={
                        save.resources.beli < lvCost.beli || save.resources.heroExp < lvCost.exp
                      }
                      className="py-1.5 rounded-lg bg-amber-500 disabled:opacity-40 text-slate-950 text-[11px] font-black active:scale-95 transition"
                    >
                      Tăng +1 Cấp
                    </button>
                    <button
                      id="btn-hero-lv5"
                      onClick={() => onLevelUpHero(selectedOwned.heroId, 5)}
                      disabled={
                        save.resources.beli < lvCost.beli || save.resources.heroExp < lvCost.exp
                      }
                      className="py-1.5 rounded-lg bg-emerald-500 disabled:opacity-40 text-slate-950 text-[11px] font-black active:scale-95 transition"
                    >
                      Tăng Nhanh +5
                    </button>
                  </div>
                </>
              ) : selectedOwned.ascension < 6 ? (
                <>
                  <div className="text-[10px] text-slate-300 flex justify-between">
                    <span>Lên Bậc +{selectedOwned.ascension + 1}:</span>
                    <span>
                      <strong className="text-amber-300">{ascCost.beli.toLocaleString('vi-VN')} Beli</strong> +{' '}
                      <strong className="text-red-300">
                        {ascCost.stones} Đá ĐP ({save.resources.breakStones})
                      </strong>
                    </span>
                  </div>
                  <button
                    id="btn-hero-ascend"
                    onClick={() => onAscendHero(selectedOwned.heroId)}
                    disabled={
                      save.resources.beli < ascCost.beli ||
                      save.resources.breakStones < ascCost.stones
                    }
                    className="w-full py-2 rounded-lg bg-gradient-to-r from-red-500 to-amber-500 disabled:opacity-40 text-white text-[11px] font-black active:scale-95 transition"
                  >
                    Đột Phá Bậc +{selectedOwned.ascension + 1}
                  </button>
                </>
              ) : (
                <div className="text-[11px] font-bold text-amber-300 text-center">
                  Đã Đạt Giới Hạn Cấp Tối Đa (Lv.250)!
                </div>
              )}
            </div>

            {/* Star Evolution (1★ -> 10★ -> E1..E5) */}
            <div className="rounded-xl wood-panel border border-amber-400/45 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-300 uppercase flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400" />
                  Tiến Hóa ({formatStarLabel(selectedOwned.stars)} / E5)
                </span>
                <span className="text-[9px] text-slate-300">
                  Mảnh: <strong className="text-amber-300">{heroShards}</strong> (+{save.resources.universalShards})
                </span>
              </div>

              {selectedOwned.stars < 15 ? (
                <div className="flex items-center justify-between gap-1.5">
                  <div className="text-[10px] text-slate-300">
                    Cần <strong className="text-amber-300">{starCost.shards} Mảnh</strong> +{' '}
                    <strong className="text-amber-300">{starCost.beli.toLocaleString('vi-VN')} Beli</strong>
                    {starCost.breakStones > 0 && (
                      <>
                        {' + '}
                        <strong className="text-red-300">{starCost.breakStones} ĐP</strong>
                      </>
                    )}
                  </div>
                  <button
                    id="btn-hero-starup"
                    onClick={() => onStarUpHero(selectedOwned.heroId)}
                    disabled={
                      totalShards < starCost.shards ||
                      save.resources.beli < starCost.beli ||
                      save.resources.breakStones < starCost.breakStones
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-red-500 disabled:opacity-40 text-white text-[10px] font-black active:scale-95 transition shrink-0"
                  >
                    Lên {formatStarLabel(selectedOwned.stars + 1)}
                  </button>
                </div>
              ) : (
                <div className="text-[11px] font-black text-amber-300">
                  Đã Thức Tỉnh Tối Thượng E5 (15 Sao)!
                </div>
              )}

              {/* E1 - E5 Talent Selector */}
              <div className="pt-1.5 border-t border-amber-500/20 space-y-1.5">
                <div className="text-[10px] font-black text-amber-200">
                  Thiên Phú E1 – E5 (Chọn 1 trong 3 mỗi bậc):
                </div>
                {([1, 2, 3, 4, 5] as const).map((tier) => {
                  const unlocked = eTier >= tier;
                  const chosen = (selectedOwned.eTalents?.[tier] ?? 0) as 0 | 1 | 2;
                  const choices = E_TALENT_TREE[tier];

                  return (
                    <div
                      key={tier}
                      className={`rounded-lg p-1.5 border ${
                        unlocked
                          ? 'bg-ocean-950/85 border-amber-400/40'
                          : 'bg-ocean-950/40 border-slate-800 opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] font-black mb-1 gap-1">
                        <span className="text-amber-300 shrink-0">E{tier}</span>
                        <span className="text-slate-400 truncate">
                          {unlocked ? choices[chosen].description : `Mở khi đạt E${tier}`}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {choices.map((c) => (
                          <button
                            key={c.optionIndex}
                            disabled={!unlocked}
                            onClick={() => {
                              soundEngine.playClick();
                              onSelectETalent(selectedOwned.heroId, tier, c.optionIndex);
                            }}
                            className={`py-1 px-1 rounded text-[8px] font-bold truncate border transition ${
                              unlocked && chosen === c.optionIndex
                                ? 'bg-amber-500 text-slate-950 border-amber-200 font-black'
                                : 'bg-ocean-900 text-slate-300 border-slate-700'
                            }`}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 100% Rebirth */}
            {(selectedOwned.level > 1 ||
              selectedOwned.ascension > 0 ||
              selectedOwned.treasureStars > 0 ||
              soulLv > 0) && (
              <div className="rounded-xl bg-ocean-900 border border-amber-500/25 p-2.5 space-y-1.5">
                <div className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" /> Đảo Tái Sinh Hoàn Trả 100%
                </div>
                {!confirmRebirth ? (
                  <button
                    id="btn-hero-rebirth"
                    onClick={() => setConfirmRebirth(true)}
                    className="w-full py-1.5 rounded-lg bg-ocean-800 border border-amber-400/40 text-amber-200 text-[10px] font-bold"
                  >
                    Tái Sinh (Hoàn 100% Beli, EXP, Đá ĐP, Bảo Vật, Đá LH)
                  </button>
                ) : (
                  <div className="flex gap-1.5">
                    <button
                      id="btn-hero-rebirth-confirm"
                      onClick={() => {
                        onRebirthHero(selectedOwned.heroId);
                        setConfirmRebirth(false);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black"
                    >
                      Xác Nhận Hoàn Trả 100%
                    </button>
                    <button
                      onClick={() => setConfirmRebirth(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (7 cols): Devil Fruit +20, Skins, Treasure/Haki, 4 Equipments, 4 Skills */}
          <div className="col-span-7 pirate-scroll space-y-2 pr-1 pb-14">
            {/* DEVIL FRUIT SLOT (+1 -> +20 & TRÁI NGỦ CON MẮT) */}
            <div className="rounded-xl wood-panel border border-fuchsia-400/50 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-fuchsia-300 uppercase flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-fuchsia-400" /> Ô Trái Ác Quỷ (+1 → +20)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    id="btn-toggle-fruit-picker"
                    onClick={() => setShowFruitPicker((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-fuchsia-600 text-white text-[10px] font-black active:scale-95"
                  >
                    {equippedFruit ? 'Đổi Trái' : `Gắn Trái (${save.devilFruits.length})`}
                  </button>
                  {equippedFruit && (
                    <button
                      onClick={() => onEquipDevilFruit(selectedOwned.heroId, null)}
                      className="px-2 py-1 rounded-lg bg-ocean-800 text-slate-300 text-[10px] font-bold"
                    >
                      Tháo
                    </button>
                  )}
                </div>
              </div>

              {equippedFruit && equippedFruitTpl && equippedFruitBonuses ? (
                <div className="rounded-xl bg-ocean-950/90 border border-fuchsia-400/40 p-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-lg">{equippedFruitTpl.iconEmoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <RarityBadge rarity={equippedFruitTpl.rarity} />
                        <span className="truncate">{equippedFruitTpl.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black">
                          +{equippedFruit.level}/20
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-300 font-bold mt-0.5">
                        +{equippedFruitBonuses.hpPct}% HP • +{equippedFruitBonuses.atkPct}% ATK • +
                        {equippedFruitBonuses.spd} SPD
                        {equippedFruitBonuses.sleepChancePct > 0 &&
                          ` • ${equippedFruitBonuses.sleepChancePct}% Ngủ/Choáng đầu lượt!`}
                      </div>
                    </div>
                  </div>

                  {equippedFruit.level < 20 && fruitEnhCost && (
                    <button
                      onClick={() => onEnhanceDevilFruit(equippedFruit.uid)}
                      disabled={
                        save.resources.beli < fruitEnhCost.beli ||
                        save.resources.hakiStones < fruitEnhCost.hakiStones
                      }
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 disabled:opacity-40 text-white text-[10px] font-black active:scale-95 transition shrink-0"
                    >
                      +{equippedFruit.level + 1} ({fruitEnhCost.hakiStones} Đá Haki)
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-[10px] text-slate-300 bg-ocean-950/70 rounded-lg p-2 border border-slate-800">
                  Chưa gắn Trái Ác Quỷ. Nhập Giftcode <strong className="text-amber-300">BKTD2511</strong> nhận ngay <strong className="text-fuchsia-300">Trái Ngủ (+10)</strong> hoặc bấm Gắn Trái!
                </div>
              )}

              {showFruitPicker && (
                <div className="rounded-xl bg-ocean-950 p-2 border border-fuchsia-500/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-amber-300 uppercase">
                      Kho Trái Ác Quỷ ({save.devilFruits.length})
                    </span>
                    <button
                      onClick={onRollNewDevilFruit}
                      className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black"
                    >
                      + Tầm Bảo Trái (800 KC)
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {save.devilFruits.map((df) => {
                      const dfTpl = DEVIL_FRUIT_MAP[df.templateId];
                      const dfBonus = computeDevilFruitBonuses(df);
                      const holderName = df.equippedHeroId
                        ? heroMap[df.equippedHeroId]?.name
                        : null;
                      return (
                        <div
                          key={df.uid}
                          className="rounded-lg bg-ocean-900 border border-slate-700 p-1.5 flex items-center justify-between gap-1.5"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-black text-white flex items-center gap-1">
                              <span>{dfTpl.iconEmoji}</span>
                              <RarityBadge rarity={dfTpl.rarity} />
                              <span className="truncate">
                                {dfTpl.name} (+{df.level})
                              </span>
                            </div>
                            <div className="text-[8px] text-emerald-300 truncate">
                              +{dfBonus.hpPct}%HP +{dfBonus.atkPct}%ATK +{dfBonus.spd}SPD
                              {holderName ? ` [${holderName}]` : ''}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              onEquipDevilFruit(selectedOwned.heroId, df.uid);
                              setShowFruitPicker(false);
                            }}
                            className="px-2 py-1 rounded bg-fuchsia-500 text-white text-[9px] font-black shrink-0"
                          >
                            Gắn
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* SKIN SYSTEM */}
            <div className="rounded-xl ocean-panel border border-cyan-400/40 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-cyan-300 uppercase flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5" /> Skin Đổi Ngoại Hình & Hoạt Cảnh Nộ
                </span>
                {activeSkin && (
                  <button
                    onClick={() => onUnlockOrEquipSkin(selectedOwned.heroId, null)}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px] font-bold"
                  >
                    Về Mặc Định
                  </button>
                )}
              </div>

              {heroSkins.length === 0 ? (
                <div className="text-[10px] text-slate-400">
                  Đang dùng ngoại hình 2.5D nguyên bản. (Nami, Robin, Hiyori, Perona, Hancock, Băng Mũ Rơm Egghead, Imu, Emeth có Skin đặc biệt!)
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {heroSkins.map((sk) => {
                    const isUnlocked =
                      sk.unlockDiamonds === 0 || save.unlockedSkins.includes(sk.id);
                    const isEquipped = selectedOwned.equippedSkinId === sk.id;
                    return (
                      <div
                        key={sk.id}
                        className={`rounded-xl p-2 border flex items-center justify-between gap-2 ${
                          isEquipped
                            ? 'bg-cyan-950/60 border-cyan-300'
                            : 'bg-ocean-950/85 border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-12 rounded-lg bg-ocean-900 border border-cyan-400/30 flex items-center justify-center shrink-0">
                            <PirateSprite2D
                              heroId={selectedOwned.heroId}
                              skinId={sk.id}
                              width={32}
                              height={42}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-black text-white truncate">{sk.name}</div>
                            <div className="text-[9px] text-emerald-300 font-bold">
                              +{sk.bonusHpPct}%HP +{sk.bonusAtkPct}%ATK +{sk.bonusSpd}SPD
                            </div>
                            <div className="text-[8px] text-amber-200 truncate">
                              VFX: {VFX_PRESET_META[sk.vfxOverride].label}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => onUnlockOrEquipSkin(selectedOwned.heroId, sk.id)}
                          className={`px-2 py-1 rounded-lg text-[9px] font-black shrink-0 ${
                            isEquipped
                              ? 'bg-emerald-500 text-slate-950'
                              : isUnlocked
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-amber-500 text-slate-950'
                          }`}
                        >
                          {isEquipped
                            ? 'Đang Mặc'
                            : isUnlocked
                              ? 'Trang Bị'
                              : `${sk.unlockDiamonds} KC`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Treasure, Haki & 4 Equipment Slots */}
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-6 rounded-xl ocean-panel border border-amber-400/35 p-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[11px] font-black text-amber-300">
                    <Gem className="w-3.5 h-3.5" /> Bảo Vật ({selectedOwned.treasureStars}★/10★)
                  </div>
                  <div className="text-[9px] text-emerald-300 mt-0.5 truncate">
                    {selectedOwned.treasureStars > 0
                      ? `+${(selectedOwned.treasureStars * 3.5).toFixed(1)}% HP/ATK`
                      : 'Chưa kích hoạt'}
                    {' • '}Đá BV: {save.resources.treasureStones}
                  </div>
                </div>
                {selectedOwned.treasureStars < 10 && (
                  <button
                    onClick={() => onUpgradeTreasure(selectedOwned.heroId)}
                    disabled={
                      save.resources.beli < trCost.beli ||
                      save.resources.treasureStones < trCost.treasureStones
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 disabled:opacity-40 text-slate-950 text-[9px] font-black shrink-0"
                  >
                    Nâng ({trCost.treasureStones})
                  </button>
                )}
              </div>

              <div className="col-span-6 rounded-xl ocean-panel border border-red-400/40 p-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[11px] font-black text-red-300">
                    <Flame className="w-3.5 h-3.5" /> Đá Haki
                    {selectedOwned.haki.unlocked && (
                      <RarityBadge rarity={selectedOwned.haki.rarity} />
                    )}
                  </div>
                  <div className="text-[9px] text-emerald-300 mt-0.5 truncate">
                    {selectedOwned.haki.unlocked
                      ? `${HAKI_TYPE_META[selectedOwned.haki.type].name}: +${selectedOwned.haki.atkPct}%ATK +${selectedOwned.haki.hpPct}%HP`
                      : `Khai mở Tam Sắc (${save.resources.hakiStones} Đá)`}
                  </div>
                </div>
                <button
                  onClick={() => onUnlockOrRefineHaki(selectedOwned.heroId)}
                  disabled={save.resources.hakiStones < 15 || save.resources.beli < 20000}
                  className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 disabled:opacity-40 text-white text-[9px] font-black shrink-0"
                >
                  {selectedOwned.haki.unlocked ? 'Tẩy (15)' : 'Mở (15)'}
                </button>
              </div>
            </div>

            {/* 4 Equipment Slots (Horizontal 4-Column Widescreen) */}
            <div className="rounded-xl wood-panel border border-amber-500/35 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-300 uppercase flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> 4 Ô Trang Bị Hải Tặc
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    id="btn-quick-equip"
                    onClick={() => onQuickEquipHero(selectedOwned.heroId)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black active:scale-95 transition"
                  >
                    Trang Bị Nhanh
                  </button>
                  <button
                    onClick={() => onUnequipAllHero(selectedOwned.heroId)}
                    className="px-2 py-1 rounded-lg bg-ocean-800 text-slate-200 text-[10px] font-bold active:scale-95 transition"
                  >
                    Tháo Hết
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {slots.map((slot) => {
                  const equipped = save.equipment.find(
                    (e) => e.equippedHeroId === selectedOwned.heroId && e.slot === slot
                  );
                  const eqStats = equipped ? getEquipmentStats(equipped) : null;
                  const enhCost = equipped
                    ? getEquipEnhanceCost(equipped.enhanceLevel, equipped.rarity)
                    : 0;

                  return (
                    <div
                      key={slot}
                      className="rounded-lg bg-ocean-950/85 border border-slate-700/80 p-1.5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold text-slate-400">
                            {EQUIP_SLOT_META[slot].short}
                          </span>
                          {equipped && <RarityBadge rarity={equipped.rarity} />}
                        </div>
                        {equipped ? (
                          <>
                            <div className="text-[10px] font-bold text-white mt-0.5 truncate">
                              {equipped.name}{' '}
                              <span className="text-amber-300">+{equipped.enhanceLevel}</span>
                            </div>
                            <div className="text-[8px] text-emerald-300 mt-0.5 truncate">
                              {eqStats?.atk ? `+${eqStats.atk}ATK ` : ''}
                              {eqStats?.hp ? `+${eqStats.hp}HP ` : ''}
                              {eqStats?.def ? `+${eqStats.def}DEF ` : ''}
                              {eqStats?.spd ? `+${eqStats.spd}SPD` : ''}
                            </div>
                          </>
                        ) : (
                          <div className="text-[9px] text-slate-500 py-1">Trống</div>
                        )}
                      </div>

                      {equipped && equipped.enhanceLevel < 15 && (
                        <button
                          onClick={() => onEnhanceEquipment(equipped.uid)}
                          disabled={save.resources.beli < enhCost}
                          className="mt-1 w-full py-0.5 rounded bg-ocean-800 disabled:opacity-40 border border-amber-400/40 text-amber-200 text-[8px] font-bold"
                        >
                          +1 ({enhCost.toLocaleString('vi-VN')})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4 Modular Skills (2x2 Grid) */}
            <div className="rounded-xl ocean-panel border border-slate-700/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-black text-amber-300 uppercase flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5" /> Bộ 4 Kỹ Năng Chiến Đấu
                </div>
                {soulLv > 0 && (
                  <span className="text-[10px] font-black text-fuchsia-300">
                    Luyện Hồn Lv.{soulLv} (+{soulLv * 10}% Hệ Số)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {selectedTpl.skills.map((sk, idx) => {
                  const reqAsc = sk.unlockAscension ?? 0;
                  const unlocked = selectedOwned.ascension >= reqAsc;
                  return (
                    <div
                      key={sk.id}
                      className={`p-2 rounded-lg border ${
                        idx === 1
                          ? 'bg-amber-950/35 border-amber-500/40'
                          : unlocked
                            ? 'bg-ocean-950/80 border-slate-800'
                            : 'bg-ocean-950/40 border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold gap-1">
                        <span className={`truncate ${idx === 1 ? 'text-amber-300' : 'text-white'}`}>
                          {idx === 1 && <Sparkles className="w-3 h-3 inline mr-1" />}
                          {sk.name}
                        </span>
                        {reqAsc > 0 && (
                          <span className="text-[8px] text-amber-300 flex items-center gap-0.5 shrink-0">
                            {!unlocked && <Lock className="w-2.5 h-2.5" />}
                            {unlocked ? 'Đã Mở' : `+${reqAsc}`}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">
                        {sk.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* FLOATING BOTTOM-RIGHT "LUYỆN HỒN" BUTTON (GÓC PHẢI PHÍA DƯỚI TRANG CHI TIẾT TƯỚNG!) */}
          <button
            id="btn-hero-soul-refine"
            onClick={() => {
              soundEngine.playClick();
              setShowSoulRefineDrawer(true);
            }}
            className="absolute bottom-3 right-3.5 z-30 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-red-600 to-amber-500 text-white text-xs font-black shadow-2xl border-2 border-amber-200 flex items-center gap-1.5 active:scale-95 transition"
          >
            <Flame className="w-4 h-4 text-amber-200" />
            <span>Luyện Hồn (Cấp {soulLv}/5)</span>
          </button>
        </div>

        {/* SOUL REFINE (LUYỆN HỒN KỸ NĂNG CẤP 1 -> CẤP 5) WIDESCREEN MODAL */}
        {showSoulRefineDrawer && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 px-safe">
            <div className="w-full max-w-[540px] rounded-2xl wood-panel border-2 border-fuchsia-400 p-3.5 space-y-2.5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-black text-amber-300 uppercase flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-fuchsia-400" />
                    Luyện Hồn Cường Hóa Kỹ Năng • {selectedTpl.name}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Đá Luyện Hồn hiện có:{' '}
                    <strong className="text-fuchsia-300">
                      {save.resources.soulRefineStones.toLocaleString('vi-VN')}
                    </strong>
                  </div>
                </div>
                <button
                  onClick={() => setShowSoulRefineDrawer(false)}
                  className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lv) => (
                  <div
                    key={lv}
                    className={`py-1.5 rounded-xl text-center border text-[10px] font-black ${
                      soulLv >= lv
                        ? 'bg-gradient-to-b from-fuchsia-600 to-amber-500 text-white border-amber-200 shadow'
                        : 'bg-ocean-950 text-slate-500 border-slate-800'
                    }`}
                  >
                    Cấp {lv}
                    <div className="text-[8px] font-bold mt-0.5">+{lv * 10}% ST</div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-ocean-950/90 border border-fuchsia-500/35 p-2.5 space-y-1 text-[11px]">
                <div className="text-emerald-300 font-bold">
                  • Mỗi cấp Luyện Hồn: +10% Hệ số Sát Thương/Hồi Máu kỹ năng, +6% ATK, +5% HP.
                </div>
                <div className={soulLv >= 3 ? 'text-amber-300 font-black' : 'text-slate-400'}>
                  • Hiệu ứng ẩn Cấp 3: Đòn đơn mục tiêu đánh thêm +1 kẻ địch & +15% Xuyên Giáp!
                </div>
                <div className={soulLv >= 5 ? 'text-fuchsia-300 font-black' : 'text-slate-400'}>
                  • Hiệu ứng ẩn Cấp 5: Tuyệt Kỹ Nộ 100 mở khóa 【Xuyên Bất Tử & Xuyên Bất Hoại】!
                </div>
              </div>

              {soulLv < 5 ? (
                <button
                  id="btn-confirm-soul-refine"
                  onClick={() => onSoulRefineHero(selectedOwned.heroId)}
                  disabled={
                    save.resources.soulRefineStones < soulCost.soulRefineStones ||
                    save.resources.beli < soulCost.beli
                  }
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-red-500 to-amber-500 disabled:opacity-40 text-white text-xs font-black active:scale-95 transition shadow-lg"
                >
                  Đột Phá Luyện Hồn Cấp {soulLv + 1} ({soulCost.soulRefineStones} Đá LH +{' '}
                  {soulCost.beli.toLocaleString('vi-VN')} Beli)
                </button>
              ) : (
                <div className="py-2 rounded-xl bg-fuchsia-950/60 border border-amber-300 text-center text-xs font-black text-amber-300">
                  ĐÃ ĐẠT CẢNH GIỚI LUYỆN HỒN TỐI ĐA (CẤP 5)!
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const decomposableHeroes = allHeroes.filter(
    (h) => (save.duplicates[h.id] ?? 0) > 0 || (save.shards[h.id] ?? 0) >= 40
  );

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Slim Single-Row Landscape Toolbar: View Tabs + 6 Faction Filters */}
      <div className="px-2 py-1.5 bg-ocean-900/80 border-b border-slate-800 flex items-center justify-between gap-1.5 overflow-x-auto shrink-0">
        <div className="flex items-center rounded-xl bg-ocean-950 p-0.5 border border-slate-800 shrink-0">
          <button
            onClick={() => {
              soundEngine.playClick();
              setViewMode('OWNED');
            }}
            className={`py-1 px-2 rounded-lg text-[9px] font-black transition ${
              viewMode === 'OWNED' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            Sở Hữu ({Object.keys(save.ownedHeroes).length})
          </button>
          <button
            id="btn-heroes-l3-tab"
            onClick={() => {
              soundEngine.playClick();
              setViewMode('L3_CHEST');
            }}
            className={`py-1 px-2 rounded-lg text-[9px] font-black flex items-center gap-1 transition ${
              viewMode === 'L3_CHEST'
                ? 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950'
                : 'text-amber-300'
            }`}
          >
            <Gift className="w-3 h-3 shrink-0" />
            <span>Rương L3 ({save.resources.l3Chests})</span>
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setViewMode('CODEX');
            }}
            className={`py-1 px-2 rounded-lg text-[9px] font-black flex items-center gap-1 transition ${
              viewMode === 'CODEX' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <BookOpen className="w-3 h-3 shrink-0" />
            <span>Đồ Giám ({allHeroes.length})</span>
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setViewMode('ALTAR');
            }}
            className={`py-1 px-1.5 rounded-lg text-[9px] font-black flex items-center gap-1 transition ${
              viewMode === 'ALTAR' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Recycle className="w-3 h-3" />
            <span>P.Giải</span>
          </button>
        </div>

        {/* 6 Faction Filters */}
        <div className="flex items-center gap-1 shrink-0">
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
              onClick={() => {
                soundEngine.playClick();
                setFactionFilter(fac);
              }}
              className={`px-1.5 py-1 rounded-lg text-[9px] font-bold shrink-0 transition ${
                factionFilter === fac
                  ? 'bg-amber-500/25 border border-amber-400 text-amber-300'
                  : 'bg-ocean-950/80 border border-slate-800 text-slate-400'
              }`}
            >
              {fac === 'ALL' ? 'Tất Cả' : FACTION_META[fac].short}
            </button>
          ))}
        </div>
      </div>

      {/* Widescreen Multi-Column Grid Content */}
      <div className="flex-1 pirate-scroll p-2.5">
        {viewMode === 'OWNED' && (
          <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
            {ownedList.map((oh) => {
              const tpl = heroMap[oh.heroId];
              const stats = computeHeroStats(
                oh,
                save.equipment,
                save.customHeroes,
                undefined,
                save.guildTech,
                save.devilFruits
              );
              const inFormation = save.formation.includes(oh.heroId);

              return (
                <button
                  key={oh.heroId}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedHeroId(oh.heroId);
                  }}
                  className="relative rounded-xl ocean-panel border border-amber-500/30 p-2 text-left active:scale-[0.98] transition hover:border-amber-400/70"
                >
                  <div className="flex items-center gap-2">
                    <PirateAvatar heroId={oh.heroId} skinId={oh.equippedSkinId} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] text-amber-300 font-bold truncate">
                        Lv.{oh.level} • +{oh.ascension}
                        {(oh.soulRefineLevel ?? 0) > 0 ? ` • Hồn ${oh.soulRefineLevel}` : ''}
                      </div>
                      <div className="text-[11px] font-black text-white truncate">{tpl.name}</div>
                      <div className="mt-0.5 flex items-center gap-1 flex-wrap">
                        <StarDisplay stars={oh.stars} compact />
                        {inFormation && (
                          <span className="px-1 py-0.5 rounded bg-emerald-500 text-slate-950 text-[8px] font-black">
                            Ra Trận
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-1.5 pt-1 border-t border-slate-800 flex items-center justify-between text-[9px]">
                    <span className="text-slate-300">{CLASS_META[tpl.heroClass].short}</span>
                    <span className="font-black text-amber-300">
                      LC {stats.power.toLocaleString('vi-VN')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* RƯƠNG L3 TỰ CHỌN (25 TƯỚNG BẢN MỞ RỘNG BÁ KHÍ TỰ DO: SP / UR / SS+) */}
        {viewMode === 'L3_CHEST' && (
          <div className="space-y-2">
            <div className="rounded-xl wood-panel border border-fuchsia-400/60 px-3 py-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-fuchsia-300" />
                  Rương L3 Tự Chọn • 25 Tướng Mới (Egghead – Elbaf – Ngũ Lão Tinh)
                </div>
                <p className="text-[10px] text-slate-200 truncate">
                  Chọn tự do tướng SP/UR/SS+ (đã có nhận +100 Mảnh nâng E5). Nhập mã{' '}
                  <strong className="text-amber-300">BAKHITUDO</strong> nhận 15 Rương L3!
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-fuchsia-600 text-white text-xs font-black shrink-0">
                Đang có: {save.resources.l3Chests} Rương
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {l3FilteredList.map((tpl) => {
                const isOwned = Boolean(save.ownedHeroes[tpl.id]);
                return (
                  <div
                    key={tpl.id}
                    className="rounded-xl ocean-panel border border-amber-500/35 p-2 flex items-center justify-between gap-2"
                  >
                    <button
                      onClick={() => setSelectedHeroId(tpl.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <PirateAvatar heroId={tpl.id} size={46} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <RarityBadge rarity={tpl.rarity} />
                          <span className="text-[9px] font-bold text-amber-300 truncate">
                            {FACTION_META[tpl.faction].short} • {CLASS_META[tpl.heroClass].short}
                          </span>
                        </div>
                        <div className="text-[11px] font-black text-white truncate mt-0.5">
                          {tpl.name}
                        </div>
                        <div className="text-[9px] text-sky-300 truncate">
                          Nộ: {tpl.skills[1].name}
                        </div>
                      </div>
                    </button>

                    <button
                      disabled={save.resources.l3Chests <= 0}
                      onClick={() => onOpenL3Chest(tpl.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 disabled:opacity-35 text-white text-[10px] font-black shrink-0 active:scale-95 transition shadow"
                    >
                      {isOwned ? '+100 Mảnh' : 'Chọn Ngay'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {viewMode === 'CODEX' && (
          <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
            {codexList.map((tpl) => {
              const owned = Boolean(save.ownedHeroes[tpl.id]);
              return (
                <button
                  key={tpl.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedHeroId(tpl.id);
                  }}
                  className={`rounded-xl p-2 text-left border transition active:scale-95 ${
                    owned
                      ? 'ocean-panel border-amber-500/35'
                      : 'bg-ocean-950/70 border-slate-800 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <PirateAvatar heroId={tpl.id} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] text-amber-300 font-bold truncate">
                        {FACTION_META[tpl.faction].short} • {CLASS_META[tpl.heroClass].short}
                      </div>
                      <div className="text-[11px] font-black text-white truncate">{tpl.name}</div>
                      <span
                        className={`mt-0.5 inline-block text-[8px] px-1.5 py-0.5 rounded font-bold ${
                          owned
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : tpl.isExpansionL3
                              ? 'bg-fuchsia-500/25 text-fuchsia-200'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {owned ? 'Đã Chiêu Mộ' : tpl.isExpansionL3 ? 'Mở Rộng L3' : 'Xem Kỹ Năng'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {viewMode === 'ALTAR' && (
          <div className="space-y-2">
            <div className="rounded-xl wood-panel border border-amber-500/40 px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-black text-amber-300 uppercase">
                  Đảo Phân Giải Hải Tặc
                </div>
                <p className="text-[10px] text-slate-300 truncate">
                  Phân giải bản sao / mảnh dư (&ge; 40 mảnh) nhận Hồn Hải Tặc đổi tướng SS/SSS/UR/SP tại Cửa Hàng!
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 text-xs font-black shrink-0">
                Hồn Hải Tặc: {save.resources.pirateSouls.toLocaleString('vi-VN')}
              </span>
            </div>

            {decomposableHeroes.length === 0 ? (
              <div className="rounded-xl bg-ocean-900/60 border border-slate-800 p-6 text-center text-xs text-slate-400">
                Hiện chưa có bản sao hoặc mảnh tướng dư (&ge; 40 mảnh). Hãy triệu tập thêm tại Quán Rượu!
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {decomposableHeroes.map((h) => {
                  const copies = save.duplicates[h.id] ?? 0;
                  const sh = save.shards[h.id] ?? 0;
                  const soulGain = RARITY_META[h.rarity].soulDecompose;
                  return (
                    <div
                      key={h.id}
                      className="rounded-xl ocean-panel border border-slate-700 p-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PirateAvatar heroId={h.id} size={42} />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-white truncate">{h.name}</div>
                          <div className="text-[9px] text-slate-300">
                            Bản sao: <strong className="text-amber-300">{copies}</strong> • Mảnh:{' '}
                            <strong className="text-amber-300">{sh}</strong>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => onDecomposeDuplicates(h.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black shrink-0 active:scale-95 transition"
                      >
                        +{soulGain} Hồn
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {renderHeroDetailModal()}
    </div>
  );
};
