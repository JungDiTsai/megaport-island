# Megaport Island 2027｜大港島

**非官方粉絲創作｜Unofficial Fan Project**

把大港開唱的精選陣容放進一座可旋轉、可縮放的港口。沿著碼頭的五個地標探索演出者、找音樂來聽，再把想看的名字留在自己的收藏。

[POC 規格](SPEC.md) · [版本紀錄](CHANGELOG.md) · [第一階段 Issue](issues/01-megaport-island-poc.md) · [第二階段 Issue](issues/02-living-island.md)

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
| 0:00–0:40 | 從全景看海浪與船隻，依序切換夕陽和夜間，觀察舞台光束與倉庫窗燈。可主動開啟港口音效。 |
| 0:40–1:25 | 把游標移到重音碼頭舞台，觀察區域外框和地標高亮。點舞台或港區按鈕聚焦，展開 The HU 的介紹。試用拍照模式取景和匯出。 |
| 1:25–2:10 | 切換到大港唱片行，按「隨機翻一張唱片」，從推薦卡打開 Spotify 或 YouTube 搜尋，再收藏喜歡的演出者。 |
| 2:10–3:00 | 開啟「收藏」，重新整理後確認收藏依然存在。回到全景，再到中央廣場查看活動資訊和文字陣容。 |

## 功能

- **P0 已完成**：Orthographic Camera、程序化海港和五個地標、桌面與觸控鏡頭、Raycaster 點擊及視覺高亮、平滑聚焦、返回全景、演出者與活動面板、LocalStorage 收藏、HTML 港區選單、WebGL 失效時的文字陣容。
- **P1 已完成**：唱片行隨機推薦、Spotify 和 YouTube 搜尋連結。
- **v0.2**：三種時段、循環海面與船隻、夜間照明、漫遊島民、飄動旗幟、起落吊鉤、港口音效和拍照模式。
- **待評估**：探索進度和彩蛋。

## 資料與設計來源

- 活動日期為 **2027 年 3 月 20–21 日**，地點為 **高雄駁二藝術特區**。專案收錄需求指定的 15 組已公布演出者，資料截至 **2026-12-04**。官方最新消息列出活動日期、地點及各波陣容公告，完整名單另以同期報導交叉核對。 [大港開唱官網](https://megaportfest.com/) · [官方最新消息](https://megaportfest.com/news/) · [500 輯陣容報導](https://500times.udn.com/wtimes/story/12672/9915535) · [VERSE 陣容報導](https://www.verse.com.tw/article/2027megaport)
- 五個港區與音樂標籤是本專案的虛擬探索分類。實際場地、官方舞台和演出時刻以主辦單位公告為準，演出者卡片將舞台與時間標為「待官方公布」。
- 空間探索和鏡頭聚焦的互動靈感來自 HEART 政策島。地圖、模型、招牌、唱片圖形和網站設計都是本專案原創，以高雄港吊車、駁二紅磚倉庫、貨櫃和獨立音樂祭為設計意象。 [HEART 政策島](https://puma.taipei/heart-island)

## 專案結構與已知限制

- `src/data.ts` 存放活動、探索區域和演出者資料。 `src/harbor.ts` 生成模型，`src/scene.ts` 負責渲染、鏡頭、互動及資源清理。Vue 元件處理介面，收藏由 `src/useFavorites.ts` 管理。
- 3D 需要 WebGL 2。降級模式保留港區選單、完整文字陣容與收藏。3D 效能取決於裝置 GPU。
- 3D 閒置渲染限制約 30 FPS，操作鏡頭時跟隨瀏覽器更新頻率。PNG 依當前畫布尺寸與像素比匯出。音效需要支援 Web Audio 的瀏覽器。
- 收藏限同一瀏覽器與來源。清除網站資料會清除收藏。若瀏覽器阻擋 LocalStorage，收藏限本次使用。
- 目前為截至指定日期的精選靜態名單。公告變更時需更新 `src/data.ts`。音樂連結會開啟第三方平台搜尋結果，可能因地區與收錄情況而異。
