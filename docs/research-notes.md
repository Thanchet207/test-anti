# Ghi Chú Nghiên Cứu Chuẩn Bản Gốc — Huyền Thoại Hải Tặc (Hải Tặc Đại Chiến)

Tài liệu này tổng hợp dữ liệu thực tế và phân tích trực quan từ **10 ảnh chụp màn hình tham khảo** lưu trong `docs/ui-references/` (đã loại trừ trong `.gitignore`), thu thập từ các nguồn hướng dẫn chính thức tại Việt Nam (BlueStacks Blog VN, GameVui, Nước Mía MOBA / Hơi Thở Hải Tặc).

---

## 1. Danh Mục Ảnh Chụp Tham Khảo (`docs/ui-references/`)

| Tên file ảnh | Nhóm giao diện | Nội dung phân tích trực quan |
|---|---|---|
| `ref_01_main_lobby.png` | Sảnh Chính 16:9 | Nền bãi biển sáng + tàu Thousand Sunny bên trái + rương kho báu nổi trên biển; thanh Top Bar gỗ viền vàng đồng, nút tiền tệ nền nâu sẫm kèm dấu `+` tròn và chấm đỏ thông báo; 5–6 tướng đứng trên bãi cát với `Icon Hệ + Lv.xx` trên đầu và tên chữ trắng viền đen dưới chân; thanh gỗ dưới đáy kèm bánh lái vàng lớn `Thám hiểm / Vượt ải` góc phải. |
| `ref_02_arena_modes.png` | Đấu Trường (3 chế độ) | 3 thẻ dọc viền vàng chạm khắc: `Đơn đấu — Đại chiến Hải Tặc` (Lv.14), `Liên đấu — Thánh chiến Marineford` (Lv.55), `Võ đấu — Đấu trường Corrida` (Lv.80 liên server). |
| `ref_03_hero_detail_levelup.png` | Chi Tiết Tướng — Thông Tin | Bố cục chia đôi: bên trái tướng phóng lớn kèm dải băng ruy-băng tím/vàng ghi Hệ + Hạng chữ lớn + Tên + Hàng sao; bên phải bảng giấy da `#E6D2AA` có 4 góc xoắn vàng đồng, nút cam `x10`, 4 ô chỉ số nền sẫm và các tab thẻ đánh dấu sách nhô ra ở mép phải. |
| `ref_04_hero_equipment.png` | Chi Tiết Tướng — Trang Bị | Hình chìm hoa văn **La bàn Hải Tặc (Compass Rose)** ở chính giữa bảng giấy da, 6 ô trang bị/bảo vật/trái ác quỷ xếp đối xứng quanh la bàn, 2 nút vát khối nổi bật: xanh lá `Trang bị nhanh` và vàng kim `Gỡ trang bị`. |
| `ref_05_hero_roster_factions.png` | Sảnh Tướng — Bộ Lọc 6 Hệ | Nền gỗ quán rượu trầm; cột trái gồm 6 thẻ gỗ vát chéo gắn huy hiệu tròn 6 Hệ (`Nhanh nhẹn` cánh xanh, `Bền bỉ` nắm đấm cam, `Chính xác` mắt xanh lá, `Sinh khí` tim đỏ, `Thông minh` tím, `Minh mẫn` vàng). |
| `ref_06_faction_aura_table.png` | Bảng Hiệu Ứng Đội Hình | Hộp giấy da tiêu đề ruy-băng đỏ `Hiệu ứng đội hình`, bánh xe 6 Hệ bên trái, cộng dồn theo số thuyền viên cùng hệ (`+2% → +18% Máu`, `+1.5% → +12% Công`) kèm dòng phụ mỗi hệ (`+2% Giảm sát thương` cho 4 hệ thường, `+4% Miễn khống` cho Thông minh / Minh mẫn). |
| `ref_07_events_linh_chi.png` | Sự Kiện Tuần & Đổi Lính Chì | 3 tab gỗ trên (`Sự kiện tuần`, `Sự kiện tháng`, `Ưu đãi`); danh sách cuộn giấy da bên trái (`Chiêu Mộ Đặc Biệt`, `Chiêu Mộ Đại Hải Tặc`, `Triệu Tập Hải Tặc`, `Đổi Lính Chì`); bên phải 3 bệ đá trưng bày Lính Chì kèm nút vàng `Đổi`. |
| `ref_08_battle_6v6_hud.png` | Chiến Đấu 6v6 & Khắc Hệ | Sân đấu ngang: góc trên trái nút tròn xanh `i` mở bảng **Khắc Hệ (+30% sát thương, +15% chính xác)** & danh sách icon Hiệu ứng; chính giữa trên `Vòng 1`; góc trên phải nút nâu-vàng `⚡ x2` và nút tròn `\|>` bỏ qua; hai góc dưới trái/phải là **Bánh xe 6 Hệ** của 2 đội; trên đầu mỗi tướng có `Lv + Icon Hệ` bên trái cụm thanh HP xanh lá + thanh Nộ vàng. |
| `ref_09_campaign_ship_deck.png` | Boong Tàu Vượt Ải | Màn hình boong tàu gỗ thảm cỏ Thousand Sunny, huy hiệu `Level X-Y` góc trên trái, cụm icon `Boss / Cửa hàng / Nhiệm vụ / Cài đặt` góc trên phải, nút mũ rơm `Đồng đội` góc dưới trái và rương AFK góc dưới phải. |
| `ref_10_hero_roster_8cards.png` | Lưới Thẻ Tướng 2 Hàng | Thẻ chân dung dọc: thanh tiêu đề trên cùng đổi màu theo phẩm chất (`Lv | Tên tướng`), 2 huy hiệu tròn `Hệ + Lớp` xếp dọc góc trên phải trong ảnh, chữ Hạng kim loại nghiêng lớn (`C/B/A/S/SS/SSS/UR/SP`) góc dưới trái và dãy sao góc dưới phải. |

