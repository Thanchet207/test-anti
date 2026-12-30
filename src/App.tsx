import React, { useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AdminModal } from './components/AdminModal';
import { BattleArenaModal } from './components/BattleArenaModal';
import { CampaignTab } from './components/CampaignTab';
import { DungeonsTab } from './components/DungeonsTab';
import { FormationModal } from './components/FormationModal';
import { GachaTab } from './components/GachaTab';
import { HarborTab } from './components/HarborTab';
import { HeroesTab } from './components/HeroesTab';
import { setGlobalHeroRenderContext } from './components/PirateAvatar';
import { SettingsModal } from './components/SettingsModal';
import {
  buildBalancedPvpUnit,
  getAfkRatesPerHour,
  getCampaignStageConfig,
  getImpelDownFloorConfig,
  getResourceDungeonConfig,
  getWorldBossConfig,
  type ArenaOpponent,
  type BalancedPvpMetaPreset,
} from './data/campaigns';
import {
  DEVIL_FRUIT_MAP,
  DEVIL_FRUIT_TEMPLATES,
  getDevilFruitEnhanceCost,
} from './data/devilFruits';
import { getAllHeroes, getHeroMap, RARITY_META } from './data/heroes';
import { getPetUpgradeCost, PET_MAP } from './data/pets';
import { getShipUpgradeCost, WARSHIP_MAP } from './data/ships';
import { HERO_SKINS, SKIN_MAP } from './data/skins';
import {
  ALL_PUPPET_FACTIONS,
  consumeAnyTenStarPuppet,
  consumeUsablePuppets,
  getPuppetKey,
  makeDefaultTalentBook,
  makeDefaultVoidImprint,
  NAMED_TREASURES,
  PUPPET_STAR_TIERS,
} from './data/treasuresAndPuppets';
import { buildAllyBattleUnits } from './engine/battleEngine';
import {
  BUILTIN_GIFTCODES,
  createForgedEquipment,
  createInitialSaveState,
  generateDispatchBountyQuests,
  loadSaveState,
  makeDefaultOwnedHero,
  persistSaveState,
  recalculateHeroRefund,
  rollTavernGacha,
  type GachaGateType,
  type GachaPullItem,
} from './engine/saveStore';
import { resolveEffectiveSoulRefineLevel } from './engine/skillBuilder';
import {
  formatStarLabel,
  getAscensionCost,
  getEquipEnhanceCost,
  getLevelUpCost,
  getMaxLevelForAscension,
  getStarUpCost,
  getTreasureUpgradeCost,
  getVoidImprintCoreCost,
  getVoidImprintNodeCost,
  rollRefinedHakiStone,
} from './engine/stats';
import {
  fetchGlobalAdminPoolSafely,
  initFirebaseSafely,
  isEmailAdmin,
  loadAllHeroArtOverrides,
  subscribeCloudStatus,
  syncGlobalAdminPoolSafely,
  syncSaveToFirestoreSafely,
  type CloudSyncStatus,
} from './services/storage';
import type {
  BattleContextInfo,
  EquipSlot,
  FactionType,
  GameResources,
  GameSaveState,
  GiftcodeDefinition,
  GiftcodeReward,
  HeroArtOverride,
  HeroClass,
  HeroTemplate,
  NamedTreasureId,
  NavTab,
  OwnedDevilFruit,
  PetId,
  Rarity,
  TalentBookBranch,
  WarshipId,
} from './types/game';

