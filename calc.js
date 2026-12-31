'use strict';

// Italian Property Purchase Tax Adapter — delegates 100% of statutory arithmetic
// to the compiled single-repo calculator-kit runtime and descriptor (DPR 131/1986 & DPR 633/1972).

function resolveKitRuntime() {
  if (typeof module !== 'undefined' && module.exports) {
    return {
      kit: require('./calc-kit.js'),
      descriptor: require('./calc-descriptor.js')
    };
  }
  const g = typeof globalThis !== 'undefined' ? globalThis : self;
  return {
    kit: g.CalculatorKit,
    descriptor: g.CalculatorDescriptor
  };
}

const { kit: KIT, descriptor: CALC_DESCRIPTOR } = resolveKitRuntime();
const ENGINE = KIT.createCalculatorEngine(CALC_DESCRIPTOR);
const LAW_META = Object.freeze({
  region: 'IT',
  taxYear: 2026,
  effectiveFrom: '2026-01-01',
  reviewDue: '2027-01-15',
  authority: 'Agenzia delle Entrate · DPR 131/1986 & DPR 633/1972',
  officialUrl: 'https://www.agenziaentrate.gov.it/portale/web/guest/schede/agevolazioni/acquisto-prima-casa',
  timeZone: 'Europe/Rome'
});

// Preserved legacy constant exports (derived from descriptor params)
const PARAMS_2026 = CALC_DESCRIPTOR.params.it2026;
const MULTIPLIER_PRIMA = Number(PARAMS_2026.multPrimaNum) / Number(PARAMS_2026.multDen);
const MULTIPLIER_SECONDA = Number(PARAMS_2026.multSecondaNum) / Number(PARAMS_2026.multDen);
const REGISTRO_MIN_EUR = Number(PARAMS_2026.registroMinMinor) / 100;

const RENDITA_MIN = 50;
const RENDITA_MAX = 50000;
const PRICE_MIN = 10000;
const PRICE_MAX = 10000000;

const DEFAULT_CONFIG = Object.freeze({
  regime: 'registro',
  rendita: 850,
  price: 250000,
  luxury: false
});

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(input = {}) {
  const regime = input && input.regime === 'iva' ? 'iva' : 'registro';
  const rendita = Math.round(clampNumber(input?.rendita, RENDITA_MIN, RENDITA_MAX, DEFAULT_CONFIG.rendita) * 100) / 100;
  const price = Math.round(clampNumber(input?.price, PRICE_MIN, PRICE_MAX, DEFAULT_CONFIG.price) * 100) / 100;
  const luxury = Boolean(input?.luxury);
  return { regime, rendita, price, luxury };
}

function normalizeRawDecimalString(val) {
  if (val === undefined || val === null) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  return String(val).trim();
}

function minorToMajorNumber(minor) {
  return Number(minor) / 100;
}