---

## 2. Dữ Liệu Chuẩn Bản Gốc Cần Bổ Sung Vào Dự Án

### A. Tướng Mới Chưa Có Trong Dự Án (10 Tướng: 6 Tướng Meta SS+/SSS/UR/SP + 4 Tướng Hạng A/B Kinh Điển Từ Ảnh Gốc)
1. **`carrot_sulong` — Carrot (Sulong Nguyệt Sư)** | Hệ `Nhanh Nhẹn` | `Đấu Sĩ` | Phẩm `SSS` (`5★`):
   - Hóa thân Nguyệt Sư tóc trắng mắt đỏ dưới trăng tròn, lao chém điện Electro liên hoàn hàng sau, tăng Tốc độ & Bạo kích và gây Tê Liệt/Choáng.
2. **`ace_cerberus` — Portgas D. Ace (Cerberus Hỏa Đế)** | Hệ `Chính Xác` | `Xạ Thủ` | Phẩm `UR` (`5★`, Rương L3):
   - Tướng meta quốc dân kết hợp Pet Cá Sấu Chuối: triệu hồi Hỏa Khuyển Cerberus 3 đầu phun lửa hủy diệt toàn đội, gắn ấn **Hỏa Đế** nổ sát thương chuẩn theo % HP và tự kích hoạt Bất Tử 1 lượt khi máu nguy kịch.
3. **`boa_lilith` — Boa Lilith (Seraphim & Nữ Đế Hợp Kích)** | Hệ `Sinh Khí` | `Chỉ Huy` | Phẩm `SSS` (`5★`):
   - Kết hợp tia Mero Mero Hóa Đá diện rộng và bom bọt năng lượng Egghead, giảm Nộ và khóa cứng hàng trước + hàng sau.
4. **`black_maria` — Black Maria (Huyễn Hỏa Tobi Roppo)** | Hệ `Thông Minh` | `Chỉ Huy` | Phẩm `SSS` (`5★`):
   - Giăng tơ nhện cổ đại + đàn Koto mê hoặc hàng sau, gây Thiêu Đốt + Giảm Công + Hút Nộ.
5. **`sugar_hobby` — Sugar (Trái Hobi Hobi)** | Hệ `Chính Xác` | `Hỗ Trợ` | Phẩm `SSS` (`5★`):
   - Biến kẻ địch có ATK cao nhất thành Đồ Chơi (Hóa Đá/Câm Lặng) và xóa sạch Buff đồng thời hồi máu + tăng Tốc cho toàn đội ta.
6. **`whitebeard_prime` — Edward Newgate (Râu Trắng Thời Hoàng Kim)** | Hệ `Thông Minh` | `Đấu Sĩ` | Phẩm `SP` (`5★`, Rương L3):
   - Râu Trắng thời trẻ tóc vàng tung đại đao *Murakumogiri* bọc Haki Bá Vương đỏ đen chấn nứt không gian, gây sát thương xuyên giáp + Giáp Siêu toàn đội + Bất Khuất.
