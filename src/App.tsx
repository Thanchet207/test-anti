import React, { useEffect, useState } from 'react';
import {
  Anchor,
  Compass,
  Crown,
  Flame,
  Gem,
  Gift,
  Settings,
  ShieldCheck,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
import { buildAllyBattleUnits } from './engine/battleEngine';
import {
  BUILTIN_GIFTCODES,
  createForgedEquipment,
  createInitialSaveState,
  loadSaveState,
  makeDefaultOwnedHero,
  persistSaveState,
  rollTavernGacha,
  type GachaGateType,
  type GachaPullItem,
} from './engine/saveStore';
import {
  computeTeamPower,
  formatStarLabel,
  getAscensionCost,
  getEquipEnhanceCost,
  getLevelUpCost,
  getMaxLevelForAscension,
  getSoulRefineCost,
  getStarUpCost,
  getTreasureUpgradeCost,
  rollRefinedHakiStone,
} from './engine/stats';
import {
  initFirebaseSafely,
  isEmailAdmin,
  loadAllHeroArtOverrides,
  subscribeCloudStatus,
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
  HeroArtOverride,
  HeroClass,
  HeroTemplate,
  NavTab,
  OwnedDevilFruit,
  PetId,
  Rarity,
  WarshipId,
} from './types/game';

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('vi-VN');
}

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
  const [showFormation, setShowFormation] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [activeBattle, setActiveBattle] = useState<{
    context: BattleContextInfo;
    campaignTarget?: { chapter: number; stage: number; globalStage: number };
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sync global render context (including equipped skins!) synchronously before render
  const equippedSkinMap: Record<string, string | null | undefined> = {};
  for (const [id, oh] of Object.entries(save.ownedHeroes)) {
    equippedSkinMap[id] = oh.equippedSkinId;
  }
  setGlobalHeroRenderContext(save.customHeroes, artOverrides, equippedSkinMap);

  useEffect(() => {
    const unsub = subscribeCloudStatus(setCloudStatus);
    initFirebaseSafely();
    void loadAllHeroArtOverrides().then(setArtOverrides);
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
      `Nhận AFK: +${addBeli.toLocaleString('vi-VN')} Beli, +${addExp.toLocaleString('vi-VN')} EXP!`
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
    const addShip = rates.shipStonesPerHour * 2;

    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        diamonds: prev.resources.diamonds - (isFree ? 0 : 50),
        beli: prev.resources.beli + addBeli,
        heroExp: prev.resources.heroExp + addExp,
        breakStones: prev.resources.breakStones + addStones,
        shipStones: prev.resources.shipStones + addShip,
      },
      campaign: {
        ...prev.campaign,
        quickAfkDate: today,
        quickAfkUsedToday: usedToday + 1,
      },
    }));
    notify(
      `Nhận Nhanh 2H: +${addBeli.toLocaleString('vi-VN')} Beli, +${addExp.toLocaleString('vi-VN')} EXP!`
    );
  };

  // ==================== 4-GATE TAVERN GACHA ====================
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
        notify('Không đủ Dép Luffy để Triệu Tập Hệ!');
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

      if (rolled.result.isNew) {
        nextOwned[rolled.result.heroId] = makeDefaultOwnedHero(rolled.result.heroId, 1, 1);
      } else {
        nextShards[rolled.result.heroId] =
          (nextShards[rolled.result.heroId] ?? 0) + rolled.result.shardsConverted;
        nextDupes[rolled.result.heroId] = (nextDupes[rolled.result.heroId] ?? 0) + 1;
      }
    }

    const nextFormation = [...save.formation];
    for (const item of results) {
      if (item.isNew && !nextFormation.includes(item.heroId)) {
        const emptyIdx = nextFormation.indexOf(null);
        if (emptyIdx !== -1) nextFormation[emptyIdx] = item.heroId;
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
      formation: nextFormation,
      gacha: {
        advPity,
        factionPity: facPity,
        totalPulls: prev.gacha.totalPulls + count,
        recentHistory: [...historyAdd, ...prev.gacha.recentHistory].slice(0, 30),
      },
    }));

    return results;
  };

  // ==================== HERO PROGRESSION, L3 CHEST, DEVIL FRUIT, SOUL REFINE & SKIN ====================
  const handleOpenL3Chest = (chosenHeroId: string) => {
    if (save.resources.l3Chests <= 0) {
      notify('Không còn Rương L3 Tự Chọn! Hãy nhập mã BAKHITUDO để nhận 15 Rương!');
      return;
    }
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[chosenHeroId];
    if (!tpl) return;

    soundEngine.playGachaOpen(tpl.rarity);
    setSave((prev) => {
      const alreadyOwned = Boolean(prev.ownedHeroes[chosenHeroId]);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          l3Chests: Math.max(0, prev.resources.l3Chests - 1),
        },
        ownedHeroes: alreadyOwned
          ? prev.ownedHeroes
          : {
              ...prev.ownedHeroes,
              [chosenHeroId]: makeDefaultOwnedHero(chosenHeroId, 1, 5),
            },
        shards: alreadyOwned
          ? {
              ...prev.shards,
              [chosenHeroId]: (prev.shards[chosenHeroId] ?? 0) + 100,
            }
          : prev.shards,
      };
    });
    notify(
      save.ownedHeroes[chosenHeroId]
        ? `Mở Rương L3: +100 Mảnh 【${tpl.name}】!`
        : `Mở Rương L3: Đã triệu tập 【${tpl.name}】 (${tpl.rarity} • 5★)!`
    );
  };

  const handleSoulRefineHero = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;
    const curLv = owned.soulRefineLevel ?? 0;
    if (curLv >= 5) return;
    const cost = getSoulRefineCost(curLv);
    if (
      save.resources.soulRefineStones < cost.soulRefineStones ||
      save.resources.beli < cost.beli
    ) {
      notify('Không đủ Đá Luyện Hồn hoặc Beli!');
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
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          soulRefineLevel: curLv + 1,
          spentBeli: owned.spentBeli + cost.beli,
          spentSoulRefineStones: (owned.spentSoulRefineStones ?? 0) + cost.soulRefineStones,
        },
      },
    }));
    notify(
      curLv + 1 === 5
        ? 'Luyện Hồn Cấp 5! Đã mở khóa hiệu ứng ẩn 【Tuyệt Kỹ Xuyên Bất Tử】!'
        : curLv + 1 === 3
          ? 'Luyện Hồn Cấp 3! Mở hiệu ứng ẩn 【+1 Mục Tiêu & +15% Xuyên Giáp】!'
          : `Đột phá Luyện Hồn lên Cấp ${curLv + 1}/5!`
    );
  };

  const handleEquipDevilFruit = (heroId: string, fruitUid: string | null) => {
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      devilFruits: prev.devilFruits.map((df) => {
        if (fruitUid && df.uid === fruitUid) {
          return { ...df, equippedHeroId: heroId };
        }
        if (df.equippedHeroId === heroId && df.uid !== fruitUid) {
          return { ...df, equippedHeroId: null };
        }
        return df;
      }),
    }));
    notify(fruitUid ? 'Đã gắn Trái Ác Quỷ cho tướng!' : 'Đã tháo Trái Ác Quỷ.');
  };

  const handleEnhanceDevilFruit = (fruitUid: string) => {
    const target = save.devilFruits.find((f) => f.uid === fruitUid);
    if (!target || target.level >= 20) return;
    const cost = getDevilFruitEnhanceCost(target.level);
    if (save.resources.beli < cost.beli || save.resources.hakiStones < cost.hakiStones) {
      notify('Không đủ Beli hoặc Đá Haki để cường hóa Trái Ác Quỷ!');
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
      notify('Cần 800 Kim Cương để Tầm Bảo Trái Ác Quỷ!');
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
    notify(`Nhận Trái Ác Quỷ: 【${picked.name}】 (${picked.rarity})!`);
  };

  const handleUnlockOrEquipSkin = (heroId: string, skinId: string | null) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned) return;

    if (!skinId) {
      soundEngine.playClick();
      setSave((prev) => ({
        ...prev,
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...owned, equippedSkinId: null },
        },
      }));
      notify('Đã chuyển về ngoại hình nguyên bản.');
      return;
    }

    const skin = SKIN_MAP[skinId];
    if (!skin) return;
    const isUnlocked = skin.unlockDiamonds === 0 || save.unlockedSkins.includes(skinId);

    if (!isUnlocked) {
      if (save.resources.diamonds < skin.unlockDiamonds) {
        notify(`Cần ${skin.unlockDiamonds} Kim Cương để mở Skin này!`);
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
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...owned, equippedSkinId: skinId },
        },
      }));
      notify(`Đã mở khóa & trang bị Skin 【${skin.name}】!`);
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: { ...owned, equippedSkinId: skinId },
      },
    }));
    notify(`Đã mặc Skin 【${skin.name}】 (đổi ngoại hình 2.5D & hoạt cảnh Nộ)!`);
  };

  const handleUnlockOrUpgradePet = (petId: PetId) => {
    const pet = PET_MAP[petId];
    const curLv = save.pets.unlockedLevels[petId] ?? 0;
    if (curLv >= 20) return;

    if (curLv === 0) {
      if (save.resources.diamonds < pet.unlockDiamonds) {
        notify(`Cần ${pet.unlockDiamonds.toLocaleString('vi-VN')} Kim Cương!`);
        return;
      }
      soundEngine.playUpgrade();
      setSave((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          diamonds: prev.resources.diamonds - pet.unlockDiamonds,
        },
        pets: {
          activePetId: petId,
          unlockedLevels: {
            ...prev.pets.unlockedLevels,
            [petId]: 1,
          },
        },
      }));
      notify(`Đã thu phục Thú Cưng 【${pet.name}】!`);
      return;
    }

    const cost = getPetUpgradeCost(curLv);
    if (
      save.resources.beli < cost.beli ||
      save.resources.soulRefineStones < cost.soulRefineStones
    ) {
      notify('Không đủ Beli hoặc Đá Luyện Hồn để nâng cấp Pet!');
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
        unlockedLevels: {
          ...prev.pets.unlockedLevels,
          [petId]: curLv + 1,
        },
      },
    }));
    notify(`Nâng cấp ${pet.name} lên Lv.${curLv + 1}!`);
  };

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
    notify(`Đột phá thành công lên Bậc +${owned.ascension + 1}!`);
  };

  const handleStarUpHero = (heroId: string) => {
    const owned = save.ownedHeroes[heroId];
    if (!owned || owned.stars >= 15) return;
    const cost = getStarUpCost(owned.stars);
    const ownShards = save.shards[heroId] ?? 0;
    const uniShards = save.resources.universalShards;

    if (
      ownShards + uniShards < cost.shards ||
      save.resources.beli < cost.beli ||
      save.resources.breakStones < cost.breakStones
    ) {
      notify('Không đủ Mảnh Tướng, Beli hoặc Đá Đột Phá!');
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
      shards: {
        ...prev.shards,
        [heroId]: ownShards - useOwn,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: {
          ...owned,
          stars: nextStars,
        },
      },
    }));
    notify(`Tiến hóa thành công lên ${formatStarLabel(nextStars)}!`);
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
          eTalents: {
            ...owned.eTalents,
            [tier]: optionIdx,
          },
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
      S: 1,
      SS: 2,
      'SS+': 3,
      SSS: 4,
      UR: 5,
      SP: 6,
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
      notify('Chưa có trang bị rảnh rỗi tốt hơn trong kho.');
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
    notify('Đã tháo toàn bộ trang bị.');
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

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        beli: prev.resources.beli + owned.spentBeli,
        heroExp: prev.resources.heroExp + owned.spentExp,
        breakStones: prev.resources.breakStones + owned.spentStones,
        treasureStones: prev.resources.treasureStones + owned.spentTreasureStones,
        hakiStones: prev.resources.hakiStones + owned.spentHakiStones,
        soulRefineStones:
          prev.resources.soulRefineStones + (owned.spentSoulRefineStones ?? 0),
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
        },
      },
    }));
    notify('Tái sinh thành công! Hoàn trả 100% tài nguyên & Đá Luyện Hồn.');
  };

  const handleDecomposeDuplicates = (heroId: string) => {
    const heroMap = getHeroMap(save.customHeroes);
    const tpl = heroMap[heroId];
    if (!tpl) return;

    const dupes = save.duplicates[heroId] ?? 0;
    const sh = save.shards[heroId] ?? 0;
    if (dupes <= 0 && sh < 40) return;

    const soulAdd = RARITY_META[tpl.rarity].soulDecompose;
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        pirateSouls: prev.resources.pirateSouls + soulAdd,
        breakStones: prev.resources.breakStones + 35,
      },
      duplicates: {
        ...prev.duplicates,
        [heroId]: dupes > 0 ? dupes - 1 : 0,
      },
      shards: {
        ...prev.shards,
        [heroId]: dupes > 0 ? sh : Math.max(0, sh - 40),
      },
    }));
    notify(`Phân giải nhận +${soulAdd} Hồn Hải Tặc & +35 Đá Đột Phá!`);
  };

  // ==================== HARBOR BUILDINGS ====================
  const handleUnlockOrUpgradeShip = (shipId: WarshipId) => {
    const ship = WARSHIP_MAP[shipId];
    const lv = save.ships.unlockedLevels[shipId] ?? 0;
    if (lv >= 20) return;
    const cost =
      lv === 0
        ? { beli: ship.unlockBeli, shipStones: ship.unlockShipStones }
        : getShipUpgradeCost(lv);

    if (
      save.resources.beli < cost.beli ||
      save.resources.shipStones < cost.shipStones
    ) {
      notify('Không đủ Beli hoặc Đá Tàu Chiến!');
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
        unlockedLevels: {
          ...prev.ships.unlockedLevels,
          [shipId]: lv + 1,
        },
      },
    }));
    notify(
      lv === 0
        ? `Đã đóng thành công chiến hạm 【${ship.name}】!`
        : `Nâng cấp ${ship.name} lên Lv.${lv + 1}!`
    );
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
      if (r < 0.14) {
        const amt = Math.round(15 * mult);
        resCopy.universalShards += amt;
        logs.push(`+${amt} Mảnh Tướng Vạn Năng`);
      } else if (r < 0.28) {
        if (tier === 'SUPER') {
          resCopy.luffySandals += 3;
          logs.push('+3 Dép Luffy Triệu Tập Hệ');
        } else {
          resCopy.beerMugs += 1;
          logs.push('+1 Thùng Bia Cao Cấp');
        }
      } else if (r < 0.45) {
        const kc = Math.round(250 * mult);
        resCopy.diamonds += kc;
        logs.push(`+${kc.toLocaleString('vi-VN')} Kim Cương`);
      } else if (r < 0.65) {
        const st = Math.round(25 * mult);
        resCopy.treasureStones += st;
        resCopy.soulRefineStones += Math.round(12 * mult);
        logs.push(`+${st} Đá Bảo Vật & +${Math.round(12 * mult)} Đá Luyện Hồn`);
      } else {
        const beli = Math.round(85000 * mult);
        resCopy.beli += beli;
        logs.push(`+${beli.toLocaleString('vi-VN')} Beli`);
      }
    }

    setSave((prev) => ({ ...prev, resources: resCopy }));
    return logs;
  };

  const handleUpgradeGuildTech = (cls: HeroClass, stat: 'hpLv' | 'atkLv' | 'spdLv') => {
    const cur = save.guildTech[cls]?.[stat] ?? 0;
    if (cur >= 20) {
      notify('Kỹ năng lớp này đã đạt cấp tối đa!');
      return;
    }
    const cost = stat === 'spdLv' ? 100 : 80;
    if (save.resources.guildCoins < cost) {
      notify(`Cần ${cost} Xu Băng Hải Tặc!`);
      return;
    }

    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, guildCoins: prev.resources.guildCoins - cost },
      guildTech: {
        ...prev.guildTech,
        [cls]: {
          ...prev.guildTech[cls],
          [stat]: cur + 1,
        },
      },
    }));
    notify('Nâng cấp Học Viện Băng Hải Tặc thành công!');
  };

  const handleBuySoulHero = (heroId: string, soulCost: number) => {
    if (save.resources.pirateSouls < soulCost) return;
    soundEngine.playUpgrade();
    setSave((prev) => {
      const alreadyOwned = Boolean(prev.ownedHeroes[heroId]);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          pirateSouls: prev.resources.pirateSouls - soulCost,
        },
        ownedHeroes: alreadyOwned
          ? prev.ownedHeroes
          : { ...prev.ownedHeroes, [heroId]: makeDefaultOwnedHero(heroId, 1, 5) },
        shards: alreadyOwned
          ? { ...prev.shards, [heroId]: (prev.shards[heroId] ?? 0) + 50 }
          : prev.shards,
      };
    });
    notify('Đổi Hồn Hải Tặc thành công!');
  };

  const handleBuyMarketPack = (packId: 'BEER_5' | 'SANDAL_5' | 'WHEEL_5') => {
    const map = {
      BEER_5: { kc: 1100, field: 'beerMugs' as const, add: 5, label: '5 Thùng Bia' },
      SANDAL_5: { kc: 2000, field: 'luffySandals' as const, add: 5, label: '5 Dép Luffy' },
      WHEEL_5: { kc: 450, field: 'wheelCoins' as const, add: 5, label: '5 Xu Vòng Quay' },
    };
    const p = map[packId];
    if (save.resources.diamonds < p.kc) {
      notify('Không đủ Kim Cương!');
      return;
    }
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        diamonds: prev.resources.diamonds - p.kc,
        [p.field]: prev.resources[p.field] + p.add,
      },
    }));
    notify(`Đã mua ${p.label}!`);
  };

  const handleForgeGear = (rarity: Rarity) => {
    if (rarity === 'SS') {
      if (save.resources.beli < 35000) {
        notify('Cần 35.000 Beli!');
        return;
      }
      const forged = createForgedEquipment('SS');
      soundEngine.playUpgrade();
      setSave((prev) => ({
        ...prev,
        resources: { ...prev.resources, beli: prev.resources.beli - 35000 },
        equipment: [forged, ...prev.equipment],
      }));
      notify(`Rèn thành công: 【${forged.name}】 (SS)!`);
      return;
    }

    const kcCost = rarity === 'SP' ? 1800 : rarity === 'UR' ? 950 : 350;
    if (save.resources.diamonds < kcCost) {
      notify(`Cần ${kcCost} Kim Cương!`);
      return;
    }
    const forged = createForgedEquipment(rarity);
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, diamonds: prev.resources.diamonds - kcCost },
      equipment: [forged, ...prev.equipment],
    }));
    notify(`Rèn thành công: 【${forged.name}】 (${rarity})!`);
  };

  const handleRedeemGiftcode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (save.claimedGiftcodes.includes(code)) {
      notify(`Mã Giftcode 【${code}】 đã được sử dụng trước đó!`);
      return;
    }

    const allCodes = [...BUILTIN_GIFTCODES, ...save.customGiftcodes];
    const found = allCodes.find((g) => g.code.toUpperCase() === code);
    if (!found) {
      notify(`Mã Giftcode 【${code}】 không tồn tại!`);
      return;
    }

    soundEngine.playGachaOpen('SP');
    const rw = found.rewards;
    setSave((prev) => {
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
          uid: `df_gc_${Date.now()}`,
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
          if (!nextOwned[gid]) {
            nextOwned[gid] = makeDefaultOwnedHero(gid, 1, 5);
          }
          nextShards[gid] = (nextShards[gid] ?? 0) + rw.grantGoroseiShards;
        }
      }

      return {
        ...prev,
        claimedGiftcodes: [...prev.claimedGiftcodes, code],
        ownedHeroes: nextOwned,
        shards: nextShards,
        pets: nextPets,
        devilFruits: nextFruits,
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
          l3Chests: prev.resources.l3Chests + (rw.l3Chests ?? 0),
          soulRefineStones: prev.resources.soulRefineStones + (rw.soulRefineStones ?? 0),
        },
      };
    });
    notify(`Đổi mã 【${code}】 thành công! Đã nhận trọn gói quà Bản Mở Rộng!`);
  };

  const handleClaimQuest = (questId: string, diamondReward: number, beerReward: number) => {
    if (save.claimedQuests.includes(questId)) return;
    soundEngine.playUpgrade();
    setSave((prev) => ({
      ...prev,
      claimedQuests: [...prev.claimedQuests, questId],
      resources: {
        ...prev.resources,
        diamonds: prev.resources.diamonds + diamondReward,
        beerMugs: prev.resources.beerMugs + beerReward,
      },
    }));
    notify(`Nhận thưởng nhiệm vụ: +${diamondReward} KC, +${beerReward} Thùng Bia!`);
  };

  // ==================== BATTLES (INCLUDING BALANCED PVP Lv.350) ====================
  const ensureTeamReady = (): boolean => {
    if (save.formation.filter(Boolean).length === 0) {
      notify('Hãy chọn ít nhất 1 tướng vào đội hình 6v6!');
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
        title: `Tân Thế Giới • Ải ${chapter}-${stage}`,
        subtitle: cfg.isBossStage ? `Quyết Đấu Boss Ải ${chapter}-${stage}` : `Vượt Ải ${chapter}-${stage}`,
        theme: cfg.theme,
        enemyUnits: cfg.enemies,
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
        title: `Nhà Ngục Impel Down • Tầng ${floor}`,
        subtitle: `Đột phá Địa Ngục Ngầm Tầng ${floor}`,
        theme: 'IMPEL_DOWN',
        enemyUnits: cfg.enemies,
        rewardsOnWin: cfg.rewards,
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
          arenaPointsDelta: opp.pointsGain,
        },
      },
    });
  };

  const handleChallengeBalancedPvp = (preset: BalancedPvpMetaPreset) => {
    if (save.balancedPvp.selectedTeam.length === 0) {
      notify('Hãy chọn ít nhất 1 tướng cho đội hình Cân Bằng!');
      return;
    }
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
        subtitle: 'Càn quét Phó Bản Tài Nguyên Hằng Ngày',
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
        title: 'Săn Boss Thế Giới • Đỉnh Onigashima',
        subtitle: 'Liên Minh Tứ Hoàng Kaido & Big Mom',
        theme: 'WANO',
        enemyUnits: cfg.enemies,
        rewardsOnWin: {
          diamonds: 500,
          beli: 250000,
          hakiStones: 40,
          shipStones: 35,
          soulRefineStones: 25,
          guildCoins: 250,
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
            universalShards: prev.resources.universalShards + (rw.universalShards ?? 0),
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

  // ==================== ADMIN PANEL HANDLERS ====================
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

  const handleAdminUnlockAllHeroes = () => {
    setSave((prev) => {
      const all = getAllHeroes(prev.customHeroes);
      const nextOwned = { ...prev.ownedHeroes };
      for (const h of all) {
        if (!nextOwned[h.id]) {
          nextOwned[h.id] = makeDefaultOwnedHero(h.id, 1, 5);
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
      pets: {
        activePetId: 'u_linh_ma',
        unlockedLevels: {
          u_linh_ma: 20,
          laboon_chien_giap: 20,
          hoa_dieu_south_bird: 20,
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

  const handleAdminSaveCustomHero = (hero: HeroTemplate) => {
    setSave((prev) => ({
      ...prev,
      customHeroes: [hero, ...prev.customHeroes.filter((c) => c.id !== hero.id)],
      ownedHeroes: {
        ...prev.ownedHeroes,
        [hero.id]: makeDefaultOwnedHero(hero.id, 20, 5),
      },
    }));
  };

  const handleAdminDeleteCustomHero = (heroId: string) => {
    setSave((prev) => {
      const nextOwned = { ...prev.ownedHeroes };
      delete nextOwned[heroId];
      return {
        ...prev,
        customHeroes: prev.customHeroes.filter((c) => c.id !== heroId),
        ownedHeroes: nextOwned,
        formation: prev.formation.map((id) => (id === heroId ? null : id)),
      };
    });
  };

  const handleAdminCreateGiftcode = (gc: GiftcodeDefinition) => {
    setSave((prev) => ({
      ...prev,
      customGiftcodes: [
        gc,
        ...prev.customGiftcodes.filter((x) => x.code !== gc.code),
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

  const fleetPower = computeTeamPower(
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
    <div className="w-[100dvw] h-[100dvh] bg-ocean-950 flex flex-row overflow-hidden select-none">
      <h1 className="sr-only">Huyền Thoại Hải Tặc - Bản Mở Rộng Bá Khí Tự Do (Landscape 16:9)</h1>

      {/* LEFT VERTICAL NAVIGATION RAIL (SAVES 100% VERTICAL HEIGHT ON 16:9 LANDSCAPE!) */}
      <nav className="pl-safe pt-safe pb-safe pr-1.5 w-[78px] shrink-0 bg-ocean-900/95 border-r border-amber-500/30 flex flex-col justify-between gap-1 z-20">
        {(
          [
            { id: 'HARBOR', label: 'Bến Cảng', icon: Anchor },
            {
              id: 'HEROES',
              label: 'Tướng',
              icon: Users,
              badge: save.resources.l3Chests > 0,
            },
            { id: 'BATTLE', label: 'Chiến Dịch', icon: Swords },
            {
              id: 'GACHA',
              label: 'Quán Rượu',
              icon: Compass,
              badge: save.resources.beerMugs >= 10 || save.resources.luffySandals >= 10,
            },
            { id: 'ACTIVITIES', label: 'Hoạt Động', icon: Crown },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id.toLowerCase()}`}
              onClick={() => {
                soundEngine.playClick();
                setActiveTab(item.id);
              }}
              className={`relative flex-1 px-1 rounded-xl flex flex-col items-center justify-center transition active:scale-95 ${
                isActive
                  ? 'text-amber-300 bg-gradient-to-b from-amber-500/25 to-red-600/20 border border-amber-400/50 shadow'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {'badge' in item && item.badge && (
                <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-fuchsia-400 animate-ping" />
              )}
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : ''}`} />
              <span
                className={`mt-0.5 text-[9px] leading-tight text-center ${
                  isActive ? 'font-black text-amber-300' : 'font-semibold'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* RIGHT FULLSCREEN LANDSCAPE CONTENT AREA */}
      <div className="relative flex-1 min-w-0 h-[100dvh] flex flex-col overflow-hidden">
        {/* SLIM TOP WIDESCREEN HUD BAR */}
        <header className="pt-safe pr-safe pl-2.5 pb-1.5 bg-ocean-900/95 border-b border-amber-500/25 flex items-center justify-between gap-2 z-20 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
            {/* Captain & Fleet Power */}
            <button
              onClick={() => setShowFormation(true)}
              className="px-2 py-0.5 rounded-lg bg-wood-800 border border-amber-400/45 flex items-center gap-1.5 shrink-0 active:scale-95"
            >
              <span className="text-[10px] font-black text-white truncate max-w-[110px]">
                {save.captainName}
              </span>
              <span className="text-[10px] font-black text-amber-300">
                ⚔ {formatCompact(fleetPower)}
              </span>
            </button>

            {/* Beli */}
            <div className="px-2 py-0.5 rounded-lg bg-ocean-950 border border-amber-500/35 flex items-center gap-1 shrink-0">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black flex items-center justify-center">
                B
              </span>
              <span className="text-[11px] font-black text-amber-300">
                {formatCompact(save.resources.beli)}
              </span>
            </div>

            {/* Diamonds */}
            <div className="px-2 py-0.5 rounded-lg bg-ocean-950 border border-sky-400/35 flex items-center gap-1 shrink-0">
              <Gem className="w-3 h-3 text-sky-400" />
              <span className="text-[11px] font-black text-sky-300">
                {formatCompact(save.resources.diamonds)}
              </span>
            </div>

            {/* Beer Mugs & Luffy Sandals */}
            <div className="px-2 py-0.5 rounded-lg bg-ocean-950 border border-amber-400/35 flex items-center gap-1.5 text-[10px] font-black shrink-0">
              <span className="text-amber-200" title="Thùng Bia Cao Cấp">
                🍺{save.resources.beerMugs}
              </span>
              <span className="text-red-300" title="Dép Luffy Triệu Tập Hệ">
                🩴{save.resources.luffySandals}
              </span>
            </div>

            {/* Rương L3 & Đá Luyện Hồn */}
            <button
              onClick={() => setActiveTab('HEROES')}
              className="px-2 py-0.5 rounded-lg bg-fuchsia-950/80 border border-fuchsia-400/50 flex items-center gap-1.5 text-[10px] font-black shrink-0"
            >
              <span className="text-amber-200 flex items-center gap-0.5">
                <Gift className="w-3 h-3 text-fuchsia-300" /> L3: {save.resources.l3Chests}
              </span>
              <span className="text-fuchsia-200 flex items-center gap-0.5">
                <Flame className="w-3 h-3 text-amber-300" /> {save.resources.soulRefineStones}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {hasAdminAccess && (
              <button
                id="btn-hud-admin"
                onClick={() => {
                  soundEngine.playClick();
                  setShowAdmin(true);
                }}
                className="px-2 py-1 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 text-white text-[10px] font-black flex items-center gap-0.5 shadow active:scale-95"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GM</span>
              </button>
            )}

            <button
              id="btn-hud-sound"
              onClick={handleToggleSound}
              aria-label="Bật tắt âm thanh"
              className={`p-1.5 rounded-lg border transition active:scale-95 ${
                save.soundEnabled
                  ? 'bg-ocean-800 border-amber-400/40 text-amber-300'
                  : 'bg-ocean-950 border-slate-700 text-slate-500'
              }`}
            >
              {save.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              id="btn-hud-settings"
              onClick={() => {
                soundEngine.playClick();
                setShowSettings(true);
              }}
              aria-label="Mở cài đặt"
              className="p-1.5 rounded-lg bg-ocean-800 border border-amber-400/40 text-amber-200 active:scale-95 transition"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* TOAST */}
        {toast && (
          <div className="pointer-events-none absolute top-11 inset-x-4 z-50 flex justify-center">
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black shadow-xl border border-amber-200 text-center">
              {toast}
            </div>
          </div>
        )}

        {/* MAIN WIDESCREEN VIEWPORT */}
        <main className="flex-1 min-h-0 pr-safe pb-safe overflow-hidden deck-surface">
          {activeTab === 'HARBOR' && (
            <HarborTab
              save={save}
              onClaimAfk={handleClaimAfk}
              onQuickAfk={handleQuickAfk}
              onOpenFormation={() => setShowFormation(true)}
              onNavigateTab={setActiveTab}
              onUnlockOrUpgradeShip={handleUnlockOrUpgradeShip}
              onSelectActiveShip={(id) =>
                setSave((prev) => ({
                  ...prev,
                  ships: { ...prev.ships, activeShipId: id },
                }))
              }
              onUnlockOrUpgradePet={handleUnlockOrUpgradePet}
              onSelectActivePet={(petId) =>
                setSave((prev) => ({
                  ...prev,
                  pets: { ...prev.pets, activePetId: petId },
                }))
              }
              onOpenL3Chest={handleOpenL3Chest}
              onEnhanceDevilFruit={handleEnhanceDevilFruit}
              onRollNewDevilFruit={handleRollNewDevilFruit}
              onSpinWheel={handleSpinWheel}
              onRefreshWheel={() => {
                setSave((prev) => ({
                  ...prev,
                  luckyWheel: { seedOffset: prev.luckyWheel.seedOffset + 1 },
                }));
                notify('Đã làm mới bảng thưởng Vòng Quay!');
              }}
              onUpgradeGuildTech={handleUpgradeGuildTech}
              onBuySoulHero={handleBuySoulHero}
              onBuyMarketPack={handleBuyMarketPack}
              onForgeGear={handleForgeGear}
              onRedeemGiftcode={handleRedeemGiftcode}
              onClaimQuest={handleClaimQuest}
            />
          )}

          {activeTab === 'HEROES' && (
            <HeroesTab
              save={save}
              onLevelUpHero={handleLevelUpHero}
              onAscendHero={handleAscendHero}
              onStarUpHero={handleStarUpHero}
              onSelectETalent={handleSelectETalent}
              onUpgradeTreasure={handleUpgradeTreasure}
              onUnlockOrRefineHaki={handleUnlockOrRefineHaki}
              onQuickEquipHero={handleQuickEquipHero}
              onUnequipAllHero={handleUnequipAllHero}
              onEnhanceEquipment={handleEnhanceEquipment}
              onRebirthHero={handleRebirthHero}
              onDecomposeDuplicates={handleDecomposeDuplicates}
              onOpenL3Chest={handleOpenL3Chest}
              onSoulRefineHero={handleSoulRefineHero}
              onEquipDevilFruit={handleEquipDevilFruit}
              onEnhanceDevilFruit={handleEnhanceDevilFruit}
              onRollNewDevilFruit={handleRollNewDevilFruit}
              onUnlockOrEquipSkin={handleUnlockOrEquipSkin}
            />
          )}

          {activeTab === 'BATTLE' && (
            <CampaignTab
              save={save}
              onStartCampaignBattle={handleStartCampaignBattle}
              onOpenFormation={() => setShowFormation(true)}
              onClaimAfk={handleClaimAfk}
            />
          )}

          {activeTab === 'GACHA' && (
            <GachaTab save={save} onPullGacha={handlePullGacha} />
          )}

          {activeTab === 'ACTIVITIES' && (
            <DungeonsTab
              save={save}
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
            />
          )}
        </main>
      </div>

      {/* 6v6 FORMATION, PET & WARSHIP MODAL */}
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
            setSave((prev) => ({
              ...prev,
              ships: { ...prev.ships, activeShipId: id },
            }))
          }
          onSelectPet={(petId) =>
            setSave((prev) => ({
              ...prev,
              pets: { ...prev.pets, activePetId: petId },
            }))
          }
          onChangeFormation={(next) =>
            setSave((prev) => ({ ...prev, formation: next }))
          }
          onClose={() => setShowFormation(false)}
        />
      )}

      {/* SETTINGS & HYBRID CLOUD MODAL */}
      {showSettings && (
        <SettingsModal
          save={save}
          cloudStatus={cloudStatus}
          onToggleSound={handleToggleSound}
          onRenameCaptain={(name) =>
            setSave((prev) => ({ ...prev, captainName: name }))
          }
          onImportSave={(imported) => {
            setSave(imported);
            notify('Đã khôi phục tiến trình Save!');
          }}
          onResetSave={() => {
            setSave(createInitialSaveState());
            notify('Đã đặt lại dữ liệu Tân Thủ!');
          }}
          onUnlockAdmin={() =>
            setSave((prev) => ({ ...prev, adminUnlocked: true }))
          }
          onOpenAdminPanel={() => {
            setShowSettings(false);
            setShowAdmin(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* SECRET ADMIN PANEL MODAL */}
      {showAdmin && hasAdminAccess && (
        <AdminModal
          save={save}
          artOverrides={artOverrides}
          onPumpResources={handleAdminPumpResources}
          onUnlockAllHeroes={handleAdminUnlockAllHeroes}
          onMaxAllHeroesToE5={handleAdminMaxAllE5}
          onUnlockAllExpansionGear={handleAdminUnlockAllExpansionGear}
          onSaveCustomHero={handleAdminSaveCustomHero}
          onDeleteCustomHero={handleAdminDeleteCustomHero}
          onUpdateArtOverrides={setArtOverrides}
          onCreateCustomGiftcode={handleAdminCreateGiftcode}
          onClose={() => setShowAdmin(false)}
        />
      )}

      {/* 2.5D TRANSPARENT-SPRITE 6v6 LANDSCAPE BATTLE ARENA */}
      {activeBattle && (
        <BattleArenaModal
          allyUnits={allyBattleUnits}
          context={activeBattle.context}
          allyWarshipId={save.ships.activeShipId}
          allyWarshipLevel={
            save.ships.unlockedLevels[save.ships.activeShipId] ?? 1
          }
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
