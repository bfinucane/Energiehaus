import {
  BASE_PRICES,
  CO2_FACTORS_KG_PER_KWH,
  HOUSE_ERAS,
  UPGRADES,
  YEAR_EVENTS,
  getEnergyClass,
} from './data';
import {
  EnergyBreakdown,
  FundingMode,
  GameState,
  HeatingFuel,
  HouseEra,
  IncomeTier,
  LoanRecord,
  UpgradeDefinition,
  YearEvent,
} from './types';

export function getActiveHeatingUpgradeId(installedIds: string[]): string | null {
  const byId = new Map(UPGRADES.map((u) => [u.id, u]));
  let lastHeatingId: string | null = null;
  for (const id of installedIds) {
    if (byId.get(id)?.setHeating) {
      lastHeatingId = id;
    }
  }
  return lastHeatingId;
}

export function getActiveUpgrades(installedIds: string[]): UpgradeDefinition[] {
  const byId = new Map(UPGRADES.map((u) => [u.id, u]));
  const superseded = new Set<string>();
  const activeHeatingId = getActiveHeatingUpgradeId(installedIds);
  for (const id of installedIds) {
    const up = byId.get(id);
    if (up?.replaces) {
      for (const r of up.replaces) superseded.add(r);
    }
    if (up?.setHeating && activeHeatingId && id !== activeHeatingId) {
      superseded.add(id);
    }
  }
  return installedIds
    .filter((id) => !superseded.has(id))
    .map((id) => byId.get(id))
    .filter((u): u is UpgradeDefinition => Boolean(u));
}

export function hasIsfpPlan(installedIds: string[]): boolean {
  return installedIds.includes('isfp_audit');
}

export function computeSubsidyDetails(
  upgrade: UpgradeDefinition,
  installedIds: string[],
  era: HouseEra,
  event: YearEvent,
  incomeTier: IncomeTier = 'mid',
  fundingMode: FundingMode = 'grant'
): {
  baseRate: number;
  isfpBonus: number;
  speedBonus: number;
  incomeBonus: number;
  eventBonus: number;
  totalRate: number;
  eligibleCost: number;
  grantAmount: number;
  netCost: number;
  usedTaxBonus: boolean;
  programLabel: string;
} {
  const usedTaxBonus = fundingMode === 'tax_bonus' && Boolean(upgrade.taxBonusEligible);

  if (usedTaxBonus) {
    const eligibleCost = Math.min(upgrade.grossCost, 200000);
    const totalRate = 0.20;
    const grantAmount = Math.min(40000, Math.round(eligibleCost * totalRate));
    return {
      baseRate: 0.20,
      isfpBonus: 0,
      speedBonus: 0,
      incomeBonus: 0,
      eventBonus: 0,
      totalRate,
      eligibleCost,
      grantAmount,
      netCost: upgrade.grossCost - grantAmount,
      usedTaxBonus: true,
      programLabel: '§ 35c EStG',
    };
  }

  const baseRate = upgrade.baseSubsidyRate;
  const isfpBonus = upgrade.isfpEligible && hasIsfpPlan(installedIds) ? 0.05 : 0;

  // Climate speed bonus (KfW 458) if switching from oil or gas to non-fossil heating
  const alreadyReplacedFossil = installedIds.some((id) =>
    ['air_heat_pump', 'geo_heat_pump', 'pellet_boiler', 'district_heating'].includes(id)
  );
  const startsFossil = era.startingHeating === 'oil' || era.startingHeating === 'gas';
  const speedBonus =
    upgrade.speedBonusEligible && startsFossil && !alreadyReplacedFossil ? 0.20 : 0;

  // Income bonus (KfW 458: +30 % for household taxable income <= 40.000 €/Jahr)
  const incomeBonus = upgrade.incomeBonusEligible && incomeTier === 'low' ? 0.30 : 0;

  // Extra temporary bonus from federal top-up event
  const eventBonus =
    event.extraGrantBonus && upgrade.baseSubsidyRate >= 0.15 && !upgrade.isIsfpPlan
      ? event.extraGrantBonus
      : 0;

  // Cap KfW 458 at realistic 70%, iSFP at 50%, BAFA envelope at 25%
  const rawTotal = baseRate + isfpBonus + speedBonus + incomeBonus + eventBonus;
  const cap = upgrade.subsidyProgram === 'KfW 458' ? 0.70 : upgrade.isIsfpPlan ? 0.50 : 0.25;
  const totalRate = Math.min(cap, rawTotal);

  // Apply real German eligible cost caps
  let eligibleCost = upgrade.grossCost;
  if (upgrade.eligibleCostCap) {
    eligibleCost = Math.min(upgrade.grossCost, upgrade.eligibleCostCap);
  } else if (upgrade.subsidyProgram === 'BAFA BEG EM' && !upgrade.isIsfpPlan) {
    const bafaCap = hasIsfpPlan(installedIds) ? 60000 : 30000;
    eligibleCost = Math.min(upgrade.grossCost, bafaCap);
  }

  const grantAmount = Math.round(eligibleCost * totalRate);
  const netCost = upgrade.grossCost - grantAmount;

  const programLabel =
    upgrade.subsidyProgram === 'Local Utility'
      ? 'Stadtwerke'
      : upgrade.subsidyProgram === 'None'
      ? 'Ohne'
      : upgrade.subsidyProgram;

  return {
    baseRate,
    isfpBonus,
    speedBonus,
    incomeBonus,
    eventBonus,
    totalRate,
    eligibleCost,
    grantAmount,
    netCost,
    usedTaxBonus: false,
    programLabel,
  };
}

