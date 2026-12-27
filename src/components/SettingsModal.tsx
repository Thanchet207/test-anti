import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  KeyRound,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { validateAndNormalizeSave } from '../engine/saveStore';
import {
  clearFirebaseConfig,
  isEmailAdmin,
  loadSaveFromFirestoreSafely,
  saveFirebaseConfigJson,
  signInWithGoogleFirebase,
  signOutFirebase,
  syncSaveToFirestoreSafely,
  type CloudSyncStatus,
} from '../services/storage';
import type { GameSaveState } from '../types/game';

interface SettingsModalProps {
  save: GameSaveState;
  cloudStatus: CloudSyncStatus;
  onToggleSound: () => void;
  onRenameCaptain: (name: string) => void;
  onImportSave: (newSave: GameSaveState) => void;
  onResetSave: () => void;
  onUnlockAdmin: () => void;
  onOpenAdminPanel: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  cloudStatus,
  onToggleSound,
  onRenameCaptain,
  onImportSave,
  onResetSave,
  onUnlockAdmin,
  onOpenAdminPanel,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(save.captainName);
  const [jsonText, setJsonText] = useState('');
  const [fbConfigInput, setFbConfigInput] = useState('');
  const [showFbInput, setShowFbInput] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [versionTapCount, setVersionTapCount] = useState(0);
  const [showSecretCodeBox, setShowSecretCodeBox] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState('');

  const hasAdminRight = save.adminUnlocked || isEmailAdmin(cloudStatus.userEmail);
  const serializedSave = JSON.stringify(save, null, 2);

  const handleVersionTap = () => {
    soundEngine.playClick();
    const next = versionTapCount + 1;
    setVersionTapCount(next);
    if (next >= 5) {
      setShowSecretCodeBox(true);
    }
  };

  const handleVerifyAdminCode = () => {
    soundEngine.playClick();
    if (adminCodeInput.trim().toUpperCase() === 'ADMIN_HTHT') {
      soundEngine.playUpgrade();
      onUnlockAdmin();
      setFeedback({ type: 'ok', msg: 'Đã mở khóa quyền Quản Trị Viên Tối Cao (ADMIN_HTHT)!' });
      setAdminCodeInput('');
    } else {
      setFeedback({ type: 'err', msg: 'Mã quản trị không chính xác.' });
    }
  };

  const handleCopySave = async () => {
    soundEngine.playClick();
    setJsonText(serializedSave);
    try {
      await navigator.clipboard.writeText(serializedSave);
      setCopied(true);
      setFeedback({ type: 'ok', msg: 'Đã sao chép mã Save JSON vào khay nhớ tạm!' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        type: 'ok',
        msg: 'Đã xuất mã Save JSON vào ô bên dưới, bạn có thể sao chép thủ công.',
      });
    }
  };

