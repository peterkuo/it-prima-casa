'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "it-prima-casa",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "IT",
    "jurisdiction": "IT-National",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Agenzia delle Entrate · DPR 131/1986 & DPR 633/1972",
    "officialUrl": "https://www.agenziaentrate.gov.it/portale/web/guest/schede/agevolazioni/acquisto-prima-casa",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Rome",
    "sources": [
      "Agenzia delle Entrate: Agevolazioni acquisto prima casa (Da privato: 2% registro min EUR 1,000 + EUR 50 ipotecaria + EUR 50 catastale; Da impresa con IVA: 4% IVA + EUR 200 x 3)",
      "Agenzia delle Entrate: Guida all'acquisto della casa — Sistema Prezzo-Valore (Rendita x 115.5 prima casa / Rendita x 126 seconda casa)",
      "DPR 131/1986 & DPR 633/1972: Luxury categories A/1, A/8, A/9 excluded from Prima Casa relief (9% registro x 126 or 22% IVA)"
    ],
    "exclusions": [
      "Excludes notary fees (Notaio), agency commission, mortgage substitute tax (Imposta sostitutiva), and individual eligibility verification"
    ],
    "assumptions": [
      "Residential property purchase by private individuals in Italy; IVA deeds note typical EUR 230 bollo + EUR 90 tassa ipotecaria separately"
    ]
  },
  "ruleSets": [
    {
      "id": "it-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "it2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "regime",
      "type": "enum",
      "options": [
        "registro",
        "iva"
      ],
      "default": "registro",
      "privacy": "public",
      "required": true
    },
    {
      "id": "rendita",
      "type": "money",
      "min": "5000",
      "max": "5000000",
      "default": "850.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "price",
      "type": "money",
      "min": "1000000",
      "max": "1000000000",
      "default": "250000.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "luxury",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "private-default-850",
      "kind": "synthetic",
      "values": {
        "regime": "registro",
        "rendita": "850.00",
        "price": "250000.00",
        "luxury": false
      }
    },
    {
      "id": "builder-iva-250k",
      "kind": "synthetic",
      "values": {
        "regime": "iva",
        "rendita": "850.00",
        "price": "250000.00",
        "luxury": false
      }
    }
  ],
  "params": {
    "it2026": {
      "multPrimaNum": "1155",
      "multSecondaNum": "1260",
      "multDen": "10",
      "rateRegPrimaBps": "200",
      "rateRegSecondaBps": "900",
      "rateIvaPrimaBps": "400",
      "rateIvaSecondaBps": "1000",
      "rateIvaLuxuryBps": "2200",
      "registroMinMinor": "100000",
      "registroIpotecariaMinor": "5000",
      "registroCatastaleMinor": "5000",
      "registroFixedMinor": "10000",
      "ivaRegistroFixedMinor": "20000",
      "ivaIpotecariaFixedMinor": "20000",
      "ivaCatastaleFixedMinor": "20000",
      "ivaFixedMinor": "60000"
    }
  },
  "nodes": [
    {
      "id": "isIvaMode",
      "op": "logic.eq",
      "args": [
        "$in.regime",
        {
          "literal": "iva"
        }
      ]
    },
    {
      "id": "primaBenefitApplied",
      "op": "logic.not",
      "args": [
        "$in.luxury"
      ]
    },
    {
      "id": "primaMultNum",
      "op": "logic.if",
      "args": [
        "$n.primaBenefitApplied",
        "$p.multPrimaNum",
        "$p.multSecondaNum"
      ]
    },
    {
      "id": "primaRegRateBps",
      "op": "logic.if",
      "args": [
        "$n.primaBenefitApplied",
        "$p.rateRegPrimaBps",
        "$p.rateRegSecondaBps"
      ]
    },
    {
      "id": "primaRegBase",
      "op": "math.mulDivRound",
      "args": [
        "$in.rendita",
        "$n.primaMultNum",
        "$p.multDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "primaRegRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.primaRegBase",
        "$n.primaRegRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "primaRegMinApplied",
      "op": "logic.lt",
      "args": [
        "$n.primaRegRaw",
        "$p.registroMinMinor"
      ]
    },
    {
      "id": "primaRegMain",
      "op": "math.max",
      "args": [
        "$n.primaRegRaw",
        "$p.registroMinMinor"
      ]
    },
    {
      "id": "primaRegTotal",
      "op": "math.add",
      "args": [
        "$n.primaRegMain",
        "$p.registroFixedMinor"
      ]
    },
    {
      "id": "secondaRegBase",
      "op": "math.mulDivRound",
      "args": [
        "$in.rendita",
        "$p.multSecondaNum",
        "$p.multDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "secondaRegRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.secondaRegBase",
        "$p.rateRegSecondaBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "secondaRegMinApplied",
      "op": "logic.lt",
      "args": [
        "$n.secondaRegRaw",
        "$p.registroMinMinor"
      ]
    },
    {
      "id": "secondaRegMain",
      "op": "math.max",
      "args": [
        "$n.secondaRegRaw",
        "$p.registroMinMinor"
      ]
    },
    {
      "id": "secondaRegTotal",
      "op": "math.add",
      "args": [
        "$n.secondaRegMain",
        "$p.registroFixedMinor"
      ]
    },
    {
      "id": "primaIvaRateBps",
      "op": "logic.if",
      "args": [
        "$in.luxury",
        "$p.rateIvaLuxuryBps",
        "$p.rateIvaPrimaBps"
      ]
    },
    {
      "id": "secondaIvaRateBps",
      "op": "logic.if",
      "args": [
        "$in.luxury",
        "$p.rateIvaLuxuryBps",
        "$p.rateIvaSecondaBps"
      ]
    },
    {
      "id": "primaIvaMain",
      "op": "math.mulDivRound",
      "args": [
        "$in.price",
        "$n.primaIvaRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "secondaIvaMain",
      "op": "math.mulDivRound",
      "args": [
        "$in.price",
        "$n.secondaIvaRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "primaIvaTotal",
      "op": "math.add",
      "args": [
        "$n.primaIvaMain",
        "$p.ivaFixedMinor"
      ]
    },
    {
      "id": "secondaIvaTotal",
      "op": "math.add",
      "args": [
        "$n.secondaIvaMain",
        "$p.ivaFixedMinor"
      ]
    },
    {
      "id": "primaRateBps",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.primaIvaRateBps",
        "$n.primaRegRateBps"
      ]
    },
    {
      "id": "secondaRateBps",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.secondaIvaRateBps",
        "$p.rateRegSecondaBps"
      ]
    },
    {
      "id": "primaTaxableBase",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$in.price",
        "$n.primaRegBase"
      ]
    },
    {
      "id": "secondaTaxableBase",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$in.price",
        "$n.secondaRegBase"
      ]
    },
    {
      "id": "primaRawRegistroOut",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        {
          "int": "0"
        },
        "$n.primaRegRaw"
      ]
    },
    {
      "id": "secondaRawRegistroOut",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        {
          "int": "0"
        },
        "$n.secondaRegRaw"
      ]
    },
    {
      "id": "primaMainTax",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.primaIvaMain",
        "$n.primaRegMain"
      ]
    },
    {
      "id": "secondaMainTax",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.secondaIvaMain",
        "$n.secondaRegMain"
      ]
    },
    {
      "id": "primaRegistroFixed",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$p.ivaRegistroFixedMinor",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "primaIpotecaria",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$p.ivaIpotecariaFixedMinor",
        "$p.registroIpotecariaMinor"
      ]
    },
    {
      "id": "primaCatastale",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$p.ivaCatastaleFixedMinor",
        "$p.registroCatastaleMinor"
      ]
    },
    {
      "id": "primaFixedDuties",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$p.ivaFixedMinor",
        "$p.registroFixedMinor"
      ]
    },
    {
      "id": "primaMinFloorApplied",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        {
          "literal": false
        },
        "$n.primaRegMinApplied"
      ]
    },
    {
      "id": "secondaMinFloorApplied",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        {
          "literal": false
        },
        "$n.secondaRegMinApplied"
      ]
    },
    {
      "id": "primaTotal",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.primaIvaTotal",
        "$n.primaRegTotal"
      ]
    },
    {
      "id": "secondaTotal",
      "op": "logic.if",
      "args": [
        "$n.isIvaMode",
        "$n.secondaIvaTotal",
        "$n.secondaRegTotal"
      ]
    },
    {
      "id": "primaEffectiveBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.primaTotal",
        {
          "int": "10000"
        },
        "$in.price"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "secondaEffectiveBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.secondaTotal",
        {
          "int": "10000"
        },
        "$in.price"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "savingsRaw",
      "op": "math.sub",
      "args": [
        "$n.secondaTotal",
        "$n.primaTotal"
      ]
    },
    {
      "id": "savings",
      "op": "math.max",
      "args": [
        "$n.savingsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "comparison",
      "op": "compare.cost",
      "planIds": [
        "prima",
        "seconda"
      ],
      "args": [
        "$n.primaTotal",
        "$n.secondaTotal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "primaBenefitApplied",
      "ref": "$n.primaBenefitApplied",
      "type": "boolean"
    },
    {
      "id": "primaMultNum",
      "ref": "$n.primaMultNum",
      "type": "integer"
    },
    {
      "id": "primaRateBps",
      "ref": "$n.primaRateBps",
      "type": "integer"
    },
    {
      "id": "secondaRateBps",
      "ref": "$n.secondaRateBps",
      "type": "integer"
    },
    {
      "id": "primaTaxableBase",
      "ref": "$n.primaTaxableBase",
      "type": "money"
    },
    {
      "id": "secondaTaxableBase",
      "ref": "$n.secondaTaxableBase",
      "type": "money"
    },
    {
      "id": "primaRawRegistro",
      "ref": "$n.primaRawRegistroOut",
      "type": "money"
    },
    {
      "id": "secondaRawRegistro",
      "ref": "$n.secondaRawRegistroOut",
      "type": "money"
    },
    {
      "id": "primaMainTax",
      "ref": "$n.primaMainTax",
      "type": "money"
    },
    {
      "id": "secondaMainTax",
      "ref": "$n.secondaMainTax",
      "type": "money"
    },
    {
      "id": "primaRegistroFixed",
      "ref": "$n.primaRegistroFixed",
      "type": "money"
    },
    {
      "id": "primaIpotecaria",
      "ref": "$n.primaIpotecaria",
      "type": "money"
    },
    {
      "id": "primaCatastale",
      "ref": "$n.primaCatastale",
      "type": "money"
    },
    {
      "id": "primaFixedDuties",
      "ref": "$n.primaFixedDuties",
      "type": "money"
    },
    {
      "id": "primaMinFloorApplied",
      "ref": "$n.primaMinFloorApplied",
      "type": "boolean"
    },
    {
      "id": "secondaMinFloorApplied",
      "ref": "$n.secondaMinFloorApplied",
      "type": "boolean"
    },
    {
      "id": "primaTotal",
      "ref": "$n.primaTotal",
      "type": "money"
    },
    {
      "id": "secondaTotal",
      "ref": "$n.secondaTotal",
      "type": "money"
    },
    {
      "id": "primaEffectiveBps",
      "ref": "$n.primaEffectiveBps",
      "type": "integer"
    },
    {
      "id": "secondaEffectiveBps",
      "ref": "$n.secondaEffectiveBps",
      "type": "integer"
    },
    {
      "id": "savings",
      "ref": "$n.savings",
      "type": "money"
    },
    {
      "id": "comparison",
      "ref": "$n.comparison",
      "type": "object"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "compare"
      },
      {
        "type": "chart"
      },
      {
        "type": "actions"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "compare",
      "input"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "IT-LAW-CASE-1-REG-PRIMA-1000",
      "IT-LAW-CASE-2-REG-PRIMA-FLOOR-300",
      "IT-LAW-CASE-3-REG-SECONDA-1000",
      "IT-LAW-CASE-4-IVA-PRIMA-250K",
      "IT-LAW-CASE-5-IVA-SECONDA-250K",
      "IT-BOUNDARY-REG-PRIMA-432-89",
      "IT-BOUNDARY-REG-PRIMA-432-90",
      "IT-BOUNDARY-REG-PRIMA-432-91",
      "IT-BOUNDARY-REG-SECONDA-88-18",
      "IT-BOUNDARY-REG-SECONDA-88-19",
      "IT-LUXURY-REG-1000",
      "IT-LUXURY-IVA-500K"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
