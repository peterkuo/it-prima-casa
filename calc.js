'use strict';

// Italian Property Purchase Tax Engine (2025-2026 Agenzia delle Entrate / D.Lgs. 23/2011).
// All monetary values are in EUR.
const MULTIPLIER_PRIMA = 115.5; // Rendita * 1.05 * 110
const MULTIPLIER_SECONDA = 126; // Rendita * 1.05 * 120
const REGISTRO_MIN_EUR = 1000;

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(input = {}) {
  const regime = input.regime === 'iva' ? 'iva' : 'registro';
  const rendita = clampNumber(input.rendita, 50, 50000, 850);
  const price = clampNumber(input.price, 10000, 10000000, 250000);
  const luxury = Boolean(input.luxury);
  return { regime, rendita, price, luxury };
}

function roundCents(n) {
  return Math.round(n * 100) / 100;
}

function computeScenario(cfg, isPrima) {
  const effectivePrima = isPrima && !cfg.luxury;

  if (cfg.regime === 'iva') {
    const rate = cfg.luxury ? 0.22 : (effectivePrima ? 0.04 : 0.10);
    const taxableBase = cfg.price;
    const mainTax = roundCents(taxableBase * rate);
    const registroFixed = 200;
    const ipotecaria = 200;
    const catastale = 200;
    const fixedDuties = registroFixed + ipotecaria + catastale;
    const total = roundCents(mainTax + fixedDuties);
    const effectivePct = cfg.price > 0 ? (total / cfg.price) * 100 : 0;
    return {
      isPrima,
      benefitApplied: effectivePrima,
      regime: 'iva',
      rate,
      taxableBase,
      mainTax,
      registroFixed,
      ipotecaria,
      catastale,
      fixedDuties,
      total,
      effectivePct,
      minFloorApplied: false
    };
  }

  // Registro regime (private seller or non-IVA sale using Prezzo-Valore)
  const multiplier = effectivePrima ? MULTIPLIER_PRIMA : MULTIPLIER_SECONDA;
  const rate = effectivePrima ? 0.02 : 0.09;
  const taxableBase = roundCents(cfg.rendita * multiplier);
  const rawRegistro = roundCents(taxableBase * rate);
  const mainTax = Math.max(REGISTRO_MIN_EUR, rawRegistro);
  const minFloorApplied = rawRegistro < REGISTRO_MIN_EUR;
  const ipotecaria = 50;
  const catastale = 50;
  const fixedDuties = ipotecaria + catastale;
  const total = roundCents(mainTax + fixedDuties);
  const effectivePct = cfg.price > 0 ? (total / cfg.price) * 100 : 0;

  return {
    isPrima,
    benefitApplied: effectivePrima,
    regime: 'registro',
    multiplier,
    rate,
    taxableBase,
    rawRegistro,
    mainTax,
    registroFixed: 0,
    ipotecaria,
    catastale,
    fixedDuties,
    total,
    effectivePct,
    minFloorApplied
  };
}

function compareTaxes(input = {}) {
  const config = normalizeConfig(input);
  const prima = computeScenario(config, true);
  const seconda = computeScenario(config, false);
  const savings = roundCents(Math.max(0, seconda.total - prima.total));
  return { config, prima, seconda, savings };
}

if (typeof module !== 'undefined') {
  module.exports = {
    MULTIPLIER_PRIMA,
    MULTIPLIER_SECONDA,
    REGISTRO_MIN_EUR,
    normalizeConfig,
    computeScenario,
    compareTaxes
  };
}
