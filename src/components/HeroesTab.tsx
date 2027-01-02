import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Eye,
  Flame,
  Gem,
  Gift,
  Heart,
  Lock,
  Palette,
  Plus,
  Shield,
  Sparkles,
  Star,
  Swords,
  Unlock,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  computeDevilFruitBonuses,
  DEVIL_FRUIT_MAP,
  getDevilFruitEnhanceCost,
} from '../data/devilFruits';
import { CLASS_META, FACTION_META, getAllHeroes, getHeroMap } from '../data/heroes';
import { PET_MAP, PET_TEMPLATES } from '../data/pets';
import { getSkinsForHero } from '../data/skins';
import {
  ALL_PUPPET_FACTIONS,
  getPuppetKey,
  getTotalTenStarPuppets,
  getUsablePuppetCount,
  makeDefaultTalentBook,
  makeDefaultVoidImprint,
  NAMED_TREASURE_MAP,
  NAMED_TREASURES,
  PUPPET_STAR_TIERS,
  TALENT_BOOK_META,
  VOID_CORE_V_DESCRIPTIONS,
} from '../data/treasuresAndPuppets';
import {
  computeScaledSkillPreview,
  E_TALENT_TREE,
  getHeroBasicAttackSkill,
  getHeroUltimateSkill,
  VFX_PRESET_META,
} from '../engine/skillBuilder';
import {
  computeHeroStats,
  EQUIP_SLOT_META,
  formatStarLabel,
  getAscensionCost,
  getEquipEnhanceCost,
  getEquipmentStats,
  getLevelUpCost,
  getMaxLevelForAscension,
  getStarUpCost,
  getTreasureUpgradeCost,
  getVoidImprintCoreCost,
  getVoidImprintNodeCost,
  HAKI_TYPE_META,
} from '../engine/stats';
import type {
  EquipSlot,
  FactionType,
  GameSaveState,
  ModularSkillConfig,
  NamedTreasureId,
  PetId,
  TalentBookBranch,
} from '../types/game';
import { APK_CANONICAL_UI } from '../data/apkAssetManifest';
import {
  ClassIcon,
  FactionIcon,
  NamedTreasureIcon,
  PetAvatarSvg,
  PirateAvatar,
  PirateSprite2D,
  RarityBadge,
  StarDisplay,
  ToySoldierPuppetCard,
} from './PirateAvatar';

export interface HeroesTabProps {
  save: GameSaveState;
  initialInspectHeroId?: string | null;
  onClearInitialInspect?: () => void;
  onBackToLobby: () => void;
  onExpandBagCapacity: () => void;
  onToggleHeroLock: (heroId: string) => void;
  onToggleHeroFavorite: (heroId: string) => void;
  onLevelUpHero: (heroId: string, times: number) => void;
  onAscendHero: (heroId: string) => void;
  onStarUpHero: (heroId: string, usePuppet?: boolean) => void;
  onConvertHeroFactionRandom: (heroId: string) => void;
  onSelectETalent: (heroId: string, tier: 1 | 2 | 3 | 4 | 5, optionIdx: 0 | 1 | 2) => void;
  onUpdateTalentBook: (
    heroId: string,
    action:
      | { kind: 'BRANCH'; branch: TalentBookBranch }
      | { kind: 'PAGE1_NODE'; nodeIdx: 0 | 1 | 2 }
      | { kind: 'PAGE2_SKILL'; skillIdx: 0 | 1 | 2 }
      | { kind: 'PAGE2_UPGRADE' }
  ) => void;
  onUpgradeVoidImprintNode: (
    heroId: string,
    node: 'atkNode' | 'defNode' | 'powerNode' | 'windNode' | 'coreV'
  ) => void;
  onUpgradeTreasure: (heroId: string) => void;
  onEquipNamedTreasure: (heroId: string, treasureId: NamedTreasureId | null) => void;
  onUnlockOrRefineHaki: (heroId: string) => void;
  onQuickEquipHero: (heroId: string) => void;
  onUnequipAllHero: (heroId: string) => void;
  onEnhanceEquipment: (equipUid: string) => void;
  onOpenL3Chest: (chosenHeroId: string) => void;
  onEquipDevilFruit: (heroId: string, fruitUid: string | null) => void;
  onEnhanceDevilFruit: (fruitUid: string) => void;
  onRollNewDevilFruit: () => void;
  onUnlockOrEquipSkin: (heroId: string, skinId: string | null) => void;
  onSelectActivePet: (petId: PetId) => void;
}

type HeroDetailRightTab = 'INFO' | 'EQUIP' | 'AWAKEN' | 'VOID_IMPRINT' | 'SKIN';