export function calculateEnergyBreakdown(
  era: HouseEra,
  installedIds: string[],
  event: YearEvent
): EnergyBreakdown {
  const active = getActiveUpgrades(installedIds);

  // Start with baseline annual space heat (kWh/yr)
  const baselineSpaceHeat = era.baseSpaceHeatDemand * era.floorAreaM2;
  const zoneReductions = {
    roof: 0,
    facade: 0,
    windows: 0,
    basement: 0,
    ventilation: 0,
  };

  let heatingFuel: HeatingFuel = era.startingHeating;
  let heatingEffBonus = 0;
  let pvKwPeak = 0;
  let batteryKwh = 0;
  let airtightness = 0;
  let hasVentilation = false;
  let hasEvWallbox = false;
  let comfort = era.startingComfort;
  let propertyValue = era.propertyValue;

  for (const up of active) {
    if (up.zoneLossReduction) {
      if (up.zoneLossReduction.roof) {
        zoneReductions.roof = Math.max(zoneReductions.roof, up.zoneLossReduction.roof);
      }
      if (up.zoneLossReduction.facade) {
        zoneReductions.facade = Math.max(zoneReductions.facade, up.zoneLossReduction.facade);
      }
      if (up.zoneLossReduction.windows) {
        zoneReductions.windows = Math.max(zoneReductions.windows, up.zoneLossReduction.windows);
      }
      if (up.zoneLossReduction.basement) {
        zoneReductions.basement = Math.max(zoneReductions.basement, up.zoneLossReduction.basement);
      }
      if (up.zoneLossReduction.ventilation) {
        zoneReductions.ventilation = Math.max(
          zoneReductions.ventilation,
          up.zoneLossReduction.ventilation
        );
      }
    }
    if (up.setHeating) heatingFuel = up.setHeating;
    if (up.heatingEfficiencyBonus) heatingEffBonus += up.heatingEfficiencyBonus;
    if (up.pvKwPeak) pvKwPeak += up.pvKwPeak;
    if (up.batteryKwh) batteryKwh += up.batteryKwh;
    if (up.airtightnessDelta) airtightness += up.airtightnessDelta;
    if (up.hasVentilationRecovery) hasVentilation = true;
    if (up.hasEvWallbox) hasEvWallbox = true;
    comfort += up.comfortDelta;
    propertyValue += up.propertyValueDelta;
  }

  // Also credit hydraulic balancing even if replaced heating exists
  if (installedIds.includes('hydraulic_balance') && !active.some((a) => a.id === 'hydraulic_balance')) {
    heatingEffBonus += 0.09;
  }

  const zoneLossesKwh = {
    roof: baselineSpaceHeat * era.zoneLossShares.roof * (1 - zoneReductions.roof),
    facade: baselineSpaceHeat * era.zoneLossShares.facade * (1 - zoneReductions.facade),
    windows: baselineSpaceHeat * era.zoneLossShares.windows * (1 - zoneReductions.windows),
    basement: baselineSpaceHeat * era.zoneLossShares.basement * (1 - zoneReductions.basement),
    ventilation:
      baselineSpaceHeat * era.zoneLossShares.ventilation * (1 - zoneReductions.ventilation),
  };

  // Apply weather heating multiplier
  const spaceHeatKwh =
    (zoneLossesKwh.roof +
      zoneLossesKwh.facade +
      zoneLossesKwh.windows +
      zoneLossesKwh.basement +
      zoneLossesKwh.ventilation) *
    event.heatingDemandMultiplier;

  const waterHeatKwh = era.baseWaterHeatDemand;
  const totalThermalKwh = spaceHeatKwh + waterHeatKwh;

  // Check mold risk: airtight windows + facade without ventilation
  const moldRisk = airtightness >= 2 && !hasVentilation;
  if (moldRisk) {
    comfort -= 10;
  }
  comfort = Math.max(20, Math.min(100, Math.round(comfort)));

  // Calculate heat demand ratio for oversized heat pump check
  const envelopeFactor =
    (zoneLossesKwh.roof +
      zoneLossesKwh.facade +
      zoneLossesKwh.windows +
      zoneLossesKwh.basement) /
    (baselineSpaceHeat *
      (era.zoneLossShares.roof +
        era.zoneLossShares.facade +
        era.zoneLossShares.windows +
        era.zoneLossShares.basement));

  const isHeatPump = heatingFuel === 'heat_pump' || heatingFuel === 'heat_pump_geo';
  const oversizedHeatPump = isHeatPump && envelopeFactor > 0.72 && era.id !== 'fertighaus_1994';

  // Estimated Vorlauftemperatur (heating flow temperature in °C)
  const baseFlowTemp = era.id === 'fertighaus_1994' ? 52 : era.id === 'altbau_1958' ? 68 : 64;
  const envelopeFlowDrop = (1 - envelopeFactor) * 20;
  const balanceFlowDrop = installedIds.includes('hydraulic_balance') ? 6 : 0;
  const hpCurveDrop = isHeatPump && envelopeFactor <= 0.72 ? 2 : 0;
  const flowTemperatureC = Math.round(
    Math.max(32, Math.min(68, baseFlowTemp - envelopeFlowDrop - balanceFlowDrop - hpCurveDrop))
  );

  // Fuel & Electricity consumption
  let heatPumpCop: number | null = null;
  let heatingElectricityKwh = 0;
  let fossilFuelKwh = 0;

  if (heatingFuel === 'heat_pump') {
    // Better insulation & hydraulic balancing raise seasonal COP (JAZ)
    const insulationBonus = (1 - envelopeFactor) * 1.1;
    const balanceBonus = installedIds.includes('hydraulic_balance') ? 0.35 : 0;
    const coldPenalty = event.weather === 'cold_snap' ? -0.35 : 0;
    heatPumpCop = Math.max(2.6, Math.min(4.5, 2.9 + insulationBonus + balanceBonus + coldPenalty));
    heatingElectricityKwh = totalThermalKwh / heatPumpCop;
  } else if (heatingFuel === 'heat_pump_geo') {
    const insulationBonus = (1 - envelopeFactor) * 0.9;
    const balanceBonus = installedIds.includes('hydraulic_balance') ? 0.35 : 0;
    const coldPenalty = event.weather === 'cold_snap' ? -0.1 : 0;
    heatPumpCop = Math.max(3.6, Math.min(5.2, 3.85 + insulationBonus + balanceBonus + coldPenalty));
    heatingElectricityKwh = totalThermalKwh / heatPumpCop;
  } else if (heatingFuel === 'district') {
    // District heating substation has very low losses and no frost COP drop
    const boilerEff = Math.min(0.99, 0.95 + heatingEffBonus * 0.3);
    fossilFuelKwh = totalThermalKwh / boilerEff;
  } else if (heatingFuel === 'pellets') {
    const boilerEff = Math.min(0.95, 0.87 + heatingEffBonus * 0.5);
    fossilFuelKwh = totalThermalKwh / boilerEff;
  } else {
    // Boiler seasonal efficiency (~0.84 older oil/gas, improved by hydraulic balance)
    const boilerEff = Math.min(0.97, 0.84 + heatingEffBonus * 0.8);
    fossilFuelKwh = totalThermalKwh / boilerEff;
  }

  // PV generation in Germany (~980 kWh per kWp on south roof)
  const pvGenerationKwh = pvKwPeak * 980 * event.solarMultiplier;

  // Household & EV electricity
  const householdElectricityKwh = era.baseElectricityDemand;
  // Wallbox adds ~1400 kWh charging but offsets fuel savings (modeled as net cost benefit below)
  const evElectricityKwh = hasEvWallbox ? 1400 : 0;
  const totalElectricityNeedKwh =
    householdElectricityKwh + heatingElectricityKwh + evElectricityKwh;

  // Self consumption rate depends on system size, battery, heat pump & EV flexible loads
  let selfConsumptionRatio = 0;
  if (pvGenerationKwh > 0) {
    if (pvKwPeak <= 1.0) {
      // Balcony solar covers daytime baseload very efficiently
      selfConsumptionRatio = 0.65;
    } else {
      selfConsumptionRatio = 0.28;
      if (isHeatPump) selfConsumptionRatio += 0.12;
      if (batteryKwh > 0) selfConsumptionRatio += 0.26;
      if (hasEvWallbox) selfConsumptionRatio += 0.08;
      selfConsumptionRatio = Math.min(0.76, selfConsumptionRatio);
    }
  }

  const pvSelfConsumedKwh = Math.min(
    totalElectricityNeedKwh,
    pvGenerationKwh * selfConsumptionRatio
  );
  const pvExportedKwh = Math.max(0, pvGenerationKwh - pvSelfConsumedKwh);
  const gridElectricityBoughtKwh = Math.max(0, totalElectricityNeedKwh - pvSelfConsumedKwh);

  const selfConsumptionRate = pvGenerationKwh > 0 ? pvSelfConsumedKwh / pvGenerationKwh : 0;
  const autarkyRate =
    totalElectricityNeedKwh > 0 ? pvSelfConsumedKwh / totalElectricityNeedKwh : 0;

  // Energy prices adjusted by annual event
  const elecPrice = BASE_PRICES.electricityPerKwh * event.elecPriceMultiplier;
  const gasPrice = BASE_PRICES.gasPerKwh * event.gasPriceMultiplier;
  const oilPrice = BASE_PRICES.oilPerKwh * event.oilPriceMultiplier;
  const pelletPrice = BASE_PRICES.pelletsPerKwh * (1 + (event.gasPriceMultiplier - 1) * 0.25);
  const districtPrice = BASE_PRICES.districtPerKwh * (1 + (event.gasPriceMultiplier - 1) * 0.3);

  let fuelCostEur = 0;
  let co2TonsFromFuel = 0;
  let co2TaxableTons = 0;
  if (heatingFuel === 'gas') {
    fuelCostEur = fossilFuelKwh * gasPrice;
    co2TonsFromFuel = (fossilFuelKwh * CO2_FACTORS_KG_PER_KWH.gas) / 1000;
    co2TaxableTons = co2TonsFromFuel;
  } else if (heatingFuel === 'oil') {
    fuelCostEur = fossilFuelKwh * oilPrice;
    co2TonsFromFuel = (fossilFuelKwh * CO2_FACTORS_KG_PER_KWH.oil) / 1000;
    co2TaxableTons = co2TonsFromFuel;
  } else if (heatingFuel === 'pellets') {
    fuelCostEur = fossilFuelKwh * pelletPrice;
    co2TonsFromFuel = (fossilFuelKwh * CO2_FACTORS_KG_PER_KWH.pellets) / 1000;
    // Biogenic wood pellets are largely exempt from direct BEHG fossil CO2 levy
    co2TaxableTons = 0;
  } else if (heatingFuel === 'district') {
    fuelCostEur = fossilFuelKwh * districtPrice;
    co2TonsFromFuel = (fossilFuelKwh * CO2_FACTORS_KG_PER_KWH.district) / 1000;
    co2TaxableTons = co2TonsFromFuel * 0.35;
  }

  const co2TaxEur = co2TaxableTons * event.co2PricePerTon;
  const co2TonsFromGrid =
    (gridElectricityBoughtKwh * CO2_FACTORS_KG_PER_KWH.electricity) / 1000;
  const co2TonsPerYear = co2TonsFromFuel + co2TonsFromGrid;

  // EV fuel savings offset if Wallbox installed (~€650/yr saved vs petrol car)
  const evPetrolOffsetEur = hasEvWallbox ? 680 : 0;
  const electricityCostEur = gridElectricityBoughtKwh * elecPrice;
  const feedInRevenueEur = pvExportedKwh * BASE_PRICES.feedInTariffPerKwh;

  // Roof storm maintenance penalty if no full roof renovation during storm event
  const hasFullRoof = installedIds.includes('roof_full_renovation');
  const maintenancePenaltyEur =
    event.maintenanceCost && !hasFullRoof ? event.maintenanceCost : 0;

  const annualNetEnergyCostEur = Math.round(
    fuelCostEur +
      co2TaxEur +
      electricityCostEur -
      feedInRevenueEur -
      evPetrolOffsetEur +
      maintenancePenaltyEur
  );

  // Baseline calculation at current year's prices (unrenovated house)
  const baselineThermal = baselineSpaceHeat * event.heatingDemandMultiplier + waterHeatKwh;
  const baselineFossil = baselineThermal / 0.84;
  const baselineFuelRate = era.startingHeating === 'oil' ? oilPrice : gasPrice;
  const baselineCo2Factor =
    era.startingHeating === 'oil' ? CO2_FACTORS_KG_PER_KWH.oil : CO2_FACTORS_KG_PER_KWH.gas;
  const baselineCo2FuelTons = (baselineFossil * baselineCo2Factor) / 1000;
  const baselineCo2ElecTons =
    (era.baseElectricityDemand * CO2_FACTORS_KG_PER_KWH.electricity) / 1000;
  const baselineCostAtCurrentPricesEur = Math.round(
    baselineFossil * baselineFuelRate +
      baselineCo2FuelTons * event.co2PricePerTon +
      era.baseElectricityDemand * elecPrice
  );
  const baselineCo2TonsPerYear = baselineCo2FuelTons + baselineCo2ElecTons;

  // German Energieausweis Endenergiebedarf (final energy kWh/m2/yr, subtracting self-consumed PV credit slightly)
  const purchasedEnergyKwh =
    (isHeatPump ? heatingElectricityKwh : fossilFuelKwh) +
    Math.max(0, householdElectricityKwh * 0.25 - pvSelfConsumedKwh * 0.55);
  // Standardize without double-counting household appliances too harshly
  const rawSpecificDemand =
    (purchasedEnergyKwh - (pvExportedKwh * 0.14)) / era.floorAreaM2;
  const specificDemandKwhM2 = Math.max(8, Math.round(rawSpecificDemand));
  const energyClass = getEnergyClass(specificDemandKwhM2);

  // Subtle green value premium for Class A/A+ homes
  if (energyClass === 'A+') propertyValue += 18000;
  else if (energyClass === 'A') propertyValue += 10000;
  else if (energyClass === 'B') propertyValue += 5000;

  return {
    spaceHeatKwh: Math.round(spaceHeatKwh),
    waterHeatKwh: Math.round(waterHeatKwh),
    totalThermalKwh: Math.round(totalThermalKwh),
    specificDemandKwhM2,
    energyClass,
    heatingFuel,
    heatPumpCop: heatPumpCop ? Number(heatPumpCop.toFixed(2)) : null,
    heatingElectricityKwh: Math.round(heatingElectricityKwh),
    fossilFuelKwh: Math.round(fossilFuelKwh),
    householdElectricityKwh,
    evElectricityKwh,
    totalElectricityNeedKwh: Math.round(totalElectricityNeedKwh),
    pvGenerationKwh: Math.round(pvGenerationKwh),
    pvSelfConsumedKwh: Math.round(pvSelfConsumedKwh),
    pvExportedKwh: Math.round(pvExportedKwh),
    gridElectricityBoughtKwh: Math.round(gridElectricityBoughtKwh),
    selfConsumptionRate,
    autarkyRate,
    fuelCostEur: Math.round(fuelCostEur),
    co2TaxEur: Math.round(co2TaxEur),
    electricityCostEur: Math.round(electricityCostEur),
    feedInRevenueEur: Math.round(feedInRevenueEur),
    maintenancePenaltyEur,
    annualNetEnergyCostEur,
    baselineCostAtCurrentPricesEur,
    annualSavingsVsBaselineEur: baselineCostAtCurrentPricesEur - annualNetEnergyCostEur,
    co2TonsPerYear: Number(co2TonsPerYear.toFixed(2)),
    baselineCo2TonsPerYear: Number(baselineCo2TonsPerYear.toFixed(2)),
    comfortScore: comfort,
    moldRisk,
    oversizedHeatPump,
    flowTemperatureC,
    zoneLossesKwh: {
      roof: Math.round(zoneLossesKwh.roof * event.heatingDemandMultiplier),
      facade: Math.round(zoneLossesKwh.facade * event.heatingDemandMultiplier),
      windows: Math.round(zoneLossesKwh.windows * event.heatingDemandMultiplier),
      basement: Math.round(zoneLossesKwh.basement * event.heatingDemandMultiplier),
      ventilation: Math.round(zoneLossesKwh.ventilation * event.heatingDemandMultiplier),
    },
    estimatedPropertyValue: Math.round(propertyValue),
  };
}

