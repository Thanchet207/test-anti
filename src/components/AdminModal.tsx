import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Crown,
  Database,
  Download,
  Flame,
  Gift,
  Image,
  PlusCircle,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import chibiMannequinRefUrl from '../assets/chibi-mannequin-ref.png';
import {
  APK_ASSET_GALLERY,
  APK_HERO_AUTO_MAP,
  APK_SPINE_SETS,
  type ApkAssetCategory,
  type ApkGalleryItem,
} from '../data/apkAssetManifest';
import {
  CLASS_META,
  FACTION_META,
  generatePixAiPrompt,
  getAllHeroes,
} from '../data/heroes';
import {
  buildModularSkill,
  PRIMARY_EFFECT_LABELS,
  SKILL_TARGET_LABELS,
  STATUS_EFFECT_META,
  validateModularSkillConfig,
  VFX_PRESET_META,
} from '../engine/skillBuilder';
import {
  compressTransparentImageFile,
  deleteHeroArtOverride,
  getAdminEmails,
  saveAdminEmails,
  saveHeroArtOverride,
  syncGlobalAdminPoolSafely,
} from '../services/storage';
import type {
  FactionType,
  GameResources,
  GameSaveState,
  GiftcodeDefinition,
  HeroArtOverride,
  HeroClass,
  HeroTemplate,
  PrimaryEffectType,
  Rarity,
  SkillTargetModule,
  StatusEffectType,
  VfxPreset,
} from '../types/game';
import { PirateAvatar, PirateSprite2D, RarityBadge } from './PirateAvatar';
import { Spine2DCanvas } from './Spine2DCanvas';

