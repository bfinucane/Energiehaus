import { HOUSE_ERAS, YEAR_EVENTS } from '../game/data';
import {
  calculateEnergyBreakdown,
  calculateFinalScore,
  formatEur,
} from '../game/simulation';
import { GameState } from '../game/types';
import { EnergieAusweisBar } from './EnergieAusweisBar';
import { RotateCcw, Award } from 'lucide-react';

interface EndGameModalProps {
  state: GameState;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export function EndGameModal({ state, onPlayAgain, onReturnTitle }: EndGameModalProps) {
  const era = HOUSE_ERAS[state.eraId];
  const finalEnergy = calculateEnergyBreakdown(
    era,
    state.installedUpgrades,
    YEAR_EVENTS[YEAR_EVENTS.length - 1]
  );
  const score = calculateFinalScore(state);
  const netSavings = state.cumulativeBaselineCost - state.cumulativeEnergyCost;
  const valueGain = finalEnergy.estimatedPropertyValue - era.propertyValue;
  const remainingDebt = state.loans.reduce((sum, l) => sum + l.remainingBalance, 0);

  return (
    <div className="min-h-screen drafting-paper flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-[#FAF9F5] border border-[#DDDAD0] rounded-2xl p-6 md:p-10 animate-panel-in">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E6E3DA]">
          <div>
            <div className="text-xs font-medium text-[#1B6B4A] mb-1">
              10-Jahres-Sanierung abgeschlossen · {era.germanTitle}
            </div>
            <h1 className="font-display font-bold text-3xl text-[#1A2128] leading-tight">
              {score.title}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-[#1B6B4A]" />
            <div className="text-right">
              <div className="font-mono text-3xl font-bold tabular-nums text-[#1A2128] leading-none">
                {score.totalScore}
              </div>
              <div className="text-xs text-[#68717A] mt-0.5">
                Note {score.grade} · von 1.000
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <EnergieAusweisBar
            kwhPerM2={finalEnergy.specificDemandKwhM2}
            energyClass={finalEnergy.energyClass}
            compact
          />
        </div>

        {/* Key Outcomes */}
        <div className="mt-7 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-lg bg-[#F4F2EC]">
            <div className="text-xs text-[#68717A]">10-J.-Ersparnis</div>
            <div className="font-mono font-semibold text-lg tabular-nums text-[#1B6B4A] mt-0.5">
              {formatEur(netSavings)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F4F2EC]">
            <div className="text-xs text-[#68717A]">Förderung genutzt</div>
            <div className="font-mono font-semibold text-lg tabular-nums text-[#1A2128] mt-0.5">
              {formatEur(state.cumulativeSubsidies)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F4F2EC]">
            <div className="text-xs text-[#68717A]">CO₂ vermieden</div>
            <div className="font-mono font-semibold text-lg tabular-nums text-[#1A2128] mt-0.5">
              {state.cumulativeCo2SavedTons.toFixed(1).replace('.', ',')} t
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F4F2EC]">
            <div className="text-xs text-[#68717A]">Wertzuwachs</div>
            <div className="font-mono font-semibold text-lg tabular-nums text-[#1A2128] mt-0.5">
              +{formatEur(valueGain)}
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="mt-7 space-y-3">
          <h2 className="font-display font-semibold text-base text-[#1A2128]">
            Punktebewertung
          </h2>
          {score.breakdown.map((row) => (
            <div key={row.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#4D565F]">{row.label}</span>
                <span className="font-mono tabular-nums text-[#1A2128]">
                  {row.points} / {row.max}
                </span>
              </div>
              <div className="w-full h-2 bg-[#E6E3DA] rounded overflow-hidden">
                <div
                  className="h-full bg-[#1B6B4A] rounded"
                  style={{ width: `${Math.min(100, (row.points / row.max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-[#E6E3DA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#525C66]">
          <span className="font-mono tabular-nums">
            Endbestand {formatEur(state.budget)}
            {remainingDebt > 0 ? ` · Restschuld ${formatEur(remainingDebt)}` : ' · Schuldenfrei'}
          </span>
          <span className="font-mono tabular-nums">
            Geschätzter Immobilienwert {formatEur(finalEnergy.estimatedPropertyValue)}
          </span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1B6B4A] text-white text-sm font-semibold hover:bg-[#15573C] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Erneut spielen
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-5 py-3 rounded-lg border border-[#C9C5B9] text-[#1A2128] text-sm font-medium hover:bg-[#ECEAE2] transition-colors cursor-pointer"
          >
            Anderes Haus wählen
          </button>
        </div>
      </div>
    </div>
  );
}
