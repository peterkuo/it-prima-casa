# LAW-SPEC: Italy 2026 Prima Casa Purchase Taxes (2% Registro / 4% IVA & Prezzo-Valore) (`it-prima-casa`)

## 1. Metadata & Effective Window
- **App Slug**: `it-prima-casa`
- **Jurisdiction**: Italy (IT — Agenzia delle Entrate)
- **Statute / Scheme**: DPR 131/1986 & DPR 633/1972 — Private Seller Prima Casa: 2% Imposta di Registro (Min €1,000) on Valore Catastale (`Rendita × 115.5`) + €50 Ipotecaria + €50 Catastale; Second Home Private: 9% on `Rendita × 126` + €50 + €50; VAT-Taxable Builder Prima Casa: 4% IVA on Purchase Price + €200 Registro + €200 Ipotecaria + €200 Catastale
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Agenzia delle Entrate (agenziaentrate.gov.it) | Agevolazioni acquisto prima casa (Da privato: 2 % registro min €1.000 + €50 + €50; Da impresa con IVA: 4 % IVA + €200 × 3) | https://www.agenziaentrate.gov.it/portale/web/guest/schede/agevolazioni/acquisto-prima-casa |
| S2 | Agenzia delle Entrate | Guida all'acquisto della casa — Sistema Prezzo-Valore (Coefficiente 115,5 prima casa / 126 seconda casa) | https://www.agenziaentrate.gov.it/portale/web/guest/aree-tematiche/casa |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `sellerType` | enum | `private` \| `builder_iva` | `private` | `private`: Imposta di Registro on cadastral value; `builder_iva`: IVA on purchase price. |
| `isPrimaCasa` | boolean | `true` \| `false` | `true` | `true`: 2% registro (115.5×) or 4% IVA; `false` (second home): 9% registro (126×) or 10% IVA. |
| `renditaCatastaleEur` | number | `>= 0` | `800` | Cadastral income used for *prezzo-valore* when `sellerType == 'private'`. |
| `purchasePriceEur` | number | `> 0` | `200000` | Contractual purchase price used when `sellerType == 'builder_iva'`. |

### 3.2 Core Statutory Constants (2026 Agenzia delle Entrate, S1, S2)
1. **Private Seller (`prezzo-valore`)**:
   - Prima Casa: `valoreCatastale = rendita × 115.5`, Registro = `max(1,000, valoreCatastale × 0.02)`, Ipotecaria = `€50`, Catastale = `€50`.
   - Second Home: `valoreCatastale = rendita × 126`, Registro = `max(1,000, valoreCatastale × 0.09)`, Ipotecaria = `€50`, Catastale = `€50`.
2. **Builder With IVA**:
   - Prima Casa: `IVA = purchasePrice × 0.04` + `€200` registro + `€200` ipotecaria + `€200` catastale (`+€600` fixed).
   - Second Home (non-luxury): `IVA = purchasePrice × 0.10` + `€600` fixed.

### 3.3 Exact Calculation Algorithm
```text
if sellerType == 'private':
  valCat = renditaCatastaleEur * (isPrimaCasa ? 115.5 : 126)
  registro = max(1000, round2(valCat * (isPrimaCasa ? 0.02 : 0.09)))
  totalTaxEur = round2(registro + 50 + 50)
else:
  iva = round2(purchasePriceEur * (isPrimaCasa ? 0.04 : 0.10))
  totalTaxEur = round2(iva + 200 + 200 + 200)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Private Prima Casa, rendita €1,000 -> valCat €115,500 -> 2% registro €2,310 + €100 = €2,410.00)**: `sellerType=private, isPrimaCasa=true, renditaCatastaleEur=1000, registro=2310, totalTaxEur=2410` (S1, S2).
2. **Case 2 (Private Prima Casa minimum floor: rendita €300 -> valCat €34,650 -> 2% €693 raised to €1,000 min + €100 = €1,100.00)**: `sellerType=private, isPrimaCasa=true, renditaCatastaleEur=300, registro=1000, totalTaxEur=1100` (S1).
3. **Case 3 (Private Second Home, rendita €1,000 -> valCat €126,000 -> 9% registro €11,340 + €100 = €11,440.00)**: `sellerType=private, isPrimaCasa=false, renditaCatastaleEur=1000, registro=11340, totalTaxEur=11440` (S1, S2).
4. **Case 4 (Builder IVA Prima Casa, €250,000 price -> 4% IVA €10,000 + €600 fixed = €10,600.00)**: `sellerType=builder_iva, isPrimaCasa=true, purchasePriceEur=250000, iva=10000, totalTaxEur=10600` (S1).
5. **Case 5 (Builder IVA Second Home, €250,000 price -> 10% IVA €25,000 + €600 fixed = €25,600.00)**: `sellerType=builder_iva, isPrimaCasa=false, purchasePriceEur=250000, iva=25000, totalTaxEur=25600` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Independent R0 audit confirmed `calc.js` (`MULTIPLIER_PRIMA=115.5`, `MULTIPLIER_SECONDA=126`, `REGISTRO_MIN_EUR=1000`) and `app.js` match all 5 spot checks exactly (€2,410, €1,100, €11,440, €10,600, €25,600). | S1, S2 |