export const HeroesTab: React.FC<HeroesTabProps> = ({
  save,
  initialInspectHeroId,
  onClearInitialInspect,
  onBackToLobby,
  onExpandBagCapacity,
  onToggleHeroLock,
  onToggleHeroFavorite,
  onLevelUpHero,
  onAscendHero,
  onStarUpHero,
  onConvertHeroFactionRandom,
  onSelectETalent,
  onUpdateTalentBook,
  onUpgradeVoidImprintNode,
  onUpgradeTreasure,
  onEquipNamedTreasure,
  onUnlockOrRefineHaki,
  onQuickEquipHero,
  onUnequipAllHero,
  onEnhanceEquipment,
  onOpenL3Chest,
  onEquipDevilFruit,
  onEnhanceDevilFruit,
  onRollNewDevilFruit,
  onUnlockOrEquipSkin,
  onSelectActivePet,
}) => {
  const [viewMode, setViewMode] = useState<'OWNED' | 'CODEX' | 'PUPPET_CODEX' | 'L3_CHEST'>('OWNED');
  const [factionFilter, setFactionFilter] = useState<FactionType | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'POWER' | 'LEVEL' | 'STARS'>('POWER');
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(initialInspectHeroId ?? null);
  const [detailTab, setDetailTab] = useState<HeroDetailRightTab>('INFO');
  const [selectedSkillIdx, setSelectedSkillIdx] = useState<number>(0);
  const [showTalentBook, setShowTalentBook] = useState(false);
  const [showPetQuickModal, setShowPetQuickModal] = useState(false);
  const [showMaterialPicker, setShowMaterialPicker] = useState(false);
  const [usePuppetForAwaken, setUsePuppetForAwaken] = useState(true);
  const [showFruitPicker, setShowFruitPicker] = useState(false);

  const getSkillBadgeLabels = (skills: ModularSkillConfig[], idx: number) => {
    const sk = skills[idx];
    if (!sk) return { full: 'Kỹ Năng', short: 'KN' };
    if (sk.category === 'ULTIMATE') return { full: 'Tuyệt Kỹ Nộ', short: 'Nộ' };
    if (sk.category === 'NORMAL') return { full: 'Đánh Thường', short: 'Đánh' };
    let passiveNum = 0;
    for (let i = 0; i <= idx; i++) {
      if (skills[i]?.category === 'PASSIVE') passiveNum += 1;
    }
    return { full: `Nội Tại ${passiveNum}`, short: `NT ${passiveNum}` };
  };

  useEffect(() => {
    if (initialInspectHeroId) {
      setSelectedHeroId(initialInspectHeroId);
      setSelectedSkillIdx(0);
      setDetailTab('INFO');
      onClearInitialInspect?.();
    }
  }, [initialInspectHeroId, onClearInitialInspect]);

  const allHeroes = getAllHeroes(save.customHeroes);
  const heroMap = getHeroMap(save.customHeroes);
  const expansionL3Heroes = allHeroes.filter((h) => h.isExpansionL3);

  const ownedList = Object.values(save.ownedHeroes)
    .filter((oh) => {
      const tpl = heroMap[oh.heroId];
      if (!tpl) return false;
      return factionFilter === 'ALL' ? true : tpl.faction === factionFilter;
    })
    .sort((a, b) => {
      if (a.favorite && !b.favorite) return -1;
      if (!a.favorite && b.favorite) return 1;
      if (sortBy === 'LEVEL') return b.level - a.level;
      if (sortBy === 'STARS') return b.stars - a.stars;
      return (
        computeHeroStats(b, save.equipment, save.customHeroes, undefined, save.guildTech, save.devilFruits).power -
        computeHeroStats(a, save.equipment, save.customHeroes, undefined, save.guildTech, save.devilFruits).power
      );
    });

  const codexList = allHeroes.filter((t) =>
    factionFilter === 'ALL' ? true : t.faction === factionFilter
  );

  const selectedOwned = selectedHeroId ? save.ownedHeroes[selectedHeroId] : undefined;
  const selectedTpl = selectedHeroId ? heroMap[selectedHeroId] : undefined;

  // ==================== HERO DETAIL SCREEN (PARCHMENT 2-HALF + 5 VERTICAL RIGHT TABS) ====================
  const renderHeroDetailModal = () => {
    if (!selectedTpl) return null;
    const isSecretMod = selectedTpl.epithet.includes('[S???]');
    const heroUltSkill = getHeroUltimateSkill(selectedTpl);
    const heroBasicSkill = getHeroBasicAttackSkill(selectedTpl);

    // Read-only Codex Preview if not yet owned
    if (!selectedOwned) {
      return (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 px-safe pt-safe pb-safe">
          <div className="w-full h-full max-w-[850px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
            <div className="px-3 py-1.5 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RarityBadge rarity={selectedTpl.rarity} isSecretMod={isSecretMod} />
                <span className="text-xs font-black text-amber-200">{selectedTpl.name}</span>
                <span className="text-[10px] text-amber-100/80">• {selectedTpl.epithet}</span>
              </div>
              <button
                onClick={() => setSelectedHeroId(null)}
                className="p-1 rounded bg-red-700 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 htht-parchment p-3 grid grid-cols-12 gap-3 overflow-hidden">
              <div className="col-span-5 rounded-xl htht-parchment-card p-3 flex flex-col items-center justify-between text-center">
                <div className="flex items-center gap-1.5 text-xs font-black text-wood-900">
                  <FactionIcon faction={selectedTpl.faction} size={16} />
                  <span>Hệ {FACTION_META[selectedTpl.faction].name}</span>
                  <span>•</span>
                  <ClassIcon heroClass={selectedTpl.heroClass} size={15} />
                  <span>{CLASS_META[selectedTpl.heroClass].name}</span>
                </div>
                <PirateSprite2D heroId={selectedTpl.id} width={88} height={116} />
                <div className="w-full space-y-1.5">
                  <StarDisplay stars={selectedTpl.initialStars ?? 5} />
                  {selectedTpl.isExpansionL3 && save.resources.l3Chests > 0 && (
                    <button
                      onClick={() => onOpenL3Chest(selectedTpl.id)}
                      className="w-full py-1.5 rounded-xl htht-btn-orange text-[10px]"
                    >
                      🎁 Dùng 1 Rương L3 Chiêu Mộ Ngay (Còn {save.resources.l3Chests})
                    </button>
                  )}
                </div>
              </div>

              <div className="col-span-7 pirate-scroll space-y-2 pr-1">
                <div className="rounded-xl htht-parchment-card p-2 grid grid-cols-5 gap-1 text-center text-[10px] font-black">
                  <div>HP: <span className="text-emerald-800">{selectedTpl.baseStats.hp}</span></div>
                  <div>Công: <span className="text-red-800">{selectedTpl.baseStats.atk}</span></div>
                  <div>Thủ: <span className="text-blue-800">{selectedTpl.baseStats.def}</span></div>
                  <div>Tốc: <span className="text-amber-800">{selectedTpl.baseStats.spd}</span></div>
                  <div>Bạo: <span className="text-purple-800">{selectedTpl.baseStats.crit}%</span></div>
                </div>
                {selectedTpl.skills.map((sk, idx) => {
                  const lbl = getSkillBadgeLabels(selectedTpl.skills, idx);
                  return (
                    <div key={sk.id} className="rounded-xl htht-parchment-card p-2">
                      <div className="text-[11px] font-black text-wood-900">
                        [{lbl.full}] {sk.name}
                      </div>
                      <div className="text-[10px] text-wood-700 mt-0.5">{sk.description}</div>
                      {sk.voidUpgradeDesc && (
                        <div className="mt-1 px-1.5 py-0.5 rounded bg-fuchsia-950/10 border border-fuchsia-500/40 text-[9px] font-bold text-fuchsia-900">
                          ✦ {sk.voidUpgradeDesc}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Owned Hero Full 5-Tab Authentic Parchment Detail Screen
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

    const equippedFruit = save.devilFruits.find((f) => f.equippedHeroId === selectedOwned.heroId);
    const equippedFruitTpl = equippedFruit ? DEVIL_FRUIT_MAP[equippedFruit.templateId] : null;
    const equippedFruitBonuses = equippedFruit ? computeDevilFruitBonuses(equippedFruit) : null;
    const fruitEnhCost = equippedFruit ? getDevilFruitEnhanceCost(equippedFruit.level) : null;

    const heroSkins = getSkinsForHero(selectedOwned.heroId);
    const heroShards = save.shards[selectedOwned.heroId] ?? 0;
    const totalShards = heroShards + save.resources.universalShards;
    const usablePuppets = getUsablePuppetCount(
      save.puppets,
      selectedTpl.faction,
      starCost.puppetStarReq
    );
    const total10StarPuppets = getTotalTenStarPuppets(save.puppets);

    const vi = selectedOwned.voidImprint ?? makeDefaultVoidImprint();
    const tb = selectedOwned.talentBook ?? makeDefaultTalentBook();
    const eTier = Math.max(0, selectedOwned.stars - 10);
    const slots: EquipSlot[] = ['WEAPON', 'CLOAK', 'BOOTS', 'RING'];
    const inspectedSkill = selectedTpl.skills[selectedSkillIdx] ?? heroUltSkill;
    const inspectedPreview = computeScaledSkillPreview(
      inspectedSkill,
      selectedOwned.soulRefineLevel ?? 0,
      vi.coreVLevel
    );
    const ultimatePreview = computeScaledSkillPreview(
      heroUltSkill,
      selectedOwned.soulRefineLevel ?? 0,
      vi.coreVLevel
    );
    const voidNodeSum = vi.atkNode + vi.defNode + vi.powerNode + vi.windNode;

    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 px-safe pt-safe pb-safe">
        <div className="w-full h-full max-w-[890px] max-h-[calc(100dvh-12px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-3 py-1 bg-gradient-to-r from-[#5a3216] via-[#784520] to-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <RarityBadge rarity={selectedTpl.rarity} isSecretMod={isSecretMod} />
              <span className="text-xs font-black text-amber-200 truncate">{selectedTpl.name}</span>
              <StarDisplay stars={selectedOwned.stars} compact />
              {vi.coreVLevel > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-fuchsia-700 text-white text-[9px] font-black">
                  Ấn Ký V{vi.coreVLevel}
                </span>
              )}
            </div>
            <button
              id="btn-close-hero-detail"
              onClick={() => {
                setSelectedHeroId(null);
                setShowTalentBook(false);
                setShowPetQuickModal(false);
                setShowMaterialPicker(false);
              }}
              className="p-1 rounded-lg bg-red-700 border border-amber-300 text-white active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main 2-Half Parchment Body + 5 Vertical Tabs on Right Edge */}
          <div className="flex-1 min-h-0 flex p-2 gap-2 overflow-hidden">
            {/* ==================== LEFT HALF: LARGE 3D CHIBI MANNEQUIN + THIÊN PHÚ + PET + KHÓA/YÊU THÍCH ==================== */}
            <div className="w-[38%] shrink-0 rounded-xl htht-parchment relative p-2.5 flex flex-col justify-between overflow-hidden">
              {/* Top Row on Left Half: Thiên Phú (Top-Left) & Khóa + Yêu Thích (Top-Right) */}
              <div className="flex items-center justify-between z-10">
                <button
                  id="btn-hero-open-talent-book"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowTalentBook(true);
                  }}
                  className="px-2.5 py-1 rounded-xl htht-btn-gold text-[10px] flex items-center gap-1 shadow"
                >
                  <BookOpen className="w-3.5 h-3.5 text-red-900" />
                  <span>Thiên phú</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onToggleHeroLock(selectedOwned.heroId)}
                    title="Khóa tướng"
                    className={`p-1.5 rounded-lg border ${
                      selectedOwned.locked
                        ? 'bg-amber-400 border-amber-800 text-red-950'
                        : 'bg-white/80 border-amber-600/50 text-wood-700'
                    }`}
                  >
                    {selectedOwned.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => onToggleHeroFavorite(selectedOwned.heroId)}
                    title="Yêu thích"
                    className={`p-1.5 rounded-lg border ${
                      selectedOwned.favorite
                        ? 'bg-rose-500 border-rose-800 text-white'
                        : 'bg-white/80 border-amber-600/50 text-wood-700'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Center Pedestal & Enlarged Standing 3D Chibi Mannequin */}
              <div className="relative flex-1 flex flex-col items-center justify-center">
                <div
                  style={{ backgroundColor: FACTION_META[selectedTpl.faction].color }}
                  className="absolute w-32 h-32 rounded-full opacity-20 blur-md"
                />
                <div className="animate-breathe z-10">
                  <PirateSprite2D
                    heroId={selectedOwned.heroId}
                    skinId={selectedOwned.equippedSkinId}
                    width={106}
                    height={140}
                  />
                </div>
                <div className="w-32 h-5 -mt-2 rounded-full bg-amber-900/25 border border-amber-700/40" />
              </div>

              {/* Bottom Row on Left Half: Pet Button (Bottom-Left) + Faction/Class Badge */}
              <div className="flex items-center justify-between z-10">
                <button
                  onClick={() => setShowPetQuickModal(true)}
                  className="px-2.5 py-1 rounded-xl htht-wood-frame text-amber-100 text-[10px] font-black flex items-center gap-1 active:scale-95"
                >
                  <span>🐴 Pet:</span>
                  <span className="text-amber-300">
                    {save.pets.activePetId ? PET_MAP[save.pets.activePetId].name.split(' (')[0] : 'Chọn'}
                  </span>
                </button>

                <div className="px-2 py-0.5 rounded-lg bg-amber-900/15 border border-amber-700/35 flex items-center gap-1 text-[10px] font-black text-wood-900">
                  <FactionIcon faction={selectedTpl.faction} size={13} />
                  <ClassIcon heroClass={selectedTpl.heroClass} size={13} />
                  <span>{CLASS_META[selectedTpl.heroClass].name}</span>
                </div>
              </div>
            </div>

            {/* ==================== RIGHT HALF: CONTENT OF THE 5 TABS ==================== */}
            <div className="flex-1 min-w-0 rounded-xl htht-parchment p-2.5 pirate-scroll flex flex-col justify-between">
              {/* TAB 1: THÔNG TIN */}
              {detailTab === 'INFO' && (
                <div className="space-y-2">
                  {/* Combat Power & Level Row */}
                  <div className="rounded-xl htht-parchment-card p-2 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-wood-700">Lực chiến hiện tại</div>
                      <div className="text-base font-black text-red-800">
                        ⚔ {stats.power.toLocaleString('vi-VN')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-black text-wood-900">
                        LV <span className="text-amber-800">{selectedOwned.level}</span>/{levelCap}
                      </div>
                      <div className="text-[9px] font-bold text-emerald-800">
                        Đá EXP: {save.resources.heroExp.toLocaleString('vi-VN')}
                      </div>
                    </div>
                  </div>

                  {/* Dòng PHẨM (6 Ô Đột Phá) + Nút Tăng Cấp / x10 / Đột Phá */}
                  <div className="rounded-xl htht-parchment-card p-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-black text-wood-900 mr-1">Phẩm:</span>
                        {[1, 2, 3, 4, 5, 6].map((orb) => (
                          <span
                            key={orb}
                            className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] font-black ${
                              selectedOwned.ascension >= orb
                                ? 'bg-gradient-to-b from-amber-300 to-orange-600 border-red-900 text-white shadow'
                                : 'bg-amber-950/15 border-amber-700/40 text-transparent'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>

                      {!atCap ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            id="btn-hero-lv1"
                            disabled={
                              save.resources.beli < lvCost.beli || save.resources.heroExp < lvCost.exp
                            }
                            onClick={() => onLevelUpHero(selectedOwned.heroId, 1)}
                            className="px-2.5 py-1 rounded-lg htht-btn-green disabled:opacity-40 text-[10px]"
                          >
                            Tăng cấp
                          </button>
                          <button
                            id="btn-hero-lv10"
                            disabled={
                              save.resources.beli < lvCost.beli || save.resources.heroExp < lvCost.exp
                            }
                            onClick={() => onLevelUpHero(selectedOwned.heroId, 10)}
                            className="px-2.5 py-1 rounded-lg htht-btn-gold disabled:opacity-40 text-[10px]"
                          >
                            Tăng x10
                          </button>
                        </div>
                      ) : selectedOwned.ascension < 6 ? (
                        <button
                          id="btn-hero-ascend"
                          disabled={
                            save.resources.beli < ascCost.beli ||
                            save.resources.breakStones < ascCost.stones
                          }
                          onClick={() => onAscendHero(selectedOwned.heroId)}
                          className="px-3 py-1 rounded-lg htht-btn-orange disabled:opacity-40 text-[10px]"
                        >
                          Đột Phá ({ascCost.stones} Đá ĐP)
                        </button>
                      ) : (
                        <span className="text-[10px] font-black text-emerald-800">Max Lv.250</span>
                      )}
                    </div>
                  </div>

                  {/* 4 Chỉ Số Chính (Công, Máu, Thủ, Tốc độ) */}
                  <div className="rounded-xl htht-parchment-card p-2 grid grid-cols-4 gap-1.5 text-center">
                    <div>
                      <div className="text-[9px] font-bold text-wood-600">Công</div>
                      <div className="text-xs font-black text-red-800">
                        {stats.atk.toLocaleString('vi-VN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-wood-600">Máu</div>
                      <div className="text-xs font-black text-emerald-800">
                        {stats.hp.toLocaleString('vi-VN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-wood-600">Thủ</div>
                      <div className="text-xs font-black text-blue-800">
                        {stats.def.toLocaleString('vi-VN')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-wood-600">Tốc độ</div>
                      <div className="text-xs font-black text-amber-800">{stats.spd}</div>
                    </div>
                  </div>

                  {/* Các Ô Kỹ Năng Tròn Ở Đáy (1 Tuyệt Kỹ Nộ + 3 Nội Tại Chuẩn Bản Gốc) */}
                  <div className="rounded-xl htht-parchment-card p-2 space-y-1.5">
                    <div className="flex items-center justify-around">
                      {selectedTpl.skills.map((sk, idx) => {
                        const effectiveIdx =
                          selectedSkillIdx < selectedTpl.skills.length ? selectedSkillIdx : 0;
                        const isSel = effectiveIdx === idx;
                        const unlocked = selectedOwned.ascension >= (sk.unlockAscension ?? 0);
                        const lbl = getSkillBadgeLabels(selectedTpl.skills, idx);
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            onClick={() => setSelectedSkillIdx(idx)}
                            className={`relative w-11 h-11 rounded-full border-2 flex flex-col items-center justify-center transition ${
                              isSel
                                ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-red-800 scale-105 shadow'
                                : unlocked
                                  ? 'bg-[#4e2b13] border-[#d9a441] text-amber-200'
                                  : 'bg-slate-400 border-slate-600 opacity-60'
                            }`}
                          >
                            <Swords className={`w-4 h-4 ${isSel ? 'text-red-950' : 'text-amber-200'}`} />
                            <span
                              className={`text-[8px] font-black leading-none mt-0.5 ${
                                isSel ? 'text-red-950' : 'text-amber-100'
                              }`}
                            >
                              {lbl.short}
                            </span>
                            {vi.coreVLevel >= idx + 1 && (
                              <span className="absolute -top-1 -right-1 px-1 rounded-full bg-fuchsia-600 text-white text-[7px] font-black">
                                V{idx + 1}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-lg bg-amber-50/90 border border-amber-500/60 p-1.5 text-[10px]">
                      <div className="font-black text-red-900 flex items-center justify-between gap-1">
                        <span className="truncate">
                          [{getSkillBadgeLabels(selectedTpl.skills, selectedSkillIdx < selectedTpl.skills.length ? selectedSkillIdx : 0).full}]{' '}
                          {inspectedSkill.name}
                        </span>
                        <span className="text-[9px] text-amber-800 shrink-0">
                          {inspectedSkill.category === 'PASSIVE'
                            ? inspectedSkill.unlockAscension
                              ? `Phẩm ${inspectedSkill.unlockAscension}`
                              : 'Bị động'
                            : VFX_PRESET_META[inspectedSkill.vfx].label}
                        </span>
                      </div>
                      {inspectedSkill.category !== 'PASSIVE' &&
                        inspectedSkill.primaryEffect !== 'NONE' && (
                          <div className="flex items-center flex-wrap gap-1 mt-0.5 text-[9px] font-black">
                            <span className="px-1.5 py-0.2 rounded bg-red-100 text-red-900 border border-red-300">
                              Hệ số: {inspectedSkill.powerPct}%
                              {inspectedPreview.scaledPowerPct > inspectedSkill.powerPct
                                ? ` ➔ ${inspectedPreview.scaledPowerPct}%`
                                : ''}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-950 border border-amber-400">
                              Đánh thường: {heroBasicSkill.name} ({heroBasicSkill.powerPct}%)
                            </span>
                            {inspectedPreview.summaryTag && (
                              <span className="px-1.5 py-0.2 rounded bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300">
                                LH Cấp {inspectedPreview.effectiveSoulLevel}: {inspectedPreview.summaryTag}
                              </span>
                            )}
                          </div>
                        )}
                      {inspectedSkill.basicAttack && (
                        <div className="mt-0.5 text-[9px] font-black text-amber-900">
                          ⚔ Đánh thường 【{inspectedSkill.basicAttack.name ?? heroBasicSkill.name}】: {inspectedSkill.basicAttack.powerPct ?? heroBasicSkill.powerPct}% Công
                        </div>
                      )}
                      <div className="text-wood-800 leading-snug mt-0.5">
                        {inspectedSkill.description}
                      </div>
                      {inspectedSkill.voidUpgradeDesc && (
                        <div className="mt-1 px-1.5 py-0.5 rounded bg-fuchsia-950/10 border border-fuchsia-500/40 text-[9px] font-bold text-fuchsia-900 leading-snug">
                          ✦ {inspectedSkill.voidUpgradeDesc}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TRANG BỊ (4 Ô TRANG BỊ + BẢO VẬT + TRÁI ÁC QUỶ / HAKI) */}
              {detailTab === 'EQUIP' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-wood-900 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-amber-700" /> 4 Trang Bị • Bảo Vật • Trái Ác Quỷ
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        id="btn-quick-equip"
                        onClick={() => onQuickEquipHero(selectedOwned.heroId)}
                        className="px-2.5 py-1 rounded-lg htht-btn-green text-[10px]"
                      >
                        Trang bị nhanh
                      </button>
                      <button
                        onClick={() => onUnequipAllHero(selectedOwned.heroId)}
                        className="px-2 py-1 rounded-lg htht-btn-gold text-[10px]"
                      >
                        Gỡ trang bị
                      </button>
                    </div>
                  </div>

                  {/* 4 Gear Slots */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {slots.map((slot) => {
                      const eq = save.equipment.find(
                        (e) => e.equippedHeroId === selectedOwned.heroId && e.slot === slot
                      );
                      const eqSt = eq ? getEquipmentStats(eq) : null;
                      const enhCost = eq ? getEquipEnhanceCost(eq.enhanceLevel, eq.rarity) : 0;
                      return (
                        <div
                          key={slot}
                          className="rounded-xl htht-parchment-card p-1.5 flex flex-col justify-between text-center"
                        >
                          <div>
                            <div className="flex items-center justify-between text-[8px] font-black text-wood-700">
                              <span>{EQUIP_SLOT_META[slot].short}</span>
                              {eq && <RarityBadge rarity={eq.rarity} />}
                            </div>
                            {eq ? (
                              <>
                                <div className="text-[9px] font-black text-wood-900 truncate mt-0.5">
                                  {eq.name} +{eq.enhanceLevel}
                                </div>
                                <div className="text-[8px] text-emerald-800 font-bold truncate">
                                  {eqSt?.atk ? `+${eqSt.atk}C ` : ''}
                                  {eqSt?.hp ? `+${eqSt.hp}M ` : ''}
                                  {eqSt?.spd ? `+${eqSt.spd}T` : ''}
                                </div>
                              </>
                            ) : (
                              <div className="py-2 text-[9px] text-wood-500">Trống</div>
                            )}
                          </div>
                          {eq && eq.enhanceLevel < 15 && (
                            <button
                              disabled={save.resources.beli < enhCost}
                              onClick={() => onEnhanceEquipment(eq.uid)}
                              className="mt-1 py-0.5 rounded htht-btn-gold disabled:opacity-40 text-[8px]"
                            >
                              +1 ({(enhCost / 1000).toFixed(0)}K)
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Ô 5: Bảo Vật Kinh Điển (Mũ Mihawk, Nhẫn Hoa, Chân Sanji, Áo Râu Trắng, Vành Đai Nika) */}
                  <div className="rounded-xl htht-parchment-card p-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-wood-900 flex items-center gap-1">
                        <Gem className="w-3.5 h-3.5 text-amber-700" /> Ô Bảo Vật ({selectedOwned.treasureStars}★/10★)
                      </span>
                      {selectedOwned.treasureStars < 10 && (
                        <button
                          disabled={
                            save.resources.beli < trCost.beli ||
                            save.resources.treasureStones < trCost.treasureStones
                          }
                          onClick={() => onUpgradeTreasure(selectedOwned.heroId)}
                          className="px-2 py-0.5 rounded htht-btn-gold disabled:opacity-40 text-[9px]"
                        >
                          Nâng Sao BV ({trCost.treasureStones} Đá BV)
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {NAMED_TREASURES.filter((t) => save.ownedTreasures.includes(t.id)).map((tr) => {
                        const active = selectedOwned.equippedTreasureId === tr.id;
                        return (
                          <button
                            key={tr.id}
                            onClick={() =>
                              onEquipNamedTreasure(selectedOwned.heroId, active ? null : tr.id)
                            }
                            className={`px-2 py-1 rounded-lg text-[9px] font-black border flex items-center gap-1 ${
                              active
                                ? 'bg-amber-300 border-red-800 text-red-950'
                                : 'bg-white/80 border-amber-500 text-wood-800'
                            }`}
                          >
                            <NamedTreasureIcon treasure={tr} size={14} />
                            <span>{tr.name}</span>
                          </button>
                        );
                      })}
                      {selectedOwned.equippedTreasureId && (
                        <div className="w-full text-[9px] text-emerald-800 font-bold">
                          ✔ {NAMED_TREASURE_MAP[selectedOwned.equippedTreasureId].desc}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ô 6: Trái Ác Quỷ (+1 -> +20) & Đá Haki */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded-xl htht-parchment-card p-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-purple-900 flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Trái Ác Quỷ
                        </span>
                        <button
                          id="btn-toggle-fruit-picker"
                          onClick={() => setShowFruitPicker((v) => !v)}
                          className="px-2 py-0.5 rounded htht-btn-orange text-[9px]"
                        >
                          {equippedFruit ? 'Đổi' : `Gắn (${save.devilFruits.length})`}
                        </button>
                      </div>
                      {equippedFruit && equippedFruitTpl && equippedFruitBonuses ? (
                        <div className="text-[9px] font-bold text-emerald-900">
                          <div>
                            {equippedFruitTpl.iconEmoji} {equippedFruitTpl.name} (+{equippedFruit.level}/20)
                          </div>
                          {equippedFruit.level < 20 && fruitEnhCost && (
                            <button
                              disabled={
                                save.resources.beli < fruitEnhCost.beli ||
                                save.resources.hakiStones < fruitEnhCost.hakiStones
                              }
                              onClick={() => onEnhanceDevilFruit(equippedFruit.uid)}
                              className="mt-1 w-full py-0.5 rounded htht-btn-gold disabled:opacity-40 text-[8px]"
                            >
                              Cường Hóa +{equippedFruit.level + 1} ({fruitEnhCost.hakiStones} Đá Haki)
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-[9px] text-wood-600">Chưa gắn Trái Ác Quỷ</div>
                      )}
                    </div>

                    <div className="rounded-xl htht-parchment-card p-2 flex flex-col justify-between">
                      <div>
                        <div className="text-[10px] font-black text-red-900 flex items-center gap-1">
                          <Flame className="w-3 h-3" /> Đá Haki ({save.resources.hakiStones})
                        </div>
                        <div className="text-[9px] font-bold text-emerald-800 mt-0.5">
                          {selectedOwned.haki.unlocked
                            ? `${HAKI_TYPE_META[selectedOwned.haki.type].name}: +${selectedOwned.haki.atkPct}%C +${selectedOwned.haki.hpPct}%M`
                            : 'Chưa khai mở Tam Sắc Haki'}
                        </div>
                      </div>
                      <button
                        disabled={save.resources.hakiStones < 15 || save.resources.beli < 20000}
                        onClick={() => onUnlockOrRefineHaki(selectedOwned.heroId)}
                        className="mt-1 py-0.5 rounded htht-btn-orange disabled:opacity-40 text-[9px]"
                      >
                        {selectedOwned.haki.unlocked ? 'Tẩy Luyện (15 Đá)' : 'Khai Mở (15 Đá)'}
                      </button>
                    </div>
                  </div>

                  {showFruitPicker && (
                    <div className="rounded-xl bg-amber-50 border-2 border-purple-500 p-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-black">
                        <span>Chọn Trái Ác Quỷ</span>
                        <button
                          onClick={onRollNewDevilFruit}
                          className="px-2 py-0.5 rounded htht-btn-gold text-[9px]"
                        >
                          + Tầm Bảo (800 KC)
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {save.devilFruits.map((df) => {
                          const dfTpl = DEVIL_FRUIT_MAP[df.templateId];
                          return (
                            <button
                              key={df.uid}
                              onClick={() => {
                                onEquipDevilFruit(selectedOwned.heroId, df.uid);
                                setShowFruitPicker(false);
                              }}
                              className="p-1.5 rounded-lg htht-parchment-card flex items-center justify-between text-left"
                            >
                              <span className="text-[9px] font-black truncate">
                                {dfTpl.iconEmoji} {dfTpl.name} (+{df.level})
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-purple-600 text-white text-[8px] font-black">
                                Gắn
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: THỨC TỈNH (NÂNG SAO BẰNG PHÔI LÍNH CHÌ HOẶC MẢNH + ĐỔI TƯỚNG) */}
              {detailTab === 'AWAKEN' && (
                <div className="space-y-2.5">
                  <div className="rounded-xl htht-parchment-card p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-wood-900 flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-600" />
                        Thức Tỉnh Sao: {formatStarLabel(selectedOwned.stars)} ➔{' '}
                        {selectedOwned.stars < 15 ? formatStarLabel(selectedOwned.stars + 1) : 'MAX E5'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-black">
                      <div className="rounded-lg bg-emerald-100 border border-emerald-500 py-1 text-emerald-900">
                        +10% Máu Tối Đa
                      </div>
                      <div className="rounded-lg bg-red-100 border border-red-500 py-1 text-red-900">
                        +10% Công Kích
                      </div>
                      <div className="rounded-lg bg-amber-100 border border-amber-500 py-1 text-amber-900">
                        Cường Hóa Kỹ Năng
                      </div>
                    </div>
                  </div>

                  {selectedOwned.stars < 15 ? (
                    <div className="rounded-xl htht-golden-dragon-altar p-2.5 space-y-2 text-amber-100 relative overflow-hidden">
                      {APK_CANONICAL_UI.fusingDragonBg && (
                        <img
                          src={APK_CANONICAL_UI.fusingDragonBg}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
                        />
                      )}
                      <div className="relative z-10 text-[10px] font-black text-amber-200 flex items-center justify-between">
                        <span>🐉 Bàn Rồng Vàng Thức Tỉnh (Chọn Phôi Lính Chì hoặc Mảnh Tướng):</span>
                        <span className="text-[9px] text-amber-300/90">Chuẩn THTDC</span>
                      </div>

                      <div className="flex items-center justify-center gap-3 py-1">
                        {/* Slot 1: Phôi Hình Nhân Lính Chì */}
                        <div onClick={() => setShowMaterialPicker(true)} className="cursor-pointer">
                          <ToySoldierPuppetCard
                            faction={selectedTpl.faction}
                            stars={starCost.puppetStarReq}
                            count={usablePuppets}
                            size={72}
                            selected={usePuppetForAwaken}
                          />
                        </div>

                        <span className="text-xs font-black text-amber-300">HOẶC</span>

                        {/* Slot 2: Mảnh Tướng */}
                        <button
                          onClick={() => setUsePuppetForAwaken(false)}
                          className={`rounded-xl p-2 flex flex-col items-center border transition ${
                            !usePuppetForAwaken
                              ? 'bg-amber-100 border-2 border-amber-400 shadow-lg scale-105'
                              : 'htht-parchment-card opacity-90'
                          }`}
                        >
                          <PirateAvatar heroId={selectedOwned.heroId} size={48} />
                          <span className="text-[9px] font-black text-wood-900 mt-1">
                            Mảnh: {totalShards}/{starCost.shards}
                          </span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => onConvertHeroFactionRandom(selectedOwned.heroId)}
                          className="py-2 rounded-xl htht-btn-gold text-xs"
                        >
                          🔄 Đổi tướng (200 KC)
                        </button>
                        <button
                          id="btn-hero-starup"
                          onClick={() =>
                            onStarUpHero(
                              selectedOwned.heroId,
                              usePuppetForAwaken && usablePuppets >= starCost.puppetCountReq
                            )
                          }
                          className="py-2 rounded-xl htht-btn-orange text-xs"
                        >
                          ⚡ Thức tỉnh lên {formatStarLabel(selectedOwned.stars + 1)}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-amber-200 border-2 border-amber-700 p-4 text-center text-xs font-black text-red-950">
                      👑 ĐÃ ĐẠT CẢNH GIỚI THỨC TỈNH TỐI ĐA E5 (15 SAO)!
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: ẤN KÝ LUYỆN HỒN (VOID IMPRINT SPIRAL TREE + 4 CORE V1-V4 REQUIRING LÍNH CHÌ 10★) */}
              {detailTab === 'VOID_IMPRINT' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-black text-wood-900">
                    <span>🌀 Cây Xoắn Ốc Ấn Ký Luyện Hồn (Void Imprint)</span>
                    <span className="text-red-800">
                      🔥 Đá LH: {save.resources.soulRefineStones} • 💂 Lính Chì 10★: {total10StarPuppets}
                    </span>
                  </div>

                  {/* Spiral Constellation SVG + 4 Attribute Nodes */}
                  <div className="relative rounded-xl bg-gradient-to-br from-[#231138] via-[#170c29] to-[#2c1221] border-2 border-[#d9a441] p-2.5 text-white">
                    <svg
                      viewBox="0 0 360 110"
                      className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
                    >
                      <path
                        d="M45 30 Q180 5 315 30 Q260 85 180 55 Q100 25 45 85 Q180 105 315 85"
                        stroke="#e879f9"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                        fill="none"
                      />
                    </svg>

                    {/* 4 Outer Spiral Stat Nodes */}
                    <div className="relative z-10 grid grid-cols-4 gap-1.5 mb-2">
                      {(
                        [
                          { key: 'atkNode' as const, label: 'Công Kích', cur: vi.atkNode },
                          { key: 'defNode' as const, label: 'Phòng Hộ', cur: vi.defNode },
                          { key: 'powerNode' as const, label: 'Uy Lực', cur: vi.powerNode },
                          { key: 'windNode' as const, label: 'Cuồng Phong', cur: vi.windNode },
                        ]
                      ).map((nd) => {
                        const ndCost = getVoidImprintNodeCost(nd.key, nd.cur);
                        const canAffordNode =
                          nd.cur < ndCost.maxLv &&
                          save.resources.soulRefineStones >= ndCost.soulRefineStones &&
                          save.resources.beli >= ndCost.beli;
                        return (
                          <button
                            key={nd.key}
                            disabled={!canAffordNode}
                            onClick={() => onUpgradeVoidImprintNode(selectedOwned.heroId, nd.key)}
                            className="rounded-xl bg-purple-950/85 border border-fuchsia-400/60 p-1.5 text-center active:scale-95 disabled:opacity-50"
                          >
                            <div className="text-[9px] font-black text-amber-300">{nd.label}</div>
                            <div className="text-xs font-black text-white">
                              {nd.cur}/{ndCost.maxLv}
                            </div>
                            <div className="text-[8px] text-fuchsia-200 leading-tight">
                              {nd.cur >= ndCost.maxLv
                                ? 'MAX'
                                : `${ndCost.soulRefineStones} Đá • ${(ndCost.beli / 1000).toFixed(0)}K`}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* 4 Large Core Nodes V1 -> V2 -> V3 -> V4 (Requires Lính Chì 10★) */}
                    <div className="relative z-10 grid grid-cols-4 gap-2">
                      {([1, 2, 3, 4] as const).map((vTier) => {
                        const unlocked = vi.coreVLevel >= vTier;
                        const isNext = vi.coreVLevel === vTier - 1;
                        const vMeta = VOID_CORE_V_DESCRIPTIONS[vTier];
                        const coreCost = getVoidImprintCoreCost(vTier);
                        const nodeSumOk = voidNodeSum >= coreCost.minNodeSumReq;
                        return (
                          <button
                            key={vTier}
                            id={isNext ? 'btn-void-core-upgrade' : undefined}
                            disabled={!isNext}
                            onClick={() => onUpgradeVoidImprintNode(selectedOwned.heroId, 'coreV')}
                            className={`py-1.5 px-1 rounded-2xl border-2 flex flex-col items-center transition ${
                              unlocked
                                ? 'bg-gradient-to-b from-fuchsia-500 to-amber-500 border-yellow-200 text-slate-950 shadow-lg'
                                : isNext
                                  ? 'bg-fuchsia-900/90 border-amber-300 text-white animate-pulse'
                                  : 'bg-slate-900/80 border-slate-700 text-slate-500'
                            }`}
                          >
                            <span className="text-xs font-black">{vMeta.label}</span>
                            <span className="text-[8px] font-bold">
                              {unlocked
                                ? 'Đã Thức Tỉnh'
                                : !nodeSumOk
                                  ? `Cần ${voidNodeSum}/${coreCost.minNodeSumReq} Đ`
                                  : `${coreCost.tenStarPuppets} LC 10★`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Next Core V Description + Live Ultimate Scaled Preview */}
                  <div className="rounded-xl htht-parchment-card p-2 text-[10px] space-y-1">
                    {vi.coreVLevel < 4 ? (
                      (() => {
                        const nextV = (vi.coreVLevel + 1) as 1 | 2 | 3 | 4;
                        const nextCost = getVoidImprintCoreCost(nextV);
                        return (
                          <>
                            <div className="font-black text-red-900 flex items-center justify-between gap-1">
                              <span>{VOID_CORE_V_DESCRIPTIONS[nextV].title}</span>
                              <span className="text-[9px] text-fuchsia-900">
                                Tổng điểm Ấn: {voidNodeSum}/{nextCost.minNodeSumReq}
                              </span>
                            </div>
                            <div className="text-wood-800">
                              {VOID_CORE_V_DESCRIPTIONS[nextV].desc} (Phí: {nextCost.soulRefineStones} Đá LH +{' '}
                              {(nextCost.beli / 1000).toFixed(0)}K Beli + {nextCost.tenStarPuppets} Lính Chì 10★)
                            </div>
                          </>
                        );
                      })()
                    ) : (
                      <div className="font-black text-emerald-900">
                        ✔ Đã khai mở hoàn toàn Ấn Ký Lõi V4 (Tuyệt Kỹ Xuyên Bất Tử &amp; +50% Uy Lực)!
                      </div>
                    )}
                    <div className="pt-1 border-t border-amber-700/20 text-[9px] font-black text-purple-900 flex items-center justify-between gap-1">
                      <span className="truncate">
                        ⚡ Tuyệt Kỹ 【{heroUltSkill.name}】: {heroUltSkill.powerPct}% ➔{' '}
                        {ultimatePreview.scaledPowerPct}%
                      </span>
                      {ultimatePreview.summaryTag && (
                        <span className="shrink-0 text-fuchsia-800">{ultimatePreview.summaryTag}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: SKIN */}
              {detailTab === 'SKIN' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-wood-900 flex items-center gap-1">
                      <Palette className="w-4 h-4 text-amber-700" /> Trang Phục Chibi 3D & Đổi Cut-in Nộ
                    </span>
                    {selectedOwned.equippedSkinId && (
                      <button
                        onClick={() => onUnlockOrEquipSkin(selectedOwned.heroId, null)}
                        className="px-2 py-0.5 rounded htht-btn-gold text-[9px]"
                      >
                        Mặc Định
                      </button>
                    )}
                  </div>

                  {heroSkins.length === 0 ? (
                    <div className="rounded-xl htht-parchment-card p-4 text-center text-xs font-bold text-wood-700">
                      Tướng này đang sử dụng trang phục nguyên tác Chibi 3D. (Các tướng Luffy, Zoro, Sanji, Nami, Robin, Chopper, Hancock, Hiyori, Perona, Imu, Emeth có Skin đặc biệt!)
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {heroSkins.map((sk) => {
                        const isUnlocked =
                          sk.unlockDiamonds === 0 || save.unlockedSkins.includes(sk.id);
                        const isEquipped = selectedOwned.equippedSkinId === sk.id;
                        return (
                          <div
                            key={sk.id}
                            className="rounded-xl htht-parchment-card p-2 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <PirateSprite2D
                                heroId={selectedOwned.heroId}
                                skinId={sk.id}
                                width={38}
                                height={50}
                              />
                              <div className="min-w-0">
                                <div className="text-[10px] font-black text-wood-900 truncate">
                                  {sk.name}
                                </div>
                                <div className="text-[9px] text-emerald-800 font-bold">
                                  +{sk.bonusHpPct}%M +{sk.bonusAtkPct}%C +{sk.bonusSpd}T
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => onUnlockOrEquipSkin(selectedOwned.heroId, sk.id)}
                              className={`px-2 py-1 rounded-lg text-[9px] font-black shrink-0 ${
                                isEquipped ? 'htht-btn-green' : 'htht-btn-gold'
                              }`}
                            >
                              {isEquipped
                                ? 'Đang Mặc'
                                : isUnlocked
                                  ? 'Mặc'
                                  : `${sk.unlockDiamonds} KC`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ==================== 5 VERTICAL TABS ON RIGHT MARGIN ==================== */}
            <div className="w-[82px] shrink-0 flex flex-col justify-between gap-1">
              {(
                [
                  { id: 'INFO', label: 'Thông tin' },
                  { id: 'EQUIP', label: 'Trang bị' },
                  { id: 'AWAKEN', label: 'Thức tỉnh' },
                  { id: 'VOID_IMPRINT', label: 'Ấn Ký' },
                  { id: 'SKIN', label: 'Skin' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  id={`btn-herotab-${t.id.toLowerCase()}`}
                  onClick={() => {
                    soundEngine.playClick();
                    setDetailTab(t.id);
                  }}
                  className={`flex-1 rounded-r-xl rounded-l-md text-[10px] font-black border transition ${
                    detailTab === t.id
                      ? 'htht-btn-gold border-amber-200 scale-[1.03]'
                      : 'bg-[#4e2b13] text-amber-100/85 border-[#8a5528]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ==================== SUB-MODAL A: CUỐN SÁCH THIÊN PHÚ 2 TRANG ==================== */}
        {showTalentBook && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 px-safe">
            <div className="w-full max-w-[790px] max-h-[calc(100dvh-16px)] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
              <div className="px-3 py-1 bg-[#5a3216] border-b-2 border-[#d9a441] flex items-center justify-between shrink-0">
                <span className="text-xs font-black text-amber-200 uppercase flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  Cuốn Sách Thiên Phú 2 Trang • {selectedTpl.name} (Đá Đột Phá: {save.resources.breakStones})
                </span>
                <button
                  onClick={() => setShowTalentBook(false)}
                  className="p-1 rounded bg-red-700 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Open 2-Page Parchment Book Layout */}
              <div className="flex-1 min-h-0 p-2 grid grid-cols-2 gap-2 bg-[#43230f]">
                {/* PAGE 1 (LEFT): CHỌN 1 TRONG 3 BẢNG (CUỒNG BẠO / THỦ NGỰ / VIỆN TRỢ) */}
                <div className="rounded-l-2xl rounded-r-sm htht-parchment p-2 pirate-scroll flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-black text-wood-800 uppercase mb-1.5">
                      Trang 1 • Chọn Bảng Thiên Phú Chủ Đạo
                    </div>
                    <div className="grid grid-cols-3 gap-1 mb-2">
                      {(['CUONG_BAO', 'THU_NGU', 'VIEN_TRO'] as TalentBookBranch[]).map((br) => (
                        <button
                          key={br}
                          onClick={() =>
                            onUpdateTalentBook(selectedOwned.heroId, { kind: 'BRANCH', branch: br })
                          }
                          className={`py-1 px-1 rounded-lg text-[10px] font-black border ${
                            tb.branch === br ? 'htht-btn-orange' : 'htht-parchment-card'
                          }`}
                        >
                          {TALENT_BOOK_META[br].name}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      {TALENT_BOOK_META[tb.branch].page1Nodes.map((nd, idx) => {
                        const lv = tb.page1Levels[idx as 0 | 1 | 2];
                        return (
                          <div
                            key={nd.title}
                            className="rounded-xl htht-parchment-card p-1.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-black text-wood-900">
                                {nd.title} (Lv.{lv}/10)
                              </div>
                              <div className="text-[9px] text-wood-700 truncate">{nd.perLvDesc}</div>
                            </div>
                            <button
                              disabled={lv >= 10 || save.resources.breakStones < 30}
                              onClick={() =>
                                onUpdateTalentBook(selectedOwned.heroId, {
                                  kind: 'PAGE1_NODE',
                                  nodeIdx: idx as 0 | 1 | 2,
                                })
                              }
                              className="px-2 py-1 rounded htht-btn-gold disabled:opacity-40 text-[9px] shrink-0"
                            >
                              Nâng (30 ĐP)
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* PAGE 2 (RIGHT): GẮN KỸ NĂNG THIÊN PHÚ & MỐC E1–E5 */}
                <div className="rounded-r-2xl rounded-l-sm htht-parchment p-2 pb-2.5 pirate-scroll space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-wood-800 uppercase">
                      Trang 2 • Gắn Tuyệt Kỹ Thiên Phú (Lv.{tb.page2Level}/10)
                    </span>
                    <button
                      disabled={tb.page2Level >= 10 || save.resources.breakStones < 50}
                      onClick={() =>
                        onUpdateTalentBook(selectedOwned.heroId, { kind: 'PAGE2_UPGRADE' })
                      }
                      className="px-2 py-0.5 rounded htht-btn-green disabled:opacity-40 text-[9px]"
                    >
                      Cường Hóa (50 ĐP)
                    </button>
                  </div>

                  <div className="space-y-1">
                    {TALENT_BOOK_META[tb.branch].page2Skills.map((sk, idx) => {
                      const active = tb.page2EquippedSkillIdx === idx;
                      return (
                        <button
                          key={sk.name}
                          onClick={() =>
                            onUpdateTalentBook(selectedOwned.heroId, {
                              kind: 'PAGE2_SKILL',
                              skillIdx: idx as 0 | 1 | 2,
                            })
                          }
                          className={`w-full rounded-xl px-2 py-1 text-left border ${
                            active
                              ? 'bg-amber-200 border-2 border-red-800'
                              : 'htht-parchment-card'
                          }`}
                        >
                          <div className="text-[10px] font-black text-wood-900">
                            {active ? '✔ ' : ''}{sk.name}
                          </div>
                          <div className="text-[8.5px] text-wood-700 leading-tight">{sk.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* E1 - E5 Breakthrough Talents */}
                  <div className="pt-1 border-t border-amber-700/25 space-y-1">
                    <div className="text-[9px] font-black text-wood-800">
                      Thiên Phú Siêu Việt E1 – E5:
                    </div>
                    {([1, 2, 3, 4, 5] as const).map((tier) => {
                      const unlocked = eTier >= tier;
                      const chosen = (selectedOwned.eTalents?.[tier] ?? 0) as 0 | 1 | 2;
                      return (
                        <div key={tier} className="grid grid-cols-4 gap-1 items-center">
                          <span className="text-[9px] font-black text-amber-900">
                            E{tier} {unlocked ? '' : '🔒'}
                          </span>
                          {E_TALENT_TREE[tier].map((c) => (
                            <button
                              key={c.optionIndex}
                              disabled={!unlocked}
                              onClick={() =>
                                onSelectETalent(selectedOwned.heroId, tier, c.optionIndex)
                              }
                              className={`py-0.5 px-1 rounded text-[8px] font-black truncate ${
                                unlocked && chosen === c.optionIndex
                                  ? 'htht-btn-orange'
                                  : 'bg-amber-100 text-wood-700 opacity-70'
                              }`}
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-MODAL B: POPUP LƯỚI CHỌN PHÔI LÍNH CHÌ THỨC TỈNH ==================== */}
        {showMaterialPicker && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 px-safe">
            <div className="w-full max-w-[680px] max-h-[360px] rounded-2xl htht-wood-frame flex flex-col overflow-hidden">
              <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
                <span className="text-xs font-black text-amber-200">
                  Chọn Nguyên Liệu Phôi Lính Chì 3D ({starCost.puppetStarReq}★ Hệ {FACTION_META[selectedTpl.faction].short} hoặc Vạn Năng)
                </span>
                <button
                  onClick={() => setShowMaterialPicker(false)}
                  className="p-1 rounded bg-red-700 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 htht-parchment p-3 pirate-scroll flex flex-wrap gap-2 items-start">
                {[selectedTpl.faction, 'ALL' as const].map((fac) => {
                  const cnt = save.puppets[getPuppetKey(fac, starCost.puppetStarReq)] ?? 0;
                  return (
                    <ToySoldierPuppetCard
                      key={fac}
                      faction={fac}
                      stars={starCost.puppetStarReq}
                      count={cnt}
                      size={78}
                      selected={usePuppetForAwaken}
                      onClick={() => {
                        setUsePuppetForAwaken(true);
                        setShowMaterialPicker(false);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-MODAL C: CHỌN NHANH PET ==================== */}
        {showPetQuickModal && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 px-safe">
            <div className="w-full max-w-[620px] rounded-2xl htht-wood-frame overflow-hidden">
              <div className="px-3 py-1.5 bg-[#5a3216] border-b border-amber-400 flex items-center justify-between">
                <span className="text-xs font-black text-amber-200">Chọn Thú Cưng Đồng Hành</span>
                <button
                  onClick={() => setShowPetQuickModal(false)}
                  className="p-1 rounded bg-red-700 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="htht-parchment p-3 grid grid-cols-3 gap-2">
                {PET_TEMPLATES.map((p) => {
                  const lv = save.pets.unlockedLevels[p.id] ?? 0;
                  return (
                    <button
                      key={p.id}
                      disabled={lv <= 0}
                      onClick={() => {
                        onSelectActivePet(p.id);
                        setShowPetQuickModal(false);
                      }}
                      className="rounded-xl htht-parchment-card p-2 flex flex-col items-center gap-1 disabled:opacity-45"
                    >
                      <PetAvatarSvg petId={p.id} size={46} />
                      <span className="text-[10px] font-black text-wood-900">{p.name}</span>
                      <span className="text-[9px] font-bold text-emerald-800">
                        {lv > 0 ? `Lv.${lv}` : 'Chưa Mở'}
                      </span>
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

  // ==================== MAIN SẢNH TƯỚNG SCREEN ====================
  return (
    <div className="w-full h-full bg-[#2e180b] pt-safe pb-safe px-safe flex flex-col overflow-hidden select-none">
      {/* Top Bar: Back + Sắp xếp + Số tướng/Sức chứa (+) + Thư Viện / Sổ Tay + Phôi Lính Chì + Rương L3 */}
      <div className="px-3 py-1.5 htht-wood-frame rounded-t-xl flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBackToLobby();
            }}
            className="px-2.5 py-1 rounded-lg htht-btn-gold text-[10px] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Sảnh Chính
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setSortBy((s) => (s === 'POWER' ? 'LEVEL' : s === 'LEVEL' ? 'STARS' : 'POWER'));
            }}
            className="px-2.5 py-1 rounded-lg bg-[#4e2b13] border border-amber-400/60 text-amber-100 text-[10px] font-black flex items-center gap-1"
          >
            <ArrowUpDown className="w-3 h-3 text-amber-300" />
            <span>
              Xếp: {sortBy === 'POWER' ? 'Lực chiến' : sortBy === 'LEVEL' ? 'Cấp độ' : 'Số sao'}
            </span>
          </button>

          {/* Bộ đếm Số tướng / Sức chứa (+) */}
          <div className="px-2.5 py-0.5 rounded-full bg-black/55 border border-amber-400/60 flex items-center gap-1.5 text-[10px] font-black text-amber-200">
            <span>
              {Object.keys(save.ownedHeroes).length}/{save.heroBagCapacity}
            </span>
            <button
              onClick={onExpandBagCapacity}
              title="Mở rộng sức chứa +20 ô (100 KC)"
              className="w-4 h-4 rounded-full htht-btn-green flex items-center justify-center"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('OWNED')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
              viewMode === 'OWNED' ? 'htht-btn-gold' : 'bg-[#462610] text-amber-100'
            }`}
          >
            Kho Tướng
          </button>
          <button
            onClick={() => setViewMode('CODEX')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
              viewMode === 'CODEX' ? 'htht-btn-gold' : 'bg-[#462610] text-amber-100'
            }`}
          >
            <BookOpen className="w-3 h-3" /> Thư Viện ({allHeroes.length})
          </button>
          <button
            onClick={() => setViewMode('PUPPET_CODEX')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
              viewMode === 'PUPPET_CODEX' ? 'htht-btn-gold' : 'bg-[#462610] text-amber-100'
            }`}
          >
            💂 Phôi Lính Chì
          </button>
          <button
            id="btn-heroes-l3-tab"
            onClick={() => setViewMode('L3_CHEST')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
              viewMode === 'L3_CHEST' ? 'htht-btn-orange' : 'bg-fuchsia-950 text-amber-200 border border-fuchsia-400/60'
            }`}
          >
            <Gift className="w-3 h-3" /> Rương L3 ({save.resources.l3Chests})
          </button>
        </div>
      </div>

      {/* Main Layout: Left 6 Faction Vertical Column + Center Multi-Column Parchment Grid */}
      <div className="flex-1 min-h-0 htht-parchment rounded-b-xl p-2 flex gap-2 overflow-hidden">
        {/* Left Column: 6 Vertical Faction Filter Buttons */}
        <div className="w-[102px] shrink-0 flex flex-col justify-between gap-1">
          {(
            [
              { id: 'ALL' as const, label: 'Tất Cả Hệ' },
              { id: 'NHANH_NHEN' as const, label: 'Nhanh nhẹn' },
              { id: 'BEN_BI' as const, label: 'Bền bỉ' },
              { id: 'CHINH_XAC' as const, label: 'Chính xác' },
              { id: 'SINH_KHI' as const, label: 'Sinh khí' },
              { id: 'THONG_MINH' as const, label: 'Thông minh' },
              { id: 'MINH_MAN' as const, label: 'Minh mẫn' },
            ]
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => {
                soundEngine.playClick();
                setFactionFilter(f.id);
              }}
              className={`flex-1 px-2 rounded-xl text-[10px] font-black flex items-center gap-1.5 border transition ${
                factionFilter === f.id
                  ? 'htht-btn-gold border-amber-700'
                  : 'htht-parchment-card hover:bg-amber-100'
              }`}
            >
              {f.id !== 'ALL' ? (
                <FactionIcon faction={f.id} size={15} selected={factionFilter === f.id} />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              )}
              <span className="truncate">{f.label}</span>
            </button>
          ))}
        </div>

        {/* Center Hero / Codex / Puppet Grid */}
        <div className="flex-1 min-w-0 pirate-scroll pr-1">
          {viewMode === 'OWNED' && (
            <div className="grid grid-cols-4 md:grid-cols-5 gap-2">
              {ownedList.map((oh) => {
                const tpl = heroMap[oh.heroId];
                const inFormation = save.formation.includes(oh.heroId);
                const isRainbowCard =
                  tpl.rarity === 'SP' || tpl.rarity === 'UR' || tpl.epithet.includes('[S???]');
                return (
                  <button
                    key={oh.heroId}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedHeroId(oh.heroId);
                      setSelectedSkillIdx(0);
                      setDetailTab('INFO');
                    }}
                    className={`relative rounded-xl active:scale-95 transition ${
                      isRainbowCard ? 'htht-rainbow-frame p-[2px]' : ''
                    }`}
                  >
                    <div className="w-full h-full rounded-[10px] htht-parchment-card p-1.5 flex flex-col items-center text-center hover:border-amber-700">
                      <PirateAvatar
                        heroId={oh.heroId}
                        skinId={oh.equippedSkinId}
                        size={62}
                        levelBadge={oh.level}
                      />
                      <div className="mt-1 text-[10px] font-black text-wood-900 truncate w-full">
                        {tpl.name}
                      </div>
                      <div className="mt-0.5 flex items-center justify-center gap-1">
                        <StarDisplay stars={oh.stars} compact />
                        {inFormation && (
                          <span className="px-1 py-[1px] rounded bg-emerald-600 text-white text-[7px] font-black">
                            Trận
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'CODEX' && (
            <div className="grid grid-cols-4 md:grid-cols-5 gap-2">
              {codexList.map((tpl) => {
                const isOwned = Boolean(save.ownedHeroes[tpl.id]);
                const isRainbowCard =
                  tpl.rarity === 'SP' || tpl.rarity === 'UR' || tpl.epithet.includes('[S???]');
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedHeroId(tpl.id);
                      setSelectedSkillIdx(0);
                    }}
                    className={`rounded-xl transition active:scale-95 ${
                      isRainbowCard ? 'htht-rainbow-frame p-[2px]' : ''
                    }`}
                  >
                    <div
                      className={`w-full h-full rounded-[10px] p-1.5 flex flex-col items-center text-center border ${
                        isOwned
                          ? 'htht-parchment-card border-amber-600'
                          : 'bg-amber-100/75 border-amber-500/40 opacity-90'
                      }`}
                    >
                      <PirateAvatar heroId={tpl.id} size={58} />
                      <div className="mt-1 text-[10px] font-black text-wood-900 truncate w-full">
                        {tpl.name}
                      </div>
                      <StarDisplay stars={tpl.initialStars ?? 5} compact />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'PUPPET_CODEX' && (
            <div className="space-y-2">
              <div className="rounded-xl htht-parchment-card px-3 py-1.5 text-[10px] font-bold text-wood-800">
                Toàn bộ Phôi Hình Nhân <strong>&ldquo;Lính Chì&rdquo; 3D (SOL)</strong> đủ 6 Hệ + Vạn Năng các bậc <strong>5★, 6★, 9★, 10★</strong> dùng làm nguyên liệu Thức Tỉnh Sao và khai mở Ấn Ký Luyện Hồn V1–V4:
              </div>
              <div className="flex flex-wrap gap-2">
                {PUPPET_STAR_TIERS.flatMap((st) =>
                  ALL_PUPPET_FACTIONS.filter((fac) =>
                    factionFilter === 'ALL' ? true : fac === factionFilter || fac === 'ALL'
                  ).map((fac) => (
                    <ToySoldierPuppetCard
                      key={`${fac}_${st}`}
                      faction={fac}
                      stars={st}
                      count={save.puppets[getPuppetKey(fac, st)] ?? 0}
                      size={74}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {viewMode === 'L3_CHEST' && (
            <div className="grid grid-cols-3 gap-2">
              {expansionL3Heroes
                .filter((h) => (factionFilter === 'ALL' ? true : h.faction === factionFilter))
                .map((tpl) => {
                  const isOwned = Boolean(save.ownedHeroes[tpl.id]);
                  return (
                    <div
                      key={tpl.id}
                      className="rounded-xl htht-parchment-card p-2 flex items-center justify-between gap-2"
                    >
                      <button
                        onClick={() => setSelectedHeroId(tpl.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <PirateAvatar heroId={tpl.id} size={46} />
                        <div className="min-w-0">
                          <RarityBadge rarity={tpl.rarity} />
                          <div className="text-[10px] font-black text-wood-900 truncate mt-0.5">
                            {tpl.name}
                          </div>
                        </div>
                      </button>
                      <button
                        disabled={save.resources.l3Chests <= 0}
                        onClick={() => onOpenL3Chest(tpl.id)}
                        className="px-2.5 py-1.5 rounded-lg htht-btn-orange disabled:opacity-40 text-[9px] shrink-0"
                      >
                        {isOwned ? '+100 Mảnh' : 'Chọn Ngay'}
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {renderHeroDetailModal()}
    </div>
  );
};
