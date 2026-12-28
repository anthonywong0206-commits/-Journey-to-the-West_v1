# 火眼金睛・西遊取經路
西遊記主題的原創水彩 Q 版第一人稱判斷冒險。適用中華文化日、學校嘉年華、桌面街機控制台。

## 立即試玩
解壓縮後，直接以現代 Chrome / Edge / Firefox / Safari 開啟 `index.html`。保留同層的 CSS、JS 與 assets 資料夾。也可以使用隨附的獨立 HTML 離線版。
不需 Node.js、API 金鑰、資料庫、帳戶或外部 CDN。遊戲設定使用 localStorage（本機檔案模式下的支援視瀏覽器而定）。

## 玩法
- 自動沿取經路前進，NPC 會從遠處走近。觀察外表、影子、對話及提示。妖怪有八種，各有不同身體破綻：白骨手、火焰、牛角、蜘蛛腳、狐狸耳尾、黃鼠狼耳尾、金角、魚鱗及魚鰭。所有妖怪起初都以正常人形、正常影子出現，至隨機時機才突然露出身體破綻及加速。部分妖怪會先露出影子破綻，部分同步變化，部分影子保持正常。所有妖怪都有真正的加速位移；加速不會縮短設定的倒數時間，最短 3 秒設定仍為變身後保留至少 1.65 秒反應時間。
- A / 金箍棒：識破妖怪並降妖。
- S / 火眼金睛：消耗一次技能，揭示人物真正身份；同一關只能使用一次。
- D / 安全放行：普通人物安全通過。逾時自動放行。
- M / 右上角 ♫：開啟或關閉背景音樂。音樂在遊戲開始後循環播放，暫停或離開遊戲時停止。
- Space：主畫面開始、結束後重玩、暫停時繼續。
- Esc：設定關閉、遊戲暫停或繼續。
- 每次判斷錯誤扣 1 點生命；完成指定關數並保有生命，即成功取得西經。生命扣至 0，挑戰失敗。
- 可使用電腦鍵盤、滑鼠、平板及手機觸控；USB HID 鍵盤模式按鈕可映射 A、S、D、Space。
- 若使用手掣模式的 USB 控制板，需另外映射成鍵盤指令；實際硬件並未測試。

## 遊戲設定（內建）
| 選項 | 範圍 |
| --- | --- |
| 關卡數量 | 3–30（預設 5） |
| 難度 | 簡單 / 普通 / 困難 |
| 火眼金睛 | 0–30（預設 2）次 |
| 初始生命 | 1–8（預設 3） |
| 每關判斷時間 | 3–20 秒（預設 8） |
| NPC 接近速度 | 慢速、標準、快速 |
| 背景音樂 | 開啟／關閉（預設開啟） |
| 顯示提示語句 | 開啟／關閉（預設開啟）；火眼金睛的技能結果及 NPC 對話仍會顯示 |
簡單：較早露出身體及影子破綻、加速較溫和；普通：混合身體、影子先變或兩者同步等變化；困難：較遲露出身體特徵，加速更明顯。所有妖怪的變化時機皆有隨機性。
遊戲中的設定如有改動，會返回主畫面並於下一局生效。工作人員可透過設定面板恢復預設。

## GitHub Pages 部署
1. 建立 GitHub repository，例如 `xiyou-game`。
2. 解壓縮 ZIP，把 **ZIP 內的檔案及資料夾**放在 repository 根目錄；確保根目錄直接包含 `index.html`，不要再包一層目錄。
3. Commit 至 `main`。於 repository 的 Settings → Pages，在 Source 選擇 Deploy from a branch，再選擇 main、/(root)，Save。
4. 等待 Pages 完成部署，使用 GitHub 提供的網址。
所有資源採相對路徑，支援 GitHub Pages repository 子路徑。已包含 `.nojekyll` 避免 Jekyll 處理靜態內容。
官方說明：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Vercel 部署
1. 將上述 GitHub repository 匯入 Vercel。
2. Framework Preset 選 Other，Root Directory 為 repository root，Build Command 留空，Output Directory 為 `.`。本專案已有 `vercel.json`。
3. Deploy。Vercel 提供網頁網址。
無須環境變數、安裝依賴或建立後端。
官方說明：https://vercel.com/docs/builds/configure-a-build

## 檔案結構
- `index.html`：遊戲頁面及原生 HTML 介面。
- `style.css`：1920×1080 / 16:9 類型桌面、手機直向及橫向響應式版面。
- `core.js`：獨立遊戲規則、隨機關卡、技能與生命計算。
- `game.js`：遊戲狀態、計時、動作與畫面更新。
- `assets/`：專為本遊戲生成的高畫質 WebP 水彩背景、美術角色圖集及前景金箍棒。
- `assets/westward-road.mp3`：原創國風冒險背景音樂，約 48 秒，已處理循環接點及音量；離線 HTML 已直接內嵌。
- `vercel.json` / `.nojekyll`：靜態網站部署配置。

## 開發及驗證
可選擇本機 HTTP server，例如在此資料夾執行 `python3 -m http.server 8000`，開啟 http://localhost:8000。
測試：`node tests/game-core.test.cjs`（無須 npm install）。
已於 Chrome 預覽檢查遊戲主頁、設定、實際回合、火眼金睛、暫停與通關；以 390×844 及 740×390 CSS viewport 測試直向及橫向手機。真實 iOS / Android 裝置、實體街機按鈕及實際 GitHub / Vercel 帳戶部署仍需要現場確認。
本遊戲以 2D 水彩素材的景深縮放與視差表現前進，並非完整 3D 引擎。

本次角色變化版：在開始前解碼並保留所有角色及場景素材，避免臨時預覽斷線後角色消失。人物由較大尺寸出現，再逐步走近；無須在每次遇敵時重新載入角色。
