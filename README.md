# Megaport Island 2027｜大港島

**非官方粉絲創作｜Unofficial Fan Project**

把大港開唱的精選陣容放進一座可旋轉、可縮放的港口。沿著碼頭的五個地標探索演出者、找音樂來聽，再把想看的名字留在自己的收藏。

[POC 規格](SPEC.md) · [版本紀錄](CHANGELOG.md) · [第一階段 Issue](issues/01-megaport-island-poc.md) · [第二階段 Issue](issues/02-living-island.md)

## v0.4 Spatial Audio & Soundscape

開啟地圖上方的「音效」→「啟用聲音」，再點選不同港區或拖曳平移。四個港區各有獨立聲源，旋轉視角會改變聆聽方向。滾輪縮放和雙指縮放中的鏡頭目標偏移不會帶動聆聽位置。

- 混音器提供總音量、環境音量、空間音量和靜音。設定保存在同一來源的 LocalStorage，每次載入仍由使用者啟用聲音。
- 晚間會降低海浪和風聲、提高區域聲源的比重。三個舞台相隔愈遠，聽到的高頻愈少。港外的船會偶爾響起原創汽笛。
- 進入唱片行時，島上聲音平滑降低到原本的 20%，離開時恢復。原有音量和靜音設定持續生效。Spotify 官方 iframe 使用自身的播放和音量控制。

### 空間音訊架構與調校