function buildScenarioFromOutputs(out, regime, isPrima) {
  if (isPrima) {
    return {
      isPrima: true,
      benefitApplied: Boolean(out.primaBenefitApplied),
      regime,
      ...(regime === 'registro' ? { multiplier: Number(out.primaMultNum) / 10 } : {}),
      rate: Number(out.primaRateBps) / 10000,
      taxableBase: minorToMajorNumber(out.primaTaxableBase),
      taxableBaseMinor: String(out.primaTaxableBase),
      rawRegistro: minorToMajorNumber(out.primaRawRegistro),
      mainTax: minorToMajorNumber(out.primaMainTax),
      mainTaxMinor: String(out.primaMainTax),
      registroFixed: minorToMajorNumber(out.primaRegistroFixed),
      ipotecaria: minorToMajorNumber(out.primaIpotecaria),
      catastale: minorToMajorNumber(out.primaCatastale),
      fixedDuties: minorToMajorNumber(out.primaFixedDuties),
      fixedDutiesMinor: String(out.primaFixedDuties),
      total: minorToMajorNumber(out.primaTotal),
      totalMinor: String(out.primaTotal),
      effectivePct: Number(out.primaEffectiveBps) / 100,
      minFloorApplied: Boolean(out.primaMinFloorApplied)
    };
  }
  const fixedMinor = out.primaFixedDuties;
  const regFixed = regime === 'iva' ? 200 : 0;
  const ipo = regime === 'iva' ? 200 : 50;
  const cat = regime === 'iva' ? 200 : 50;
  return {
    isPrima: false,
    benefitApplied: false,
    regime,
    ...(regime === 'registro' ? { multiplier: MULTIPLIER_SECONDA } : {}),
    rate: Number(out.secondaRateBps) / 10000,
    taxableBase: minorToMajorNumber(out.secondaTaxableBase),
    taxableBaseMinor: String(out.secondaTaxableBase),
    rawRegistro: minorToMajorNumber(out.secondaRawRegistro),
    mainTax: minorToMajorNumber(out.secondaMainTax),
    mainTaxMinor: String(out.secondaMainTax),
    registroFixed: regFixed,
    ipotecaria: ipo,
    catastale: cat,
    fixedDuties: minorToMajorNumber(fixedMinor),
    fixedDutiesMinor: String(fixedMinor),
    total: minorToMajorNumber(out.secondaTotal),
    totalMinor: String(out.secondaTotal),
    effectivePct: Number(out.secondaEffectiveBps) / 100,
    minFloorApplied: Boolean(out.secondaMinFloorApplied)
  };
}

// Strict evaluation API for the UI: never silently clamps or rewrites invalid/empty inputs.
function evaluateExact(rawInput = {}, options = {}) {
  const regime = rawInput?.regime === 'iva' ? 'iva' : 'registro';
  const luxury = Boolean(rawInput?.luxury);
  const renditaStr = normalizeRawDecimalString(rawInput?.rendita);
  const priceStr = normalizeRawDecimalString(rawInput?.price);

  const res = ENGINE.evaluate(
    { regime, rendita: renditaStr, price: priceStr, luxury },
    options
  );

  if (!res.actionsAllowed) {
    return {
      ok: false,
      actionsAllowed: false,
      status: res.status,
      errorField: res.errorField,
      reason: res.reason,
      reviewNotice: res.reviewNotice,
      ruleSetId: res.ruleSetId,
      evaluationDate: res.evaluationDate,
      fieldErrors: {
        rendita: res.errorField === 'rendita' ? (res.reason || res.status) : null,
        price: res.errorField === 'price' ? (res.reason || res.status) : null
      },
      config: { regime, rendita: renditaStr, price: priceStr, luxury },
      prima: null,
      seconda: null,
      savings: null,
      savingsMinor: null
    };
  }

  const out = res.snapshot.outputs;
  return {
    ok: true,
    actionsAllowed: true,
    status: 'ok',
    errorField: null,
    reason: null,
    reviewNotice: res.reviewNotice,
    ruleSetId: res.ruleSetId,
    evaluationDate: res.evaluationDate,
    fieldErrors: { rendita: null, price: null },
    config: {
      regime,
      rendita: minorToMajorNumber(KIT.parseFieldInput(CALC_DESCRIPTOR.inputs[1], renditaStr, CALC_DESCRIPTOR.format).value),
      price: minorToMajorNumber(KIT.parseFieldInput(CALC_DESCRIPTOR.inputs[2], priceStr, CALC_DESCRIPTOR.format).value),
      luxury
    },
    prima: buildScenarioFromOutputs(out, regime, true),
    seconda: buildScenarioFromOutputs(out, regime, false),
    savings: minorToMajorNumber(out.savings),
    savingsMinor: String(out.savings),
    snapshot: res.snapshot
  };
}

// Preserved legacy API exports (compatible with existing tools/verify.mjs callers)
function computeScenario(cfg, isPrima) {
  const norm = normalizeConfig(cfg);
  const res = evaluateExact(norm);
  return isPrima ? res.prima : res.seconda;
}

