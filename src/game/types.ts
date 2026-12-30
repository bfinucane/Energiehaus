export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type ActiveView = 'overview' | 'renovate' | 'reports' | 'log';

export type HouseZoneId =
  | 'roof'
  | 'facade'
  | 'windows'
  | 'heating'
  | 'solar'
  | 'ventilation'
  | 'basement';

export type EnergyClass = 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export type HeatingFuel = 'oil' | 'gas' | 'pellets' | 'district' | 'heat_pump' | 'heat_pump_geo';

export type IncomeTier = 'low' | 'mid' | 'high';

export type FundingMode = 'grant' | 'tax_bonus';

export type HouseEraId =
  | 'altbau_1958'
  | 'siedlungshaus_1978'
  | 'fertighaus_1994'
  | 'reihenmittelhaus_1966'
  | 'reihenendhaus_1982'
  | 'doppelhaushaelfte_1974';

export type BuildingTypeLabel =
  | 'Einfamilienhaus'
  | 'Reihenmittelhaus'
  | 'Reihenendhaus'
  | 'Doppelhaushälfte';

export type SharedWalls = 'none' | 'right' | 'both';

export interface HouseEra {
  id: HouseEraId;
  name: string;
  germanTitle: string;
  buildingType: BuildingTypeLabel;
  sharedWalls: SharedWalls;
  yearBuilt: number;
  floorAreaM2: number;
  description: string;
  difficulty: 'Challenging' | 'Balanced' | 'Focused';
  imageUrl: string;
  startingBudget: number;
  annualSavingsContribution: number;
  startingHeating: HeatingFuel;
  baseSpaceHeatDemand: number; // kWh/m2/yr before upgrades
  baseWaterHeatDemand: number; // kWh/yr
  baseElectricityDemand: number; // kWh/yr
  zoneLossShares: {
    roof: number;
    facade: number;
    windows: number;
    basement: number;
    ventilation: number;
  };
  startingInsulationQuality: {
    roof: number; // 0 = poor, 1 = standard, 2 = passive
    facade: number;
    windows: number;
    basement: number;
  };
  startingComfort: number;
  propertyValue: number;
}

export type SubsidyProgram = 'KfW 458' | 'BAFA BEG EM' | 'KfW 270' | 'Local Utility' | 'None';

export interface UpgradeDefinition {
  id: string;
  zone: HouseZoneId;
  tier: 1 | 2;
  name: string;
  germanTerm: string;
  shortDesc: string;
  grossCost: number;
  eligibleCostCap?: number; // e.g., 30000 for KfW 458 single-family home
  actionCost: 0 | 1; // 0 = Sofortmaßnahme, 1 = 1 Bauprojekt pro Jahr
  subsidyProgram: SubsidyProgram;
  baseSubsidyRate: number; // e.g., 0.15 = 15%
  isfpEligible: boolean; // +5% if iSFP Energieberater is done
  incomeBonusEligible?: boolean; // +30% KfW 458 Einkommensbonus (<= 40.000 € zvE)
  speedBonusEligible?: boolean; // +20% if replacing oil/gas
  taxBonusEligible?: boolean; // § 35c EStG: 20% over 3 years for envelope/ventilation without iSFP
  replaces?: string[]; // other upgrade IDs superseded
  requires?: string[];
  recommendedBefore?: string;
  // Quantitative effects
  zoneLossReduction?: {
    roof?: number;
    facade?: number;
    windows?: number;
    basement?: number;
    ventilation?: number;
  };
  setHeating?: HeatingFuel;
  pvKwPeak?: number;
  batteryKwh?: number;
  heatingEfficiencyBonus?: number; // multiplier improvement e.g. 0.08 = 8% less fuel or +0.3 COP
  airtightnessDelta?: number; // increases mold risk if ventilation missing
  hasVentilationRecovery?: boolean;
  hasEvWallbox?: boolean;
  isIsfpPlan?: boolean;
  comfortDelta: number;
  propertyValueDelta: number;
  educationNote: string;
}

export type WeatherKind = 'normal' | 'cold_snap' | 'mild' | 'sunny' | 'price_spike';

