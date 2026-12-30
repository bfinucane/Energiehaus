/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, ArrowRight, RotateCcw, Home, Percent } from 'lucide-react';
import { HOUSE_ERAS, YEAR_EVENTS } from './game/data';
import {
  calculateEnergyBreakdown,
  calculateFinalScore,
  computeSubsidyDetails,
  createKfwLoan,
  createNewGameState,
  formatEur,
} from './game/simulation';
import {
  clearAllLocalData,
  clearSavedGame,
  loadBestRuns,
  loadGameState,
  recordBestRun,
  saveGameState,
} from './game/storage';
import { soundEngine } from './game/audio';
import {
  ActiveView,
  FundingMode,
  GameState,
  HouseEraId,
  HouseZoneId,
  IncomeTier,
  SavedBestRun,
  UpgradeDefinition,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { EnergieAusweisBar } from './components/EnergieAusweisBar';
import { HouseCutaway } from './components/HouseCutaway';
import { UpgradePanel } from './components/UpgradePanel';
import { ReportsView } from './components/ReportsView';
import { EndGameModal } from './components/EndGameModal';
import { LoanModal } from './components/LoanModal';
import { LegalModal, LegalTab } from './components/LegalModal';

export default function App() {
  const [selectedStartEra, setSelectedStartEra] = useState<HouseEraId>('siedlungshaus_1978');
  const [selectedIncomeTier, setSelectedIncomeTier] = useState<IncomeTier>('mid');
  const [savedGameExists, setSavedGameExists] = useState<boolean>(() => Boolean(loadGameState()));
  const [bestRuns, setBestRuns] = useState<SavedBestRun[]>(() => loadBestRuns());
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const [state, setState] = useState<GameState>(() => ({
    ...createNewGameState('siedlungshaus_1978', true, 'mid', 'grant'),
    phase: 'TITLE_MENU',
  }));

  // Auto-save whenever active game changes
  useEffect(() => {
    if (state.phase === 'PLAYING') {
      saveGameState(state);
      setSavedGameExists(true);
    }
  }, [state]);

  // Auto-dismiss transient feedback toast
  useEffect(() => {
    if (!state.lastActionToast) return;
    const timer = window.setTimeout(() => {
      setState((prev) =>
        prev.lastActionToast?.id === state.lastActionToast?.id
          ? { ...prev, lastActionToast: null }
          : prev
      );
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [state.lastActionToast]);

  const era = HOUSE_ERAS[state.eraId];
  const breakdown = useMemo(
    () => calculateEnergyBreakdown(era, state.installedUpgrades, state.currentEvent),
    [era, state.installedUpgrades, state.currentEvent]
  );

  const handleStartNew = (
    eraId: HouseEraId = selectedStartEra,
    incomeTier: IncomeTier = state.phase === 'PLAYING' ? state.incomeTier : selectedIncomeTier
  ) => {
    soundEngine.playClick(state.soundEnabled);
    clearSavedGame();
    const fresh = createNewGameState(eraId, state.soundEnabled, incomeTier, 'grant');
    setState(fresh);
    setSavedGameExists(true);
  };

  const handleResume = () => {
    const saved = loadGameState();
    if (saved) {
      soundEngine.playClick(saved.soundEnabled);
      setState({
        ...saved,
        incomeTier: saved.incomeTier ?? 'mid',
        fundingMode: saved.fundingMode ?? 'grant',
        loans: (saved.loans ?? []).map((loan) => ({
          ...loan,
          program: loan.program ?? 'KfW 359',
        })),
        phase: 'PLAYING',
      });
    }
  };

  const handleChangeIncomeTier = (tier: IncomeTier) => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({
      ...prev,
      incomeTier: tier,
      lastActionToast: {
        id: Date.now(),
        message:
          tier === 'low'
            ? 'Einkommen ≤ 40.000 €: +30 % KfW-458-Bonus & KfW 358 (1,2 %)'
            : tier === 'mid'
            ? 'Einkommen 40–90.000 €: KfW 358 Ergänzungskredit (1,2 %)'
            : 'Einkommen > 90.000 €: KfW 359 Ergänzungskredit (2,4 %)',
        tone: 'info',
      },
    }));
  };

  const handleChangeFundingMode = (mode: FundingMode) => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({
      ...prev,
      fundingMode: mode,
      lastActionToast: {
        id: Date.now(),
        message:
          mode === 'tax_bonus'
            ? '§ 35c EStG aktiv: 20 % Steuerbonus über 3 Jahre (Hülle & Lüftung)'
            : 'BAFA-Zuschuss aktiv: 15 % Grundförderung (+5 % mit iSFP)',
        tone: 'info',
      },
    }));
  };

  const handleReturnTitle = () => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({ ...prev, phase: 'TITLE_MENU' }));
  };

  const handleSelectZone = (zone: HouseZoneId) => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({ ...prev, selectedZone: zone }));
  };

  const handleToggleThermal = () => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({ ...prev, thermalView: !prev.thermalView }));
  };

  const handleSetView = (view: ActiveView) => {
    soundEngine.playClick(state.soundEnabled);
    setState((prev) => ({ ...prev, activeView: view }));
  };

  const handleToggleSound = () => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleClearAllLocalData = () => {
    clearAllLocalData();
    setSavedGameExists(false);
    setBestRuns([]);
  };

  const handleInstallUpgrade = (upgrade: UpgradeDefinition) => {
    setState((prev) => {
      if (prev.installedUpgrades.includes(upgrade.id)) return prev;
      if (upgrade.actionCost > prev.actionsLeft) return prev;
      const currentEra = HOUSE_ERAS[prev.eraId];
      const subsidy = computeSubsidyDetails(
        upgrade,
        prev.installedUpgrades,
        currentEra,
        prev.currentEvent,
        prev.incomeTier,
        prev.fundingMode
      );
      if (subsidy.netCost > prev.budget) {
        soundEngine.playWarning(prev.soundEnabled);
        return prev;
      }

      soundEngine.playInstall(prev.soundEnabled);

      const nextInstalled = [...prev.installedUpgrades, upgrade.id];
      const newBreakdown = calculateEnergyBreakdown(currentEra, nextInstalled, prev.currentEvent);
      const warningMsg =
        newBreakdown.moldRisk && !prev.installedUpgrades.includes('ventilation_hrv')
          ? ' Schimmelrisiko erkannt – Lüftungsanlage mit WRG empfohlen.'
          : '';

      const grantDetail =
        subsidy.grantAmount > 0
          ? `${subsidy.programLabel} übernahm ${formatEur(subsidy.grantAmount)} (${Math.round(
              subsidy.totalRate * 100
            )} %).`
          : 'Steckerfertig mit 0 % MwSt. umgesetzt.';

      return {
        ...prev,
        budget: prev.budget - subsidy.netCost,
        actionsLeft: prev.actionsLeft - upgrade.actionCost,
        installedUpgrades: nextInstalled,
        cumulativeGrossSpent: prev.cumulativeGrossSpent + upgrade.grossCost,
        cumulativeSubsidies: prev.cumulativeSubsidies + subsidy.grantAmount,
        logs: [
          {
            id: `up-${prev.year}-${upgrade.id}-${Date.now()}`,
            year: prev.year,
            type: 'upgrade',
            title: `${upgrade.name} umgesetzt`,
            detail: `${grantDetail} Neue Klasse: ${newBreakdown.energyClass}.${warningMsg}`,
            amountEur: -subsidy.netCost,
          },
          ...prev.logs,
        ],
        lastActionToast: {
          id: Date.now(),
          message:
            subsidy.grantAmount > 0
              ? `${upgrade.name} umgesetzt · Klasse ${newBreakdown.energyClass} (${formatEur(
                  subsidy.grantAmount
                )} ${subsidy.usedTaxBonus ? 'Steuerbonus' : 'Förderung'})`
              : `${upgrade.name} umgesetzt · Klasse ${newBreakdown.energyClass}`,
          tone: newBreakdown.moldRisk ? 'warning' : 'success',
        },
      };
    });
  };

  const handleTakeLoan = (amount: number) => {
    setState((prev) => {
      soundEngine.playClick(prev.soundEnabled);
      const loan = createKfwLoan(amount, prev.year, prev.incomeTier);
      const rateText = `${(loan.interestRate * 100).toFixed(1).replace('.', ',')} %`;
      return {
        ...prev,
        budget: prev.budget + amount,
        loans: [...prev.loans, loan],
        logs: [
          {
            id: `loan-${Date.now()}`,
            year: prev.year,
            type: 'finance',
            title: `${loan.label} bewilligt`,
            detail: `Zu ${rateText} Zins aufgenommen. Jahresrate ${formatEur(loan.annualPayment)} über 6 Jahre.`,
            amountEur: amount,
          },
          ...prev.logs,
        ],
        lastActionToast: {
          id: Date.now(),
          message: `${formatEur(amount)} ${loan.program} Kredit dem Budget hinzugefügt`,
          tone: 'info',
        },
      };
    });
  };

  const handleRepayLoan = (loanId: string) => {
    setState((prev) => {
      const target = prev.loans.find((l) => l.id === loanId);
      if (!target || prev.budget < target.remainingBalance) return prev;
      soundEngine.playInstall(prev.soundEnabled);
      return {
        ...prev,
        budget: prev.budget - target.remainingBalance,
        loans: prev.loans.filter((l) => l.id !== loanId),
        logs: [
          {
            id: `repay-${Date.now()}`,
            year: prev.year,
            type: 'finance',
            title: `${target.label} vorzeitig abgelöst`,
            detail: 'Kredit vollständig getilgt – keine weiteren Jahresraten.',
            amountEur: -target.remainingBalance,
          },
          ...prev.logs,
        ],
        lastActionToast: {
          id: Date.now(),
          message: `${target.label} abgelöst`,
          tone: 'success',
        },
      };
    });
  };

  const handleAdvanceYear = () => {
    setState((prev) => {
      const currentEra = HOUSE_ERAS[prev.eraId];
      const currentEnergy = calculateEnergyBreakdown(
        currentEra,
        prev.installedUpgrades,
        prev.currentEvent
      );

      // Process annual loan repayments
      let totalLoanPayment = 0;
      const updatedLoans = prev.loans
        .map((loan) => {
          const interest = Math.round(loan.remainingBalance * loan.interestRate);
          const principalPaid = Math.min(
            loan.remainingBalance,
            Math.max(0, loan.annualPayment - interest)
          );
          const actualPayment = principalPaid + interest;
          totalLoanPayment += actualPayment;
          return {
            ...loan,
            remainingBalance: Math.max(0, loan.remainingBalance - principalPaid),
            yearsRemaining: Math.max(0, loan.yearsRemaining - 1),
          };
        })
        .filter((l) => l.remainingBalance > 0 && l.yearsRemaining > 0);

      const annualIncome = currentEra.annualSavingsContribution;
      const energyBill = currentEnergy.annualNetEnergyCostEur;
      const endingBudget = prev.budget + annualIncome - energyBill - totalLoanPayment;
      const co2SavedThisYear = Math.max(
        0,
        currentEnergy.baselineCo2TonsPerYear - currentEnergy.co2TonsPerYear
      );

      const snapshot = {
        year: prev.year,
        calendarYear: prev.startCalendarYear + prev.year - 1,
        eventTitle: prev.currentEvent.title,
        weather: prev.currentEvent.weather,
        annualEnergyCostEur: energyBill,
        baselineCostEur: currentEnergy.baselineCostAtCurrentPricesEur,
        specificDemandKwhM2: currentEnergy.specificDemandKwhM2,
        energyClass: currentEnergy.energyClass,
        co2Tons: currentEnergy.co2TonsPerYear,
        budgetEnd: endingBudget,
        upgradesInstalledCount: prev.installedUpgrades.length,
        propertyValue: currentEnergy.estimatedPropertyValue,
      };

      const nextCumulativeEnergy = prev.cumulativeEnergyCost + energyBill;
      const nextCumulativeBaseline =
        prev.cumulativeBaselineCost + currentEnergy.baselineCostAtCurrentPricesEur;
      const nextCumulativeCo2Saved = prev.cumulativeCo2SavedTons + co2SavedThisYear;

      const summaryLog = {
        id: `yr-end-${prev.year}`,
        year: prev.year,
        type: 'finance' as const,
        title: `Jahr ${prev.year} abgeschlossen (${prev.startCalendarYear + prev.year - 1})`,
        detail: `Energiekosten ${formatEur(energyBill)} · Sparrate +${formatEur(annualIncome)}${
          totalLoanPayment > 0 ? ` · Kreditrate -${formatEur(totalLoanPayment)}` : ''
        }.`,
        amountEur: annualIncome - energyBill - totalLoanPayment,
      };

      // Check end of 10-year horizon
      if (prev.year >= prev.maxYears) {
        soundEngine.playVictory(prev.soundEnabled);
        clearSavedGame();
        setSavedGameExists(false);

        const finishedState: GameState = {
          ...prev,
          phase: 'GAME_OVER',
          budget: endingBudget,
          loans: updatedLoans,
          history: [...prev.history, snapshot],
          logs: [summaryLog, ...prev.logs],
          cumulativeEnergyCost: nextCumulativeEnergy,
          cumulativeBaselineCost: nextCumulativeBaseline,
          cumulativeCo2SavedTons: nextCumulativeCo2Saved,
          lastActionToast: null,
        };

        const finalScore = calculateFinalScore(finishedState);
        const saved = recordBestRun({
          eraId: prev.eraId,
          eraName: currentEra.germanTitle,
          score: finalScore.totalScore,
          finalClass: currentEnergy.energyClass,
          finalKwhM2: currentEnergy.specificDemandKwhM2,
          totalSavingsEur: nextCumulativeBaseline - nextCumulativeEnergy,
          co2SavedTons: nextCumulativeCo2Saved,
          date: new Date().toLocaleDateString('de-DE'),
        });
        setBestRuns(saved);

        return finishedState;
      }

      // Advance to next year
      soundEngine.playYearAdvance(prev.soundEnabled);
      const nextYear = prev.year + 1;
      const nextEvent = YEAR_EVENTS[nextYear - 1] ?? YEAR_EVENTS[YEAR_EVENTS.length - 1];

      return {
        ...prev,
        year: nextYear,
        budget: endingBudget,
        actionsLeft: prev.maxActionsPerYear,
        loans: updatedLoans,
        currentEvent: nextEvent,
        history: [...prev.history, snapshot],
        logs: [
          {
            id: `ev-${nextYear}`,
            year: nextYear,
            type: 'event',
            title: nextEvent.title,
            detail: nextEvent.description,
          },
          summaryLog,
          ...prev.logs,
        ],
        cumulativeEnergyCost: nextCumulativeEnergy,
        cumulativeBaselineCost: nextCumulativeBaseline,
        cumulativeCo2SavedTons: nextCumulativeCo2Saved,
        lastActionToast: {
          id: Date.now(),
          message: `Jahr ${nextYear}: ${nextEvent.title} · Budget ${formatEur(endingBudget)}`,
          tone: nextEvent.weather === 'price_spike' || nextEvent.weather === 'cold_snap' ? 'warning' : 'info',
        },
      };
    });
  };

  // === TITLE MENU SCREEN ===
  if (state.phase === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          selectedEra={selectedStartEra}
          onSelectEra={(id) => {
            soundEngine.playClick(state.soundEnabled);
            setSelectedStartEra(id);
          }}
          selectedIncomeTier={selectedIncomeTier}
          onSelectIncomeTier={(tier) => {
            soundEngine.playClick(state.soundEnabled);
            setSelectedIncomeTier(tier);
          }}
          onStart={() => handleStartNew(selectedStartEra, selectedIncomeTier)}
          hasSavedGame={savedGameExists}
          onResume={handleResume}
          bestRuns={bestRuns}
          onOpenLegal={(tab) => setLegalTab(tab)}
        />
        {legalTab && (
          <LegalModal
            initialTab={legalTab}
            onClose={() => setLegalTab(null)}
            onClearLocalData={handleClearAllLocalData}
          />
        )}
      </>
    );
  }

  // === END GAME / FINAL ASSESSMENT ===
  if (state.phase === 'GAME_OVER') {
    return (
      <EndGameModal
        state={state}
        onPlayAgain={() => handleStartNew(state.eraId)}
        onReturnTitle={handleReturnTitle}
      />
    );
  }

  // === ACTIVE PLAY VIEW ===
  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'overview', label: 'Übersicht' },
    { id: 'renovate', label: 'Katalog' },
    { id: 'reports', label: 'Bilanz' },
    { id: 'log', label: 'Verlauf' },
  ];

  const logTypeLabel = (type: string): string => {
    if (type === 'upgrade') return 'Maßnahme';
    if (type === 'finance') return 'Finanzen';
    if (type === 'advisory') return 'Beratung';
    if (type === 'warning') return 'Hinweis';
    return 'Ereignis';
  };

  const totalDebt = state.loans.reduce((sum, l) => sum + l.remainingBalance, 0);

  return (
    <div className="min-h-screen drafting-paper flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full max-w-[1380px] mx-auto px-5 md:px-7 py-4 flex items-center justify-between gap-8 border-b border-[#DDDAD0]">
        {/* Zone 1: Single brand wordmark */}
        <button
          type="button"
          onClick={handleReturnTitle}
          className="font-display font-bold text-xl tracking-tight text-[#1A2128] whitespace-nowrap shrink-0 cursor-pointer"
        >
          EnergieHaus
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="flex items-center gap-5 md:gap-7 overflow-x-auto" aria-label="Hauptnavigation">
          {navItems.map((item) => {
            const active = state.activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSetView(item.id)}
                className={`text-sm font-medium pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#1A2128] border-[#1B6B4A]'
                    : 'text-[#606972] border-transparent hover:text-[#1A2128]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleAdvanceYear}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B6B4A] text-white text-sm font-medium hover:bg-[#15573C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {state.year >= state.maxYears ? 'Plan abschließen' : `Jahr ${state.year} beenden`}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-5 md:px-7 py-5 space-y-5">
        {/* Compact Key Game Metrics Strip (no pill clutter) */}
        <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
            <div>
              <div className="text-[11px] text-[#68717A]">Zeitraum</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#1A2128]">
                Jahr {state.year} / {state.maxYears}{' '}
                <span className="font-normal text-[#68717A]">
                  ({state.startCalendarYear + state.year - 1})
                </span>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#68717A]">Budget</div>
              <div className={`font-mono text-sm font-semibold tabular-nums ${state.budget < 0 ? 'text-[#B91C1C]' : 'text-[#1A2128]'}`}>
                {formatEur(state.budget)}
                {totalDebt > 0 && (
                  <span className="font-normal text-[#68717A]"> · -{formatEur(totalDebt)} Kredit</span>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#68717A]">Bauprojekte</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#1A2128]">
                {state.actionsLeft} / {state.maxActionsPerYear} frei
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#68717A]">Energiekosten / Jahr</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#1A2128]">
                {formatEur(breakdown.annualNetEnergyCostEur)}/Jahr
                {breakdown.annualSavingsVsBaselineEur > 0 && (
                  <span className="font-normal text-[#1B6B4A]">
                    {' '}· spare {formatEur(breakdown.annualSavingsVsBaselineEur)}
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#68717A]">Komfort</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#1A2128]">
                {breakdown.comfortScore} / 100
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#68717A]">CO₂ / Jahr</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#1A2128]">
                {breakdown.co2TonsPerYear.toFixed(1).replace('.', ',')} t
              </div>
            </div>
          </div>

          {/* Utility Controls kept cleanly in workspace toolbar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLoanModalOpen(true)}
              className="px-3 py-1.5 rounded-md border border-[#C9C5B9] text-xs font-medium text-[#1A2128] hover:bg-[#ECEAE2] transition-colors whitespace-nowrap cursor-pointer"
            >
              KfW-Kredit
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={state.soundEnabled ? 'Ton ausschalten' : 'Ton einschalten'}
              className="p-1.5 rounded-md border border-[#C9C5B9] text-[#525C66] hover:text-[#1A2128] hover:bg-[#ECEAE2] transition-colors cursor-pointer"
            >
              {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleStartNew(state.eraId)}
              aria-label="Aktuelles Haus neu starten"
              title="Aktuelles Haus neu starten"
              className="p-1.5 rounded-md border border-[#C9C5B9] text-[#525C66] hover:text-[#1A2128] hover:bg-[#ECEAE2] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReturnTitle}
              aria-label="Haus wechseln"
              title="Haus wechseln"
              className="p-1.5 rounded-md border border-[#C9C5B9] text-[#525C66] hover:text-[#1A2128] hover:bg-[#ECEAE2] transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Transient feedback banner */}
        {state.lastActionToast && (
          <div
            className={`px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between gap-3 animate-panel-in ${
              state.lastActionToast.tone === 'success'
                ? 'bg-[#1B6B4A] text-white'
                : state.lastActionToast.tone === 'warning'
                ? 'bg-[#B45309] text-white'
                : 'bg-[#1A2128] text-white'
            }`}
          >
            <span>{state.lastActionToast.message}</span>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, lastActionToast: null }))}
              className="text-white/80 hover:text-white underline text-xs cursor-pointer"
            >
              Schließen
            </button>
          </div>
        )}

        {/* Current Year Event Strip */}
        <div className="px-4 py-3 rounded-xl bg-[#ECEAE2] border border-[#DDDAD0] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-[#1A2128]">
              {state.currentEvent.title}
            </span>
            <span className="text-[#B5B0A3]" aria-hidden="true">·</span>
            <span className="text-[#4D565F]">{state.currentEvent.description}</span>
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-[#3F4852] shrink-0">
            <span>CO₂ {state.currentEvent.co2PricePerTon} €/t</span>
            <span className="text-[#B5B0A3]" aria-hidden="true">·</span>
            <span>+{formatEur(era.annualSavingsContribution)}/Jahr Sparrate</span>
            {state.currentEvent.extraGrantBonus && (
              <>
                <span className="text-[#B5B0A3]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#1B6B4A] font-semibold">
                  <Percent className="w-3 h-3" />
                  +5 % Förderbonus
                </span>
              </>
            )}
          </div>
        </div>

        {/* Authentic German Energieausweis Rating Bar */}
        <EnergieAusweisBar
          kwhPerM2={breakdown.specificDemandKwhM2}
          energyClass={breakdown.energyClass}
        />

        {/* === MAIN ROUTE CONTENT === */}
        {state.activeView === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive House Cross-Section Stage (7 cols ~ 60%+) */}
            <div className="lg:col-span-7 xl:col-span-8">
              <HouseCutaway
                era={era}
                installedUpgrades={state.installedUpgrades}
                breakdown={breakdown}
                selectedZone={state.selectedZone}
                onSelectZone={handleSelectZone}
                thermalView={state.thermalView}
                onToggleThermal={handleToggleThermal}
                weather={state.currentEvent.weather}
              />
            </div>

            {/* Right Zone Control & Upgrade Deck (5 cols) */}
            <div className="lg:col-span-5 xl:col-span-4">
              <UpgradePanel
                era={era}
                selectedZone={state.selectedZone}
                installedUpgrades={state.installedUpgrades}
                budget={state.budget}
                actionsLeft={state.actionsLeft}
                event={state.currentEvent}
                incomeTier={state.incomeTier}
                fundingMode={state.fundingMode}
                onChangeFundingMode={handleChangeFundingMode}
                onInstall={handleInstallUpgrade}
                onOpenLoanModal={() => setLoanModalOpen(true)}
                onSelectZone={handleSelectZone}
              />
            </div>
          </div>
        )}

        {state.activeView === 'renovate' && (
          <UpgradePanel
            era={era}
            selectedZone={state.selectedZone}
            installedUpgrades={state.installedUpgrades}
            budget={state.budget}
            actionsLeft={state.actionsLeft}
            event={state.currentEvent}
            incomeTier={state.incomeTier}
            fundingMode={state.fundingMode}
            onChangeFundingMode={handleChangeFundingMode}
            onInstall={handleInstallUpgrade}
            onOpenLoanModal={() => setLoanModalOpen(true)}
            showAllZones
          />
        )}

        {state.activeView === 'reports' && (
          <ReportsView
            state={state}
            breakdown={breakdown}
            onTakeLoan={handleTakeLoan}
            onRepayLoan={handleRepayLoan}
            onChangeIncomeTier={handleChangeIncomeTier}
            onChangeFundingMode={handleChangeFundingMode}
          />
        )}

        {state.activeView === 'log' && (
          <div className="space-y-4 animate-panel-in">
            <div className="pb-3 border-b border-[#DDDAD0]">
              <h2 className="font-display text-2xl font-semibold text-[#1A2128]">
                Sanierungs-Tagebuch
              </h2>
              <p className="text-sm text-[#525C66] mt-1">
                Chronologische Übersicht aller Maßnahmen, KfW-Förderungen, Wetterereignisse und Jahresabschlüsse.
              </p>
            </div>
            <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl divide-y divide-[#ECEAE2]">
              {state.logs.map((entry) => (
                <div key={entry.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#68717A] mb-0.5">
                      <span className="font-mono tabular-nums">
                        Jahr {entry.year} ({state.startCalendarYear + entry.year - 1})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{logTypeLabel(entry.type)}</span>
                    </div>
                    <div className="font-medium text-sm text-[#1A2128]">{entry.title}</div>
                    <div className="text-xs text-[#525C66] mt-0.5 leading-relaxed">
                      {entry.detail}
                    </div>
                  </div>
                  {typeof entry.amountEur === 'number' && (
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        entry.amountEur >= 0 ? 'text-[#1B6B4A]' : 'text-[#1A2128]'
                      }`}
                    >
                      {entry.amountEur >= 0 ? `+${formatEur(entry.amountEur)}` : formatEur(entry.amountEur)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="w-full max-w-[1380px] mx-auto px-5 md:px-7 py-4 border-t border-[#DDDAD0] text-xs text-[#68717A] flex flex-wrap items-center justify-between gap-3">
        <span>EnergieHaus · Alle Werte sind unverbindliche Simulations- und Richtwerte.</span>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setLegalTab('impressum')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Impressum
          </button>
          <button
            type="button"
            onClick={() => setLegalTab('datenschutz')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Datenschutz
          </button>
          <button
            type="button"
            onClick={() => setLegalTab('hinweis')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Hinweis
          </button>
          <button
            type="button"
            onClick={() => setLegalTab('go_live')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Veröffentlichung
          </button>
        </div>
      </footer>

      {loanModalOpen && (
        <LoanModal
          currentBudget={state.budget}
          incomeTier={state.incomeTier}
          onBorrow={handleTakeLoan}
          onClose={() => setLoanModalOpen(false)}
        />
      )}

      {legalTab && (
        <LegalModal
          initialTab={legalTab}
          onClose={() => setLegalTab(null)}
          onClearLocalData={handleClearAllLocalData}
        />
      )}
    </div>
  );
}