interface AdminModalProps {
  save: GameSaveState;
  artOverrides: Record<string, HeroArtOverride>;
  onPumpResources: (patch: Partial<GameResources>) => void;
  onPumpAllPuppets: () => void;
  onUnlockAllHeroes: () => void;
  onMaxAllHeroesToE5: () => void;
  onUnlockAllExpansionGear: () => void;
  onSaveCustomHero: (hero: HeroTemplate) => void;
  onDeleteCustomHero: (heroId: string) => void;
  onUpdateArtOverrides: (next: Record<string, HeroArtOverride>) => void;
  onCreateCustomGiftcode: (gc: GiftcodeDefinition) => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  save,
  artOverrides,
  onPumpResources,
  onPumpAllPuppets,
  onUnlockAllHeroes,
  onMaxAllHeroesToE5,
  onUnlockAllExpansionGear,
  onSaveCustomHero,
  onDeleteCustomHero,
  onUpdateArtOverrides,
  onCreateCustomGiftcode,
  onClose,
}) => {
  const [tab, setTab] = useState<'RESOURCES' | 'CREATOR' | 'ART' | 'GIFTCODES'>('RESOURCES');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  const [emailText, setEmailText] = useState(() => getAdminEmails().join(', '));

  // Tab 2: Modular Hero & Skill Creator State
  const [cName, setCName] = useState('Joy Boy (Thế Kỷ Trống)');
  const [cEpithet, setCEpithet] = useState('Hải Tặc Đầu Tiên Trên Thế Giới');
  const [cFaction, setCFaction] = useState<FactionType>('MINH_MAN');
  const [cClass, setCClass] = useState<HeroClass>('DAU_SI');
  const [cRarity, setCRarity] = useState<Rarity>('SP');
  const [cHp, setCHp] = useState(5800);
  const [cAtk, setCAtk] = useState(840);
  const [cDef, setCDef] = useState(310);
  const [cSpd, setCSpd] = useState(166);
  const [cCrit, setCCrit] = useState(38);
  const [cHairColor, setCHairColor] = useState('#ffffff');
  const [cCoatColor, setCCoatColor] = useState('#dc2626');

  // Skill 1 (Normal)
  const [s1Name, setS1Name] = useState('Nhịp Trống Tự Do Cổ Đại');
  const [s1Target, setS1Target] = useState<SkillTargetModule>('FRONT_ROW');
  const [s1Effect, setS1Effect] = useState<PrimaryEffectType>('PHYS_DMG');
  const [s1Pct, setS1Pct] = useState(168);
  const [s1Vfx, setS1Vfx] = useState<VfxPreset>('JOYBOY_KNOT');

  // Skill 2 (Ultimate 100 Rage)
  const [s2Name, setS2Name] = useState('Bình Minh Thế Giới Mới');
  const [s2Target, setS2Target] = useState<SkillTargetModule>('ALL_ENEMIES');
  const [s2Effect, setS2Effect] = useState<PrimaryEffectType>('MAGIC_DMG');
  const [s2Pct, setS2Pct] = useState(290);
  const [s2Status, setS2Status] = useState<StatusEffectType>('STUN');
  const [s2StatusChance, setS2StatusChance] = useState(65);
  const [s2Vfx, setS2Vfx] = useState<VfxPreset>('JOYBOY_KNOT');

  // Passives 3 & 4
  const [p3Name, setP3Name] = useState('Bá Khí Nguyên Thủy');
  const [p3AtkPct, setP3AtkPct] = useState(34);
  const [p3StartRage, setP3StartRage] = useState(60);
  const [p4Name, setP4Name] = useState('Ánh Mặt Trời Vĩnh Cửu');
  const [p4HpPct, setP4HpPct] = useState(30);
  const [p4CcImmune] = useState(40);

  // Tab 3: Hero Art Manager State (117 Heroes + Kho Ảnh APK 1.450+ Assets)
  const [artSearch, setArtSearch] = useState('');
  const [selectedArtHeroId, setSelectedArtHeroId] = useState<string>('luffy_gear5');
  const [urlAvatarDraft, setUrlAvatarDraft] = useState('');
  const [urlSpriteDraft, setUrlSpriteDraft] = useState('');
  const [urlCutInDraft, setUrlCutInDraft] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [artRightMode, setArtRightMode] = useState<'HERO_LIST' | 'APK_GALLERY'>('APK_GALLERY');
  const [apkCatFilter, setApkCatFilter] = useState<ApkAssetCategory | 'spine'>('avatars');
  const [apkSearch, setApkSearch] = useState('');
  const [apkAssignSlot, setApkAssignSlot] = useState<'ALL' | 'avatarUrl' | 'battleSpriteUrl' | 'cutInUrl'>('ALL');
  const [apkPage, setApkPage] = useState(0);

  // Tab 4: Giftcode Creator State
  const [gcCode, setGcCode] = useState('ADMIN2026');
  const [gcDesc, setGcDesc] = useState('Quà Sự Kiện Đặc Biệt Từ Admin');
  const [gcDiamonds, setGcDiamonds] = useState(50000);
  const [gcBeli, setGcBeli] = useState(5000000);
  const [gcBeers, setGcBeers] = useState(100);
  const [gcSandals, setGcSandals] = useState(100);
  const [gcL3, setGcL3] = useState(10);

  const flash = (msg: string) => {
    setAdminMsg(msg);
    window.setTimeout(() => setAdminMsg((m) => (m === msg ? null : m)), 2800);
  };

  const allHeroes = getAllHeroes(save.customHeroes);
  const selectedArtHero =
    allHeroes.find((h) => h.id === selectedArtHeroId) ?? allHeroes[0];

  const handleCreateHeroSubmit = () => {
    if (!cName.trim()) return;
    soundEngine.playUpgrade();

    const slug = `custom_${cName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 18)}_${Date.now().toString().slice(-4)}`;

    const sk1 = buildModularSkill({
      id: `${slug}_s1`,
      name: s1Name || 'Đòn Đánh Haki',
      category: 'NORMAL',
      target: s1Target,
      primaryEffect: s1Effect,
      powerPct: Number(s1Pct) || 140,
      vfx: s1Vfx,
    });

    const isBuffStatus = STATUS_EFFECT_META[s2Status]?.isBuff ?? false;
    const sk2 = buildModularSkill({
      id: `${slug}_s2`,
      name: s2Name || 'Tuyệt Kỹ Bá Vương',
      category: 'ULTIMATE',
      target: s2Target,
      primaryEffect: s2Effect,
      powerPct: Number(s2Pct) || 240,
      vfx: s2Vfx,
      statuses: [
        {
          type: s2Status,
          chance: Math.min(1, Math.max(0.1, Number(s2StatusChance) / 100)),
          duration: s2Status === 'RAGE_GAIN' || s2Status === 'REVIVE' ? 0 : 2,
          value: s2Status === 'RAGE_GAIN' ? 30 : s2Status === 'REVIVE' ? 45 : 30,
          applyToSelfOrAllies: isBuffStatus,
        },
      ],
    });

    const sk3 = buildModularSkill({
      id: `${slug}_s3`,
      name: p3Name || 'Nội Tại Thức Tỉnh',
      category: 'PASSIVE',
      unlockAscension: 1,
      passiveStats: {
        atkPct: Number(p3AtkPct) || 20,
        startRage: Number(p3StartRage) || 30,
        crit: 15,
      },
    });

    const sk4 = buildModularSkill({
      id: `${slug}_s4`,
      name: p4Name || 'Huyết Thống Huyền Thoại',
      category: 'PASSIVE',
      unlockAscension: 3,
      passiveStats: {
        hpPct: Number(p4HpPct) || 20,
        ccImmunePct: Number(p4CcImmune) || 25,
        dmgRedPct: 14,
      },
    });

    const checkedSkills = [sk1, sk2, sk3, sk4].map((sk) => validateModularSkillConfig(sk));
    const firstErr = checkedSkills.find((r) => !r.valid);
    if (firstErr) {
      flash(`Lỗi cấu hình kỹ năng: ${firstErr.errors.join(' ')}`);
      return;
    }

    const newHero: HeroTemplate = {
      id: slug,
      name: cName.trim(),
      epithet: cEpithet.trim() || 'Tân Tinh Đại Hải Trình',
      rarity: cRarity,
      faction: cFaction,
      heroClass: cClass,
      avatarUrl: `assets/heroes/${slug}.png`,
      baseStats: {
        hp: Number(cHp) || 3500,
        atk: Number(cAtk) || 550,
        def: Number(cDef) || 200,
        spd: Number(cSpd) || 135,
        crit: Number(cCrit) || 25,
      },
      skills: [
        checkedSkills[0].normalized,
        checkedSkills[1].normalized,
        checkedSkills[2].normalized,
        checkedSkills[3].normalized,
      ],
      visual: {
        skinColor: '#eab676',
        hairColor: cHairColor,
        hairStyle: 'cloud_god',
        hatType: 'straw',
        hatColor: '#fbbf24',
        coatColor: cCoatColor,
        capeColor: cCoatColor,
        accentColor: '#fbbf24',
        weaponType: cClass === 'KIEM_SI' ? 'griffon' : 'fist_haki',
        scar: true,
        auraColor: FACTION_META[cFaction].color,
      },
      pixaiPromptHint: `${cName.trim()}, ${cEpithet.trim()}, One Piece anime style warrior, dramatic aura`,
      isExpansionL3: true,
      isCustom: true,
    };

    onSaveCustomHero(newHero);
    flash(`Đã tạo & kiểm định tướng 【${newHero.name}】 đồng bộ vào Kho Tướng, Rương L3 + Pool Gacha!`);
  };

  const handleArtFileUpload = async (
    field: 'avatarUrl' | 'battleSpriteUrl' | 'cutInUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !selectedArtHero) return;
    try {
      const compressedDataUrl = await compressTransparentImageFile(
        file,
        field === 'cutInUrl' ? 640 : 512
      );
      const current = artOverrides[selectedArtHero.id] ?? {
        heroId: selectedArtHero.id,
        updatedAt: Date.now(),
      };
      const updated: HeroArtOverride = {
        ...current,
        [field]: compressedDataUrl,
        updatedAt: Date.now(),
      };
      await saveHeroArtOverride(updated);
      onUpdateArtOverrides({ ...artOverrides, [selectedArtHero.id]: updated });
      soundEngine.playUpgrade();
      flash(`Đã nén & lưu ảnh tách nền (${field}) cho ${selectedArtHero.name} vào IndexedDB!`);
    } catch {
      flash('Không thể nén file ảnh.');
    }
  };

  const handleSaveArtUrls = async () => {
    if (!selectedArtHero) return;
    const current = artOverrides[selectedArtHero.id] ?? {
      heroId: selectedArtHero.id,
      updatedAt: Date.now(),
    };
    const updated: HeroArtOverride = {
      ...current,
      avatarUrl: urlAvatarDraft.trim() || current.avatarUrl,
      battleSpriteUrl: urlSpriteDraft.trim() || current.battleSpriteUrl,
      cutInUrl: urlCutInDraft.trim() || current.cutInUrl,
      updatedAt: Date.now(),
    };
    await saveHeroArtOverride(updated);
    onUpdateArtOverrides({ ...artOverrides, [selectedArtHero.id]: updated });
    soundEngine.playUpgrade();
    flash(`Đã lưu URL ảnh cho ${selectedArtHero.name}!`);
  };

  const handleClearHeroArt = async (heroId: string) => {
    await deleteHeroArtOverride(heroId);
    const copy = { ...artOverrides };
    delete copy[heroId];
    onUpdateArtOverrides(copy);
    setUrlAvatarDraft('');
    setUrlSpriteDraft('');
    setUrlCutInDraft('');
    flash('Đã xóa gán thủ công — tự động dùng ảnh APK gốc hoặc Phôi Chibi 3D!');
  };

  const handleQuickAssignApkAsset = async (item: ApkGalleryItem) => {
    if (!selectedArtHero) return;
    const current = artOverrides[selectedArtHero.id] ?? {
      heroId: selectedArtHero.id,
      updatedAt: Date.now(),
    };
    const nextPatch: Partial<HeroArtOverride> =
      apkAssignSlot === 'ALL'
        ? item.category === 'avatars'
          ? { avatarUrl: item.url }
          : { avatarUrl: current.avatarUrl || item.url, battleSpriteUrl: item.url, cutInUrl: item.url }
        : { [apkAssignSlot]: item.url };

    const updated: HeroArtOverride = {
      ...current,
      ...nextPatch,
      updatedAt: Date.now(),
    };
    await saveHeroArtOverride(updated);
    onUpdateArtOverrides({ ...artOverrides, [selectedArtHero.id]: updated });
    setUrlAvatarDraft(updated.avatarUrl ?? '');
    setUrlSpriteDraft(updated.battleSpriteUrl ?? '');
    setUrlCutInDraft(updated.cutInUrl ?? '');
    soundEngine.playUpgrade();
    flash(`Đã gán nhanh ảnh APK 【${item.id}】 cho ${selectedArtHero.name}!`);
  };

  const handleExportApkArtMappingJson = async (copyOnly = false) => {
    const merged: Record<
      string,
      { avatarUrl?: string; battleSpriteUrl?: string; cutInUrl?: string; source: 'ADMIN' | 'APK_AUTO' }
    > = {};
    for (const [hid, autoArt] of Object.entries(APK_HERO_AUTO_MAP)) {
      merged[hid] = { ...autoArt, source: 'APK_AUTO' };
    }
    for (const [hid, ov] of Object.entries(artOverrides)) {
      merged[hid] = {
        avatarUrl: ov.avatarUrl || merged[hid]?.avatarUrl,
        battleSpriteUrl: ov.battleSpriteUrl || merged[hid]?.battleSpriteUrl,
        cutInUrl: ov.cutInUrl || merged[hid]?.cutInUrl,
        source: 'ADMIN',
      };
    }
    const jsonText = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        totalMappedHeroes: Object.keys(merged).length,
        mappings: merged,
      },
      null,
      2
    );
    if (copyOnly) {
      try {
        await navigator.clipboard.writeText(jsonText);
        flash('Đã copy JSON ánh xạ ảnh APK vào Clipboard!');
      } catch {
        flash('Không thể copy tự động — hãy bấm Xuất File JSON.');
      }
      return;
    }
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apk-hero-art-mapping.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash(`Đã xuất file apk-hero-art-mapping.json (${Object.keys(merged).length} tướng)!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
      {/* Compact Landscape Header + 4 Tool Tabs Inline */}
      <div className="px-3 py-1.5 bg-gradient-to-r from-red-950 via-ocean-900 to-amber-950 border-b border-amber-400/50 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-black text-amber-300 uppercase truncate">
            GM Admin Panel • Toàn Quyền ({allHeroes.length} Tướng 1★ C → SP)
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'RESOURCES', label: 'Bơm Đồ & Mở Khóa', icon: Database },
              { id: 'CREATOR', label: 'Tạo Tướng & Skill', icon: PlusCircle },
              { id: 'ART', label: `Quản Lý Ảnh (${allHeroes.length})`, icon: Image },
              { id: 'GIFTCODES', label: 'Giftcode', icon: Gift },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                id={`btn-admin-tab-${t.id.toLowerCase()}`}
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id);
                }}
                className={`py-1.5 px-2.5 rounded-lg text-[10px] font-black flex items-center gap-1 transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-ocean-950/90 text-slate-300 border border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}

          <button
            id="btn-close-admin"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-ocean-800 text-slate-200 ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {adminMsg && (
        <div className="mx-3 mt-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black text-center shadow shrink-0">
          {adminMsg}
        </div>
      )}

      <div className="flex-1 pirate-scroll p-3">
        {/* ==================== TAB 1: BƠM TÀI NGUYÊN, MỞ KHÓA 77 TƯỚNG, PET, TRÁI NGỦ & E5 ==================== */}
        {tab === 'RESOURCES' && (
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5 space-y-2.5">
              <div className="rounded-2xl wood-panel border border-amber-400/50 p-3 space-y-2">
                <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> Mở Khóa Nhanh Toàn Bộ Bản Mở Rộng
                </div>

                <button
                  id="btn-admin-unlock-all"
                  onClick={() => {
                    soundEngine.playUpgrade();
                    onUnlockAllHeroes();
                    flash(`Đã mở khóa toàn bộ ${allHeroes.length} tướng (26 1★–4★ + 52 Gốc + 25 Mới)!`);
                  }}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 text-xs font-black active:scale-95 transition shadow"
                >
                  Mở Khóa Toàn Bộ {allHeroes.length} Tướng (1★–4★ + 52 Gốc + 25 Mới)
                </button>

                <button
                  id="btn-admin-max-e5"
                  onClick={() => {
                    soundEngine.playUpgrade();
                    onMaxAllHeroesToE5();
                    flash('Đã nâng toàn bộ tướng sở hữu lên E5 (15 Sao - Lv.250 - Luyện Hồn Cấp 5)!');
                  }}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white text-xs font-black active:scale-95 transition shadow"
                >
                  Nâng Toàn Bộ Lên E5 (15★) + Luyện Hồn Cấp 5
                </button>

                <button
                  id="btn-admin-unlock-pets-fruits"
                  onClick={() => {
                    soundEngine.playUpgrade();
                    onUnlockAllExpansionGear();
                    flash('Đã mở khóa Pet U Linh Mã Lv.20, Trái Ngủ (+20) và toàn bộ Skin Mùa Hè/Egghead!');
                  }}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white text-xs font-black flex items-center justify-center gap-1 active:scale-95 transition shadow"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Mở U Linh Mã Lv.20 + Trái Ngủ (+20) + Full Skin</span>
                </button>
                <button
                  id="btn-admin-pump-puppets"
                  onClick={() => {
                    soundEngine.playUpgrade();
                    onPumpAllPuppets();
                    flash('Đã bơm +10 Phôi Lính Chì (5★, 6★, 9★, 10★) cho toàn bộ 6 Hệ & Vạn Năng!');
                  }}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-slate-950 text-xs font-black active:scale-95 transition shadow"
                >
                  💂 Bơm +10 Phôi Lính Chì (5★/6★/9★/10★) Đủ 6 Hệ
                </button>
                <button
                  id="btn-admin-sync-pool"
                  onClick={async () => {
                    soundEngine.playClick();
                    const res = await syncGlobalAdminPoolSafely(
                      save.customHeroes,
                      save.customGiftcodes
                    );
                    flash(res.message);
                  }}
                  className="w-full py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 active:scale-95 transition shadow"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>
                    Đồng Bộ Kho Admin ({save.customHeroes.length} Tướng • {save.customGiftcodes.length} Code)
                  </span>
                </button>
              </div>

              <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-amber-300">
                  Phân Quyền Email Google Admin
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    placeholder="admin@gmail.com, gm@example.com"
                    className="flex-1 rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1.5 text-xs text-white select-text"
                  />
                  <button
                    onClick={() => {
                      saveAdminEmails(emailText.split(','));
                      flash('Đã cập nhật danh sách Email Admin!');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            </div>

            <div className="col-span-7 rounded-2xl ocean-panel border border-slate-700 p-3 space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase">
                Bơm Nhanh Kho Tài Nguyên, Rương L1/L2/L3 & Vật Phẩm Mới
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: '+20 Rương L3 (SP/UR)', patch: { l3Chests: 20 } },
                  { label: '+20 Rương L1 & L2', patch: { l1Chests: 20, l2Chests: 20 } },
                  { label: '+1.000 Đá Luyện Hồn', patch: { soulRefineStones: 1_000 } },
                  { label: '+100.000 Kim Cương', patch: { diamonds: 100_000 } },
                  { label: '+50.000.000 Beli', patch: { beli: 50_000_000 } },
                  { label: '+5.000.000 Đá EXP', patch: { heroExp: 5_000_000 } },
                  { label: '+10.000 Đá Đột Phá', patch: { breakStones: 10_000 } },
                  { label: '+200 Thùng Bia', patch: { beerMugs: 200 } },
                  { label: '+200 Dép Luffy', patch: { luffySandals: 200 } },
                  { label: '+5.000 Đá Huyết Tế', patch: { pirateSouls: 5_000 } },
                  { label: '+1.000 Đá Bảo Vật', patch: { treasureStones: 1_000 } },
                  { label: '+2.000 Mảnh Vạn Năng', patch: { universalShards: 2_000 } },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      soundEngine.playUpgrade();
                      onPumpResources(item.patch);
                      flash(`Đã bơm ${item.label}!`);
                    }}
                    className="py-2 px-2 rounded-xl bg-ocean-950 border border-amber-400/40 text-amber-200 text-[11px] font-black active:scale-95 transition"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: TRÌNH TẠO TƯỚNG MODULAR SKILL BUILDER (2-COLUMN) ==================== */}
        {tab === 'CREATOR' && (
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5 space-y-2.5">
              <div className="rounded-2xl wood-panel border border-amber-400/50 p-3 space-y-2">
                <div className="text-xs font-black text-amber-300 uppercase flex items-center gap-1">
                  <Wand2 className="w-4 h-4" /> Thông Tin Tướng Mới (Đồng Bộ Gacha & L3)
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-300">Tên Nhân Vật</label>
                    <input
                      type="text"
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-white select-text"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-300">Danh Hiệu</label>
                    <input
                      type="text"
                      value={cEpithet}
                      onChange={(e) => setCEpithet(e.target.value)}
                      className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-white select-text"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-300">Hệ (6 Hệ)</label>
                    <select
                      value={cFaction}
                      onChange={(e) => setCFaction(e.target.value as FactionType)}
                      className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-xs text-amber-200"
                    >
                      {Object.entries(FACTION_META).map(([k, m]) => (
                        <option key={k} value={k}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-300">Lớp (5 Lớp)</label>
                    <select
                      value={cClass}
                      onChange={(e) => setCClass(e.target.value as HeroClass)}
                      className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-xs text-sky-200"
                    >
                      {Object.entries(CLASS_META).map(([k, m]) => (
                        <option key={k} value={k}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-300">Phẩm Chất</label>
                    <select
                      value={cRarity}
                      onChange={(e) => setCRarity(e.target.value as Rarity)}
                      className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-xs text-fuchsia-300 font-bold"
                    >
                      <option value="C">C (1★–2★)</option>
                      <option value="B">B (3★)</option>
                      <option value="A">A (4★)</option>
                      <option value="S">S (5★)</option>
                      <option value="SS">SS</option>
                      <option value="SS+">SS+</option>
                      <option value="SSS">SSS</option>
                      <option value="UR">UR</option>
                      <option value="SP">SP</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: 'HP', val: cHp, set: setCHp, cls: 'text-emerald-300' },
                    { label: 'ATK', val: cAtk, set: setCAtk, cls: 'text-red-300' },
                    { label: 'DEF', val: cDef, set: setCDef, cls: 'text-sky-300' },
                    { label: 'SPD', val: cSpd, set: setCSpd, cls: 'text-amber-300' },
                    { label: 'CRIT%', val: cCrit, set: setCCrit, cls: 'text-amber-200' },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="text-[9px] text-slate-400">{f.label}</label>
                      <input
                        type="number"
                        value={f.val}
                        onChange={(e) => f.set(Number(e.target.value))}
                        className={`w-full rounded bg-ocean-950 border border-slate-700 px-1 py-1 text-[10px] font-bold ${f.cls}`}
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between rounded-lg bg-ocean-950 px-2 py-1 border border-slate-800">
                    <span className="text-[10px] text-slate-300">Màu Tóc SVG</span>
                    <input
                      type="color"
                      value={cHairColor}
                      onChange={(e) => setCHairColor(e.target.value)}
                      className="w-6 h-5 bg-transparent"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-ocean-950 px-2 py-1 border border-slate-800">
                    <span className="text-[10px] text-slate-300">Màu Áo</span>
                    <input
                      type="color"
                      value={cCoatColor}
                      onChange={(e) => setCCoatColor(e.target.value)}
                      className="w-6 h-5 bg-transparent"
                    />
                  </div>
                </div>

                <button
                  id="btn-admin-save-hero"
                  onClick={handleCreateHeroSubmit}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-slate-950 text-xs font-black active:scale-95 transition shadow-lg"
                >
                  LƯU TƯỚNG MỚI & ĐỒNG BỘ POOL GACHA NGAY
                </button>
              </div>
            </div>

            <div className="col-span-7 space-y-2">
              <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 space-y-1.5">
                <div className="text-xs font-black text-sky-300">1. Khối Kỹ Năng Đánh Thường</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={s1Name}
                    onChange={(e) => setS1Name(e.target.value)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-white select-text"
                  />
                  <select
                    value={s1Vfx}
                    onChange={(e) => setS1Vfx(e.target.value as VfxPreset)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-amber-200"
                  >
                    {Object.entries(VFX_PRESET_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        VFX: {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    value={s1Target}
                    onChange={(e) => setS1Target(e.target.value as SkillTargetModule)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] text-white"
                  >
                    {Object.entries(SKILL_TARGET_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={s1Effect}
                    onChange={(e) => setS1Effect(e.target.value as PrimaryEffectType)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] text-emerald-200"
                  >
                    {Object.entries(PRIMARY_EFFECT_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={s1Pct}
                    onChange={(e) => setS1Pct(Number(e.target.value))}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-amber-300"
                  />
                </div>
              </div>

              <div className="rounded-xl ocean-panel border border-amber-500/40 p-2.5 space-y-1.5">
                <div className="text-xs font-black text-amber-300">2. Khối Tuyệt Kỹ (Nộ 100 + Cut-in)</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={s2Name}
                    onChange={(e) => setS2Name(e.target.value)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-white select-text"
                  />
                  <select
                    value={s2Vfx}
                    onChange={(e) => setS2Vfx(e.target.value as VfxPreset)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-amber-200"
                  >
                    {Object.entries(VFX_PRESET_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        VFX: {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <select
                    value={s2Target}
                    onChange={(e) => setS2Target(e.target.value as SkillTargetModule)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] text-white"
                  >
                    {Object.entries(SKILL_TARGET_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={s2Effect}
                    onChange={(e) => setS2Effect(e.target.value as PrimaryEffectType)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] text-emerald-200"
                  >
                    {Object.entries(PRIMARY_EFFECT_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={s2Pct}
                    onChange={(e) => setS2Pct(Number(e.target.value))}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-xs text-amber-300"
                  />
                  <select
                    value={s2Status}
                    onChange={(e) => setS2Status(e.target.value as StatusEffectType)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] text-red-200"
                  >
                    {Object.entries(STATUS_EFFECT_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label} ({s2StatusChance}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-300">3 & 4. Hai Bị Động / Nội Tại E1–E5</span>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <span>Tỉ lệ hiệu ứng Nộ%:</span>
                    <input
                      type="number"
                      value={s2StatusChance}
                      onChange={(e) => setS2StatusChance(Number(e.target.value))}
                      className="w-12 rounded bg-ocean-950 border border-slate-700 px-1 py-0.5 text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  <input
                    type="text"
                    value={p3Name}
                    onChange={(e) => setP3Name(e.target.value)}
                    className="col-span-2 rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-[11px] text-white select-text"
                  />
                  <input
                    type="number"
                    value={p3AtkPct}
                    onChange={(e) => setP3AtkPct(Number(e.target.value))}
                    placeholder="+%ATK"
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[11px] text-red-300"
                  />
                  <input
                    type="number"
                    value={p3StartRage}
                    onChange={(e) => setP3StartRage(Number(e.target.value))}
                    placeholder="+Nộ"
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[11px] text-amber-300"
                  />
                  <input
                    type="text"
                    value={p4Name}
                    onChange={(e) => setP4Name(e.target.value)}
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[11px] text-white select-text"
                  />
                  <input
                    type="number"
                    value={p4HpPct}
                    onChange={(e) => setP4HpPct(Number(e.target.value))}
                    placeholder="+%HP"
                    className="rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[11px] text-emerald-300"
                  />
                </div>
              </div>

              {save.customHeroes.length > 0 && (
                <div className="rounded-xl ocean-panel border border-slate-700 p-2.5 grid grid-cols-2 gap-2">
                  {save.customHeroes.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-lg bg-ocean-950 p-2 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PirateAvatar heroId={ch.id} size={36} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{ch.name}</div>
                          <div className="text-[10px] text-amber-300">{ch.rarity}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onDeleteCustomHero(ch.id);
                          flash(`Đã xóa tướng custom ${ch.name}.`);
                        }}
                        className="p-1.5 rounded bg-red-950 text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: HERO ART MANAGER (77+ HEROES WIDESCREEN SPLIT) ==================== */}
        {tab === 'ART' && selectedArtHero && (
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5 rounded-2xl wood-panel border border-amber-400/55 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <RarityBadge rarity={selectedArtHero.rarity} />
                  <span className="text-xs font-black text-white truncate">{selectedArtHero.name}</span>
                </div>
                {artOverrides[selectedArtHero.id] && (
                  <button
                    onClick={() => void handleClearHeroArt(selectedArtHero.id)}
                    className="px-2 py-0.5 rounded bg-red-950 border border-red-500/50 text-red-200 text-[10px] font-bold shrink-0"
                  >
                    Reset SVG
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-ocean-950/85 p-2 border border-slate-800">
                <div className="flex flex-col items-center justify-center">
                  <span className="text-[8px] text-slate-400 mb-1">Phôi Chibi 3D Gốc</span>
                  <img
                    src={chibiMannequinRefUrl}
                    alt="Phôi Chibi 3D Trắng"
                    className="w-12 h-16 object-contain rounded bg-white p-0.5"
                  />
                </div>
                <div className="flex flex-col items-center justify-center">
                  <span className="text-[8px] text-slate-400 mb-1">Avatar Chibi 3D</span>
                  <PirateAvatar heroId={selectedArtHero.id} size={56} />
                </div>
                <div className="flex flex-col items-center justify-center">
                  <span className="text-[8px] text-slate-400 mb-1">Sprite Chibi 3D</span>
                  <PirateSprite2D heroId={selectedArtHero.id} width={50} height={66} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <label className="py-1.5 px-1 rounded-xl bg-ocean-800 border border-amber-400/50 text-amber-200 text-[9px] font-black flex flex-col items-center gap-0.5 cursor-pointer text-center">
                  <Upload className="w-3 h-3" />
                  <span>PNG Avatar</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/*"
                    onChange={(e) => void handleArtFileUpload('avatarUrl', e)}
                    className="hidden"
                  />
                </label>
                <label className="py-1.5 px-1 rounded-xl bg-emerald-700 border border-emerald-300/50 text-white text-[9px] font-black flex flex-col items-center gap-0.5 cursor-pointer text-center">
                  <Upload className="w-3 h-3" />
                  <span>Sprite 2.5D</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/*"
                    onChange={(e) => void handleArtFileUpload('battleSpriteUrl', e)}
                    className="hidden"
                  />
                </label>
                <label className="py-1.5 px-1 rounded-xl bg-red-800 border border-amber-300/50 text-amber-100 text-[9px] font-black flex flex-col items-center gap-0.5 cursor-pointer text-center">
                  <Upload className="w-3 h-3" />
                  <span>Ảnh Cut-in</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/*"
                    onChange={(e) => void handleArtFileUpload('cutInUrl', e)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <input
                  type="text"
                  value={urlAvatarDraft}
                  onChange={(e) => setUrlAvatarDraft(e.target.value)}
                  placeholder={`avatarUrl (${selectedArtHero.avatarUrl})`}
                  className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-[10px] text-white select-text"
                />
                <input
                  type="text"
                  value={urlSpriteDraft}
                  onChange={(e) => setUrlSpriteDraft(e.target.value)}
                  placeholder="battleSpriteUrl PNG tách nền..."
                  className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-2 py-1 text-[10px] text-white select-text"
                />
                <button
                  onClick={() => void handleSaveArtUrls()}
                  className="w-full py-1.5 rounded-xl bg-amber-500 text-slate-950 text-[11px] font-black"
                >
                  Lưu Link URL Vào IndexedDB
                </button>
              </div>

              <div className="rounded-xl bg-ocean-950/95 border border-sky-400/40 p-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-sky-300 flex items-center gap-1 truncate">
                    <Sparkles className="w-3 h-3 shrink-0" /> Prompt PixAI Tách Nền
                  </span>
                  <button
                    onClick={async () => {
                      const p = generatePixAiPrompt(selectedArtHero);
                      try {
                        await navigator.clipboard.writeText(p.positivePrompt);
                        setCopiedPrompt(true);
                        window.setTimeout(() => setCopiedPrompt(false), 1800);
                      } catch {
                        // ignore
                      }
                      flash('Đã sao chép Prompt PixAI chuẩn tách nền!');
                    }}
                    className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 text-[9px] font-black flex items-center gap-1 shrink-0"
                  >
                    {copiedPrompt ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                    <span>Copy</span>
                  </button>
                </div>
                <div className="text-[9px] font-mono text-slate-300 select-text line-clamp-3 bg-black/40 p-1.5 rounded">
                  {generatePixAiPrompt(selectedArtHero).positivePrompt}
                </div>
              </div>
            </div>

            <div className="col-span-7 space-y-2">
              {/* Top Switcher: Chọn Tướng (117) <-> Kho Ảnh APK (1.450 WebP + 18 Spine) + Xuất JSON */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl ocean-panel border border-amber-400/40 p-2">
                <div className="flex items-center gap-1">
                  <button
                    id="btn-admin-art-mode-apk"
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setArtRightMode('APK_GALLERY');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                      artRightMode === 'APK_GALLERY'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-ocean-950 text-slate-300 border border-slate-700'
                    }`}
                  >
                    📦 Kho Ảnh APK ({APK_ASSET_GALLERY.length})
                  </button>
                  <button
                    id="btn-admin-art-mode-heroes"
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setArtRightMode('HERO_LIST');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                      artRightMode === 'HERO_LIST'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-ocean-950 text-slate-300 border border-slate-700'
                    }`}
                  >
                    🏴‍☠️ Chọn Tướng ({allHeroes.length})
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    id="btn-admin-copy-apk-json"
                    type="button"
                    onClick={() => void handleExportApkArtMappingJson(true)}
                    className="px-2 py-1 rounded-lg bg-sky-600 text-white text-[9px] font-black flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy JSON
                  </button>
                  <button
                    id="btn-admin-export-apk-json"
                    type="button"
                    onClick={() => void handleExportApkArtMappingJson(false)}
                    className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[9px] font-black flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Xuất JSON Cố Định
                  </button>
                </div>
              </div>

              {/* Quick Hero Dropdown Bar so user can switch target hero without leaving Kho Ảnh APK */}
              <div className="flex items-center gap-2 rounded-xl bg-ocean-900/90 border border-slate-700 px-2.5 py-1.5">
                <span className="text-[10px] font-black text-amber-300 shrink-0">Đang gán cho:</span>
                <select
                  id="select-admin-art-hero"
                  value={selectedArtHero.id}
                  onChange={(e) => {
                    const hid = e.target.value;
                    setSelectedArtHeroId(hid);
                    setUrlAvatarDraft(artOverrides[hid]?.avatarUrl ?? '');
                    setUrlSpriteDraft(artOverrides[hid]?.battleSpriteUrl ?? '');
                    setUrlCutInDraft(artOverrides[hid]?.cutInUrl ?? '');
                  }}
                  className="flex-1 min-w-0 rounded-lg bg-ocean-950 border border-amber-400/50 px-2 py-1 text-[11px] font-bold text-white"
                >
                  {allHeroes.map((h) => (
                    <option key={h.id} value={h.id}>
                      [{h.rarity}] {h.name} {artOverrides[h.id] ? '★(Admin)' : APK_HERO_AUTO_MAP[h.id] ? '✔(APK)' : ''}
                    </option>
                  ))}
                </select>

                <select
                  value={apkAssignSlot}
                  onChange={(e) =>
                    setApkAssignSlot(
                      e.target.value as 'ALL' | 'avatarUrl' | 'battleSpriteUrl' | 'cutInUrl'
                    )
                  }
                  className="rounded-lg bg-ocean-950 border border-emerald-400/50 px-2 py-1 text-[10px] font-bold text-emerald-300 shrink-0"
                >
                  <option value="ALL">1 Chạm: Gán Tất Cả</option>
                  <option value="avatarUrl">1 Chạm: Chỉ Avatar</option>
                  <option value="battleSpriteUrl">1 Chạm: Chỉ Thân 2.5D</option>
                  <option value="cutInUrl">1 Chạm: Chỉ Cut-in Nộ</option>
                </select>
              </div>

              {artRightMode === 'APK_GALLERY' ? (
                (() => {
                  const counts = {
                    avatars: APK_ASSET_GALLERY.filter((x) => x.category === 'avatars').length,
                    heroes: APK_ASSET_GALLERY.filter((x) => x.category === 'heroes').length,
                    ui: APK_ASSET_GALLERY.filter((x) => x.category === 'ui').length,
                    spine: APK_SPINE_SETS.length,
                  };
                  const q = apkSearch.toLowerCase().trim();
                  const PAGE_SIZE = 48;

                  if (apkCatFilter === 'spine') {
                    const filteredSpine = APK_SPINE_SETS.filter(
                      (s) =>
                        !q ||
                        s.id.toLowerCase().includes(q) ||
                        s.name.toLowerCase().includes(q) ||
                        s.group.toLowerCase().includes(q)
                    );
                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: 'avatars', label: `Avatars (${counts.avatars})` },
                              { id: 'heroes', label: `Heroes (${counts.heroes})` },
                              { id: 'ui', label: `UI (${counts.ui})` },
                              { id: 'spine', label: `Spine 2D (${counts.spine})` },
                            ] as const
                          ).map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setApkCatFilter(cat.id);
                                setApkPage(0);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                                apkCatFilter === cat.id
                                  ? 'bg-fuchsia-500 text-slate-950'
                                  : 'bg-ocean-950 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {cat.label}
                            </button>
                          ))}
                          <input
                            type="text"
                            value={apkSearch}
                            onChange={(e) => {
                              setApkSearch(e.target.value);
                              setApkPage(0);
                            }}
                            placeholder="Tìm Spine (blackflag, ship, hero_218)..."
                            className="flex-1 min-w-[140px] rounded-lg bg-ocean-950 border border-slate-700 px-2.5 py-1 text-[10px] text-white select-text"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {filteredSpine.map((sp) => (
                            <div
                              key={sp.id}
                              className="rounded-xl bg-ocean-900/90 border border-slate-700 p-2 flex flex-col items-center text-center gap-1"
                            >
                              <div className="w-20 h-20 rounded-lg bg-black/50 flex items-center justify-center overflow-hidden">
                                <Spine2DCanvas
                                  triplet={sp}
                                  width={76}
                                  height={76}
                                  fallback={
                                    <span className="text-[9px] text-amber-300 font-bold px-1">
                                      Spine {sp.spineVersion} (.skel)
                                    </span>
                                  }
                                />
                              </div>
                              <div className="text-[9px] font-black text-white truncate w-full">
                                {sp.name}
                              </div>
                              <div className="text-[8px] text-fuchsia-300">
                                v{sp.spineVersion} • {(sp.sizeBytes / 1024).toFixed(0)} KB
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  const filtered = APK_ASSET_GALLERY.filter(
                    (item) =>
                      item.category === apkCatFilter &&
                      (!q ||
                        item.id.toLowerCase().includes(q) ||
                        item.label.toLowerCase().includes(q) ||
                        item.tags.some((t) => t.toLowerCase().includes(q)))
                  );
                  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
                  const safePage = Math.min(apkPage, totalPages - 1);
                  const pageSlice = filtered.slice(
                    safePage * PAGE_SIZE,
                    (safePage + 1) * PAGE_SIZE
                  );

                  return (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'avatars', label: `Avatars (${counts.avatars})` },
                            { id: 'heroes', label: `Heroes (${counts.heroes})` },
                            { id: 'ui', label: `UI (${counts.ui})` },
                            { id: 'spine', label: `Spine 2D (${counts.spine})` },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            id={`btn-apk-cat-${cat.id}`}
                            type="button"
                            onClick={() => {
                              setApkCatFilter(cat.id);
                              setApkPage(0);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                              apkCatFilter === cat.id
                                ? 'bg-amber-400 text-slate-950 shadow'
                                : 'bg-ocean-950 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                        <input
                          id="input-apk-gallery-search"
                          type="text"
                          value={apkSearch}
                          onChange={(e) => {
                            setApkSearch(e.target.value);
                            setApkPage(0);
                          }}
                          placeholder="Tìm mã ảnh (VD: op_, luffy, zoro, boa, skill, home2)..."
                          className="flex-1 min-w-[140px] rounded-lg bg-ocean-950 border border-slate-700 px-2.5 py-1 text-[10px] text-white select-text"
                        />
                      </div>

                      {totalPages > 1 && (
                        <div className="flex items-center justify-between text-[10px] text-slate-300 px-1">
                          <span>
                            Hiển thị {pageSlice.length}/{filtered.length} ảnh • Bấm 1 chạm để gán ngay cho{' '}
                            <strong className="text-amber-300">{selectedArtHero.name}</strong>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safePage <= 0}
                              onClick={() => setApkPage((p) => Math.max(0, p - 1))}
                              className="px-2 py-0.5 rounded bg-ocean-800 disabled:opacity-40 font-bold"
                            >
                              ◀ Trước
                            </button>
                            <span className="font-black text-amber-300">
                              {safePage + 1}/{totalPages}
                            </span>
                            <button
                              type="button"
                              disabled={safePage >= totalPages - 1}
                              onClick={() => setApkPage((p) => Math.min(totalPages - 1, p + 1))}
                              className="px-2 py-0.5 rounded bg-ocean-800 disabled:opacity-40 font-bold"
                            >
                              Sau ▶
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-6 gap-1.5">
                        {pageSlice.map((item) => {
                          const curOv = artOverrides[selectedArtHero.id];
                          const isAssignedHere =
                            curOv?.avatarUrl === item.url ||
                            curOv?.battleSpriteUrl === item.url ||
                            curOv?.cutInUrl === item.url;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              title={`${item.id} (${item.width}x${item.height}) — Bấm để gán cho ${selectedArtHero.name}`}
                              onClick={() => void handleQuickAssignApkAsset(item)}
                              className={`group rounded-xl p-1 flex flex-col items-center border transition active:scale-95 ${
                                isAssignedHere
                                  ? 'bg-emerald-500/25 border-emerald-400 ring-1 ring-emerald-300'
                                  : 'bg-ocean-900/85 border-slate-800 hover:border-amber-400'
                              }`}
                            >
                              <div className="w-12 h-12 rounded-lg bg-black/45 flex items-center justify-center overflow-hidden">
                                <img
                                  src={item.url}
                                  alt={item.id}
                                  loading="lazy"
                                  className="max-w-full max-h-full object-contain pointer-events-none"
                                />
                              </div>
                              <span className="mt-0.5 text-[8px] font-bold text-slate-200 truncate w-full text-center">
                                {item.id}
                              </span>
                              <span className="text-[7px] text-amber-300/80 leading-none">
                                {item.width}×{item.height}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <>
                  <input
                    type="text"
                    value={artSearch}
                    onChange={(e) => setArtSearch(e.target.value)}
                    placeholder={`Tìm kiếm trong ${allHeroes.length} tướng (VD: Luffy, Zoro, Hancock, Imu)...`}
                    className="w-full rounded-xl bg-ocean-900 border border-slate-700 px-3 py-1.5 text-xs text-white select-text"
                  />
                  <div className="grid grid-cols-5 gap-1.5">
                    {allHeroes
                      .filter((h) =>
                        h.name.toLowerCase().includes(artSearch.toLowerCase().trim())
                      )
                      .map((h) => {
                        const hasCustomArt = Boolean(artOverrides[h.id]);
                        const hasApkAuto = Boolean(APK_HERO_AUTO_MAP[h.id]);
                        const isSel = h.id === selectedArtHero.id;
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSelectedArtHeroId(h.id);
                              setUrlAvatarDraft(artOverrides[h.id]?.avatarUrl ?? '');
                              setUrlSpriteDraft(artOverrides[h.id]?.battleSpriteUrl ?? '');
                              setUrlCutInDraft(artOverrides[h.id]?.cutInUrl ?? '');
                            }}
                            className={`relative rounded-xl p-1.5 flex flex-col items-center border transition ${
                              isSel
                                ? 'bg-amber-500/25 border-amber-300'
                                : 'bg-ocean-900/80 border-slate-800'
                            }`}
                          >
                            {(hasCustomArt || hasApkAuto) && (
                              <span
                                className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full ${
                                  hasCustomArt ? 'bg-emerald-400' : 'bg-sky-400'
                                }`}
                              />
                            )}
                            <PirateAvatar heroId={h.id} size={42} />
                            <span className="mt-0.5 text-[8px] font-bold text-white truncate w-full text-center">
                              {h.name}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: QUẢN LÝ GIFTCODE (2-COLUMN) ==================== */}
        {tab === 'GIFTCODES' && (
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-6 rounded-2xl wood-panel border border-amber-400/50 p-3 space-y-2.5">
              <div className="text-xs font-black text-amber-300 uppercase">
                Tạo Mã Giftcode Mới (Hiệu Lực Tức Thì)
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-300">Mã Giftcode</label>
                  <input
                    type="text"
                    value={gcCode}
                    onChange={(e) => setGcCode(e.target.value.toUpperCase())}
                    className="w-full rounded-lg bg-ocean-950 border border-amber-400/50 px-2.5 py-1.5 text-xs font-black text-amber-300 uppercase select-text"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-300">Mô Tả Gói Quà</label>
                  <input
                    type="text"
                    value={gcDesc}
                    onChange={(e) => setGcDesc(e.target.value)}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white select-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                <div>
                  <label className="text-[9px] text-sky-300">Kim Cương</label>
                  <input
                    type="number"
                    value={gcDiamonds}
                    onChange={(e) => setGcDiamonds(Number(e.target.value))}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1 py-1 text-[10px] font-bold text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[9px] text-amber-300">Beli</label>
                  <input
                    type="number"
                    value={gcBeli}
                    onChange={(e) => setGcBeli(Number(e.target.value))}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1.5 py-1 text-[10px] font-bold text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-amber-200">Thùng Bia</label>
                  <input
                    type="number"
                    value={gcBeers}
                    onChange={(e) => setGcBeers(Number(e.target.value))}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1 py-1 text-[10px] font-bold text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-red-300">Dép Luffy</label>
                  <input
                    type="number"
                    value={gcSandals}
                    onChange={(e) => setGcSandals(Number(e.target.value))}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1 py-1 text-[10px] font-bold text-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-fuchsia-300">Rương L3</label>
                  <input
                    type="number"
                    value={gcL3}
                    onChange={(e) => setGcL3(Number(e.target.value))}
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 px-1 py-1 text-[10px] font-bold text-white"
                  />
                </div>
              </div>

              <button
                id="btn-admin-create-giftcode"
                onClick={() => {
                  const clean = gcCode.trim().toUpperCase();
                  if (!clean) return;
                  soundEngine.playUpgrade();
                  onCreateCustomGiftcode({
                    code: clean,
                    description: gcDesc.trim() || 'Giftcode Admin',
                    createdByAdmin: true,
                    rewards: {
                      diamonds: gcDiamonds,
                      beli: gcBeli,
                      beerMugs: gcBeers,
                      luffySandals: gcSandals,
                      l3Chests: gcL3,
                    },
                  });
                  flash(`Đã phát hành mã Giftcode 【${clean}】 có hiệu lực ngay trong game!`);
                }}
                className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black active:scale-95 transition"
              >
                Phát Hành Giftcode Ngay
              </button>
            </div>

            <div className="col-span-6 rounded-xl ocean-panel border border-slate-700 p-3 space-y-1.5">
              <div className="text-xs font-black text-amber-300">
                Các Mã Giftcode Đang Hoạt Động
              </div>
              {[
                { c: 'LINHCHI2026', d: '5 Lính Chì 10★ + 10 LC 6★ + 5 Rương L1/L2/L3 + 30K KC' },
                { c: 'BAKHITUDO', d: '15 Rương L3 + 500 Bia + 200 Dép + 50K KC' },
                { c: 'BKTD2511', d: 'Pet U Linh Mã + Trái Ngủ (+10) + 500 Đá LH' },
                { c: 'NGULAOTINH', d: 'Mở Khóa Bộ 5 Ngũ Lão Tinh + 100M Beli' },
                { c: 'HTHTVIP', d: 'Gói VIP Tân Thế Giới' },
                { c: 'LUFFYNIKA', d: 'Quà Thức Tỉnh Nika' },
                { c: 'VUAAHITAC', d: 'Kho Báu One Piece' },
                { c: 'TANTHU2026', d: 'Quà Tân Thủ 2026' },
              ].map((item) => (
                <div
                  key={item.c}
                  className="text-[11px] text-slate-300 flex items-center justify-between py-1 border-b border-slate-800"
                >
                  <strong className="text-amber-300">{item.c}</strong>
                  <span className="truncate ml-2">{item.d}</span>
                </div>
              ))}
              {save.customGiftcodes.map((g) => (
                <div
                  key={g.code}
                  className="text-[11px] text-emerald-300 flex items-center justify-between py-1 border-b border-slate-800"
                >
                  <strong>{g.code}</strong>
                  <span className="truncate ml-2">{g.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