export const App: React.FC = () => {
  const [save, setSave] = useState<GameSaveState>(() => loadSaveState());
  const [artOverrides, setArtOverrides] = useState<Record<string, HeroArtOverride>>({});
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>({
    mode: 'LOCAL_FALLBACK',
    configured: false,
    userEmail: null,
    userUid: null,
    lastError: null,
    lastSyncedAt: null,
  });

  const [activeTab, setActiveTab] = useState<NavTab>('HARBOR');
  const [gachaEntryMode, setGachaEntryMode] = useState<'NORMAL_TAVERN' | 'SPECIAL_FACTION'>(
    'NORMAL_TAVERN'
  );
  const [inspectHeroId, setInspectHeroId] = useState<string | null>(null);
  const [showFormation, setShowFormation] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [activeBattle, setActiveBattle] = useState<{
    context: BattleContextInfo;
    campaignTarget?: { chapter: number; stage: number; globalStage: number };
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sync global 3D Chibi Mannequin render context synchronously before render
  const equippedSkinMap: Record<string, string | null | undefined> = {};
  for (const [id, oh] of Object.entries(save.ownedHeroes)) {
    equippedSkinMap[id] = oh.equippedSkinId;
  }
  setGlobalHeroRenderContext(save.customHeroes, artOverrides, equippedSkinMap);

  useEffect(() => {
    const unsub = subscribeCloudStatus(setCloudStatus);
    initFirebaseSafely();
    void loadAllHeroArtOverrides().then(setArtOverrides);
    void fetchGlobalAdminPoolSafely().then((pool) => {
      if (!pool) return;
      if (pool.customHeroes.length === 0 && pool.customGiftcodes.length === 0) return;
      setSave((prev) => {
        const existingHeroIds = new Set(prev.customHeroes.map((h) => h.id));
        const mergedHeroes = [
          ...prev.customHeroes,
          ...pool.customHeroes.filter((h) => !existingHeroIds.has(h.id)),
        ];
        const existingCodes = new Set(prev.customGiftcodes.map((g) => g.code));
        const mergedCodes = [
          ...prev.customGiftcodes,
          ...pool.customGiftcodes.filter((g) => !existingCodes.has(g.code)),
        ];
        return {
          ...prev,
          customHeroes: mergedHeroes,
          customGiftcodes: mergedCodes,
        };
      });
    });
    return unsub;
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(save.soundEnabled);
    persistSaveState(save);
    const timer = window.setTimeout(() => {
      void syncSaveToFirestoreSafely(save);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [save]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const hasAdminAccess = save.adminUnlocked || isEmailAdmin(cloudStatus.userEmail);

  const handleToggleSound = () => {
    const nextVal = !save.soundEnabled;
    soundEngine.setEnabled(nextVal);
    if (nextVal) soundEngine.playClick();
    setSave((prev) => ({ ...prev, soundEnabled: nextVal }));
  };

  // ==================== REWARD BUNDLE HELPER ====================
  const applyGiftRewardBundle = (prev: GameSaveState, rw: GiftcodeReward): GameSaveState => {
    const nextPets = {
      ...prev.pets,
      unlockedLevels: { ...prev.pets.unlockedLevels },
    };
    if (rw.unlockPetId) {
      nextPets.unlockedLevels[rw.unlockPetId] = Math.max(
        1,
        nextPets.unlockedLevels[rw.unlockPetId] ?? 0
      );
      nextPets.activePetId = rw.unlockPetId;
    }

    const nextFruits = [...prev.devilFruits];
    if (rw.grantDevilFruit) {
      nextFruits.unshift({
        uid: `df_rw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        templateId: rw.grantDevilFruit.templateId,
        level: rw.grantDevilFruit.level,
        equippedHeroId: null,
      });
    }

    const nextOwned = { ...prev.ownedHeroes };
    const nextShards = { ...prev.shards };
    if (rw.grantGoroseiShards) {
      const goroseiIds = [
        'gorosei_five',
        'saturn_gyuki',
        'mars_itsumade',
        'warcury_fengxi',
        'jupeter_worm',
        'nusjuro_bakotsu',
      ];
      for (const gid of goroseiIds) {
        if (!nextOwned[gid]) nextOwned[gid] = makeDefaultOwnedHero(gid, 1, 5);
        nextShards[gid] = (nextShards[gid] ?? 0) + rw.grantGoroseiShards;
      }
    }

    const nextPuppets = { ...prev.puppets };
    if (rw.grantPuppet10Star) {
      const k10 = getPuppetKey('ALL', 10);
      nextPuppets[k10] = (nextPuppets[k10] ?? 0) + rw.grantPuppet10Star;
    }
    if (rw.grantPuppet6Star) {
      const k6 = getPuppetKey('ALL', 6);
      nextPuppets[k6] = (nextPuppets[k6] ?? 0) + rw.grantPuppet6Star;
    }

    return {
      ...prev,
      ownedHeroes: nextOwned,
      shards: nextShards,
      pets: nextPets,
      devilFruits: nextFruits,
      puppets: nextPuppets,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli + (rw.beli ?? 0),
        diamonds: prev.resources.diamonds + (rw.diamonds ?? 0),
        heroExp: prev.resources.heroExp + (rw.heroExp ?? 0),
        breakStones: prev.resources.breakStones + (rw.breakStones ?? 0),
        beerMugs: prev.resources.beerMugs + (rw.beerMugs ?? 0),
        luffySandals: prev.resources.luffySandals + (rw.luffySandals ?? 0),
        wheelCoins: prev.resources.wheelCoins + (rw.wheelCoins ?? 0),
        treasureStones: prev.resources.treasureStones + (rw.treasureStones ?? 0),
        hakiStones: prev.resources.hakiStones + (rw.hakiStones ?? 0),
        shipStones: prev.resources.shipStones + (rw.shipStones ?? 0),
        universalShards: prev.resources.universalShards + (rw.universalShards ?? 0),
        l1Chests: prev.resources.l1Chests + (rw.l1Chests ?? 0),
        l2Chests: prev.resources.l2Chests + (rw.l2Chests ?? 0),
        l3Chests: prev.resources.l3Chests + (rw.l3Chests ?? 0),
        soulRefineStones: prev.resources.soulRefineStones + (rw.soulRefineStones ?? 0),
      },
    };
  };

  // ==================== AFK REWARDS ====================
  const handleClaimAfk = () => {
    const now = Date.now();
    const elapsedSec = Math.max(
      0,
      Math.min(24 * 3600, Math.floor((now - save.campaign.lastAfkTimestamp) / 1000))
    );
    const rates = getAfkRatesPerHour(save.campaign.maxClearedGlobalStage);
    const addBeli = Math.floor((rates.beliPerHour * elapsedSec) / 3600);
    const addExp = Math.floor((rates.expPerHour * elapsedSec) / 3600);
    const addStones = Math.floor((rates.stonesPerHour * elapsedSec) / 3600);
    const addShip = Math.floor((rates.shipStonesPerHour * elapsedSec) / 3600);

    if (addBeli <= 0 && addExp <= 0) {
      notify('Rương AFK đang tích lũy, hãy quay lại sau ít phút!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      captainLevel: prev.captainLevel + (elapsedSec >= 1800 ? 1 : 0),
      resources: {
        ...prev.resources,
        beli: prev.resources.beli + addBeli,
        heroExp: prev.resources.heroExp + addExp,
        breakStones: prev.resources.breakStones + addStones,
        shipStones: prev.resources.shipStones + addShip,
      },
      campaign: {
        ...prev.campaign,
        lastAfkTimestamp: now,
      },
    }));
    notify(
      `Nhận Rương AFK: +${addBeli.toLocaleString('vi-VN')} Beli, +${addExp.toLocaleString('vi-VN')} Đá EXP!`
    );
  };

  const handleQuickAfk = () => {
    const today = new Date().toISOString().slice(0, 10);
    const usedToday =
      save.campaign.quickAfkDate === today ? save.campaign.quickAfkUsedToday : 0;
    const isFree = usedToday < 3;

    if (!isFree && save.resources.diamonds < 50) {
      notify('Không đủ 50 Kim Cương để Nhận Nhanh 2H!');
      return;
    }

    soundEngine.playUpgrade();
    const rates = getAfkRatesPerHour(save.campaign.maxClearedGlobalStage);
    const addBeli = rates.beliPerHour * 2;
    const addExp = rates.expPerHour * 2;
    const addStones = rates.stonesPerHour * 2;

    setSave((prev) => ({
      ...prev,
      captainLevel: prev.captainLevel + 1,
      resources: {
        ...prev.resources,
        diamonds: prev.resources.diamonds - (isFree ? 0 : 50),
        beli: prev.resources.beli + addBeli,
        heroExp: prev.resources.heroExp + addExp,
        breakStones: prev.resources.breakStones + addStones,
      },
      campaign: {
        ...prev.campaign,
        quickAfkDate: today,
        quickAfkUsedToday: usedToday + 1,
      },
    }));
    notify(
      `Nhận Nhanh 2H: +${addBeli.toLocaleString('vi-VN')} Beli, +${addExp.toLocaleString('vi-VN')} Đá EXP!`
    );
  };

  // ==================== 4-GATE TAVERN GACHA (1★–SP) ====================
  const handlePullGacha = (
    gate: GachaGateType,
    count: 1 | 10,
    selectedFaction?: FactionType
  ): GachaPullItem[] | null => {
    const resCopy = { ...save.resources };

    if (gate === 'ADVANCED') {
      if (resCopy.beerMugs >= count) {
        resCopy.beerMugs -= count;
      } else {
        const kc = count === 10 ? 2500 : 280;
        if (resCopy.diamonds < kc) {
          notify('Không đủ Thùng Bia hoặc Kim Cương!');
          return null;
        }
        resCopy.diamonds -= kc;
      }
    } else if (gate === 'FACTION') {
      if (resCopy.luffySandals < count) {
        notify('Không đủ Dép Luffy để Chiêu Mộ Đặc Biệt!');
        return null;
      }
      resCopy.luffySandals -= count;
    } else if (gate === 'NORMAL') {
      if (resCopy.normalTickets >= count) {
        resCopy.normalTickets -= count;
      } else {
        const beli = count === 10 ? 180000 : 20000;
        if (resCopy.beli < beli) {
          notify('Không đủ Vé Thường hoặc Beli!');
          return null;
        }
        resCopy.beli -= beli;
      }
    } else {
      const hearts = count * 20;
      if (resCopy.friendHearts < hearts) {
        notify('Không đủ Tim Tình Bạn!');
        return null;
      }
      resCopy.friendHearts -= hearts;
    }

    let advPity = save.gacha.advPity;
    let facPity = save.gacha.factionPity;
    const nextOwned = { ...save.ownedHeroes };
    const nextShards = { ...save.shards };
    const nextDupes = { ...save.duplicates };
    const results: GachaPullItem[] = [];
    const heroMap = getHeroMap(save.customHeroes);

    for (let i = 0; i < count; i++) {
      const rolled = rollTavernGacha(
        gate,
        advPity,
        facPity,
        nextOwned,
        save.customHeroes,
        selectedFaction
      );
      advPity = rolled.nextAdvPity;
      facPity = rolled.nextFactionPity;
      results.push(rolled.result);

      const tpl = heroMap[rolled.result.heroId];
      if (rolled.result.isNew) {
        nextOwned[rolled.result.heroId] = makeDefaultOwnedHero(
          rolled.result.heroId,
          1,
          tpl?.initialStars ?? 5
        );
      } else {
        nextShards[rolled.result.heroId] =
          (nextShards[rolled.result.heroId] ?? 0) + rolled.result.shardsConverted;
        nextDupes[rolled.result.heroId] = (nextDupes[rolled.result.heroId] ?? 0) + 1;
      }
    }

    const historyAdd = results.map((r) => ({
      heroId: r.heroId,
      banner: gate,
      time: Date.now(),
    }));

    setSave((prev) => ({
      ...prev,
      resources: resCopy,
      ownedHeroes: nextOwned,
      shards: nextShards,
      duplicates: nextDupes,
      gacha: {
        advPity,
        factionPity: facPity,
        totalPulls: prev.gacha.totalPulls + count,
        recentHistory: [...historyAdd, ...prev.gacha.recentHistory].slice(0, 30),
      },
    }));

    return results;
  };

  // ==================== CHESTS (L1/L2/L3), SHARDS, FORGE, FUSION & ALTAR ====================
  const handleOpenSelectChest = (tier: 'L1' | 'L2' | 'L3', chosenHeroId: string) => {
    const field =
      tier === 'L1' ? 'l1Chests' : tier === 'L2' ? 'l2Chests' : ('l3Chests' as const);
    if (save.resources[field] <= 0) {
      notify(`Không còn Rương ${tier}!`);
      return;
    }
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[chosenHeroId];
    if (!tpl) return;

    soundEngine.playGachaOpen(tpl.rarity);
    setSave((prev) => {
      const already = Boolean(prev.ownedHeroes[chosenHeroId]);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          [field]: Math.max(0, prev.resources[field] - 1),
        },
        ownedHeroes: already
          ? prev.ownedHeroes
          : { ...prev.ownedHeroes, [chosenHeroId]: makeDefaultOwnedHero(chosenHeroId, 1, 5) },
        shards: already
          ? { ...prev.shards, [chosenHeroId]: (prev.shards[chosenHeroId] ?? 0) + 100 }
          : prev.shards,
      };
    });
    notify(`Mở Rương ${tier}: Nhận 【${tpl.name}】!`);
  };

  const handleCombineHeroShards = (heroId: string, reqShards: number) => {
    const cur = save.shards[heroId] ?? 0;
    if (cur < reqShards) return;
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[heroId];
    if (!tpl) return;

    soundEngine.playGachaOpen(tpl.rarity);
    setSave((prev) => {
      const already = Boolean(prev.ownedHeroes[heroId]);
      return {
        ...prev,
        shards: { ...prev.shards, [heroId]: cur - reqShards },
        ownedHeroes: already
          ? prev.ownedHeroes
          : {
              ...prev.ownedHeroes,
              [heroId]: makeDefaultOwnedHero(heroId, 1, tpl.initialStars ?? 5),
            },
        duplicates: already
          ? { ...prev.duplicates, [heroId]: (prev.duplicates[heroId] ?? 0) + 1 }
          : prev.duplicates,
      };
    });
    notify(`Ghép mảnh thành công: Triệu hồi 【${tpl.name}】!`);
  };

  const handleCraftTreasure = (treasureId: NamedTreasureId) => {
    if (save.ownedTreasures.includes(treasureId) || save.resources.treasureStones < 60) return;
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, treasureStones: prev.resources.treasureStones - 60 },
      ownedTreasures: [...prev.ownedTreasures, treasureId],
    }));
    notify('Đã chế tạo Bảo Vật Hải Tặc thành công!');
  };

  const handleFuseThreeGears = (fromRarity: Rarity, toRarity: Rarity, allAtOnce: boolean) => {
    const costPer =
      fromRarity === 'B'
        ? 15000
        : fromRarity === 'A'
          ? 35000
          : fromRarity === 'SS'
            ? 85000
            : 180000;

    const matchesPool = (r: Rarity) =>
      fromRarity === 'B'
        ? r === 'B' || r === 'C'
        : fromRarity === 'A'
          ? r === 'A' || r === 'S'
          : fromRarity === 'SS'
            ? r === 'SS' || r === 'SS+'
            : r === 'UR' || r === 'SSS';

    const unequipped = save.equipment.filter(
      (e) => !e.equippedHeroId && matchesPool(e.rarity)
    );
    const maxCrafts = Math.min(
      Math.floor(unequipped.length / 3),
      Math.floor(save.resources.beli / costPer)
    );
    const crafts = allAtOnce ? maxCrafts : Math.min(1, maxCrafts);
    if (crafts <= 0) {
      notify('Không đủ 3 trang bị rảnh hoặc Beli!');
      return;
    }

    const consumedUids = new Set(unequipped.slice(0, crafts * 3).map((e) => e.uid));
    const newlyForged = Array.from({ length: crafts }).map(() =>
      createForgedEquipment(toRarity)
    );

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, beli: prev.resources.beli - crafts * costPer },
      equipment: [
        ...newlyForged,
        ...prev.equipment.filter((e) => !consumedUids.has(e.uid)),
      ],
    }));
    notify(`Lò Rèn thành công: Ghép ra ${crafts} trang bị phẩm 【${toRarity}】!`);
  };

  const handleSacrificeByStars = (heroIds: string[]) => {
    if (heroIds.length === 0) return;
    const heroMap = getHeroMap(save.customHeroes);
    let addSouls = 0;
    let addStones = 0;
    for (const id of heroIds) {
      const tpl = heroMap[id];
      addSouls += tpl ? RARITY_META[tpl.rarity].soulDecompose : 50;
      addStones += 45;
    }

    soundEngine.playUpgrade();
    setSave((prev) => {
      const nextOwned = { ...prev.ownedHeroes };
      let refundBeli = 0;
      let refundExp = 0;
      for (const id of heroIds) {
        if (nextOwned[id] && !prev.formation.includes(id) && !nextOwned[id].locked) {
          refundBeli += nextOwned[id].spentBeli;
          refundExp += nextOwned[id].spentExp;
          delete nextOwned[id];
        }
      }
      return {
        ...prev,
        ownedHeroes: nextOwned,
        resources: {
          ...prev.resources,
          pirateSouls: prev.resources.pirateSouls + addSouls,
          breakStones: prev.resources.breakStones + addStones,
          beli: prev.resources.beli + refundBeli,
          heroExp: prev.resources.heroExp + refundExp,
        },
      };
    });
    notify(`Huyết Tế thành công: +${addSouls} Đá Huyết Tế & +${addStones} Đá Đột Phá!`);
  };

  // ==================== HERO 5-TAB UPGRADES, TALENT BOOK & VOID IMPRINT ====================
  const handleLevelUpHero = (heroId: string, times: number) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;
    const cap = getMaxLevelForAscension(owned.ascension);
    if (owned.level >= cap) return;

    let curLv = owned.level;
    let beliLeft = save.resources.beli;
    let expLeft = save.resources.heroExp;
    let addBeli = 0;
    let addExp = 0;
    let count = 0;

    for (let i = 0; i < times; i++) {
      if (curLv >= cap) break;
      const cost = getLevelUpCost(curLv);
      if (beliLeft < cost.beli || expLeft < cost.exp) break;
      beliLeft -= cost.beli;
      expLeft -= cost.exp;
      addBeli += cost.beli;
      addExp += cost.exp;
      curLv += 1;
      count += 1;
    }

    if (count === 0) {
      notify('Không đủ Beli hoặc Đá EXP!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, beli: beliLeft, heroExp: expLeft },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          level: curLv,
          spentBeli: owned.spentBeli + addBeli,
          spentExp: owned.spentExp + addExp,
        },
      },
    }));
  };

  const handleAscendHero = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned || owned.ascension >= 6) return;
    const cost = getAscensionCost(owned.ascension + 1);
    if (save.resources.beli < cost.beli || save.resources.breakStones < cost.stones) {
      notify('Không đủ Đá Đột Phá hoặc Beli!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        breakStones: prev.resources.breakStones - cost.stones,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          ascension: owned.ascension + 1,
          spentBeli: owned.spentBeli + cost.beli,
          spentStones: owned.spentStones + cost.stones,
        },
      },
    }));
    notify(`Đột phá Phẩm lên +${owned.ascension + 1}!`);
  };

  const handleStarUpHero = (heroId: string, preferPuppet = true) => {
    const owned = save.ownedHeroes[heroId];
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[heroId];
    if (!owned || !tpl || owned.stars >= 15) return;

    const cost = getStarUpCost(owned.stars);
    if (
      save.resources.beli < cost.beli ||
      save.resources.breakStones < cost.breakStones
    ) {
      notify('Không đủ Beli hoặc Đá Đột Phá!');
      return;
    }

    // Option A: Use Phôi Hình Nhân Lính Chì
    if (preferPuppet) {
      const afterPuppets = consumeUsablePuppets(
        save.puppets,
        tpl.faction,
        cost.puppetStarReq,
        cost.puppetCountReq
      );
      if (afterPuppets) {
        const nextStars = owned.stars + 1;
        soundEngine.playUpgrade();
        setSave((prev) => ({
          ...prev,
          puppets: afterPuppets,
          resources: {
            ...prev.resources,
            beli: prev.resources.beli - cost.beli,
            breakStones: prev.resources.breakStones - cost.breakStones,
          },
          ownedHeroes: {
            ...prev.ownedHeroes,
            [heroId]: { ...owned, stars: nextStars },
          },
        }));
        notify(
          `Dùng Phôi Lính Chì ${cost.puppetStarReq}★ thức tỉnh 【${tpl.name}】 lên ${formatStarLabel(nextStars)}!`
        );
        return;
      }
    }

    // Option B: Fallback to Hero Shards + Universal Shards
    const ownShards = save.shards[heroId] ?? 0;
    const uniShards = save.resources.universalShards;
    if (ownShards + uniShards < cost.shards) {
      notify(
        `Cần 1 Phôi Lính Chì ${cost.puppetStarReq}★ hoặc ${cost.shards} Mảnh Tướng để thức tỉnh!`
      );
      return;
    }

    const useOwn = Math.min(ownShards, cost.shards);
    const useUni = cost.shards - useOwn;
    const nextStars = owned.stars + 1;

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        breakStones: prev.resources.breakStones - cost.breakStones,
        universalShards: prev.resources.universalShards - useUni,
      },
      shards: { ...prev.shards, [heroId]: ownShards - useOwn },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: { ...owned, stars: nextStars },
      },
    }));
    notify(`Thức tỉnh 【${tpl.name}】 lên ${formatStarLabel(nextStars)}!`);
  };

  const handleConvertHeroRandom = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[heroId];
    if (!owned || !tpl) return;
    if (save.resources.diamonds < 200) {
      notify('Cần 200 Kim Cương để Đổi Tướng cùng Hệ!');
      return;
    }
    const candidates = getAllHeroes(save.customHeroes).filter(
      (h) => h.faction === tpl.faction && h.rarity === tpl.rarity && h.id !== heroId && !save.ownedHeroes[h.id]
    );
    if (candidates.length === 0) {
      notify('Bạn đã sở hữu toàn bộ tướng cùng Hệ & Phẩm này!');
      return;
    }
    const nextTpl = candidates[Math.floor(Math.random() * candidates.length)];
    soundEngine.playGachaOpen(nextTpl.rarity);
    setSave((prev) => {
      const nextOwned = { ...prev.ownedHeroes };
      delete nextOwned[heroId];
      nextOwned[nextTpl.id] = { ...owned, heroId: nextTpl.id, equippedSkinId: null };
      return {
        ...prev,
        resources: { ...prev.resources, diamonds: prev.resources.diamonds - 200 },
        ownedHeroes: nextOwned,
        formation: prev.formation.map((id) => (id === heroId ? nextTpl.id : id)),
      };
    });
    setInspectHeroId(nextTpl.id);
    notify(`Đổi Tướng thành công sang 【${nextTpl.name}】!`);
  };

  const handleUpdateTalentBook = (
    heroId: string,
    action:
      | { kind: 'BRANCH'; branch: TalentBookBranch }
      | { kind: 'PAGE1_NODE'; nodeIdx: 0 | 1 | 2 }
      | { kind: 'PAGE2_SKILL'; skillIdx: 0 | 1 | 2 }
      | { kind: 'PAGE2_UPGRADE' }
  ) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;
    const tb = owned.talentBook ?? makeDefaultTalentBook();

    if (action.kind === 'BRANCH') {
      soundEngine.playClick();
      setSave((prev) => ({
        ...prev,
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...owned, talentBook: { ...tb, branch: action.branch } },
        },
      }));
      return;
    }

    if (action.kind === 'PAGE2_SKILL') {
      soundEngine.playClick();
      setSave((prev) => ({
        ...prev,
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...owned, talentBook: { ...tb, page2EquippedSkillIdx: action.skillIdx } },
        },
      }));
      notify('Đã gắn Tuyệt Kỹ Sách Thiên Phú!');
      return;
    }

    const stoneCost = action.kind === 'PAGE1_NODE' ? 30 : 50;
    if (save.resources.breakStones < stoneCost) {
      notify(`Cần ${stoneCost} Đá Đột Phá!`);
      return;
    }

    soundEngine.playUpgrade();
    const nextLevels: [number, number, number] = [...tb.page1Levels] as [number, number, number];
    let nextP2Lv = tb.page2Level;
    if (action.kind === 'PAGE1_NODE') {
      if (nextLevels[action.nodeIdx] >= 10) return;
      nextLevels[action.nodeIdx] += 1;
    } else {
      if (nextP2Lv >= 10) return;
      nextP2Lv += 1;
    }

    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, breakStones: prev.resources.breakStones - stoneCost },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          spentStones: owned.spentStones + stoneCost,
          talentBook: {
            ...tb,
            page1Levels: nextLevels,
            page2Level: nextP2Lv,
          },
        },
      },
    }));
  };

  const handleUpgradeVoidImprintNode = (
    heroId: string,
    node: 'atkNode' | 'defNode' | 'powerNode' | 'windNode' | 'coreV'
  ) => {
    const owned = save.ownedHeroes[heroId];
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[heroId];
    if (!owned || !tpl) return;
    const vi = owned.voidImprint ?? makeDefaultVoidImprint();

    if (node === 'coreV') {
      if (vi.coreVLevel >= 4) return;
      const nextV = (vi.coreVLevel + 1) as 1 | 2 | 3 | 4;
      const coreCost = getVoidImprintCoreCost(nextV);
      const nodeSum = vi.atkNode + vi.defNode + vi.powerNode + vi.windNode;
      if (nodeSum < coreCost.minNodeSumReq) {
        notify(
          `Cần tổng điểm Ấn Ký ${nodeSum}/${coreCost.minNodeSumReq} để khai mở Lõi V${nextV}!`
        );
        return;
      }
      if (
        save.resources.soulRefineStones < coreCost.soulRefineStones ||
        save.resources.beli < coreCost.beli
      ) {
        notify(
          `Cần ${coreCost.soulRefineStones} Đá Luyện Hồn & ${(coreCost.beli / 1000).toFixed(0)}K Beli để mở Lõi V${nextV}!`
        );
        return;
      }
      const afterPuppet = consumeAnyTenStarPuppet(save.puppets, tpl.faction);
      if (!afterPuppet) {
        notify('Cần 1 Phôi Lính Chì 10★ để đột phá Ấn Ký Lõi V1–V4!');
        return;
      }

      soundEngine.playGachaOpen('SP');
      setSave((prev) => ({
        ...prev,
        puppets: afterPuppet,
        resources: {
          ...prev.resources,
          beli: prev.resources.beli - coreCost.beli,
          soulRefineStones: prev.resources.soulRefineStones - coreCost.soulRefineStones,
        },
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: {
            ...owned,
            soulRefineLevel: resolveEffectiveSoulRefineLevel(owned.soulRefineLevel ?? 0, nextV),
            spentBeli: (owned.spentBeli ?? 0) + coreCost.beli,
            spentSoulRefineStones: (owned.spentSoulRefineStones ?? 0) + coreCost.soulRefineStones,
            voidImprint: { ...vi, coreVLevel: nextV },
          },
        },
      }));
      notify(`Khai mở thành công 【Ấn Ký Lõi V${nextV}】 bằng Lính Chì 10★!`);
      return;
    }

    const ndCost = getVoidImprintNodeCost(node, vi[node]);
    if (
      vi[node] >= ndCost.maxLv ||
      save.resources.soulRefineStones < ndCost.soulRefineStones ||
      save.resources.beli < ndCost.beli
    ) {
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - ndCost.beli,
        soulRefineStones: prev.resources.soulRefineStones - ndCost.soulRefineStones,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          spentBeli: (owned.spentBeli ?? 0) + ndCost.beli,
          spentSoulRefineStones: (owned.spentSoulRefineStones ?? 0) + ndCost.soulRefineStones,
          voidImprint: { ...vi, [node]: vi[node] + 1 },
        },
      },
    }));
  };

  const handleSelectETalent = (
    heroId: string,
    tier: 1 | 2 | 3 | 4 | 5,
    optionIdx: 0 | 1 | 2
  ) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;
    setSave((prev) => ({
      ...prev,
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          eTalents: { ...owned.eTalents, [tier]: optionIdx },
        },
      },
    }));
    notify(`Đã kích hoạt Thiên Phú E${tier}!`);
  };

  const handleUpgradeTreasure = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned || owned.treasureStars >= 10) return;
    const cost = getTreasureUpgradeCost(owned.treasureStars);
    if (
      save.resources.beli < cost.beli ||
      save.resources.treasureStones < cost.treasureStones
    ) {
      notify('Không đủ Đá Bảo Vật hoặc Beli!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        treasureStones: prev.resources.treasureStones - cost.treasureStones,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          treasureStars: owned.treasureStars + 1,
          spentBeli: owned.spentBeli + cost.beli,
          spentTreasureStones: owned.spentTreasureStones + cost.treasureStones,
        },
      },
    }));
    notify(`Nâng Bảo Vật lên ${owned.treasureStars + 1}★!`);
  };

  const handleUnlockOrRefineHaki = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;
    if (save.resources.hakiStones < 15 || save.resources.beli < 20000) {
      notify('Cần 15 Đá Haki và 20.000 Beli!');
      return;
    }

    const rolled = rollRefinedHakiStone();
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        hakiStones: prev.resources.hakiStones - 15,
        beli: prev.resources.beli - 20000,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          haki: rolled,
          spentBeli: owned.spentBeli + 20000,
          spentHakiStones: owned.spentHakiStones + 15,
        },
      },
    }));
    notify(`Tẩy luyện Đá Haki thành công (${rolled.rarity})!`);
  };

  const handleQuickEquipHero = (heroId: string) => {
    const rankScore: Record<Rarity, number> = {
      C: 1,
      B: 2,
      A: 3,
      S: 4,
      SS: 5,
      'SS+': 6,
      SSS: 7,
      UR: 8,
      SP: 9,
    };
    const slots: EquipSlot[] = ['WEAPON', 'CLOAK', 'RING', 'BOOTS'];
    const nextEq = save.equipment.map((e) => ({ ...e }));

    let changed = false;
    for (const slot of slots) {
      const candidates = nextEq
        .filter((e) => e.slot === slot && (!e.equippedHeroId || e.equippedHeroId === heroId))
        .sort(
          (a, b) =>
            rankScore[b.rarity] * 100 +
            b.enhanceLevel -
            (rankScore[a.rarity] * 100 + a.enhanceLevel)
        );
      const best = candidates[0];
      if (!best) continue;

      for (const item of nextEq) {
        if (item.slot === slot && item.equippedHeroId === heroId && item.uid !== best.uid) {
          item.equippedHeroId = null;
        }
      }
      if (best.equippedHeroId !== heroId) {
        best.equippedHeroId = heroId;
        changed = true;
      }
    }

    if (changed) {
      soundEngine.playUpgrade();
      setSave((prev) => ({ ...prev, equipment: nextEq }));
      notify('Đã trang bị nhanh bộ đồ mạnh nhất!');
    } else {
      notify('Chưa có trang bị rảnh tốt hơn trong kho.');
    }
  };

  const handleUnequipAllHero = (heroId: string) => {
    soundEngine.playClick();
    setSave((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) =>
        e.equippedHeroId === heroId ? { ...e, equippedHeroId: null } : e
      ),
    }));
    notify('Đã gỡ toàn bộ trang bị.');
  };

  const handleEnhanceEquipment = (equipUid: string) => {
    const target = save.equipment.find((e) => e.uid === equipUid);
    if (!target || target.enhanceLevel >= 15) return;
    const cost = getEquipEnhanceCost(target.enhanceLevel, target.rarity);
    if (save.resources.beli < cost) {
      notify('Không đủ Beli cường hóa!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, beli: prev.resources.beli - cost },
      equipment: prev.equipment.map((e) =>
        e.uid === equipUid ? { ...e, enhanceLevel: e.enhanceLevel + 1 } : e
      ),
    }));
  };

  const handleRebirthHero = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;

    const refund = recalculateHeroRefund(owned);
    const tenStarKey = getPuppetKey('ALL', 10);

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      puppets:
        refund.tenStarPuppets > 0
          ? {
              ...prev.puppets,
              [tenStarKey]: (prev.puppets[tenStarKey] ?? 0) + refund.tenStarPuppets,
            }
          : prev.puppets,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli + refund.beli,
        heroExp: prev.resources.heroExp + refund.heroExp,
        breakStones: prev.resources.breakStones + refund.breakStones,
        treasureStones: prev.resources.treasureStones + refund.treasureStones,
        hakiStones: prev.resources.hakiStones + refund.hakiStones,
        soulRefineStones: prev.resources.soulRefineStones + refund.soulRefineStones,
      },
      equipment: prev.equipment.map((e) =>
        e.equippedHeroId === heroId ? { ...e, equippedHeroId: null } : e
      ),
      devilFruits: prev.devilFruits.map((f) =>
        f.equippedHeroId === heroId ? { ...f, equippedHeroId: null } : f
      ),
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...makeDefaultOwnedHero(heroId, 1, owned.stars),
          eTalents: owned.eTalents,
          equippedSkinId: owned.equippedSkinId,
          locked: owned.locked,
          favorite: owned.favorite,
        },
      },
    }));
    notify(
      `Hoàn trả 100%: +${refund.beli.toLocaleString('vi-VN')} Beli, +${refund.heroExp.toLocaleString('vi-VN')} EXP` +
        (refund.soulRefineStones > 0 ? `, +${refund.soulRefineStones} Đá LH` : '') +
        (refund.tenStarPuppets > 0 ? `, +${refund.tenStarPuppets} Lính Chì 10★` : '') +
        '!'
    );
  };

  const handleEquipDevilFruit = (heroId: string, fruitUid: string | null) => {
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      devilFruits: prev.devilFruits.map((df) => {
        if (fruitUid && df.uid === fruitUid) return { ...df, equippedHeroId: heroId };
        if (df.equippedHeroId === heroId && df.uid !== fruitUid) {
          return { ...df, equippedHeroId: null };
        }
        return df;
      }),
    }));
    notify(fruitUid ? 'Đã gắn Trái Ác Quỷ!' : 'Đã tháo Trái Ác Quỷ.');
  };

  const handleEnhanceDevilFruit = (fruitUid: string) => {
    const target = save.devilFruits.find((f) => f.uid === fruitUid);
    if (!target || target.level >= 20) return;
    const cost = getDevilFruitEnhanceCost(target.level);
    if (save.resources.beli < cost.beli || save.resources.hakiStones < cost.hakiStones) {
      notify('Không đủ Beli hoặc Đá Haki!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        hakiStones: prev.resources.hakiStones - cost.hakiStones,
      },
      devilFruits: prev.devilFruits.map((f) =>
        f.uid === fruitUid ? { ...f, level: f.level + 1 } : f
      ),
    }));
    notify(`Cường hóa ${DEVIL_FRUIT_MAP[target.templateId].name} lên +${target.level + 1}/20!`);
  };

  const handleRollNewDevilFruit = () => {
    if (save.resources.diamonds < 800) {
      notify('Cần 800 Kim Cương!');
      return;
    }
    const picked =
      DEVIL_FRUIT_TEMPLATES[Math.floor(Math.random() * DEVIL_FRUIT_TEMPLATES.length)];
    const created: OwnedDevilFruit = {
      uid: `df_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      templateId: picked.id,
      level: 1,
      equippedHeroId: null,
    };
    soundEngine.playGachaOpen(picked.rarity);
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, diamonds: prev.resources.diamonds - 800 },
      devilFruits: [created, ...prev.devilFruits],
    }));
    notify(`Nhận Trái Ác Quỷ: 【${picked.name}】!`);
  };

  const handleUnlockOrEquipSkin = (heroId: string, skinId: string | null) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;

    if (!skinId) {
      soundEngine.playClick();
      setSave((prev) => ({
        ...prev,
        ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...owned, equippedSkinId: null } },
      }));
      return;
    }

    const skin = SKIN_MAP[skinId];
    if (!skin) return;
    const isUnlocked = skin.unlockDiamonds === 0 || save.unlockedSkins.includes(skinId);

    if (!isUnlocked) {
      if (save.resources.diamonds < skin.unlockDiamonds) {
        notify(`Cần ${skin.unlockDiamonds} Kim Cương!`);
        return;
      }
      soundEngine.playUpgrade();
      setSave((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          diamonds: prev.resources.diamonds - skin.unlockDiamonds,
        },
        unlockedSkins: [...prev.unlockedSkins, skinId],
        ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...owned, equippedSkinId: skinId } },
      }));
      notify(`Đã mở & mặc Skin 【${skin.name}】!`);
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...owned, equippedSkinId: skinId } },
    }));
    notify(`Đã mặc Skin 【${skin.name}】!`);
  };

  // ==================== SHIPS, PETS, SHOP, EVENTS, MAIL & DISPATCH ====================
  const handleUnlockOrUpgradeShip = (shipId: WarshipId) => {
    const ship = WARSHIP_MAP[shipId];
    const lv = save.ships.unlockedLevels[shipId] ?? 0;
    if (lv >= 20) return;
    const cost =
      lv === 0
        ? { beli: ship.unlockBeli, shipStones: ship.unlockShipStones }
        : getShipUpgradeCost(lv);

    if (save.resources.beli < cost.beli || save.resources.shipStones < cost.shipStones) {
      notify('Không đủ Beli hoặc Đá Tàu!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        shipStones: prev.resources.shipStones - cost.shipStones,
      },
      ships: {
        activeShipId: lv === 0 ? shipId : prev.ships.activeShipId,
        unlockedLevels: { ...prev.ships.unlockedLevels, [shipId]: lv + 1 },
      },
    }));
    notify(`Nâng cấp Chiến Hạm 【${ship.name}】 thành công!`);
  };

  const handleUnlockOrUpgradePet = (petId: PetId) => {
    const pet = PET_MAP[petId];
    const curLv = save.pets.unlockedLevels[petId] ?? 0;
    if (curLv >= 20) return;

    if (curLv === 0) {
      if (save.resources.diamonds < pet.unlockDiamonds) {
        notify(`Cần ${pet.unlockDiamonds} Kim Cương!`);
        return;
      }
      soundEngine.playUpgrade();
      setSave((prev) => ({
        ...prev,
        resources: { ...prev.resources, diamonds: prev.resources.diamonds - pet.unlockDiamonds },
        pets: {
          activePetId: petId,
          unlockedLevels: { ...prev.pets.unlockedLevels, [petId]: 1 },
        },
      }));
      notify(`Đã thu phục 【${pet.name}】!`);
      return;
    }

    const cost = getPetUpgradeCost(curLv);
    if (
      save.resources.beli < cost.beli ||
      save.resources.soulRefineStones < cost.soulRefineStones
    ) {
      notify('Không đủ Beli hoặc Đá Luyện Hồn!');
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli - cost.beli,
        soulRefineStones: prev.resources.soulRefineStones - cost.soulRefineStones,
      },
      pets: {
        ...prev.pets,
        unlockedLevels: { ...prev.pets.unlockedLevels, [petId]: curLv + 1 },
      },
    }));
    notify(`Nâng cấp ${pet.name} lên Lv.${curLv + 1}!`);
  };

  const handleBuyShopOffer: Parameters<typeof HarborTab>[0]['onBuyShopOffer'] = (
    currency,
    cost,
    grant,
    label
  ) => {
    if ((save.resources[currency] ?? 0) < cost) {
      notify('Không đủ tiền tệ để mua!');
      return;
    }
    soundEngine.playUpgrade();
    setSave((prev) => {
      const nextOwned = { ...prev.ownedHeroes };
      const nextShards = { ...prev.shards };
      if (grant.heroId) {
        if (nextOwned[grant.heroId]) {
          nextShards[grant.heroId] = (nextShards[grant.heroId] ?? 0) + 50;
        } else {
          nextOwned[grant.heroId] = makeDefaultOwnedHero(grant.heroId, 1, 5);
        }
      }
      const nextPuppets = { ...prev.puppets };
      if (grant.puppet6Star) {
        const k = getPuppetKey('ALL', 6);
        nextPuppets[k] = (nextPuppets[k] ?? 0) + grant.puppet6Star;
      }
      if (grant.puppet10Star) {
        const k = getPuppetKey('ALL', 10);
        nextPuppets[k] = (nextPuppets[k] ?? 0) + grant.puppet10Star;
      }
      return {
        ...prev,
        ownedHeroes: nextOwned,
        shards: nextShards,
        puppets: nextPuppets,
        resources: {
          ...prev.resources,
          [currency]: prev.resources[currency] - cost,
          beerMugs: prev.resources.beerMugs + (grant.beerMugs ?? 0),
          luffySandals: prev.resources.luffySandals + (grant.luffySandals ?? 0),
          wheelCoins: prev.resources.wheelCoins + (grant.wheelCoins ?? 0),
          breakStones: prev.resources.breakStones + (grant.breakStones ?? 0),
          heroExp: prev.resources.heroExp + (grant.heroExp ?? 0),
          soulRefineStones: prev.resources.soulRefineStones + (grant.soulRefineStones ?? 0),
          treasureStones: prev.resources.treasureStones + (grant.treasureStones ?? 0),
          l1Chests: prev.resources.l1Chests + (grant.l1Chests ?? 0),
          l2Chests: prev.resources.l2Chests + (grant.l2Chests ?? 0),
          l3Chests: prev.resources.l3Chests + (grant.l3Chests ?? 0),
        },
      };
    });
    notify(`Đã mua 【${label}】 tại Thương Hội Nami!`);
  };

  const handleRedeemGiftcode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (save.claimedGiftcodes.includes(code)) {
      notify(`Mã Giftcode 【${code}】 đã được sử dụng!`);
      return;
    }
    const allCodes = [...BUILTIN_GIFTCODES, ...save.customGiftcodes];
    const found = allCodes.find((g) => g.code.toUpperCase() === code);
    if (!found) {
      notify(`Mã Giftcode 【${code}】 không tồn tại!`);
      return;
    }

    soundEngine.playGachaOpen('SP');
    setSave((prev) => {
      const updated = applyGiftRewardBundle(prev, found.rewards);
      return {
        ...updated,
        claimedGiftcodes: [...prev.claimedGiftcodes, code],
      };
    });
    notify(`Đổi mã 【${code}】 thành công!`);
  };

  const handleSpinWheel = (tier: 'NORMAL' | 'SUPER', count: 1 | 5): string[] => {
    const coinCost = (tier === 'SUPER' ? 3 : 1) * count;
    if (save.resources.wheelCoins < coinCost) {
      notify(`Cần ${coinCost} Xu Vòng Quay!`);
      return [];
    }

    soundEngine.playUpgrade();
    const resCopy = { ...save.resources, wheelCoins: save.resources.wheelCoins - coinCost };
    const logs: string[] = [];
    const mult = tier === 'SUPER' ? 3.5 : 1;

    for (let i = 0; i < count; i++) {
      const r = Math.random();
      if (r < 0.2) {
        const amt = Math.round(15 * mult);
        resCopy.universalShards += amt;
        logs.push(`+${amt} Mảnh Vạn Năng`);
      } else if (r < 0.4) {
        resCopy.luffySandals += tier === 'SUPER' ? 3 : 1;
        logs.push(`+${tier === 'SUPER' ? 3 : 1} Dép Luffy`);
      } else if (r < 0.65) {
        const kc = Math.round(250 * mult);
        resCopy.diamonds += kc;
        logs.push(`+${kc} Kim Cương`);
      } else {
        const st = Math.round(18 * mult);
        resCopy.soulRefineStones += st;
        logs.push(`+${st} Đá Luyện Hồn`);
      }
    }

    setSave((prev) => ({ ...prev, resources: resCopy }));
    return logs;
  };

  const handleUpgradeGuildTech = (cls: HeroClass, stat: 'hpLv' | 'atkLv' | 'spdLv') => {
    const cur = save.guildTech[cls]?.[stat] ?? 0;
    if (cur >= 20) return;
    const cost = stat === 'spdLv' ? 100 : 80;
    if (save.resources.guildCoins < cost) {
      notify(`Cần ${cost} Xu Hạm Đội!`);
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, guildCoins: prev.resources.guildCoins - cost },
      guildTech: {
        ...prev.guildTech,
        [cls]: { ...prev.guildTech[cls], [stat]: cur + 1 },
      },
    }));
    notify('Nâng cấp Kỹ Năng Hạm Đội thành công!');
  };

  // ==================== BATTLES ====================
  const ensureTeamReady = (): boolean => {
    if (save.formation.filter(Boolean).length === 0) {
      notify('Hãy chọn ít nhất 1 tướng vào đội hình!');
      setShowFormation(true);
      return false;
    }
    return true;
  };

  const handleStartCampaignBattle = (chapter: number, stage: number) => {
    if (!ensureTeamReady()) return;
    const cfg = getCampaignStageConfig(chapter, stage);
    setActiveBattle({
      campaignTarget: { chapter, stage, globalStage: cfg.globalStage },
      context: {
        mode: 'CAMPAIGN',
        title: `Vượt Ải ${chapter}-${stage}`,
        subtitle: cfg.isBossStage ? `Quyết Đấu Boss Ải ${chapter}-${stage}` : `Hải Trình ${chapter}-${stage}`,
        theme: cfg.theme,
        enemyUnits: cfg.enemies,
        bossDialogue: cfg.bossDialogue,
        rewardsOnWin: cfg.rewards,
      },
    });
  };

  const handleChallengeImpelDown = () => {
    if (!ensureTeamReady()) return;
    const floor = save.impelDown.floor;
    const cfg = getImpelDownFloorConfig(floor);
    setActiveBattle({
      context: {
        mode: 'IMPEL_DOWN',
        title: `Impel Down • Tầng ${floor}`,
        subtitle: `Đột phá Tầng ${floor}`,
        theme: 'IMPEL_DOWN',
        enemyUnits: cfg.enemies,
        rewardsOnWin: { ...cfg.rewards, mazeCoins: 120 },
      },
    });
  };

  const handleChallengeArena = (opp: ArenaOpponent) => {
    if (!ensureTeamReady()) return;
    setActiveBattle({
      context: {
        mode: 'ARENA',
        title: `Đấu Trường • vs ${opp.captainName}`,
        subtitle: opp.crewName,
        theme: 'DRESSROSA',
        enemyUnits: opp.enemies,
        rewardsOnWin: {
          diamonds: opp.rewardDiamonds,
          arenaCoins: opp.rewardArenaCoins,
          greatPirateCoins: 60,
          arenaPointsDelta: opp.pointsGain,
        },
      },
    });
  };

  const handleChallengeBalancedPvp = (preset: BalancedPvpMetaPreset) => {
    if (save.balancedPvp.selectedTeam.length === 0) return;
    const balancedAllies = save.balancedPvp.selectedTeam.map((id, idx) =>
      buildBalancedPvpUnit(id, idx, 'ALLY', save.customHeroes)
    );
    const balancedEnemies = preset.teamIds.map((id, idx) =>
      buildBalancedPvpUnit(id, idx, 'ENEMY', save.customHeroes)
    );

    setActiveBattle({
      context: {
        mode: 'BALANCED_PVP',
        title: `PvP Cân Bằng E5 Lv.350 • vs ${preset.name}`,
        subtitle: preset.strategyDesc,
        theme: 'EGGHEAD',
        overrideAllyUnits: balancedAllies,
        enemyUnits: balancedEnemies,
        rewardsOnWin: {
          diamonds: preset.rewardDiamonds,
          soulRefineStones: preset.rewardSoulStones,
          arenaCoins: 150,
          greatPirateCoins: 100,
        },
      },
    });
  };

  const handleChallengeResourceDungeon = (kind: 'BELI' | 'EXP' | 'SHARD') => {
    if (!ensureTeamReady()) return;
    const cfg = getResourceDungeonConfig(kind, save.campaign.maxClearedGlobalStage);
    setActiveBattle({
      context: {
        mode: 'RESOURCE_DUNGEON',
        resourceDungeonKind: kind,
        title: cfg.title,
        subtitle: 'Đảo Thử Thách Hằng Ngày',
        theme: kind === 'BELI' ? 'ALABASTA' : kind === 'EXP' ? 'MARINEFORD' : 'EGGHEAD',
        enemyUnits: cfg.enemies,
        rewardsOnWin: cfg.rewards,
      },
    });
  };

  const handleChallengeWorldBoss = () => {
    if (!ensureTeamReady()) return;
    const cfg = getWorldBossConfig();
    setActiveBattle({
      context: {
        mode: 'WORLD_BOSS',
        title: 'Boss Hạm Đội & Sự Kiện • Onigashima',
        subtitle: 'Liên Minh Tứ Hoàng Kaido & Big Mom',
        theme: 'WANO',
        enemyUnits: cfg.enemies,
        rewardsOnWin: {
          diamonds: 500,
          beli: 250000,
          hakiStones: 40,
          shipStones: 35,
          soulRefineStones: 35,
          guildCoins: 250,
          greatPirateCoins: 150,
        },
      },
    });
  };

  const handleBattleFinish = (won: boolean, totalAllyDamage: number) => {
    if (!activeBattle) return;
    const { context, campaignTarget } = activeBattle;
    const today = new Date().toISOString().slice(0, 10);

    if (won || context.mode === 'WORLD_BOSS') {
      const rw = context.rewardsOnWin;
      const bossExtraDiamonds =
        context.mode === 'WORLD_BOSS'
          ? Math.min(1500, Math.floor(totalAllyDamage / 15000) * 25)
          : 0;

      setSave((prev) => {
        let nextChapter = prev.campaign.chapter;
        let nextStage = prev.campaign.stage;
        let nextMaxGlobal = prev.campaign.maxClearedGlobalStage;

        if (won && context.mode === 'CAMPAIGN' && campaignTarget) {
          if (campaignTarget.globalStage > nextMaxGlobal) {
            nextMaxGlobal = campaignTarget.globalStage;
            const nextGlobal = Math.min(80, nextMaxGlobal + 1);
            nextChapter = Math.ceil(nextGlobal / 10);
            nextStage = ((nextGlobal - 1) % 10) + 1;
          }
        }

        const isSameDay = prev.dailyDungeons.date === today;
        const baseDaily = isSameDay
          ? prev.dailyDungeons
          : {
              date: today,
              beliRaidsUsed: 0,
              expRaidsUsed: 0,
              shardRaidsUsed: 0,
              worldBossAttemptsUsed: 0,
              worldBossTotalDamage: prev.dailyDungeons.worldBossTotalDamage,
            };

        return {
          ...prev,
          captainLevel: prev.captainLevel + (won && context.mode === 'CAMPAIGN' ? 1 : 0),
          resources: {
            ...prev.resources,
            beli: prev.resources.beli + (rw.beli ?? 0),
            heroExp: prev.resources.heroExp + (rw.heroExp ?? 0),
            breakStones: prev.resources.breakStones + (rw.breakStones ?? 0),
            diamonds: prev.resources.diamonds + (rw.diamonds ?? 0) + bossExtraDiamonds,
            beerMugs: prev.resources.beerMugs + (rw.beerMugs ?? 0),
            luffySandals: prev.resources.luffySandals + (rw.luffySandals ?? 0),
            wheelCoins: prev.resources.wheelCoins + (rw.wheelCoins ?? 0),
            treasureStones: prev.resources.treasureStones + (rw.treasureStones ?? 0),
            hakiStones: prev.resources.hakiStones + (rw.hakiStones ?? 0),
            shipStones: prev.resources.shipStones + (rw.shipStones ?? 0),
            arenaCoins: prev.resources.arenaCoins + (rw.arenaCoins ?? 0),
            guildCoins: prev.resources.guildCoins + (rw.guildCoins ?? 0),
            mazeCoins: prev.resources.mazeCoins + (rw.mazeCoins ?? 0),
            greatPirateCoins: prev.resources.greatPirateCoins + (rw.greatPirateCoins ?? 0),
            universalShards: prev.resources.universalShards + (rw.universalShards ?? 0),
            l1Chests: prev.resources.l1Chests + (rw.l1Chests ?? 0),
            l2Chests: prev.resources.l2Chests + (rw.l2Chests ?? 0),
            l3Chests: prev.resources.l3Chests + (rw.l3Chests ?? 0),
            soulRefineStones: prev.resources.soulRefineStones + (rw.soulRefineStones ?? 0),
          },
          campaign: {
            ...prev.campaign,
            chapter: nextChapter,
            stage: nextStage,
            maxClearedGlobalStage: nextMaxGlobal,
          },
          impelDown: {
            floor:
              won && context.mode === 'IMPEL_DOWN'
                ? prev.impelDown.floor + 1
                : prev.impelDown.floor,
          },
          arena: {
            ...prev.arena,
            points: prev.arena.points + (won ? rw.arenaPointsDelta ?? 0 : 0),
          },
          balancedPvp: {
            ...prev.balancedPvp,
            wins:
              won && context.mode === 'BALANCED_PVP'
                ? prev.balancedPvp.wins + 1
                : prev.balancedPvp.wins,
          },
          dailyDungeons: {
            ...baseDaily,
            beliRaidsUsed:
              won && context.resourceDungeonKind === 'BELI'
                ? baseDaily.beliRaidsUsed + 1
                : baseDaily.beliRaidsUsed,
            expRaidsUsed:
              won && context.resourceDungeonKind === 'EXP'
                ? baseDaily.expRaidsUsed + 1
                : baseDaily.expRaidsUsed,
            shardRaidsUsed:
              won && context.resourceDungeonKind === 'SHARD'
                ? baseDaily.shardRaidsUsed + 1
                : baseDaily.shardRaidsUsed,
            worldBossAttemptsUsed:
              context.mode === 'WORLD_BOSS'
                ? baseDaily.worldBossAttemptsUsed + 1
                : baseDaily.worldBossAttemptsUsed,
            worldBossTotalDamage:
              context.mode === 'WORLD_BOSS'
                ? baseDaily.worldBossTotalDamage + totalAllyDamage
                : baseDaily.worldBossTotalDamage,
          },
        };
      });
    }

    setActiveBattle(null);
  };

  // ==================== ADMIN HANDLERS ====================
  const handleAdminPumpResources = (patch: Partial<GameResources>) => {
    setSave((prev) => {
      const nextRes = { ...prev.resources };
      for (const [k, val] of Object.entries(patch)) {
        const key = k as keyof GameResources;
        nextRes[key] = (nextRes[key] ?? 0) + (val ?? 0);
      }
      return { ...prev, resources: nextRes };
    });
  };

  const handleAdminPumpAllPuppets = () => {
    setSave((prev) => {
      const next = { ...prev.puppets };
      for (const st of PUPPET_STAR_TIERS) {
        for (const fac of ALL_PUPPET_FACTIONS) {
          const k = getPuppetKey(fac, st);
          next[k] = (next[k] ?? 0) + 10;
        }
      }
      return { ...prev, puppets: next };
    });
  };

  const handleAdminUnlockAllHeroes = () => {
    setSave((prev) => {
      const all = getAllHeroes(prev.customHeroes);
      const nextOwned = { ...prev.ownedHeroes };
      for (const h of all) {
        if (!nextOwned[h.id]) {
          nextOwned[h.id] = makeDefaultOwnedHero(h.id, 1, h.initialStars ?? 5);
        }
      }
      return { ...prev, ownedHeroes: nextOwned };
    });
  };

  const handleAdminMaxAllE5 = () => {
    setSave((prev) => {
      const nextOwned: Record<string, (typeof prev.ownedHeroes)[string]> = {};
      for (const [id, oh] of Object.entries(prev.ownedHeroes)) {
        nextOwned[id] = {
          ...oh,
          level: 250,
          ascension: 6,
          stars: 15,
          soulRefineLevel: 5,
          voidImprint: {
            atkNode: 30,
            defNode: 30,
            powerNode: 10,
            windNode: 10,
            coreVLevel: 4,
          },
          eTalents: { 1: 1, 2: 1, 3: 0, 4: 0, 5: 0 },
          treasureStars: 10,
          haki: {
            unlocked: true,
            type: 'BA_VUONG',
            rarity: 'SP',
            atkPct: 28,
            hpPct: 30,
            extraStat: 'CRIT',
            extraVal: 22,
          },
        };
      }
      return { ...prev, ownedHeroes: nextOwned };
    });
  };

  const handleAdminUnlockAllExpansionGear = () => {
    setSave((prev) => ({
      ...prev,
      unlockedSkins: HERO_SKINS.map((s) => s.id),
      ownedTreasures: NAMED_TREASURES.map((t) => t.id),
      pets: {
        activePetId: 'u_linh_ma',
        unlockedLevels: {
          u_linh_ma: 20,
          blue_dragon: 20,
          ca_sau_chuoi: 20,
          laboon_chien_giap: 20,
          hoa_dieu_south_bird: 20,
        },
      },
      ships: {
        ...prev.ships,
        unlockedLevels: {
          going_merry: 20,
          thousand_sunny: 20,
          polar_tang: 20,
          moby_dick: 20,
          ark_maxim: 20,
          red_force: 20,
          oro_jackson: 20,
          perfume_yuda: 20,
          germa_66: 20,
        },
      },
      devilFruits: [
        {
          uid: `df_admin_${Date.now()}`,
          templateId: 'trai_ngu_con_mat',
          level: 20,
          equippedHeroId: null,
        },
        ...prev.devilFruits,
      ],
    }));
  };

  const allyBattleUnits = buildAllyBattleUnits(
    save.formation,
    save.ownedHeroes,
    save.equipment,
    save.customHeroes,
    save.guildTech,
    save.devilFruits
  );

  const activePetId = save.pets.activePetId;
  const activePetLv = activePetId ? save.pets.unlockedLevels[activePetId] ?? 1 : 1;

  return (
    <div className="relative isolate w-[100dvw] h-[100dvh] bg-[#2e180b] overflow-hidden select-none">
      <h1 className="sr-only pointer-events-none">
        Huyền Thoại Hải Tặc - Phôi Chibi 3D &amp; Giao Diện Màn Hình Ngang 16:9 Chuẩn Bản Gốc
      </h1>

      {/* TOAST BANNER */}
      {toast && (
        <div className="pointer-events-none fixed top-2 inset-x-4 z-[60] flex justify-center">
          <div className="pointer-events-none px-4 py-1.5 rounded-full htht-wood-frame text-amber-200 text-xs font-black shadow-2xl text-center">
            {toast}
          </div>
        </div>
      )}

      {/* ==================== 1. SẢNH CHÍNH BÃI BIỂN & TÀU THOUSAND SUNNY (100dvw x 100dvh) ==================== */}
      {activeTab === 'HARBOR' && (
        <HarborTab
          save={save}
          hasAdminAccess={hasAdminAccess}
          onNavigateTab={(tab, gMode) => {
            if (gMode) setGachaEntryMode(gMode);
            setActiveTab(tab);
          }}
          onInspectHero={(heroId) => {
            setInspectHeroId(heroId);
            setActiveTab('HEROES');
          }}
          onOpenSettings={() => setShowSettings(true)}
          onOpenAdmin={() => setShowAdmin(true)}
          onOpenFormation={() => setShowFormation(true)}
          onBuyShopOffer={handleBuyShopOffer}
          onOpenSelectChest={handleOpenSelectChest}
          onCombineHeroShards={handleCombineHeroShards}
          onCraftTreasure={handleCraftTreasure}
          onFuseThreeGears={handleFuseThreeGears}
          onFuseHeroStar={(id) => handleStarUpHero(id, true)}
          onSacrificeByStars={handleSacrificeByStars}
          onRebirthHero={handleRebirthHero}
          onClaimServer7Day={(d) => {
            soundEngine.playUpgrade();
            setSave((prev) => {
              if (prev.lobbyEvents.claimedServer7Days.includes(d)) return prev;
              const next = applyGiftRewardBundle(prev, {
                diamonds: d * 500,
                beerMugs: d * 3,
                l1Chests: d === 3 ? 1 : 0,
                l2Chests: d === 7 ? 1 : 0,
                grantPuppet10Star: d === 7 ? 1 : 0,
              });
              return {
                ...next,
                lobbyEvents: {
                  ...next.lobbyEvents,
                  claimedServer7Days: [...next.lobbyEvents.claimedServer7Days, d],
                },
              };
            });
            notify(`Đã nhận quà Mở Server Ngày ${d}!`);
          }}
          onClaimLogin7Day={(d) => {
            soundEngine.playUpgrade();
            setSave((prev) => {
              if (prev.lobbyEvents.claimedLogin7Days.includes(d)) return prev;
              const nextPuppets = { ...prev.puppets };
              if (d === 7) {
                const k9 = getPuppetKey('ALL', 9);
                nextPuppets[k9] = (nextPuppets[k9] ?? 0) + 1;
              }
              return {
                ...prev,
                puppets: nextPuppets,
                resources: {
                  ...prev.resources,
                  diamonds: prev.resources.diamonds + d * 300,
                  wheelCoins: prev.resources.wheelCoins + 5,
                  luffySandals: prev.resources.luffySandals + (d === 7 ? 5 : 0),
                },
                lobbyEvents: {
                  ...prev.lobbyEvents,
                  claimedLogin7Days: [...prev.lobbyEvents.claimedLogin7Days, d],
                },
              };
            });
            notify(`Đã nhận quà Đăng Nhập Ngày ${d}!`);
          }}
          onClaimMonthlyDay={(day) => {
            soundEngine.playUpgrade();
            setSave((prev) => {
              if (prev.lobbyEvents.claimedMonthlyDays.includes(day)) return prev;
              const nextPuppets = { ...prev.puppets };
              if (day % 7 === 0) {
                const k6 = getPuppetKey('ALL', 6);
                nextPuppets[k6] = (nextPuppets[k6] ?? 0) + 1;
              }
              return {
                ...prev,
                puppets: nextPuppets,
                resources: {
                  ...prev.resources,
                  diamonds: prev.resources.diamonds + 250,
                },
                lobbyEvents: {
                  ...prev.lobbyEvents,
                  claimedMonthlyDays: [...prev.lobbyEvents.claimedMonthlyDays, day],
                },
              };
            });
            notify(`Điểm danh Ngày ${day} thành công!`);
          }}
          onSelectAndClaimCakeWish={(choice) => {
            const today = new Date().toISOString().slice(0, 10);
            if (save.lobbyEvents.cakeWishClaimedDate === today) return;
            soundEngine.playGachaOpen('UR');
            setSave((prev) => {
              const bundle: GiftcodeReward =
                choice === 'PUPPET_6'
                  ? { grantPuppet6Star: 2 }
                  : choice === 'L3_CHEST'
                    ? { l3Chests: 1 }
                    : choice === 'SOUL_STONES'
                      ? { soulRefineStones: 120 }
                      : choice === 'BEER_10'
                        ? { beerMugs: 15, luffySandals: 10 }
                        : { diamonds: 2500 };
              const next = applyGiftRewardBundle(prev, bundle);
              return {
                ...next,
                lobbyEvents: {
                  ...next.lobbyEvents,
                  cakeWishSelectedReward: choice,
                  cakeWishClaimedDate: today,
                },
              };
            });
            notify('Điều Ước Bánh Kem đã thành hiện thực!');
          }}
          onConvertHighPuppetTo6Star={(fromStar) => {
            let sourceKey: string | null = null;
            for (const fac of ALL_PUPPET_FACTIONS) {
              const k = getPuppetKey(fac, fromStar);
              if ((save.puppets[k] ?? 0) > 0) {
                sourceKey = k;
                break;
              }
            }
            if (!sourceKey) {
              notify(`Không có Phôi Lính Chì ${fromStar}★ nào trong kho!`);
              return;
            }
            const gain = fromStar === 10 ? 5 : 3;
            soundEngine.playUpgrade();
            setSave((prev) => {
              const k6 = getPuppetKey('ALL', 6);
              return {
                ...prev,
                puppets: {
                  ...prev.puppets,
                  [sourceKey!]: prev.puppets[sourceKey!] - 1,
                  [k6]: (prev.puppets[k6] ?? 0) + gain,
                },
              };
            });
            notify(`Đã đổi 1 Lính Chì ${fromStar}★ nhận +${gain} Lính Chì 6★ Vạn Năng!`);
          }}
          onRedeemGiftcode={handleRedeemGiftcode}
          onChallengeEventBoss={handleChallengeWorldBoss}
          onClaimAllMails={() => {
            const unclaimed = save.mails.filter((m) => !m.claimed);
            if (unclaimed.length === 0) {
              notify('Tất cả thư đã được nhận!');
              return;
            }
            soundEngine.playUpgrade();
            setSave((prev) => {
              let next = { ...prev };
              for (const m of prev.mails) {
                if (!m.claimed && m.rewards) {
                  next = applyGiftRewardBundle(next, m.rewards);
                }
              }
              return {
                ...next,
                mails: prev.mails.map((m) => ({ ...m, read: true, claimed: true })),
              };
            });
            notify(`Đã nhận toàn bộ quà từ ${unclaimed.length} thư!`);
          }}
          onDeleteReadMails={() => {
            soundEngine.playClick();
            setSave((prev) => ({
              ...prev,
              mails: prev.mails.filter((m) => !m.claimed),
            }));
            notify('Đã dọn sạch thư đã đọc.');
          }}
          onClaimSingleMail={(mailId) => {
            const target = save.mails.find((m) => m.id === mailId);
            if (!target || target.claimed) return;
            soundEngine.playUpgrade();
            setSave((prev) => {
              const next = target.rewards ? applyGiftRewardBundle(prev, target.rewards) : prev;
              return {
                ...next,
                mails: prev.mails.map((m) =>
                  m.id === mailId ? { ...m, read: true, claimed: true } : m
                ),
              };
            });
            notify('Đã nhận quà đính kèm trong thư!');
          }}
          onClaimQuest={(qId, kc, beer) => {
            if (save.claimedQuests.includes(qId)) return;
            soundEngine.playUpgrade();
            setSave((prev) => ({
              ...prev,
              claimedQuests: [...prev.claimedQuests, qId],
              resources: {
                ...prev.resources,
                diamonds: prev.resources.diamonds + kc,
                beerMugs: prev.resources.beerMugs + beer,
              },
            }));
            notify(`Nhận thưởng: +${kc} KC, +${beer} Thùng Bia!`);
          }}
          onUnlockOrUpgradeShip={handleUnlockOrUpgradeShip}
          onSelectActiveShip={(id) =>
            setSave((prev) => ({ ...prev, ships: { ...prev.ships, activeShipId: id } }))
          }
          onUnlockOrUpgradePet={handleUnlockOrUpgradePet}
          onSelectActivePet={(petId) =>
            setSave((prev) => ({ ...prev, pets: { ...prev.pets, activePetId: petId } }))
          }
          onSendChatMessage={(text) => {
            soundEngine.playClick();
            setSave((prev) => ({
              ...prev,
              chatHistory: [
                {
                  id: `chat_${Date.now()}`,
                  sender: prev.captainName,
                  vip: prev.vipLevel,
                  text: text.trim(),
                  channel: 'THE_GIOI' as const,
                },
                ...prev.chatHistory,
              ].slice(0, 25),
            }));
          }}
          onQuickAddCurrency={(kind) => {
            if (kind === 'BELI') handleQuickAfk();
            else notify('Mở mục Sự Kiện ➔ Giftcode nhập mã BAKHITUDO & LINHCHI2026 nhận 80.000 KC!');
          }}
          onToggleLobbyTheme={() => {
            const nextTheme =
              save.lobbyEvents.lobbyTheme === 'ONIGASHIMA_MOD' ? 'SUNNY_BEACH' : 'ONIGASHIMA_MOD';
            setSave((prev) => ({
              ...prev,
              lobbyEvents: {
                ...prev.lobbyEvents,
                lobbyTheme: nextTheme,
              },
            }));
            notify(
              nextTheme === 'ONIGASHIMA_MOD'
                ? '🌙 Đã bật giao diện Mod: Boong Tàu Đêm Đảo Quỷ Onigashima!'
                : '☀️ Đã chuyển về giao diện Sảnh Chính: Bãi Biển Thousand Sunny!'
            );
          }}
          onClaimWelcomeGift={() => {
            if (save.lobbyEvents.welcomeCaptainClaimed) return;
            soundEngine.playGachaOpen('SP');
            setSave((prev) => {
              if (prev.lobbyEvents.welcomeCaptainClaimed) return prev;
              const next = applyGiftRewardBundle(prev, {
                beli: 100_000_000,
                diamonds: 20_000,
                heroExp: 50_000_000,
                breakStones: 50_000,
                beerMugs: 50,
                l3Chests: 3,
              });
              return {
                ...next,
                lobbyEvents: {
                  ...next.lobbyEvents,
                  welcomeCaptainClaimed: true,
                },
              };
            });
            notify('🎁 Đã nhận Quà Chào Mừng Thuyền Trưởng: +100M Beli, +20.000 KC, +3 Rương L3!');
          }}
        />
      )}

      {/* ==================== 2. SẢNH TƯỚNG & CHI TIẾT TƯỚNG 5 TAB ==================== */}
      {activeTab === 'HEROES' && (
        <HeroesTab
          save={save}
          initialInspectHeroId={inspectHeroId}
          onClearInitialInspect={() => setInspectHeroId(null)}
          onBackToLobby={() => setActiveTab('HARBOR')}
          onExpandBagCapacity={() => {
            if (save.resources.diamonds < 100) {
              notify('Cần 100 Kim Cương để mở thêm 20 ô tướng!');
              return;
            }
            soundEngine.playUpgrade();
            setSave((prev) => ({
              ...prev,
              heroBagCapacity: prev.heroBagCapacity + 20,
              resources: { ...prev.resources, diamonds: prev.resources.diamonds - 100 },
            }));
            notify('Đã mở rộng sức chứa Kho Tướng thêm +20 ô!');
          }}
          onToggleHeroLock={(id) =>
            setSave((prev) => ({
              ...prev,
              ownedHeroes: {
                ...prev.ownedHeroes,
                [id]: { ...prev.ownedHeroes[id], locked: !prev.ownedHeroes[id].locked },
              },
            }))
          }
          onToggleHeroFavorite={(id) =>
            setSave((prev) => ({
              ...prev,
              ownedHeroes: {
                ...prev.ownedHeroes,
                [id]: { ...prev.ownedHeroes[id], favorite: !prev.ownedHeroes[id].favorite },
              },
            }))
          }
          onLevelUpHero={handleLevelUpHero}
          onAscendHero={handleAscendHero}
          onStarUpHero={handleStarUpHero}
          onConvertHeroFactionRandom={handleConvertHeroRandom}
          onSelectETalent={handleSelectETalent}
          onUpdateTalentBook={handleUpdateTalentBook}
          onUpgradeVoidImprintNode={handleUpgradeVoidImprintNode}
          onUpgradeTreasure={handleUpgradeTreasure}
          onEquipNamedTreasure={(heroId, trId) => {
            soundEngine.playUpgrade();
            setSave((prev) => ({
              ...prev,
              ownedHeroes: {
                ...prev.ownedHeroes,
                [heroId]: { ...prev.ownedHeroes[heroId], equippedTreasureId: trId },
              },
            }));
            notify(trId ? 'Đã trang bị Bảo Vật!' : 'Đã tháo Bảo Vật.');
          }}
          onUnlockOrRefineHaki={handleUnlockOrRefineHaki}
          onQuickEquipHero={handleQuickEquipHero}
          onUnequipAllHero={handleUnequipAllHero}
          onEnhanceEquipment={handleEnhanceEquipment}
          onOpenL3Chest={(id) => handleOpenSelectChest('L3', id)}
          onEquipDevilFruit={handleEquipDevilFruit}
          onEnhanceDevilFruit={handleEnhanceDevilFruit}
          onRollNewDevilFruit={handleRollNewDevilFruit}
          onUnlockOrEquipSkin={handleUnlockOrEquipSkin}
          onSelectActivePet={(petId) =>
            setSave((prev) => ({ ...prev, pets: { ...prev.pets, activePetId: petId } }))
          }
        />
      )}

      {/* ==================== 3. BOONG TÀU VƯỢT ẢI (3 TƯỚNG CHẠY LIÊN TỤC + RƯƠNG AFK) ==================== */}
      {activeTab === 'BATTLE' && (
        <CampaignTab
          save={save}
          onBackToLobby={() => setActiveTab('HARBOR')}
          onStartCampaignBattle={handleStartCampaignBattle}
          onOpenFormation={() => setShowFormation(true)}
          onClaimAfk={handleClaimAfk}
          onQuickAfk={handleQuickAfk}
        />
      )}

      {/* ==================== 4. QUÁN RƯỢU & CHIÊU MỘ ĐẶC BIỆT ==================== */}
      {activeTab === 'GACHA' && (
        <GachaTab
          save={save}
          initialMode={gachaEntryMode}
          onBackToLobby={() => setActiveTab('HARBOR')}
          onPullGacha={handlePullGacha}
        />
      )}

      {/* ==================== 5. PHỤ BẢN — BẢN ĐỒ ĐẢO ĐẠI DƯƠNG 16:9 ==================== */}
      {activeTab === 'ACTIVITIES' && (
        <DungeonsTab
          save={save}
          onBackToLobby={() => setActiveTab('HARBOR')}
          onChallengeImpelDown={handleChallengeImpelDown}
          onChallengeArena={handleChallengeArena}
          onUpdateBalancedTeam={(nextTeam) =>
            setSave((prev) => ({
              ...prev,
              balancedPvp: { ...prev.balancedPvp, selectedTeam: nextTeam },
            }))
          }
          onChallengeBalancedPvp={handleChallengeBalancedPvp}
          onChallengeResourceDungeon={handleChallengeResourceDungeon}
          onChallengeWorldBoss={handleChallengeWorldBoss}
          onUpgradeGuildTech={handleUpgradeGuildTech}
          onRefreshDispatchQuests={() => {
            if (save.resources.diamonds < 50) {
              notify('Cần 50 Kim Cương để làm mới Ủy Thác!');
              return;
            }
            soundEngine.playClick();
            setSave((prev) => ({
              ...prev,
              resources: { ...prev.resources, diamonds: prev.resources.diamonds - 50 },
              dispatchQuests: generateDispatchBountyQuests(),
            }));
            notify('Đã làm mới danh sách Ủy Thác Tổng Bộ 1★–7★!');
          }}
          onCompleteDispatchQuest={(questId) => {
            const q = save.dispatchQuests.find((x) => x.id === questId);
            if (!q || q.completed) return;
            soundEngine.playUpgrade();
            setSave((prev) => ({
              ...prev,
              dispatchQuests: prev.dispatchQuests.map((x) =>
                x.id === questId ? { ...x, completed: true } : x
              ),
              resources: {
                ...prev.resources,
                diamonds: prev.resources.diamonds + (q.rewardDiamonds ?? 0),
                treasureStones: prev.resources.treasureStones + (q.rewardTreasureStones ?? 0),
                beerMugs: prev.resources.beerMugs + (q.rewardBeerMugs ?? 0),
                universalShards: prev.resources.universalShards + (q.rewardHeroShards ?? 0),
              },
            }));
            notify(`Hoàn thành Ủy Thác ${q.stars}★!`);
          }}
          onUnlockOrUpgradePet={handleUnlockOrUpgradePet}
          onSelectActivePet={(petId) =>
            setSave((prev) => ({ ...prev, pets: { ...prev.pets, activePetId: petId } }))
          }
          onSpinWheel={handleSpinWheel}
          onRefreshWheel={() => {
            setSave((prev) => ({
              ...prev,
              luckyWheel: { seedOffset: prev.luckyWheel.seedOffset + 1 },
            }));
            notify('Đã làm mới bảng thưởng Vòng Quay!');
          }}
        />
      )}

      {/* ==================== GLOBAL MODALS (FORMATION, SETTINGS, ADMIN, 6v6 BATTLE) ==================== */}
      {showFormation && (
        <FormationModal
          formation={save.formation}
          ownedHeroes={save.ownedHeroes}
          equipment={save.equipment}
          devilFruits={save.devilFruits}
          customHeroes={save.customHeroes}
          guildTech={save.guildTech}
          activeShipId={save.ships.activeShipId}
          unlockedShips={save.ships.unlockedLevels}
          activePetId={save.pets.activePetId}
          unlockedPets={save.pets.unlockedLevels}
          onSelectShip={(id) =>
            setSave((prev) => ({ ...prev, ships: { ...prev.ships, activeShipId: id } }))
          }
          onSelectPet={(petId) =>
            setSave((prev) => ({ ...prev, pets: { ...prev.pets, activePetId: petId } }))
          }
          onChangeFormation={(next) => setSave((prev) => ({ ...prev, formation: next }))}
          onStartBattleNow={
            activeTab === 'BATTLE'
              ? () => {
                  setShowFormation(false);
                  handleStartCampaignBattle(save.campaign.chapter, save.campaign.stage);
                }
              : undefined
          }
          onClose={() => setShowFormation(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          save={save}
          cloudStatus={cloudStatus}
          onToggleSound={handleToggleSound}
          onRenameCaptain={(name) => setSave((prev) => ({ ...prev, captainName: name }))}
          onImportSave={(imported) => {
            setSave(imported);
            notify('Đã khôi phục tiến trình Save JSON!');
          }}
          onResetSave={() => {
            setSave(createInitialSaveState());
            notify('Đã đặt lại dữ liệu Tân Thủ!');
          }}
          onUnlockAdmin={() => setSave((prev) => ({ ...prev, adminUnlocked: true }))}
          onOpenAdminPanel={() => {
            setShowSettings(false);
            setShowAdmin(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showAdmin && hasAdminAccess && (
        <AdminModal
          save={save}
          artOverrides={artOverrides}
          onPumpResources={handleAdminPumpResources}
          onPumpAllPuppets={handleAdminPumpAllPuppets}
          onUnlockAllHeroes={handleAdminUnlockAllHeroes}
          onMaxAllHeroesToE5={handleAdminMaxAllE5}
          onUnlockAllExpansionGear={handleAdminUnlockAllExpansionGear}
          onSaveCustomHero={(hero: HeroTemplate) =>
            setSave((prev) => {
              const nextCustomHeroes = [hero, ...prev.customHeroes.filter((c) => c.id !== hero.id)];
              void syncGlobalAdminPoolSafely(nextCustomHeroes, prev.customGiftcodes);
              return {
                ...prev,
                customHeroes: nextCustomHeroes,
                ownedHeroes: {
                  ...prev.ownedHeroes,
                  [hero.id]: makeDefaultOwnedHero(hero.id, 20, 5),
                },
              };
            })
          }
          onDeleteCustomHero={(heroId: string) =>
            setSave((prev) => {
              const nextOwned = { ...prev.ownedHeroes };
              delete nextOwned[heroId];
              const nextCustomHeroes = prev.customHeroes.filter((c) => c.id !== heroId);
              void syncGlobalAdminPoolSafely(nextCustomHeroes, prev.customGiftcodes);
              return {
                ...prev,
                customHeroes: nextCustomHeroes,
                ownedHeroes: nextOwned,
                formation: prev.formation.map((id) => (id === heroId ? null : id)),
              };
            })
          }
          onUpdateArtOverrides={setArtOverrides}
          onCreateCustomGiftcode={(gc: GiftcodeDefinition) =>
            setSave((prev) => {
              const nextCustomGiftcodes = [
                gc,
                ...prev.customGiftcodes.filter((x) => x.code !== gc.code),
              ];
              void syncGlobalAdminPoolSafely(prev.customHeroes, nextCustomGiftcodes);
              return {
                ...prev,
                customGiftcodes: nextCustomGiftcodes,
              };
            })
          }
          onClose={() => setShowAdmin(false)}
        />
      )}

      {activeBattle && (
        <BattleArenaModal
          allyUnits={allyBattleUnits}
          context={activeBattle.context}
          allyWarshipId={save.ships.activeShipId}
          allyWarshipLevel={save.ships.unlockedLevels[save.ships.activeShipId] ?? 1}
          allyPetId={activePetId}
          allyPetLevel={activePetLv}
          customHeroes={save.customHeroes}
          onFinish={handleBattleFinish}
        />
      )}
    </div>
  );
};

export default App;