function compareTaxes(input = {}) {
  const config = normalizeConfig(input);
  const res = evaluateExact(config);
  return {
    config,
    prima: res.prima,
    seconda: res.seconda,
    savings: res.savings
  };
}

function checkReviewDue(now = new Date()) {
  return KIT.checkLawReviewDue(LAW_META, now);
}

// Non-destructive v1 <-> v2 state schema & storage adapter (preserves existing it-prima-casa.state.v1).
function isValidDecimalStringInRange(str, minMinor, maxMinor) {
  if (typeof str !== 'string') return false;
  const parsed = KIT.parseStrictInputNumber(str, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    signed: false,
    min: BigInt(minMinor),
    max: BigInt(maxMinor)
  });
  return parsed.status === 'ok';
}

function validateStateV2(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
  if (candidate.schemaVersion !== 2) return false;
  if (candidate.regime !== 'registro' && candidate.regime !== 'iva') return false;
  if (typeof candidate.luxury !== 'boolean') return false;
  if (!isValidDecimalStringInRange(candidate.rendita, 5000, 5000000)) return false;
  if (!isValidDecimalStringInRange(candidate.price, 1000000, 1000000000)) return false;
  return true;
}

function transformV1ToV2(v1) {
  if (!v1 || typeof v1 !== 'object' || Array.isArray(v1)) return null;
  const regime = v1.regime === 'iva' ? 'iva' : 'registro';
  const luxury = Boolean(v1.luxury);
  const renditaRaw = typeof v1.rendita === 'number' && Number.isFinite(v1.rendita)
    ? v1.rendita.toFixed(2)
    : normalizeRawDecimalString(v1.rendita);
  const priceRaw = typeof v1.price === 'number' && Number.isFinite(v1.price)
    ? v1.price.toFixed(2)
    : normalizeRawDecimalString(v1.price);
  return {
    schemaVersion: 2,
    regime,
    rendita: renditaRaw,
    price: priceRaw,
    luxury
  };
}

function projectV2ToV1(v2) {
  if (!validateStateV2(v2)) return { lossless: false, v1State: null };
  const renditaNum = Number(v2.rendita);
  const priceNum = Number(v2.price);
  if (!Number.isFinite(renditaNum) || !Number.isFinite(priceNum)) {
    return { lossless: false, v1State: null };
  }
  return {
    lossless: true,
    v1State: {
      schemaVersion: 1,
      regime: v2.regime,
      rendita: renditaNum,
      price: priceNum,
      luxury: v2.luxury
    }
  };
}

function createDefaultStateV2() {
  return {
    schemaVersion: 2,
    regime: DEFAULT_CONFIG.regime,
    rendita: '850.00',
    price: '250000.00',
    luxury: DEFAULT_CONFIG.luxury
  };
}

function createStateStorage(adapter) {
  return KIT.createRevisionSafeStorage({
    appId: 'it-prima-casa',
    legacyKey: 'it-prima-casa.state.v1',
    v2Key: 'it-prima-casa.state.v2',
    targetSchemaVersion: 2,
    defaultState: createDefaultStateV2(),
    validateV2: validateStateV2,
    transformV1ToV2,
    projectV2ToV1,
    ...(adapter ? { adapter } : {})
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    CALC_DESCRIPTOR,
    MULTIPLIER_PRIMA,
    MULTIPLIER_SECONDA,
    REGISTRO_MIN_EUR,
    RENDITA_MIN,
    RENDITA_MAX,
    PRICE_MIN,
    PRICE_MAX,
    DEFAULT_CONFIG,
    normalizeConfig,
    computeScenario,
    compareTaxes,
    evaluateExact,
    checkReviewDue,
    validateStateV2,
    transformV1ToV2,
    projectV2ToV1,
    createDefaultStateV2,
    createStateStorage
  };
}
