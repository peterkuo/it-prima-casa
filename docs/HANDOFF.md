# it-prima-casa 接手紀錄

## 專案定位與地區標記
- **產品名稱**：IT Prima Casa Buying Tax（義大利首購與二屋稅費）
- **Slug / 預期 Repo**：`it-prima-casa` / `peterkuo/it-prima-casa`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`IT`**（Italy；公開清單 `webApps` 投遞時標記 `data-region="IT"`）。
- **語系政策**：依 `webapp-kit/languages.md` 規範，Beta 期產品內文 UI 提供 `it`（義大利文）＋ `en`（英文），首選語系不支援時自動回退 `en`；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附義大利地區標示。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字顯示 `v001 · Beta by TaiOne`）。

## 雙導流與設計合規
- **作品主頁連結（`#moreApps`）**：僅放「？」彈窗底部（`#feedback` 旁），固定指向 `https://peterkuo.github.io/webApps/`，加 `target="_blank" rel="noopener noreferrer"`，不帶任何參數；主頁絕不放置。`offline.html` 保留並於 `tools/verify.mjs` 與 `tools/history.mjs` 列入精確白名單（與 `https://peterkuo.github.io/webApps/feedback/` 並列）。
- **分享按鈕（`#share`）**：依 R053 放主頁結果對比區高動機處（搭配 `Copy` 與 `Reset` + `Undo` Toast）。
- **品味憲法**：零廉價 emoji 主圖示（全採用線條 SVG）、數字等寬（`tabular-nums`）不抖動、首屏 1 秒可用、手機按鈕 ≥ 44×44px、零外部 CDN、零上傳本機 `localStorage` 持久化。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs it-prima-casa --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs it-prima-casa
```

## GitHub 建倉、Pages 與公開清單狀態（待 GH 發布員接手）
- **本機狀態**：已完成獨立 Git 初始化（`main` 分支）、完整驗收與乾淨本機提交，**尚未建立 GitHub 遠端倉、尚未推送**。
- **待辦交接**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（預期遠端 `peterkuo/it-prima-casa` Public、`main` 根目錄啟用 GitHub Pages，正式網址 `https://peterkuo.github.io/it-prima-casa/`，公開清單投遞標記 `data-region="IT"` 與 `Beta` 標籤）。
- **Local 測試清單**：已透過 `catalog.mjs --add it-prima-casa "IT Prima Casa Buying Tax"` 登記至 `webapp-kit/catalog.local`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`v001`，產出零 CDN 單檔 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` Valore Catastale 115.5/126、Registro 2%/9% 與 €1,000 地板、IVA 4%/10%、豪宅 A/1·A/8·A/9 9%/22%、`(A)` 類 `it`+`en` 語系回退、18 語系 `directory-names.json`、離線白名單 `#moreApps` + `#feedback`、SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs it-prima-casa --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs it-prima-casa`（併發槽位保護）：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、`en`/`it`、`file://offline.html`、Registro/IVA 切換、豪宅設定、`Reset`+`Undo`）：ALL PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／公證人意見」。
- 模型依據（2025–2026 Agenzia delle Entrate / D.Lgs. 23/2011 / DPR 131/1986）：
  - **私賣 / 非 IVA（Registro 制，Prezzo-Valore）**：Prima Casa 以 `Rendita × 115.5` 計 2%（最低 €1,000）＋ €50 ipotecaria ＋ €50 catastale；Seconda Casa 以 `Rendita × 126` 計 9%（最低 €1,000）＋ €50 ＋ €50。
  - **建商（IVA 制，合約買賣價）**：Prima Casa 4% IVA、Seconda Casa 10% IVA（豪宅 A/1·A/8·A/9 22%），另加固定 €200 registro ＋ €200 ipotecaria ＋ €200 catastale（並附註實務常見 €230 bollo ＋ €90 tassa ipotecaria）。

## 已知限制與下一步
- 不包含公證人酬金（Notaio）、仲介費與房貸登記稅（Imposta sostitutiva）。
- 轉正（移除 `Beta`）前需補齊完整 18 語系（或核准豁免）、5 角色黑盒假人驗貨（Persona QA）與實機安裝測試。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T23:52:24.684Z
- **GitHub 儲存庫**：https://github.com/peterkuo/it-prima-casa（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/it-prima-casa/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs it-prima-casa --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