export interface YearEvent {
  id: string;
  title: string;
  description: string;
  weather: WeatherKind;
  heatingDemandMultiplier: number;
  solarMultiplier: number;
  gasPriceMultiplier: number;
  oilPriceMultiplier: number;
  elecPriceMultiplier: number;
  co2PricePerTon: number; // German BEHG €/t CO2
  extraGrantBonus?: number; // Temporary KfW top-up rate
  maintenanceCost?: number;
  noteTag: string;
}

export interface EnergyBreakdown {
  spaceHeatKwh: number;
  waterHeatKwh: number;
  totalThermalKwh: number;
  specificDemandKwhM2: number; // Final energy intensity for Energieausweis
  energyClass: EnergyClass;
  heatingFuel: HeatingFuel;
  heatPumpCop: number | null;
  heatingElectricityKwh: number;
  fossilFuelKwh: number;
  householdElectricityKwh: number;
  evElectricityKwh: number;
  totalElectricityNeedKwh: number;
  pvGenerationKwh: number;
  pvSelfConsumedKwh: number;
  pvExportedKwh: number;
  gridElectricityBoughtKwh: number;
  selfConsumptionRate: number; // 0..1
  autarkyRate: number; // 0..1
  fuelCostEur: number;
  co2TaxEur: number;
  electricityCostEur: number;
  feedInRevenueEur: number;
  maintenancePenaltyEur: number;
  annualNetEnergyCostEur: number;
  baselineCostAtCurrentPricesEur: number;
  annualSavingsVsBaselineEur: number;
  co2TonsPerYear: number;
  baselineCo2TonsPerYear: number;
  comfortScore: number; // 0..100
  moldRisk: boolean;
  oversizedHeatPump: boolean;
  flowTemperatureC: number; // Estimated heating supply temp (Vorlauftemperatur) in °C
  zoneLossesKwh: {
    roof: number;
    facade: number;
    windows: number;
    basement: number;
    ventilation: number;
  };
  estimatedPropertyValue: number;
}

export interface LoanRecord {
  id: string;
  program: 'KfW 358' | 'KfW 359';
  label: string;
  principal: number;
  remainingBalance: number;
  interestRate: number; // annual e.g. 0.012 or 0.024
  annualPayment: number;
  yearsRemaining: number;
}

export interface LogEntry {
  id: string;
  year: number;
  type: 'upgrade' | 'event' | 'finance' | 'advisory' | 'warning';
  title: string;
  detail: string;
  amountEur?: number;
}

export interface YearSnapshot {
  year: number;
  calendarYear: number;
  eventTitle: string;
  weather: WeatherKind;
  annualEnergyCostEur: number;
  baselineCostEur: number;
  specificDemandKwhM2: number;
  energyClass: EnergyClass;
  co2Tons: number;
  budgetEnd: number;
  upgradesInstalledCount: number;
  propertyValue: number;
}

export interface GameState {
  phase: GamePhase;
  activeView: ActiveView;
  eraId: HouseEraId;
  year: number; // 1..10
  maxYears: number;
  startCalendarYear: number;
  budget: number;
  actionsLeft: number;
  maxActionsPerYear: number;
  installedUpgrades: string[];
  selectedZone: HouseZoneId;
  thermalView: boolean;
  loans: LoanRecord[];
  currentEvent: YearEvent;
  history: YearSnapshot[];
  logs: LogEntry[];
  cumulativeGrossSpent: number;
  cumulativeSubsidies: number;
  cumulativeEnergyCost: number;
  cumulativeBaselineCost: number;
  cumulativeCo2SavedTons: number;
  incomeTier: IncomeTier;
  fundingMode: FundingMode;
  lastActionToast: { id: number; message: string; tone: 'success' | 'info' | 'warning' } | null;
  soundEnabled: boolean;
}

export interface SavedBestRun {
  eraId: HouseEraId;
  eraName: string;
  score: number;
  finalClass: EnergyClass;
  finalKwhM2: number;
  totalSavingsEur: number;
  co2SavedTons: number;
  date: string;
}
