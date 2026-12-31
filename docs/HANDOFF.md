# it-prima-casa 接手紀錄

## 專案定位與地區標記
- **產品名稱**：IT Prima Casa Buying Tax（義大利首購與二屋稅費）
- **Slug / Repo**：`it-prima-casa` / `peterkuo/it-prima-casa`（https://github.com/peterkuo/it-prima-casa）
- **正式網址**：https://peterkuo.github.io/it-prima-casa/
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`IT`**（Italy；`data-region="IT"`）。
- **語系政策**：依 `webapp-kit/languages.md` 規範，Beta 期產品內文 UI 提供 `it`（義大利文）＋ `en`（英文），首選語系不支援時自動回退 `en`；`tools/directory-names.json` 維持全 18 語系簡短名稱並附義大利地區標示。
- **目前版本**：`v003 · Beta`（`version.js` 為 `v003`；A 軌 `calculator-kit` v1.1.0/v1.2.0 同位取代完成）

## A 軌 `calculator-kit` 同位取代紀錄（2027-01-01，v003）
- **R0 真理前提**：`docs/LAW-SPEC.md` 通過 `check-law-spec.mjs it-prima-casa --require-r0-verified`（`R0-VERIFIED`，2 筆 Agenzia delle Entrate 官方來源、5 筆獨立手算）。
- **描述檔與獨立 Oracle**：
  - `tools/calculator-kit/descriptor.json`（`it-2026`, `taxYear: 2026`, `effectiveFrom: 2026-01-01`, `reviewDue: 2027-01-15`, `moneyDigits: 2`, `HALF_UP`）
  - `tools/oracles/index.json`（12 筆獨立 Oracle：LAW-SPEC Case 1–5、€1,000 地板精確邊界 `432.89`/`432.90`/`432.91` 與 `88.18`/`88.19`、豪宅 `A/1·A/8·A/9` Registro/IVA 案例）
  - 編譯產出單倉獨立 `calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/calculator-kit.lock.json`、`tools/calculator-kit/runtime/*`、`tools/batch-profile.json`、`tools/batch-probes.mjs`（16 個檔案 byte-for-byte 對齊）。
- **架構換代**：`calc.js` 改寫為薄轉接層，100% 委派 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)`，零重複法規公式；保留舊版匯出介面（`MULTIPLIER_PRIMA`、`MULTIPLIER_SECONDA`、`REGISTRO_MIN_EUR`、`normalizeConfig`、`computeScenario`、`compareTaxes`）並新增 `LAW_META`、`evaluateExact`、`checkReviewDue`、`createStateStorage`。
- **完整承接既有工作樹修改**：保留先前未提交的 T3 phase9 修正（`data-region="IT"`、`#language` 移入「？」頂端、`copyTextWithFallback` 含 `execCommand` 備援、`grid-template-columns: minmax(0, 1fr)`、手機 `--top-gap`）與 `IT-PRIMA-CASA-P1-001` 滑桿錨定同步，並進一步延伸套用至 `renditaRange`、修正非法輸入靜默改回 €250,000 問題、統一 `it-IT` 千分點顯示與桌機兩欄等高對齊。

### Parity Matrix（零功能閹割）
| ID | 既有功能／賣點 | 處置 | 驗證 |
|---|---|---|---|
| IT-01 | 私賣 Registro 制 Valore Catastale（Prima `×115.5` 2% / Seconda `×126` 9%）＋ €1,000 地板 ＋ €50×2 | `preserved` | 三方 1,528 組對拍 + Oracle Case 1–3 + 地板邊界 |
| IT-02 | 建商 IVA 制合約買賣價（Prima 4% / Seconda 10%）＋ €200×3 ＋ €230 bollo / €90 tassa ipotecaria 附註 | `preserved` | 三方 1,528 組對拍 + Oracle Case 4–5 |
| IT-03 | 豪宅地籍分類 A/1·A/8·A/9（收於「？」彈窗：Registro 皆 9% `×126`、IVA 皆 22%、節省歸零） | `preserved` | 三方對拍 + Oracle 豪宅案例 + R230 comparison |
| IT-04 | 雙卡並列＋內聯 SVG 橫條＋省稅膠囊＋佔房價有效 %＋`tabular-nums`＋統一 `it-IT` 千分點 | `improved` | 桌機/手機截圖評審 2.1（94/100） |
| IT-05 | 滑桿錨定同步 `syncAmountRange`（`IT-PRIMA-CASA-P1-001`） | `improved` | Chromium 實測 `priceRange` 1500k⇄1495k 與 `renditaRange` 4500⇄4490 |
| IT-06 | 非法／空值／越界輸入撤回結果（不再靜默蓋回 €250,000） | `improved` | `verify.mjs` + Chromium 實測填 `0` 撤回 `—`、停用分享/複製/滑桿並顯示錯誤提示 |
| IT-07 | `it`+`en` (A) 類硬地區限定、`data-region="IT"`、`#language` 置於「？」頂端、18 語 `directory-names.json` | `preserved` | `verify.mjs` + 雙語截圖 |
| IT-08 | `#share` 主頁分享（R053）、`Copy` 含 `execCommand` 備援（R259）、`Reset` + `Undo` Toast（R098/R105/R154） | `preserved` | `verify.mjs` + `stability-smoke` 8/8 |
| IT-09 | `it-prima-casa.state.v1` 無損遷移至 `v2`（`createRevisionSafeStorage`）＋雙向回退演練 | `improved` | `verify.mjs` 升級 → 修改 → 鏡像 v1 → 模擬回退改值 → 重升 v2 零遺失 |
| IT-10 | `LAW_META` + `reviewDue` (`2027-01-15`) 動態到期黃條（`Europe/Rome`） | `improved` | `verify.mjs` 邊界測試（`2027-01-15` false、`2027-01-16` true） |
| IT-11 | `#moreApps` 僅置於「？」底部（R110）、`offline.html` 零 CDN 單檔、SW 雙快取、歷史版本封存 | `preserved` | `verify.mjs` + `file://offline.html` 實測 |
| IT-12 | 舊版 `Math.round(n * 100) / 100` IEEE-754 `.005` 浮點捨入誤差（對拍抓出 10 例） | `corrected` | BigInt `HALF_UP` 精確計算，`legacyBugsFixed: 10`, `regressions: 0`, `unresolved: 0` |