export function createNewGameState(
  eraId: GameState['eraId'],
  soundEnabled = true,
  incomeTier: IncomeTier = 'mid',
  fundingMode: FundingMode = 'grant'
): GameState {
  const era = HOUSE_ERAS[eraId];
  const event = YEAR_EVENTS[0];
  const startCalendarYear = 2026;
  const breakdown = calculateEnergyBreakdown(era, [], event);

  return {
    phase: 'PLAYING',
    activeView: 'overview',
    eraId,
    year: 1,
    maxYears: 10,
    startCalendarYear,
    budget: era.startingBudget,
    actionsLeft: 2,
    maxActionsPerYear: 2,
    installedUpgrades: [],
    selectedZone: 'roof',
    thermalView: false,
    loans: [],
    currentEvent: event,
    history: [],
    logs: [
      {
        id: 'init-1',
        year: 1,
        type: 'event',
        title: `${era.germanTitle} übernommen`,
        detail: `Start mit Energieeffizienzklasse ${breakdown.energyClass} (${breakdown.specificDemandKwhM2} kWh/m²·a). Planen Sie Ihre Sanierung klug über 10 Jahre.`,
      },
      {
        id: 'init-2',
        year: 1,
        type: 'event',
        title: event.title,
        detail: event.description,
      },
    ],
    cumulativeGrossSpent: 0,
    cumulativeSubsidies: 0,
    cumulativeEnergyCost: 0,
    cumulativeBaselineCost: 0,
    cumulativeCo2SavedTons: 0,
    incomeTier,
    fundingMode,
    lastActionToast: null,
    soundEnabled,
  };
}

