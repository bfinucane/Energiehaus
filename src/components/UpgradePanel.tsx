import { useState } from 'react';
import { Check, Info, Lock, ArrowRight, ExternalLink } from 'lucide-react';
import { UPGRADES, ZONE_META, getFundingGuideForUpgrade } from '../game/data';
import {
  calculateEnergyBreakdown,
  computeSubsidyDetails,
  formatEur,
  getActiveHeatingUpgradeId,
} from '../game/simulation';
import {
  FundingMode,
  HouseEra,
  HouseZoneId,
  IncomeTier,
  UpgradeDefinition,
  YearEvent,
} from '../game/types';

interface UpgradePanelProps {
  era: HouseEra;
  selectedZone: HouseZoneId;
  installedUpgrades: string[];
  budget: number;
  actionsLeft: number;
  event: YearEvent;
  incomeTier: IncomeTier;
  fundingMode: FundingMode;
  onChangeFundingMode?: (mode: FundingMode) => void;
  onInstall: (upgrade: UpgradeDefinition) => void;
  onOpenLoanModal: () => void;
  showAllZones?: boolean;
  onSelectZone?: (zone: HouseZoneId) => void;
}

export function UpgradePanel({
  era,
  selectedZone,
  installedUpgrades,
  budget,
  actionsLeft,
  event,
  incomeTier,
  fundingMode,
  onChangeFundingMode,
  onInstall,
  onOpenLoanModal,
  showAllZones = false,
  onSelectZone,
}: UpgradePanelProps) {
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);
  const currentBreakdown = calculateEnergyBreakdown(era, installedUpgrades, event);
  const activeHeatingId = getActiveHeatingUpgradeId(installedUpgrades);
  const upgradesToShow = showAllZones
    ? UPGRADES
    : UPGRADES.filter((u) => u.zone === selectedZone);

  const renderCard = (up: UpgradeDefinition) => {
    const isInstalledExact = installedUpgrades.includes(up.id);
    const isSupersededHeating =
      isInstalledExact && Boolean(up.setHeating) && activeHeatingId !== null && up.id !== activeHeatingId;
    const isInstalled = isInstalledExact && !isSupersededHeating;
    const isSuperseded =
      isSupersededHeating ||
      (!isInstalledExact &&
        UPGRADES.some(
          (other) => installedUpgrades.includes(other.id) && other.replaces?.includes(up.id)
        ));
    const missingReq = (up.requires ?? []).find((reqId) => !installedUpgrades.includes(reqId));
    const reqName = missingReq
      ? UPGRADES.find((u) => u.id === missingReq)?.name ?? missingReq
      : null;

    const subsidy = computeSubsidyDetails(up, installedUpgrades, era, event, incomeTier, fundingMode);
    const simulatedInstalled = isInstalled ? installedUpgrades : [...installedUpgrades, up.id];
    const projected = calculateEnergyBreakdown(era, simulatedInstalled, event);
    const annualSavingDelta = currentBreakdown.annualNetEnergyCostEur - projected.annualNetEnergyCostEur;
    const paybackYears =
      annualSavingDelta > 40 ? (subsidy.netCost / annualSavingDelta).toFixed(1).replace('.', ',') : null;

    const needsSlot = up.actionCost > actionsLeft;
    const cannotAfford = subsidy.netCost > budget;
    const canInstall = !isInstalled && !isSuperseded && !missingReq && !needsSlot && !cannotAfford;

    const hasIsfpPotential =
      !subsidy.usedTaxBonus &&
      up.isfpEligible &&
      !installedUpgrades.includes('isfp_audit') &&
      !isInstalled &&
      !isSuperseded;

    const hasCapApplied = subsidy.eligibleCost < up.grossCost && subsidy.grantAmount > 0;

    return (
      <div
        key={up.id}
        className={`rounded-xl border p-4 transition-colors ${
          isInstalled
            ? 'bg-[#EEF5F1] border-[#BFD9CB]'
            : isSuperseded
            ? 'bg-[#F0EFEA] border-[#DFDDD5] opacity-75'
            : 'bg-[#FAF9F5] border-[#DDDAD0]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5E6770] mb-0.5">
              <span>{up.germanTerm}</span>
              <span className="text-[#C8C4B8]" aria-hidden="true">·</span>
              <span>{up.actionCost === 0 ? 'Sofortmaßnahme' : '1 Bauprojekt'}</span>
            </div>
            <h4 className="font-display font-semibold text-base text-[#1A2128] leading-snug">
              {up.name}
            </h4>
          </div>
          {isInstalled && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B6B4A] shrink-0">
              <Check className="w-3.5 h-3.5" />
              Umgesetzt
            </span>
          )}
          {isSuperseded && (
            <span className="text-xs text-[#68717A] shrink-0">Ersetzt</span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[#4D565F] mt-2">{up.shortDesc}</p>

        {/* Financial & Impact Grid */}
        {!isInstalled && !isSuperseded && (
          <div className="mt-3.5 pt-3 border-t border-[#E6E3DA] grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <div className="text-[#68717A]">
                {subsidy.usedTaxBonus ? 'Netto inkl. Steuerbonus' : 'Eigenanteil nach Förderung'}
              </div>
              <div className="font-mono font-semibold text-sm tabular-nums text-[#1A2128]">
                {formatEur(subsidy.netCost)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#1B6B4A]">
                {subsidy.grantAmount > 0
                  ? `-${formatEur(subsidy.grantAmount)} (${Math.round(subsidy.totalRate * 100)} % ${subsidy.programLabel})`
                  : '0 % MwSt. (kein Zuschuss)'}
              </div>
              {hasCapApplied && (
                <div className="text-[10px] font-mono tabular-nums text-[#68717A] mt-0.5">
                  Förderfähig bis max. {formatEur(subsidy.eligibleCost)}
                </div>
              )}
              {subsidy.usedTaxBonus && (
                <div className="text-[10px] text-[#68717A] mt-0.5">
                  Erstattung über 3 Jahre (EStG)
                </div>
              )}
            </div>

            <div>
              <div className="text-[#68717A]">Geschätzte Wirkung</div>
              <div className="font-mono font-semibold text-sm tabular-nums text-[#1A2128]">
                {annualSavingDelta > 0
                  ? `${formatEur(annualSavingDelta)}/Jahr gespart`
                  : up.isIsfpPlan
                  ? '+5 % Hüllen-Bonus'
                  : 'Komfort & Raumluft'}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#525C66]">
                {paybackYears
                  ? `Amortisation ca. ${paybackYears} J.`
                  : projected.energyClass !== currentBreakdown.energyClass
                  ? `Klasse ${currentBreakdown.energyClass} -> ${projected.energyClass}`
                  : `CO₂ ${projected.co2TonsPerYear.toFixed(1).replace('.', ',')} t/Jahr`}
              </div>
            </div>
          </div>
        )}

        {/* Synergy / Advisory Hint */}
        {!isInstalled && !isSuperseded && (
          <div className="mt-3 text-[11px] leading-relaxed text-[#525C66] flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 mt-0.5 text-[#1B6B4A] shrink-0" />
            <span>
              {hasIsfpPotential ? (
                <>
                  Tipp: Erst den <strong className="font-medium text-[#1A2128]">Sanierungsfahrplan (iSFP)</strong> erstellen für +5 % Zusatzförderung (+{formatEur(Math.round(up.grossCost * 0.05))}).{' '}
                </>
              ) : null}
              {up.educationNote}
            </span>
          </div>
        )}

        {/* Official Funding Guide Link */}
        {(() => {
          const guide = getFundingGuideForUpgrade(up.subsidyProgram, up.isIsfpPlan);
          const isOpen = openGuideId === up.id;
          return (
            <div className="mt-2.5 pt-2 border-t border-[#ECEAE2]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <a
                  href={guide.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1B6B4A] hover:underline"
                >
                  Förderung beantragen ({guide.linkLabel})
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => setOpenGuideId(isOpen ? null : up.id)}
                  className="text-[#5E6770] hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isOpen ? 'Anleitung schließen' : 'Wie geht das?'}
                </button>
              </div>
              {isOpen && (
                <div className="mt-2 p-2.5 rounded-lg bg-[#F4F2EC] text-[11px] leading-relaxed text-[#454E57]">
                  <div className="font-medium text-[#1A2128] mb-0.5">{guide.title}</div>
                  <p>{guide.howToApply}</p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Bonus Breakdown Line when eligible */}
        {!isInstalled && !isSuperseded && !subsidy.usedTaxBonus && (subsidy.isfpBonus > 0 || subsidy.speedBonus > 0 || subsidy.incomeBonus > 0 || subsidy.eventBonus > 0) && (
          <div className="mt-2 text-[11px] font-mono text-[#1B6B4A] tabular-nums">
            Förderung: {Math.round(subsidy.baseRate * 100)} % Basis
            {subsidy.speedBonus > 0 ? ` + ${Math.round(subsidy.speedBonus * 100)} % Tempo` : ''}
            {subsidy.incomeBonus > 0 ? ` + ${Math.round(subsidy.incomeBonus * 100)} % Einkommen` : ''}
            {subsidy.isfpBonus > 0 ? ` + ${Math.round(subsidy.isfpBonus * 100)} % iSFP` : ''}
            {subsidy.eventBonus > 0 ? ` + ${Math.round(subsidy.eventBonus * 100)} % Bund` : ''}
            {subsidy.baseRate + subsidy.speedBonus + subsidy.incomeBonus + subsidy.isfpBonus + subsidy.eventBonus > subsidy.totalRate
              ? ` (gedeckelt auf ${Math.round(subsidy.totalRate * 100)} %)`
              : ''}
          </div>
        )}

        {/* Action Button */}
        {!isInstalled && !isSuperseded && (
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              disabled={!canInstall}
              onClick={() => onInstall(up)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                canInstall
                  ? 'bg-[#1B6B4A] text-white hover:bg-[#15573C] cursor-pointer'
                  : 'bg-[#E5E2D9] text-[#6B737C] cursor-not-allowed'
              }`}
            >
              {missingReq ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  Benötigt {reqName}
                </>
              ) : needsSlot ? (
                'Nur zwei Bauprojekte im Jahr erlaubt'
              ) : cannotAfford ? (
                `Es fehlen ${formatEur(subsidy.netCost - budget)}`
              ) : (
                <>
                  Für {formatEur(subsidy.netCost)} umsetzen
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            {cannotAfford && !missingReq && !needsSlot && (
              <button
                type="button"
                onClick={onOpenLoanModal}
                className="py-2.5 px-3 rounded-lg text-xs font-medium border border-[#1B6B4A] text-[#1B6B4A] hover:bg-[#1B6B4A]/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                KfW-Kredit
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  if (showAllZones) {
    return (
      <div className="space-y-6 animate-panel-in">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#DDDAD0]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1A2128]">
              Maßnahmenkatalog
            </h2>
            <p className="text-sm text-[#525C66] mt-1">
              Vergleichen Sie alle förderfähigen Dämm-, Heizungs-, Solar- und Lüftungsmaßnahmen inklusive aktueller KfW-, BAFA- und Steuerbonus-Regeln.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {onChangeFundingMode && (
              <div className="flex items-center gap-1 bg-[#E9E6DD] p-1 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => onChangeFundingMode('grant')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    fundingMode === 'grant'
                      ? 'bg-[#FAF9F5] text-[#1A2128] shadow-xs'
                      : 'text-[#525C66] hover:text-[#1A2128]'
                  }`}
                >
                  BAFA-Zuschuss
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFundingMode('tax_bonus')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    fundingMode === 'tax_bonus'
                      ? 'bg-[#FAF9F5] text-[#1A2128] shadow-xs'
                      : 'text-[#525C66] hover:text-[#1A2128]'
                  }`}
                >
                  § 35c EStG (20 %)
                </button>
              </div>
            )}
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#3F4852]">
              <span>Budget {formatEur(budget)}</span>
              <span className="text-[#C8C4B8]" aria-hidden="true">·</span>
              <span>{actionsLeft} Bauprojekt{actionsLeft === 1 ? '' : 'e'} frei</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {upgradesToShow.map(renderCard)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 animate-panel-in">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-[#68717A]">{ZONE_META[selectedZone].germanLabel}</div>
          <h3 className="font-display font-semibold text-xl text-[#1A2128] leading-tight">
            {ZONE_META[selectedZone].label}
          </h3>
          <p className="text-xs text-[#525C66] mt-1 leading-relaxed">
            {ZONE_META[selectedZone].summary}
          </p>
          {selectedZone === 'heating' && (
            <div className="mt-1.5 text-xs font-mono tabular-nums text-[#1A2128]">
              Vorlauf ca. <strong>{currentBreakdown.flowTemperatureC} °C</strong>
              <span className="text-[#C8C4B8] mx-1.5" aria-hidden="true">·</span>
              <span className={currentBreakdown.flowTemperatureC <= 45 ? 'text-[#1B6B4A]' : 'text-[#9A5B13]'}>
                {currentBreakdown.flowTemperatureC <= 42
                  ? 'Ideal für Wärmepumpe'
                  : currentBreakdown.flowTemperatureC <= 50
                  ? 'Gut geeignet'
                  : 'Erst dämmen / abgleichen'}
              </span>
            </div>
          )}
        </div>
        {onSelectZone && selectedZone !== 'ventilation' && !installedUpgrades.includes('isfp_audit') && fundingMode === 'grant' && (
          <button
            type="button"
            onClick={() => onSelectZone('ventilation')}
            className="text-xs font-medium text-[#1B6B4A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            iSFP +5 % holen
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {upgradesToShow.map(renderCard)}
      </div>
    </div>
  );
}