7. **4 Tướng Hạng Thấp Kinh Điển Xuất Hiện Trực Tiếp Trong Ảnh Gốc (`ref_10_hero_roster_8cards.png`)**:
   - `margaret_kuja` — **Margaret (Chiến Binh Kuja)** | Hệ `Sinh Khí` | `Xạ Thủ` | Phẩm `A` (`4★`)
   - `rebecca_gladiator` — **Rebecca (Đấu Sĩ Corrida)** | Hệ `Bền Bỉ` | `Đấu Sĩ` | Phẩm `B` (`3★`)
   - `mr3_galdino` — **Mr. 3 (Galdino Sáp Nến)** | Hệ `Bền Bỉ` | `Chỉ Huy` | Phẩm `B` (`3★`)
   - `chaka_alabasta` — **Chaka (Hộ Vệ Chó Rừng)** | Hệ `Chính Xác` | `Đấu Sĩ` | Phẩm `B` (`3★`)

### B. Bảo Vật Đặc Trưng Mới (`src/data/artifacts.ts` & `src/data/treasuresAndPuppets.ts`)
Bổ sung thêm 4 Bảo Vật trấn phái nâng tổng kho lên **10 Bảo Vật chuẩn**:
1. **`tay_carrot_sulong` — Tay Thỏ Carrot Sulong** (Đỏ/Cam): `+20% ATK`, `+16 SPD`, `+18% CRIT` — Trấn phái cho tướng Nhanh Nhẹn / Kiếm Sĩ.
2. **`nhan_hai_tac` — Nhẫn Hải Tặc Tân Thế Giới** (Đỏ): `+18% ATK`, `+18% HP`, `+25 Nộ khởi đầu` — Trấn phái kích Nộ lượt 1 cho Chỉ Huy / Hỗ Trợ.
3. **`non_bigmom_napoleon` — Nón Napoleon Tiệc Big Mom** (Cam Tuyệt Thế): `+26% HP`, `+20% DEF`, `+15% Giảm sát thương & Phản chấn` — Bảo vật sự kiện Tiệc Kẹo Big Mom.
4. **`hac_dao_enma` — Hắc Đao Enma Diêm Vương** (Cam Tuyệt Thế): `+28% ATK`, `+22% CRIT`, `+20% Xuyên Giáp Haki` — Bảo vật tối thượng cho Kiếm Sĩ / Đấu Sĩ sát thương chủ lực.

### C. Thú Cưng (Pet) & Chiến Hạm Mới
- **2 Thú Cưng Meta Mới (`src/data/pets.ts`, nâng lên 5 Pet)**:
  1. **`ca_sau_chuoi` — Cá Sấu Chuối (Bananawani)** [UR]: Khai trận bọc **Khiên Cát + Bất Tử (`UNDYING`) 1 lượt** cho đồng đội có ATK cao nhất (combo bất tử huyền thoại với Ace Cerberus / Akainu), kèm cắn phá giáp hàng trước.
  2. **`blue_dragon` — Thanh Long (Hỏa Vân Long)** [SP]: Khai trận ban **+20% Công & +20 Nộ** cho toàn đội ta, đồng thời giáng lôi hỏa gây **Thiêu Đốt** toàn bộ kẻ địch.
- **2 Chiến Hạm Mới (`src/data/ships.ts`, nâng lên 7 Chiến Hạm)**:
  1. **`polar_tang` — Tàu Ngầm Polar Tang (Băng Trái Tim)**: Mở không gian *ROOM* hồi máu mạnh + xóa hiệu ứng xấu + tăng Bạo kích toàn đội.
  2. **`ark_maxim` — Phương Chu Ark Maxim (Lôi Thần Enel)**: Tích tụ mây sét *Raigo* giáng sát thương chuẩn diện rộng + tỷ lệ Choáng kẻ địch.

### D. Sự Kiện Tuần/Tháng, Chế Độ Mê Cung & Giftcode Chính Thức
- **Sự kiện mới trong `LobbyEventsModal`**:
  1. **Xúc Xắc One Piece**: Lượt tung miễn phí mỗi ngày + dùng Kim Cương tung xúc xắc 1–6 bước đi qua 12 ô đảo kho báu, tích số vòng nhận Rương L3, Bảo Vật & Lính Chì 6★.
  2. **Thám Hiểm OP (Bánh Lái Thuyền Trưởng)**: Khám phá hải trình Đại Hải Trình nhận Mảnh Bảo Vật Cam, Đá Luyện Hồn & Thùng Bia.
  3. **Tiệc Kẹo Big Mom**: Thu thập kẹo & đổi trực tiếp **Nón Napoleon**, **Tay Thỏ Carrot Sulong**, **Hắc Đao Enma** và **Lính Chì 9★**.