export function createKfwLoan(
  amount: number,
  year: number,
  incomeTier: IncomeTier = 'mid'
): LoanRecord {
  const isKfW358 = incomeTier === 'low' || incomeTier === 'mid';
  const program: LoanRecord['program'] = isKfW358 ? 'KfW 358' : 'KfW 359';
  const interestRate = isKfW358 ? 0.012 : 0.024;
  const years = 6;
  const annualPayment = Math.round(
    (amount * interestRate) / (1 - Math.pow(1 + interestRate, -years))
  );
  return {
    id: `loan-${year}-${Math.round(amount)}-${Math.random().toString(36).slice(2, 6)}`,
    program,
    label: `${program} Kredit (${(amount / 1000).toFixed(0)} Tsd. €)`,
    principal: amount,
    remainingBalance: amount,
    interestRate,
    annualPayment,
    yearsRemaining: years,
  };
}

export function calculateFinalScore(state: GameState): {
  totalScore: number;
  grade: string;
  title: string;
  breakdown: { label: string; points: number; max: number }[];
} {
  const era = HOUSE_ERAS[state.eraId];
  const lastEvent = YEAR_EVENTS[YEAR_EVENTS.length - 1];
  const finalEnergy = calculateEnergyBreakdown(era, state.installedUpgrades, lastEvent);

  const classScores: Record<string, number> = {
    'A+': 400,
    A: 340,
    B: 280,
    C: 210,
    D: 150,
    E: 100,
    F: 60,
    G: 30,
    H: 10,
  };
  const efficiencyPts = classScores[finalEnergy.energyClass] ?? 50;

  const netSavings = state.cumulativeBaselineCost - state.cumulativeEnergyCost;
  const financialPts = Math.max(0, Math.min(250, Math.round(netSavings / 95)));

  const co2Pts = Math.max(0, Math.min(200, Math.round(state.cumulativeCo2SavedTons * 6.5)));

  const comfortPts = Math.round(finalEnergy.comfortScore * 1.5);

  const debtRemaining = state.loans.reduce((sum, l) => sum + l.remainingBalance, 0);
  const netPositionPenalty = state.budget - debtRemaining < -10000 ? -60 : 0;

  const totalScore = Math.max(
    100,
    Math.min(1000, efficiencyPts + financialPts + co2Pts + comfortPts + netPositionPenalty)
  );

  let grade = 'C';
  let title = 'Teilsanierer';
  if (totalScore >= 860) {
    grade = 'S';
    title = 'Effizienzhaus-40-Meister';
  } else if (totalScore >= 730) {
    grade = 'A';
    title = 'Klimaschutz-Vorbild';
  } else if (totalScore >= 590) {
    grade = 'B';
    title = 'Kluger Sanierer';
  } else if (totalScore >= 440) {
    grade = 'C';
    title = 'Solider Hausbesitzer';
  } else {
    grade = 'D';
    title = 'Heizkosten-Überlebender';
  }

  return {
    totalScore,
    grade,
    title,
    breakdown: [
      { label: 'Energieeffizienzklasse', points: efficiencyPts, max: 400 },
      { label: 'Eingesparte Energiekosten', points: financialPts, max: 250 },
      { label: 'CO₂-Reduktion', points: co2Pts, max: 200 },
      { label: 'Wohnkomfort', points: comfortPts, max: 150 },
    ],
  };
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('de-DE').format(Math.round(val));
}