## 雙導流與設計合規
- **作品主頁連結（`#moreApps`）**：僅放「？」彈窗底部（`#feedback` 旁），固定指向 `https://peterkuo.github.io/webApps/`，加 `target="_blank" rel="noopener noreferrer"`，不帶任何參數；主頁絕不放置。
- **分享按鈕（`#share`）**：依 R053 放主頁結果對比區高動機處（手機端 `Share / Copy / Reset` 同排對齊且全數 ≥ 44×44px）。
- **品味憲法**：零廉價 emoji 主圖示、數字等寬（`tabular-nums`）、首屏 1 秒可用、手機 `<header>` 44px、零外部 CDN、零上傳本機持久化。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\check-law-spec.mjs it-prima-casa --require-r0-verified
node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs it-prima-casa --require-law-spec --smoke
```

## 已測項目與結果（v003）
- 三方對拍（舊 `calc.js` × 新 `calculator-kit` × 獨立精確有理數 Oracle）：**1,528 組** → `oracleVerifiedCount: 1528`、`matched: 1518`、`legacyBugsFixed: 10`（全為舊版 IEEE-754 `.005` 誤差）、`regressions: 0`、`bothWrong: 0`、`unresolved: 0`。
- `node tools/prepare-preview.mjs`：`Preview v003` PASS（重建 `offline.html`）。
- `node --test tools/verify.mjs`：**23/23 PASS**（原 19 項全保留＋新增 4 項：12 筆獨立 Oracle + 浮點修正 + `LAW_META` 一致性、非法輸入撤回、`reviewDue` 邊界、`v1 <-> v2` 無損遷移與回退演練）。
- `node tools/verify-calc-app.mjs it-prima-casa --require-law-spec --smoke`：PASS（`oracleCount: 12`、`r230Checks: 7`、`stability-lint --strict`: **0 error / 0 warn**、`stability-smoke`: **8/8 gates**）。
- 無頭 Chromium 實機截圖與互動 QA（`1280×800`、`390×844`、`en`/`it`、`file://offline.html`、`P1-001` 滑桿往返、`renditaRange` 往返、填 `0` 撤回）：ALL PASS，0 console/runtime error、手機 `headerH=44px`、`tiny=[]`、評審團 2.1 自評 **94/100**（0 P0/P1）。

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／公證人意見」。
- 模型依據（2026 Agenzia delle Entrate / DPR 131/1986 & DPR 633/1972，`reviewDue: 2027-01-15`）：
  - **私賣 / 非 IVA（Registro 制，Prezzo-Valore）**：Prima Casa 以 `Rendita × 115.5` 計 2%（最低 €1,000）＋ €50 ipotecaria ＋ €50 catastale；Seconda Casa 以 `Rendita × 126` 計 9%（最低 €1,000）＋ €50 ＋ €50。
  - **建商（IVA 制，合約買賣價）**：Prima Casa 4% IVA、Seconda Casa 10% IVA（豪宅 A/1·A/8·A/9 22%），另加固定 €200 registro ＋ €200 ipotecaria ＋ €200 catastale（並附註實務常見 €230 bollo ＋ €90 tassa ipotecaria）。

## 已知限制與待辦
- 不包含公證人酬金（Notaio）、仲介費與房貸登記稅（Imposta sostitutiva）。
- 轉正（移除 `Beta`）前需補齊完整 18 語系（或核准豁免）、5 角色黑盒假人驗貨（Persona QA）與實機安裝測試。
- 共用庫 `webapp-kit/tools/calculator-kit/regional-inventory.json` 狀態待共用庫維護排程同步更新（本對話嚴禁修改 `webapp-kit`）。
- 建議提交共用庫的兩項踩坑（目前 `it-prima-casa` 尚未 enroll 進 `audit.mjs`，故詳列於此與回覆）：
  1. `validate.mjs` 應驗證 `inputs[].default` 通過 `parseFieldInput`（避免 `moneyDigits > 0` 時把 `min`/`max` 的 minor cents 單位誤填給 major 字串 `default`）。
  2. `stability-lint.mjs` `law-meta-missing` 應辨識 `calc-descriptor.js` 內的 `LAW_META`，免去薄轉接層 `calc.js` 重複寫 `Object.freeze({...})` 字面量。

## GitHub 發布紀錄
- **v001**：2026-12-26T23:52:24.684Z，Public Repo `peterkuo/it-prima-casa`，Pages `main` 根目錄。
- **v002**：2026-12-27，補齊 R105/R154 CSS 防護（`2c12738`），`90c038c` 修正離線導航測試。
- **v003**：2027-01-01，完成 A 軌 `calculator-kit` 同位取代、R0/12 筆獨立 Oracle、1,528 組三方對拍、T3 靜態修正、`IT-PRIMA-CASA-P1-001` 雙滑桿錨定同步、非法輸入撤回與 `v1 <-> v2` 無損遷移回退；推送 `origin/main` 並投遞 `directory-queue`。