  const handleDownloadJson = () => {
    soundEngine.playClick();
    const blob = new Blob([serializedSave], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HuyenThoaiHaiTac_Save_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', msg: 'Đã tải xuống file Save JSON!' });
  };

  const handleImportText = () => {
    soundEngine.playClick();
    if (!jsonText.trim()) {
      setFeedback({ type: 'err', msg: 'Vui lòng dán mã Save JSON vào ô trống trước khi nhập.' });
      return;
    }
    try {
      const parsed = JSON.parse(jsonText);
      const valid = validateAndNormalizeSave(parsed);
      onImportSave(valid);
      setFeedback({ type: 'ok', msg: 'Nhập dữ liệu Save JSON thành công!' });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Mã JSON không đúng định dạng.',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        setJsonText(text);
        const valid = validateAndNormalizeSave(JSON.parse(text));
        onImportSave(valid);
        setFeedback({ type: 'ok', msg: 'Đã khôi phục tiến trình từ file JSON!' });
      } catch {
        setFeedback({ type: 'err', msg: 'File JSON không hợp lệ.' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-ocean-950 flex flex-col pt-safe pb-safe px-safe">
      <div className="px-3 py-2 bg-ocean-900 border-b border-amber-500/25 flex items-center justify-between shrink-0">
        <h2 className="text-xs font-black text-amber-300 uppercase">
          Cài Đặt Hệ Thống • Lưu Trữ Lai & Quản Trị
        </h2>
        <button
          id="btn-close-settings"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-ocean-800 text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 pirate-scroll p-3">
        <div className="grid grid-cols-12 gap-3">
          {/* Left Column */}
          <div className="col-span-6 space-y-2.5">
            {hasAdminRight && (
              <button
                id="btn-open-admin-panel"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenAdminPanel();
                }}
                className="w-full p-2.5 rounded-2xl bg-gradient-to-r from-red-700 via-amber-500 to-red-700 text-slate-950 font-black text-xs flex items-center justify-between shadow-lg active:scale-95 transition"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>MỞ BẢNG ĐIỀU KHIỂN ADMIN TOÀN QUYỀN</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-black/25 text-white text-[10px]">
                  VIP GM
                </span>
              </button>
            )}

            {/* Hybrid Firebase + LocalStorage/IndexedDB Sync Card */}
            <div className="rounded-xl wood-panel border border-amber-500/40 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-sky-300" />
                  <span className="text-xs font-black text-amber-300 uppercase">
                    Lưu Trữ Lai (Firebase + Local)
                  </span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    cloudStatus.mode === 'FIREBASE_SYNCED' && cloudStatus.userUid
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                      : 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                  }`}
                >
                  {cloudStatus.userUid ? 'Cloud Synced' : 'Local + IndexedDB'}
                </span>
              </div>

              <p className="text-[11px] text-slate-300">
                {cloudStatus.userEmail
                  ? `Đã đăng nhập Google: ${cloudStatus.userEmail}`
                  : 'Tự động lưu an toàn vào LocalStorage + IndexedDB. Có thể nhập firebaseConfig để đồng bộ Cloud.'}
              </p>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setShowFbInput((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-ocean-800 border border-sky-400/40 text-sky-200 text-[10px] font-bold"
                >
                  {cloudStatus.configured ? 'Đổi firebaseConfig' : 'Nhập firebaseConfig'}
                </button>

                {!cloudStatus.userUid ? (
                  <button
                    onClick={async () => {
                      const res = await signInWithGoogleFirebase();
                      setFeedback({ type: res.ok ? 'ok' : 'err', msg: res.message });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-1"
                  >
                    <LogIn className="w-3 h-3" /> Đăng Nhập Google
                  </button>
                ) : (
                  <>
                    <button
                      onClick={async () => {
                        const ok = await syncSaveToFirestoreSafely(save);
                        setFeedback({
                          type: ok ? 'ok' : 'err',
                          msg: ok
                            ? 'Đã đồng bộ dữ liệu lên Firestore!'
                            : 'Firestore từ chối quyền: Đã giữ an toàn ở LocalStorage.',
                        });
                      }}
                      className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black"
                    >
                      Đồng Bộ Cloud
                    </button>
                    <button
                      onClick={async () => {
                        const remote = await loadSaveFromFirestoreSafely();
                        if (remote) {
                          onImportSave(validateAndNormalizeSave(remote));
                          setFeedback({ type: 'ok', msg: 'Đã tải dữ liệu từ Firestore!' });
                        } else {
                          setFeedback({
                            type: 'err',
                            msg: 'Chưa có bản lưu trên Firestore hoặc không đủ quyền đọc.',
                          });
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-sky-500 text-slate-950 text-[10px] font-black"
                    >
                      Tải Cloud
                    </button>
                    <button
                      onClick={() => void signOutFirebase()}
                      className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center gap-1"
                    >
                      <LogOut className="w-3 h-3" /> Thoát
                    </button>
                  </>
                )}
              </div>

              {showFbInput && (
                <div className="space-y-1.5 pt-1">
                  <textarea
                    rows={3}
                    value={fbConfigInput}
                    onChange={(e) => setFbConfigInput(e.target.value)}
                    placeholder='{ "apiKey": "...", "authDomain": "...", "projectId": "..." }'
                    className="w-full rounded-lg bg-ocean-950 border border-slate-700 p-2 text-[10px] font-mono text-sky-100 select-text"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const res = saveFirebaseConfigJson(fbConfigInput);
                        setFeedback({ type: res.ok ? 'ok' : 'err', msg: res.message });
                        if (res.ok) setShowFbInput(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black"
                    >
                      Lưu Config
                    </button>
                    {cloudStatus.configured && (
                      <button
                        onClick={() => {
                          clearFirebaseConfig();
                          setFeedback({
                            type: 'ok',
                            msg: 'Đã ngắt Firebase, dùng LocalStorage + IndexedDB.',
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                      >
                        Xóa Config
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Captain Name & Sound */}
            <div className="rounded-xl ocean-panel border border-slate-700/70 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Danh hiệu Thuyền Trưởng"
                  className="flex-1 rounded-lg bg-ocean-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white select-text"
                />
                <button
                  onClick={() => {
                    if (nameInput.trim()) {
                      soundEngine.playUpgrade();
                      onRenameCaptain(nameInput.trim());
                      setFeedback({ type: 'ok', msg: 'Đã cập nhật tên Thuyền Trưởng!' });
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black"
                >
                  Đổi Tên
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                <span className="text-xs font-bold text-white">Âm Thanh (Web Audio)</span>
                <button
                  id="btn-settings-sound"
                  onClick={onToggleSound}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition ${
                    save.soundEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {save.soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Đang Bật</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Đã Tắt</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Export/Import JSON + Reset + Secret 5-Tap Admin */}
          <div className="col-span-6 space-y-2.5">
            <div className="rounded-xl ocean-panel border border-amber-500/30 p-2.5 space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase">
                Xuất / Nhập Mã Save JSON
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="btn-export-save"
                  onClick={handleCopySave}
                  className="py-1.5 px-2 rounded-lg bg-ocean-800 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Xuất Mã JSON</span>
                </button>
                <button
                  onClick={handleDownloadJson}
                  className="py-1.5 px-2 rounded-lg bg-ocean-800 border border-sky-400/40 text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải File .JSON</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder='Dán mã Save JSON vào đây để khôi phục, hoặc bấm "Xuất Mã JSON"...'
                className="w-full rounded-lg bg-ocean-950/90 border border-slate-700 p-2 text-[10px] font-mono text-amber-100 select-text focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="btn-import-save"
                  onClick={handleImportText}
                  className="py-1.5 px-2 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Nhập Mã JSON</span>
                </button>

                <label className="py-1.5 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn File JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {feedback && (
                <div
                  className={`p-2 rounded-lg text-[11px] font-semibold ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-950/90 border border-emerald-500/50 text-emerald-200'
                      : 'bg-red-950/90 border border-red-500/50 text-red-200'
                  }`}
                >
                  {feedback.msg}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-red-950/35 border border-red-500/30 p-2.5">
              <span className="text-xs font-bold text-red-300">Đặt Lại Dữ Liệu Tân Thủ</span>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="px-2.5 py-1 rounded-lg bg-red-900/80 border border-red-500/50 text-red-200 text-[11px] font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Chơi Lại</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-black"
                  >
                    Xác Nhận
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[11px] font-bold"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>

            {/* SECRET 5-TAP VERSION LOGO FOR ADMIN UNLOCK */}
            <div className="flex flex-col items-center space-y-2">
              <button
                id="btn-version-logo"
                onClick={handleVersionTap}
                className="px-3 py-1.5 rounded-full bg-ocean-900/80 border border-slate-800 text-[10px] text-slate-400 font-bold active:scale-95 transition"
              >
                Huyền Thoại Hải Tặc • v4.0.0 Chuẩn Bản Gốc 16:9 & Phôi Chibi 3D{' '}
                {versionTapCount > 0 && versionTapCount < 5 ? `(${versionTapCount}/5)` : ''}
              </button>

              {showSecretCodeBox && !hasAdminRight && (
                <div className="w-full rounded-xl bg-red-950/50 border border-amber-400/60 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5" /> Cổng Xác Thực Admin Bí Mật
                  </div>
                  <div className="flex gap-2">
                    <input
                      id="input-admin-code"
                      type="text"
                      value={adminCodeInput}
                      onChange={(e) => setAdminCodeInput(e.target.value)}
                      placeholder="Nhập mã quản trị (ADMIN_HTHT)..."
                      className="flex-1 rounded-lg bg-ocean-950 border border-amber-400/50 px-2.5 py-1 text-xs font-black text-white select-text"
                    />
                    <button
                      id="btn-verify-admin-code"
                      onClick={handleVerifyAdminCode}
                      className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black"
                    >
                      Kích Hoạt
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