- **Mê Cung Hải Tặc (Bản Đồ Phụ Bản)**: Thêm đảo **Mê Cung Hải Tặc** trên bản đồ Đảo Đại Dương 16:9 cho phép càn quét vượt tầng mê cung nhận trực tiếp **Xu Mê Cung (`mazeCoins`)** để tiêu dùng trong Shop Mê Cung!
- **Giftcode Chính Thức Mới**: `HUYENTHOAIHAITAC`, `HAITACDAICHIEN`, `HTDC999`, `LIKEPAGE999K`, `TANHTDC888`.

---

## 3. Nghiên Cứu Hình Ảnh Các Bản Mod, Private Server & Remake (`docs/ui-references/mod_*`, `remake_*`)

| Tên file ảnh | Phiên bản Mod / Remake | Điểm nổi bật về Giao Diện & Nội Dung |
|---|---|---|
| `mod_01_private_saturn.png` | Private Server Quốc Tế (Saturn & Rocks D. Xebec) | Thẻ tướng custom `SSS Thánh Saturn` (Hệ Thông Minh - Chỉ Huy), `Đại Kiếm Hào Mihawk` và artwork trùm ẩn **Rocks D. Xebec**. |
| `mod_02_ba_khi_tu_do.png` | Bản Mod **Hải Tặc Tự Do / Bá Khí Tự Do** | Popup *"Quà Chào Mừng Thuyền Trưởng — Sẵn Sàng Ra Khơi"* (100M Beli, 20.000 KC, 50M EXP, 50.000 Đá Tiến Bậc, Bia Vàng); khung thẻ phẩm chất cầu vồng **`S???`** & **`SS+`** cho Emet, Vegapunk, Luffy & Bonney, Atlas, Rodo, Roger & Newgate, Saturn, Râu Đen V2, Caesar Clown. |
| `mod_03_htht_2_0_tuong_hiem.png` | **Hải Tặc Tự Do / HTHT 2.0** (Sảnh Boong Tàu Đảo Quỷ) | Đổi nền Sảnh Chính sang **Boong tàu đêm trước Đảo Quỷ Onigashima** tím-đỏ rực lửa, dưới chân 4 tướng (`Dr. Vegapunk`, `Kozuki Oden`, `Emet`, `Caesar Clown`) có vòng sóng chấn động Haki trắng + tia sét Bá Vương đỏ đen. |
| `mod_04_tan_hai_tac_remake.png` | Bản Remake **Tân Hải Tặc Đại Chiến** | Làm mới màn hình Chi Tiết Tướng với nền cảng biển HD thoáng rộng, bệ đứng `SSS` phát sáng dưới chân Ace, thẻ chọn Skin lớn trực quan (`Mặc định` vs `Ace Street Fight` `+10% Công / Xuyên Thủ`) và dải 4 tab hình thoi bên phải (`Thông tin`, `Trang bị`, `Khai mở`, `HaKi`). |
| `mod_05_htht_lau_full_kc.png` | **HTHT Server Lậu** (Hòm Thư Vô Hạn) | Giao diện `Hòm thư` gửi gói quà cập nhật bản lậu: `1000M` Kim Cương, `1M` Thùng Bia, `X999` Cuộn Tướng 5★ và `X99` Tướng Jewelry Bonney. |
| `mod_06_nika_god_tool_gm.png` | **HTHT Lậu Nika God + Tool GM VIP 300** | Tích hợp Tool GM / VIP 300 trực tiếp trên thanh tài nguyên (`544.9M` Kim Cương) kèm khung phẩm chất `SSR / SSR+`. |
| `mod_07_modradar_apk.png` | **Mod APK v1.0.5** (Full Kim Cương) | Giữ nguyên UI bãi biển Thousand Sunny kinh điển của bản gốc kèm mở khóa tài nguyên vượt ải nhanh. |
| `remake_08_pirate_legends_3d.png` | **Pirate Legends: Huyền Thoại Hải Tặc** (Remake) | Giao diện **Kinh mạch Haki** (`Quan Sát Sơ Cấp`) trên bóng nhân vật toàn thân tông đỏ-vàng kim hiện đại kèm bảng 10 chỉ số chiến đấu chi tiết. |
