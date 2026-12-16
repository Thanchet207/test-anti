# My City Builder

Game xây dựng thành phố 2D (HTML5, CSS3, Vanilla JS + Canvas) đóng gói sang Android `.apk` bằng **Capacitor** và **GitHub Actions** (không cần cài Android Studio).

## Cấu trúc thư mục
- `www/` — Mã nguồn web tĩnh của game (`index.html`, `style.css`, `game.js`).
- `capacitor.config.json` — Cấu hình Capacitor (`appName: "My City Builder"`, `appId: "com.mycitybuilder.game"`).
- `package.json` — Khai báo dependencies Capacitor Core, CLI và Android.
- `.github/workflows/build-apk.yml` — Workflow GitHub Actions tự động build Debug APK trên Ubuntu và đẩy lên mục **Artifacts**.

## Cách tải file `.apk` trên GitHub
1. Mở tab **Actions** trên GitHub repository.
2. Chọn workflow **Build Android APK** (lần chạy mới nhất có dấu tick xanh).
3. Kéo xuống mục **Artifacts**, tải gói **My-City-Builder-APK** về máy, giải nén để lấy file `My-City-Builder-debug.apk` và cài lên điện thoại Android.

## Chạy thử trên trình duyệt
```bash
npm start
# Mở http://localhost:8080
```
