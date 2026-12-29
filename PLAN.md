# PLAN — Điều Phối Đa Công Đoạn: Huyền Thoại Hải Tặc (Thanchet207/test-anti)

## Giai đoạn 1 — Logic lõi & Kiến trúc (`src/engine/`, `src/services/storage.ts`, `src/types/game.ts`)
> **Model phụ trách:** Model suy luận mạnh (Opus hoặc Gemini Pro High)

- [x] **1.1. Mở rộng hợp đồng kiểu dữ liệu chiến đấu (`src/types/game.ts`):** Bổ sung các trường tùy chọn (backward-compatible) trên `ComputedHeroStats` và `BattleUnit` cho cơ chế Sách Thiên Phú 2 Trang & Ấn Ký Luyện Hồn (`ultDmgBonusPct`, `executeLowHpBonusPct`, `killRageGain`, `extraIgnoreDefPct`, `openingShieldMaxHpPct`, `healPowerBonusPct`).
- [x] **1.2. Nâng cấp Modular Skill Builder (`src/engine/skillBuilder.ts`):** Thêm `resolveEffectiveSoulRefineLevel`, `computeScaledSkillPreview` (tính chính xác `%` sát thương, số mục tiêu cộng thêm, xuyên giáp, xuyên Bất Tử theo cấp Luyện Hồn `0–5` & Lõi Ấn Ký `V1–V4`) và `validateModularSkillConfig`.
- [x] **1.3. Chuẩn hóa công thức Nâng Sao / Lính Chì / Luyện Hồn / Ấn Ký (`src/engine/stats.ts`):** Hoàn thiện bảng nguyên liệu Phôi Lính Chì theo từng bậc sao (`1★ → 10★ → E1–E5`) trong `getStarUpCost`, bổ sung `getVoidImprintNodeCost` & `getVoidImprintCoreCost`, và tích hợp đầy đủ chỉ số 3 nhánh Sách Thiên Phú (`Cuồng Bạo`, `Thủ Ngự`, `Viện Trợ`) vào `computeHeroStats`.
- [x] **1.4. Hoàn thiện động cơ chiến đấu 6v6 (`src/engine/battleEngine.ts`):** Kích hoạt đủ 9 tuyệt kỹ Trang 2 Sách Thiên Phú trong trận (khiên khai trận `18% Max HP`, kết liễu `<50% HP +22% ST`, hạ gục hồi `+25 Nộ`, xuyên giáp `+18%`, cường hóa hồi máu/tạo khiên `+20%`), cộng `+15%` chính xác khi khắc hệ, đồng bộ Lõi Ấn Ký `V1–V4` và chuẩn hóa thống kê `totalAllyDamageDealt` khi nổ DoT.
- [x] **1.5. Gia cố lưu trữ lai Firebase + LocalStorage/IndexedDB (`src/services/storage.ts`, `src/engine/saveStore.ts`):** Sửa parser `saveFirebaseConfigJson` an toàn với chuỗi URL `https://`, bổ sung đồng bộ Cloud kho tướng & Giftcode Admin (`syncGlobalAdminPoolSafely` / `fetchGlobalAdminPoolSafely`) có fallback chống lỗi `Permission Denied`, và thêm hàm `recalculateHeroRefund` tính chuẩn hoàn trả 100% tài nguyên Tái Sinh.

---

## Giai đoạn 2 — Giao diện 16:9, Tạo hình Chibi 3D & Nội dung (`src/components/`, `src/data/`)
> **Model phụ trách:** Model code nhanh/tầm trung (Sonnet hoặc Gemini Pro)

