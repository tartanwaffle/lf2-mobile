# LF2 Mobile — 小朋友齊打交 2 手機版（跨平台 Capacitor）

基於開源專案 **[Project-F/F.LF](https://github.com/Project-F/F.LF)**（GPLv3）與 **[Project-F/LF2_19](https://github.com/Project-F/LF2_19)** 改編而成的手機橫向闖關格鬥遊戲，支援 **Android / iOS（Capacitor）** 與 **手機網頁 / PWA**。

## 主要改動與特色

1. **完整闖關模式（Stage Mode）**（[`www/LF/stagemode.js`](www/LF/stagemode.js)）
   - 5 大經典關卡：**1-1 獅子森林**、**2-1 赤柱監獄**、**3-1 皇后島**、**4-1 萬里長城**、**5-1 禁忌之塔**
   - 分波出怪與鎖定戰場區域、清光敵人後閃爍 **`GO ▶▶`** 推進指示、Boss 專屬血條
   - 天降經典武器（木棒、武器、大石、木箱、冰劍）＋擊殺敵人／過波掉落 **🥛 牛奶（+200 HP）** 與 **🍺 啤酒（+250 MP）**
   - 支援簡單／普通／困難難度、AI 隊友開關、過關評等（S/A/B/C）與免費復活續關
2. **手機專屬觸控與一鍵絕招**（[`www/LF/touchcontroller.js`](www/LF/touchcontroller.js)）
   - 左側 **8 向虛擬類比搖桿**（支援滑動轉向與斜角走位）
   - 右側 **A（攻）/ J（跳）/ D（防）** 大按鈕＋**一鍵經典出招快捷鍵**：`氣功 (D→A)`、`上技 (D↑A)`、`下技 (D↓A)`、`特技 (D→J)`、`衝刺 (RUN)`
   - 同時支援實體鍵盤（方向鍵 / WASD + J/K/L），方便電腦與平板測試
3. **行動端體驗最佳化**
   - 升級為 **Web Audio API**（[`www/LF/soundpack.js`](www/LF/soundpack.js)），解決 iOS/Android 自動播放靜音問題
   - 移除外部過期圖片 CDN 依賴，全部 85 張圖檔與音效（總計約 8.8MB）完全本機離線載入
   - 支援橫屏鎖定、全螢幕顯示與 Safe Area（瀏海屏／動態島）適配
   - 保留 **自由對戰 VS Mode** 入口

## 開發與打包指令

### 1. 本機網頁測試
```bash
npx http-server www -p 8080 -c-1
# 瀏覽器打開 http://localhost:8080
```

### 2. 編譯 Android APK
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
# 產出位於 android/app/build/outputs/apk/debug/app-debug.apk
```
或使用 Android Studio 開啟：
```bash
npm run android:open
```

### 3. 打包 iOS（需在 macOS + Xcode）
```bash
npm run ios:sync
npm run ios:open
# 在 Xcode 選擇實機或模擬器執行 Build & Run
```

## 版權說明
- 本專案引擎基於 **Project F / F.LF**（GNU GPL v3.0，見 `LICENSE-FLF`）。
- 《小朋友齊打交 2》（Little Fighter 2）原著與角色設計版權歸原作者 Marti Wong 及 Starsky Wong 所有。本專案僅供個人學習與開源研究改作，如需商業上架請替換原創美術與音效素材。
