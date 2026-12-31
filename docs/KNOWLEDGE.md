# it-prima-casa 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `it-prima-casa` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓在義大利買房（首購 Prima Casa 或二屋 Seconda Casa）的使用者，在手機上 1 秒對比兩種情境的實際購屋稅費與省稅空間（私賣 Registro 的 Valore Catastale 計算 vs. 建商 IVA 計算）。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定 (`IT`)**：僅針對義大利（IT）住宅購屋稅制設計，公開清單標記 `data-region="IT"`。
- **語系規則**：Beta 期產品內文 UI 提供 `it`（目標國母語）＋ `en`（英文），其餘語言依規範回退 `en`；公開清單 `tools/directory-names.json` 維持全 18 語系簡短名稱並註明義大利地區。
- **雙導流與零上傳隱私**：`#moreApps` 固定置於「？」彈窗底部（絕不放主頁）、`#share` 依 R053 置於主頁結果高動機處；所有試算僅在瀏覽器本機執行與儲存，零外部 CDN，並附 2025–2026 法規常數與免責聲明。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「Italian property purchase taxes using Valore Catastale (Rendita x 115.5/126): Prima Casa (2% registro or 4% IVA) vs Seconda Casa (9% registro or 10% IVA)」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜Prezzo-Valore 與建商 IVA 計稅基礎不同｜向私人物業購買（Registro 制）的課稅基準為地籍評價 **Valore Catastale**（`Rendita Catastale × 115.5` 首購 / `× 126` 二屋），且 Imposta di Registro 設有 **€1,000 最低地板**，另加固定 €50 Ipotecaria + €50 Catastale；向建商購買（IVA 制）則直接以**實際買賣合約價（Prezzo di acquisto）**計算 4% / 10% IVA，再加 €200×3 固定稅（實務公證另常見 €230 印花稅 bollo ＋ €90 抵押費）。
- `2026-12-27`｜豪宅地籍分類（A/1、A/8、A/9）例外｜豪宅分類不適用 Prima Casa 優惠：Registro 兩欄皆以 9%（×126）計算，建商 IVA 則皆為 22%。此低頻切換收進「？」設定區以維持主頁 80/20 極簡。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜純內聯 SVG 橫條對比圖＋雙欄結構｜無任何外部圖表庫依賴，離線單檔與 `file://` 皆零故障；數字全採 `tabular-nums` 對齊。
- `2027-01-01`｜A 軌 `calculator-kit` 同位取代（v003）｜`calc.js` 改寫為薄轉接層，100% 委派編譯單檔 `calc-kit.js`＋`calc-descriptor.js`（BigInt 歐分 `HALF_UP` 精確計算，`LAW_META.reviewDue: 2027-01-15`）；保留既有 `it-prima-casa.state.v1` 無損遷移至 `v2` 並維持鏡像投影供安全回退。

### 踩坑解法
- `2027-01-01`｜`calculator-kit` descriptor 單位不對稱｜`moneyDigits > 0` 時，`inputs[].min` / `max` 為 minor cents 字串（如 `"5000"` = €50.00），但 `inputs[].default` 為 major 十進位字串（如 `"850.00"`），若誤填 minor 會導致 `batch-probes.mjs` 全數越界失敗。
- `2027-01-01`｜`calc.js` 舊版 IEEE-754 浮點 `.005` 捨入 bug｜三方 1,528 組對拍抓出 10 例（如 `4114.11 × 115.5 = 475,179.705`、`1284.25 × 126 × 9% = 14,563.395`），舊版 `Math.round(n*100)/100` 誤捨去 1 分，新版 BigInt `HALF_UP` 全數修正。
- `2027-01-01`｜`stability-lint` 靜態掃描 `LAW_META`｜薄轉接層直接寫 `const LAW_META = CALC_DESCRIPTOR.LAW_META;` 會觸發 `law-meta-missing` 警告，須在 `calc.js` 保留 `Object.freeze({...})` 字面量並以 `verify.mjs` 斷言與 `CALC_DESCRIPTOR.LAW_META` 一致防止漂移。
- `2027-01-01`｜`it-IT` 4 位數千分點｜CLDR 預設 `it-IT` 對 4 位數不顯示千分點（`€2063,50`），加上 `useGrouping: 'always'` 可統一顯示 `€2.063,50`、`€9.739`。

### 🚫 故意不做／已否決方案
- 不納入公證人（Notaio）浮動酬金、仲介費（Agenzia）或貸款登記稅（Imposta sostitutiva 0.25%/2%）：各省市與公證事務所差異大，聚焦法定買賣過戶稅本體並於免責聲明提示與公證人確認。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