`src/harborAudio.ts` 使用 Three.js 共用的 AudioContext。啟用聲音後建立一個 AudioListener，聆聽位置在港區焦點上方 0.82 世界單位，水平方向參考相機。場景卸載時停止音源並斷開本站音訊節點，保留共用 Context，程序化 Buffer 可在場景重建後重用。 [Three.js AudioListener](https://threejs.org/docs/pages/AudioListener.html) · [MDN Web Audio 空間化](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics)

環境音與空間音各有增益，匯入唱片行降音量、總音量與靜音、頁面可見度及壓縮器，再輸出至 listener。HRTF 和 inverse distance 由 Three.js 的 PositionalAudio 處理。舞台低通濾波只調整頻譜，距離衰減由 panner 一次處理。 [Three.js PositionalAudio](https://threejs.org/docs/pages/PositionalAudio.html)

| 聲源 | 程序化內容 | 參考距離 | Rolloff | 個別增益 |
| --- | --- | --- | --- | --- |
| 全域 | 海浪和海風 | — | — | 0.35／0.23 |
| 重音碼頭 | 較重的原創低頻鼓點與貝斯 | 3.0 | 1.65 | 0.53 |
| 貨櫃音場 | 切分節奏與短合成器音 | 2.7 | 1.65 | 0.48 |
| 海風倉庫 | 緩慢起伏的合成和弦 | 3.2 | 1.45 | 0.43 |
| 大港唱片行 | 黑膠底噪與細小爆點 | 2.2 | 1.9 | 0.44 |
| 港外船隻 | 跟隨既有船隻的短汽笛，啟用約 12 秒後首次響起，後續約每 36 秒 | 3.6 | 1.1 | 0.21 |

- `src/harborAudio.ts` 的參考距離依島嶼模型比例設計，單位是世界單位。增加參考距離會擴大近場，提高 rolloff 則會讓遠處更快淡出。
- 三個舞台共用約 6.6 kHz 到 640 Hz 的距離濾波範圍。日間、夕陽、夜間的環境／空間音量倍率分別為 1.00／1.00、0.79／0.94、0.56／1.10，可依實機聆聽再微調。
- 所有島上聲音由 `src/soundBuffers.ts` 生成，無外部音檔。中央廣場可聽到環境音與鄰近港區的衰減聲源。
- Chromium 的程式驗證涵蓋聲源註冊、近遠訊號差、鏡頭轉向與縮放、混音及清理。耳機聆聽與主觀方向感尚未驗證。偵錯視覺化、方向音錐和 UI 互動音效留待後續。

### 三分鐘 Demo  空間音訊

| 時間 | 操作 |
| --- | --- |
| 0:00–0:40 | 保持全景，開啟「音效」並啟用聲音。單獨調整環境音量，比較風浪的存在感。 |
| 0:40–1:25 | 依序選重音碼頭、貨櫃音場及海風倉庫，並旋轉視角、縮放及平移，比較各區域的音色、方向與距離變化。 |
| 1:25–2:00 | 切換夕陽和夜間，觀察風浪與舞台的比例。全景停留片刻，或平移到港外船隻附近等待短汽笛。 |
| 2:00–3:00 | 進入唱片行，試用官方播放器，再回島聽島嶼聲景恢復。試用靜音並重新整理，確認音量保存、聲音待啟用。 |

## v0.3 The Record Store

點擊島上的大港唱片行，鏡頭會先聚焦，再進入黑膠唱片箱。可以翻閱 15 張以演出者 ID 決定圖樣的原創虛擬封套，用類型、國家或搜尋縮小範圍，也可以讓「隨機翻一張」優先找到尚未收藏的演出者。

- 左右按鈕或唱片箱上的方向鍵可翻片。選取唱片即可查看介紹、推薦作品和收藏狀態。
- 「放上唱盤」會放置虛擬唱片。有推薦作品時，使用可見的 Spotify 官方播放器手動播放。播放器不可用時，可透過 Spotify 或 YouTube 連結搜尋。
- 「我的唱片」與島上的收藏共用同一份 LocalStorage。按「回到島上」或 Esc 會回到已聚焦的唱片行，並卸載播放器。
- 播放器跨頁延續、聆聽歷史、Staff Picks 與 Blind Digging 留待後續。

## v0.2 The Living Island

用地圖右上角切換日間、夕陽與夜間。船隻會隨海面漂動，島民沿碼頭與橋梁漫遊。夜間可看到舞台光束、路燈和倉庫窗光。

- **音效**按鈕可開啟或靜音瀏覽器即時合成的港口風浪聲。每次進站預設靜音。
- **拍照**會隱藏港區標籤和網站面板，可繼續拖曳取景並下載目前 3D 畫面的 PNG。按 Esc 或「離開拍照模式」返回。
- 系統開啟「減少動態效果」時，環境動畫暫停，時段與鏡頭聚焦立即切換。仍可手動操作視角。

## 安裝與執行

需要 Node.js 20.19+ 或 22.12+（支援版本見 `package.json`）。

```sh
npm install
npm run dev
```

開啟 Vite 顯示的本機網址。正式建置輸出至 `dist/`。

```sh
npm run typecheck
npm run build
npm run preview
```

若 Windows PowerShell 攔截 `npm.ps1`，可用 `npm.cmd` 執行相同指令。專案使用 Vite、Vue 3 Composition API、TypeScript、Three.js、OrbitControls、Vanilla CSS 和 LocalStorage。執行時所需資源隨專案提供。

## GitHub Pages

推送到 `main` 後，GitHub Actions 會使用 Node.js 24 安裝鎖定的依賴、執行型別檢查和建置，再發佈 `dist/`。也可以從儲存庫的 Actions 頁面選擇 **Deploy to GitHub Pages**，手動對 `main` 執行。 [大港島網站](https://jungditsai.github.io/megaport-island/) · [部署流程](.github/workflows/deploy-pages.yml)

## 三分鐘 Demo

| 時間 | 操作 |
| --- | --- |
| 0:00–0:30 | 從 3D 全景點擊大港唱片行，看鏡頭靠近唱片行再進入室內。 |
| 0:30–1:15 | 左右翻片，用國家或音樂類型篩選。按「隨機翻一張」看封套滑到可見區域。 |
| 1:15–2:10 | 搜尋 SiM，選「放上唱盤」。在 Spotify 官方播放器按播放，或用下方連結開啟音樂平台。 |
| 2:10–3:00 | 收藏 SiM，在「我的唱片」找到它。回島查看同一份收藏，重新整理確認紀錄仍在。 |

## 功能

- **P0 已完成**：Orthographic Camera、程序化海港和五個地標、桌面與觸控鏡頭、Raycaster 點擊及視覺高亮、平滑聚焦、返回全景、演出者與活動面板、LocalStorage 收藏、HTML 港區選單、WebGL 失效時的文字陣容。
- **P1 已完成**：唱片行隨機推薦、Spotify 和 YouTube 搜尋連結。
- **v0.2**：三種時段、循環海面與船隻、夜間照明、漫遊島民、飄動旗幟、起落吊鉤、港口音效和拍照模式。
- **v0.3**：可搜尋和篩選的唱片箱、3D 翻片動效、虛擬唱盤、9 組 Spotify 推薦、隨機翻片和共用收藏。
- **v0.4**：跟隨探索焦點的空間音訊、四個港區聲源、風浪、船笛、日夜聲景、混音器和唱片行降音量。
- **待評估**：探索進度和彩蛋。

## 資料與設計來源

- 活動日期為 **2027 年 3 月 20–21 日**，地點為 **高雄駁二藝術特區**。專案收錄需求指定的 15 組已公布演出者，資料截至 **2026-12-04**。官方最新消息列出活動日期、地點及各波陣容公告，完整名單另以同期報導交叉核對。 [大港開唱官網](https://megaportfest.com/) · [官方最新消息](https://megaportfest.com/news/) · [500 輯陣容報導](https://500times.udn.com/wtimes/story/12672/9915535) · [VERSE 陣容報導](https://www.verse.com.tw/article/2027megaport)
- 五個港區與音樂標籤是本專案的虛擬探索分類。實際場地、官方舞台和演出時刻以主辦單位公告為準，演出者卡片將舞台與時間標為「待官方公布」。
- 空間探索和鏡頭聚焦的互動靈感來自 HEART 政策島。地圖、模型、招牌、唱片圖形和網站設計都是本專案原創，以高雄港吊車、駁二紅磚倉庫、貨櫃和獨立音樂祭為設計意象。 [HEART 政策島](https://puma.taipei/heart-island)

### 推薦作品與播放限制

`src/music.ts` 透過演出者 ID 對應 9 筆由 Spotify 官方曲目、發行或 Embed 頁核對的推薦。選曲屬於唱片行策展。虛擬封套代表演出者，正式發行資訊由 Spotify 播放器呈現。

- [The HU／Wolf Totem](https://open.spotify.com/album/7llI8I1yBGYutWAbVob3ls) · [SiM／The Rumbling](https://open.spotify.com/embed/track/6k0X05danQOXSBTVek5DU1) · [THE ORAL CIGARETTES／狂乱 Hey Kids!!](https://open.spotify.com/track/4lbtDvq5QBaCbVdG8knuBM)
- [Hump Back／拝啓、少年よ](https://open.spotify.com/embed?theme=white&uri=spotify%3Atrack%3A0aaZG5azeJei81A2WptwC8) · [Tempalay／そなちね](https://open.spotify.com/embed/track/4fw3oysz2mfzIPDvE0UPXt) · [公館青少年／要不要跟我出去走一走](https://open.spotify.com/embed/track/4nNaEmvwoI8IOP0XtnzZJn)
- [洪榮宏／一支小雨傘](https://open.spotify.com/track/65hvfT9Ui34AQIEgYGi6zQ) · [icyball 冰球樂團／能不能和我留在台北（陪我幾天）](https://open.spotify.com/embed/album/1dJKc7tL64EpUoqEj2f0JB) · [魚條／忘形](https://open.spotify.com/album/6j8O4eJhY04dWNRrLSiTBx)

試聽範圍由 Spotify 帳號、地區和瀏覽器條件決定。已驗證官方 Embed 載入、曲目與播放控制項可見，測試環境未能確認實際播放進度。唱盤動畫只表示唱片已放置。其他唱片提供搜尋連結，離線仍可翻片和收藏。 [Spotify Embed 文件](https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed)

## 專案結構與已知限制

- `src/data.ts` 存放活動、探索區域和演出者資料。 `src/harbor.ts` 生成模型，`src/scene.ts` 負責渲染、鏡頭、互動及資源清理。Vue 元件處理介面，收藏由 `src/useFavorites.ts` 管理。
- 3D 需要 WebGL 2。降級模式保留港區選單、完整文字陣容與收藏。3D 效能取決於裝置 GPU。
- 3D 閒置渲染限制約 30 FPS，操作鏡頭時跟隨瀏覽器更新頻率。PNG 依當前畫布尺寸與像素比匯出。音效需要支援 Web Audio 的瀏覽器。
- 收藏限同一瀏覽器與來源。清除網站資料會清除收藏。若瀏覽器阻擋 LocalStorage，收藏限本次使用。
- 目前為截至指定日期的精選靜態名單。公告變更時需更新 `src/data.ts`。音樂連結會開啟第三方平台搜尋結果，可能因地區與收錄情況而異。