- [x] **2.1. Kết nối preview Kỹ Năng Luyện Hồn & Ấn Ký V1–V4 lên UI (`src/components/HeroesTab.tsx`):** Sử dụng `computeScaledSkillPreview`, `getVoidImprintNodeCost`, `getVoidImprintCoreCost` để hiển thị trực tiếp hệ số `%` sát thương sau Luyện Hồn/Ấn Ký trên 4 ô kỹ năng tròn và tab Ấn Ký.
- [x] **2.2. Đồng bộ Đàn Huyết Tế / Hoàn Trả & Bảng Admin (`src/components/LobbyModals.tsx`, `src/components/AdminModal.tsx`, `src/App.tsx`):** Áp dụng `recalculateHeroRefund` cho tab Hoàn Trả 100% (trả cả Phôi Lính Chì 10★ đã khảm Lõi V1–V4), tích hợp `validateModularSkillConfig` và nút đồng bộ kho Tướng/Giftcode Admin Cloud-Local.
- [x] **2.3. Rà soát Tạo hình Phôi Chibi 3D, Phôi Lính Chì & 103 Tướng 1★–SP (`src/components/ChibiMannequinHero.tsx`, `src/data/heroes.ts`, `src/data/lowTierHeroes.ts`):** Hoàn thiện nhận diện ngoại hình chibi 3D (Sogeking, Lính Hải Quân, sừng Ulti/Dorry), chuyển ảnh `chibi-mannequin-ref.png` sang ES import (`src/assets/`) hết lỗi 403, khóa `max-h-[calc(100dvh-16px)]` trên toàn bộ modal và kiểm thử 844x390 đạt 0 lỗi Console / 0 lỗi TypeScript.

---

## Giai đoạn 3 — Kiểm thử, Build & Push APK (`.github/workflows/build-apk.yml`, Android & GitHub Releases)
> **Model phụ trách:** Model nhẹ (Gemini Flash hoặc mức Low)

- [x] **3.1. Kiểm tra biên dịch & đồng bộ Android:** Chạy `npx tsc --noEmit`, `npm run build` (đảm bảo `0` lỗi) và `npx cap sync android`.
- [x] **3.2. Kiểm tra bảo mật & Workflow APK:** Rà soát `.gitignore`, `.github/workflows/build-apk.yml` (`sensorLandscape`, Java/Android SDK, `softprops/action-gh-release@v2`) và quét đảm bảo không lộ token trong repo.
- [ ] **3.3. Push GitHub & Xuất bản APK Release:** Dùng `GH_TOKEN` tạm thời trong phiên shell đẩy lên nhánh `main` của `Thanchet207/test-anti`, theo dõi GitHub Actions build thành công (`success`), xóa biến `GH_TOKEN` và báo mã commit + link tải `.apk` trực tiếp.

---

## BLOCKER
- Hiện tại: Không có.

## HANDOFF
- File đã tạo/sửa (GĐ2): `src/components/HeroesTab.tsx`, `src/components/LobbyModals.tsx`, `src/components/AdminModal.tsx`, `src/components/FormationModal.tsx`, `src/components/ChibiMannequinHero.tsx`, `src/App.tsx`, `src/assets/chibi-mannequin-ref.png`.
- Hàm/tính năng UI vừa nối: `computeScaledSkillPreview` & `getVoidImprintNodeCost`/`getVoidImprintCoreCost` (`HeroesTab.tsx` + `App.tsx`); `recalculateHeroRefund` kèm hoàn Lính Chì 10★ (`LobbyModals.tsx` + `App.tsx`); `validateModularSkillConfig` & `syncGlobalAdminPoolSafely`/`fetchGlobalAdminPoolSafely` (`AdminModal.tsx` + `App.tsx`).
- Sửa lỗi QA 844x390: Khắc phục lỗi HTTP 403 ảnh phôi Chibi bằng ES import `src/assets/chibi-mannequin-ref.png`, khóa chiều cao modal `max-h-[calc(100dvh-16px)]`, thêm `LINHCHI2026` vào bảng Admin Giftcode; xác minh `0` lỗi TS và `0` lỗi Console.
- Lưu ý GĐ3: Không sửa ngược code GĐ1/GĐ2; chỉ chạy `npx tsc --noEmit`, `npm run build`, `npx cap sync android`, kiểm tra `.github/workflows/build-apk.yml` & `.gitignore`, rồi push `main` lên `Thanchet207/test-anti` (dùng `GH_TOKEN` tạm thời, `unset GH_TOKEN` sau khi xong) và xác nhận Release APK xanh.
