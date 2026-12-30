import { ExternalLink } from 'lucide-react';
import { FUNDING_GUIDES } from '../game/data';
import { formatEur, formatNumber } from '../game/simulation';
import { EnergyBreakdown, FundingMode, GameState, IncomeTier, LoanRecord } from '../game/types';

interface ReportsViewProps {
  state: GameState;
  breakdown: EnergyBreakdown;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (loanId: string) => void;
  onChangeIncomeTier: (tier: IncomeTier) => void;
  onChangeFundingMode: (mode: FundingMode) => void;
}

function fuelGerman(fuel: EnergyBreakdown['heatingFuel']): string {
  if (fuel === 'oil') return 'Heizöl';
  if (fuel === 'gas') return 'Erdgas';
  if (fuel === 'pellets') return 'Holzpellets';
  if (fuel === 'district') return 'Fernwärme';
  if (fuel === 'heat_pump_geo') return 'Sole-Wärmepumpe';
  return 'Luft-Wärmepumpe';
}

export function ReportsView({
  state,
  breakdown,
  onTakeLoan,
  onRepayLoan,
  onChangeIncomeTier,
  onChangeFundingMode,
}: ReportsViewProps) {
  const history = state.history;
  const zoneEntries = [
    { label: 'Dach & Speicher', kwh: breakdown.zoneLossesKwh.roof, color: '#964734' },
    { label: 'Außenwände', kwh: breakdown.zoneLossesKwh.facade, color: '#C57B27' },
    { label: 'Fenster & Glas', kwh: breakdown.zoneLossesKwh.windows, color: '#3B82A6' },
    { label: 'Kellerdecke', kwh: breakdown.zoneLossesKwh.basement, color: '#706558' },
    { label: 'Lüftungsverluste', kwh: breakdown.zoneLossesKwh.ventilation, color: '#5A7B6D' },
  ].sort((a, b) => b.kwh - a.kwh);

  const maxZoneLoss = Math.max(1, ...zoneEntries.map((z) => z.kwh));

  const chartRows = [
    ...history.map((h) => ({
      year: h.year,
      actual: h.annualEnergyCostEur,
      baseline: h.baselineCostEur,
    })),
    {
      year: state.year,
      actual: breakdown.annualNetEnergyCostEur,
      baseline: breakdown.baselineCostAtCurrentPricesEur,
    },
  ];
  const maxCost = Math.max(3000, ...chartRows.flatMap((r) => [r.actual, r.baseline])) * 1.1;
  const chartW = 580;
  const chartH = 220;
  const padL = 58;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xFor = (idx: number) =>
    chartRows.length === 1 ? padL + plotW / 2 : padL + (idx / (chartRows.length - 1)) * plotW;
  const yFor = (val: number) => padT + plotH - (val / maxCost) * plotH;

  const actualPath = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(r.actual).toFixed(1)}`)
    .join(' ');
  const baselinePath = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(r.baseline).toFixed(1)}`)
    .join(' ');

  const totalDebt = state.loans.reduce((sum: number, l: LoanRecord) => sum + l.remainingBalance, 0);

  return (
    <div className="space-y-6 animate-panel-in">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#DDDAD0]">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1A2128]">
            Energiebilanz &amp; Finanzierung
          </h2>
          <p className="text-sm text-[#525C66] mt-1">
            Vergleichen Sie Ihre jährlichen Energiekosten mit dem unsanierten Ausgangszustand, analysieren Sie Wärmeverluste und verwalten Sie Förderkonditionen sowie KfW-Kredite.
          </p>
        </div>
      </div>

      {/* Funding Profile Controls */}
      <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-[#1A2128]">Haushaltseinkommen (zvE):</span>
          <div className="flex flex-wrap items-center gap-1 bg-[#ECEAE2] p-1 rounded-lg">
            {(
              [
                { id: 'low', label: '≤ 40.000 € (+30 %)' },
                { id: 'mid', label: '40–90.000 €' },
                { id: 'high', label: '> 90.000 €' },
              ] as { id: IncomeTier; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeIncomeTier(t.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  state.incomeTier === t.id
                    ? 'bg-white text-[#1A2128] shadow-xs'
                    : 'text-[#525C66] hover:text-[#1A2128]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-[#1A2128]">Förderweg (Hülle):</span>
          <div className="flex items-center gap-1 bg-[#ECEAE2] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeFundingMode('grant')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.fundingMode === 'grant'
                  ? 'bg-white text-[#1A2128] shadow-xs'
                  : 'text-[#525C66] hover:text-[#1A2128]'
              }`}
            >
              BAFA-Zuschuss
            </button>
            <button
              type="button"
              onClick={() => onChangeFundingMode('tax_bonus')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.fundingMode === 'tax_bonus'
                  ? 'bg-white text-[#1A2128] shadow-xs'
                  : 'text-[#525C66] hover:text-[#1A2128]'
              }`}
            >
              § 35c EStG (20 %)
            </button>
          </div>
        </div>
      </div>

      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4">
          <div className="text-xs text-[#68717A]">Energiekosten / Jahr</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#1A2128] mt-1">
            {formatEur(breakdown.annualNetEnergyCostEur)}
          </div>
          <div className="text-xs text-[#1B6B4A] font-mono tabular-nums mt-0.5">
            {formatEur(breakdown.annualSavingsVsBaselineEur)} gespart vs. Basis
          </div>
        </div>

        <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4">
          <div className="text-xs text-[#68717A]">Erhaltene Förderungen</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#1B6B4A] mt-1">
            {formatEur(state.cumulativeSubsidies)}
          </div>
          <div className="text-xs text-[#525C66] font-mono tabular-nums mt-0.5">
            Bruttoinvestition {formatEur(state.cumulativeGrossSpent)}
          </div>
        </div>

        <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4">
          <div className="text-xs text-[#68717A]">CO₂-Ausstoß (dieses Jahr)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#1A2128] mt-1">
            {breakdown.co2TonsPerYear.toFixed(2).replace('.', ',')} t
          </div>
          <div className="text-xs text-[#525C66] font-mono tabular-nums mt-0.5">
            Basis {breakdown.baselineCo2TonsPerYear.toFixed(2).replace('.', ',')} t/Jahr
          </div>
        </div>

        <div className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4">
          <div className="text-xs text-[#68717A]">Solar-Autarkiegrad</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#1A2128] mt-1">
            {Math.round(breakdown.autarkyRate * 100)} %
          </div>
          <div className="text-xs text-[#525C66] font-mono tabular-nums mt-0.5">
            PV-Ertrag {formatNumber(breakdown.pvGenerationKwh)} kWh/Jahr
          </div>
        </div>
      </div>

      {/* Main 2-Column Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cost Trend Chart */}
        <div className="lg:col-span-7 bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-semibold text-base text-[#1A2128]">
              Energiekosten im Vergleich zum unsanierten Haus
            </h3>
            <div className="flex items-center gap-4 text-xs text-[#525C66]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#1B6B4A] inline-block" />
                Ihr Haus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-[#B91C1C] inline-block" />
                Unsaniert
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH * (1 - t);
                const val = Math.round((maxCost * t) / 100) * 100;
                return (
                  <g key={t}>
                    <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#E6E3DA" strokeWidth="1" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#68717A">
                      {val} €
                    </text>
                  </g>
                );
              })}

              {chartRows.length > 1 && (
                <path
                  d={baselinePath}
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
              )}
              {chartRows.length > 1 && (
                <path d={actualPath} fill="none" stroke="#1B6B4A" strokeWidth="2.5" />
              )}

              {chartRows.map((r, i) => (
                <g key={r.year}>
                  <circle cx={xFor(i)} cy={yFor(r.baseline)} r="3.5" fill="#B91C1C" />
                  <circle cx={xFor(i)} cy={yFor(r.actual)} r="4" fill="#1B6B4A" stroke="#FAF9F5" strokeWidth="1.5" />
                  <text
                    x={xFor(i)}
                    y={chartH - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#68717A"
                  >
                    J{r.year}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Heat Loss Breakdown */}
        <div className="lg:col-span-5 bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-5 flex flex-col">
          <h3 className="font-display font-semibold text-base text-[#1A2128] mb-4">
            Wärmeverlust nach Bauteil
          </h3>
          <div className="space-y-3.5 flex-1">
            {zoneEntries.map((entry) => {
              const pct = Math.max(4, Math.round((entry.kwh / maxZoneLoss) * 100));
              return (
                <div key={entry.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#1A2128]">{entry.label}</span>
                    <span className="font-mono tabular-nums text-[#525C66]">
                      {formatNumber(entry.kwh)} kWh/Jahr
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#EAE7DE] rounded overflow-hidden">
                    <div
                      className="h-full rounded transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: entry.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E6E3DA] text-xs text-[#525C66] flex justify-between font-mono tabular-nums">
            <span>Gesamter Raumwärmebedarf</span>
            <span className="font-semibold text-[#1A2128]">
              {formatNumber(breakdown.spaceHeatKwh)} kWh/Jahr
            </span>
          </div>
        </div>
      </div>

      {/* Cost Ledger & KfW Financing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-5">
          <h3 className="font-display font-semibold text-base text-[#1A2128] mb-3">
            Jahresabrechnung (aktuelles Jahr)
          </h3>
          <dl className="divide-y divide-[#ECEAE2] text-sm">
            <div className="py-2 flex justify-between">
              <dt className="text-[#525C66]">Heizenergieträger ({fuelGerman(breakdown.heatingFuel)})</dt>
              <dd className="font-mono tabular-nums text-[#1A2128]">{formatEur(breakdown.fuelCostEur)}</dd>
            </div>
            <div className="py-2 flex justify-between">
              <dt className="text-[#525C66]">CO₂-Abgabe ({state.currentEvent.co2PricePerTon} €/t)</dt>
              <dd className="font-mono tabular-nums text-[#1A2128]">{formatEur(breakdown.co2TaxEur)}</dd>
            </div>
            <div className="py-2 flex justify-between">
              <dt className="text-[#525C66]">Netzstrom ({formatNumber(breakdown.gridElectricityBoughtKwh)} kWh)</dt>
              <dd className="font-mono tabular-nums text-[#1A2128]">{formatEur(breakdown.electricityCostEur)}</dd>
            </div>
            <div className="py-2 flex justify-between">
              <dt className="text-[#525C66]">Einspeisevergütung (PV)</dt>
              <dd className="font-mono tabular-nums text-[#1B6B4A]">-{formatEur(breakdown.feedInRevenueEur)}</dd>
            </div>
            {breakdown.maintenancePenaltyEur > 0 && (
              <div className="py-2 flex justify-between">
                <dt className="text-[#B91C1C]">Dach-Instandhaltung (Sturm)</dt>
                <dd className="font-mono tabular-nums text-[#B91C1C]">{formatEur(breakdown.maintenancePenaltyEur)}</dd>
              </div>
            )}
            <div className="pt-3 flex justify-between font-semibold">
              <dt className="text-[#1A2128]">Netto-Jahreskosten</dt>
              <dd className="font-mono tabular-nums text-[#1A2128]">{formatEur(breakdown.annualNetEnergyCostEur)}</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6 bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="font-display font-semibold text-base text-[#1A2128]">
              KfW 358 / 359 Ergänzungskredite
            </h3>
            <span className="font-mono text-xs text-[#68717A] tabular-nums">
              {state.incomeTier === 'high' ? 'KfW 359 · 2,4 % Zins' : 'KfW 358 · 1,2 % Zins'} · 6 J.
            </span>
          </div>
          <p className="text-xs text-[#525C66] leading-relaxed mb-4">
            Überbrücken Sie Investitionskosten, um Förderungen und Einsparungen früher mitzunehmen. Offene Restschuld: <strong className="font-mono text-[#1A2128] tabular-nums">{formatEur(totalDebt)}</strong>.
          </p>

          <div className="flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              onClick={() => onTakeLoan(15000)}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1A2128] text-white hover:bg-[#2B3540] transition-colors cursor-pointer"
            >
              15.000 € aufnehmen
            </button>
            <button
              type="button"
              onClick={() => onTakeLoan(30000)}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1A2128] text-white hover:bg-[#2B3540] transition-colors cursor-pointer"
            >
              30.000 € aufnehmen
            </button>
          </div>

          {state.loans.length === 0 ? (
            <div className="text-xs text-[#68717A] py-4 border-t border-[#E6E3DA]">
              Keine laufenden KfW-Kredite.
            </div>
          ) : (
            <div className="divide-y divide-[#ECEAE2] border-t border-[#E6E3DA] text-xs">
              {state.loans.map((loan) => (
                <div key={loan.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-[#1A2128]">{loan.label}</div>
                    <div className="font-mono text-[#68717A] tabular-nums">
                      {formatEur(loan.remainingBalance)} offen · {formatEur(loan.annualPayment)}/Jahr · {loan.yearsRemaining} J.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={state.budget < loan.remainingBalance}
                    onClick={() => onRepayLoan(loan.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                      state.budget >= loan.remainingBalance
                        ? 'border border-[#1B6B4A] text-[#1B6B4A] hover:bg-[#1B6B4A]/8 cursor-pointer'
                        : 'border border-[#DDDAD0] text-[#9A9F9E] cursor-not-allowed'
                    }`}
                  >
                    Ablösen
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Official Funding Guide Directory */}
      <section className="pt-4 border-t border-[#DDDAD0] space-y-5">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#1A2128]">
            Förderwegweiser: So kommen Sie an die Zuschüsse
          </h3>
          <p className="text-sm text-[#525C66] mt-1 max-w-3xl">
            In Deutschland gilt bei fast allen Programmen die Grundregel: Erst beraten lassen und beantragen, dann den Handwerker beauftragen. Diese offiziellen Stellen helfen weiter.
          </p>
        </div>

        {/* 4-Step Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            {
              step: '01. Erstberatung',
              text: 'Kostenfreie Ersteinschätzung einholen oder über die Expertenliste einen Energieberater suchen.',
            },
            {
              step: '02. iSFP & Planung',
              text: 'Mit einem Sanierungsfahrplan (iSFP) die optimale Reihenfolge festlegen und +5 % Bonus sichern.',
            },
            {
              step: '03. Antrag vor Start',
              text: 'Zuschuss (KfW 458 / BAFA) zwingend vor Vertragsbeginn bzw. Baustart online einreichen.',
            },
            {
              step: '04. Nachweis & Auszahlung',
              text: 'Nach dem Einbau Rechnungen und Fachunternehmer-Bestätigung hochladen und Zuschuss erhalten.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4">
              <div className="font-display font-semibold text-sm text-[#1A2128] mb-1">
                {item.step}
              </div>
              <p className="text-[#525C66] leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>

        {/* Verified Official Links Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FUNDING_GUIDES.map((guide) => (
            <div
              key={guide.id}
              className="bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-[11px] text-[#68717A] mb-0.5">{guide.provider}</div>
                <h4 className="font-display font-semibold text-base text-[#1A2128]">
                  {guide.title}
                </h4>
                <p className="text-xs text-[#4D565F] leading-relaxed mt-1.5">
                  {guide.summary}
                </p>
                <p className="text-xs text-[#525C66] leading-relaxed mt-2">
                  <strong className="font-medium text-[#1A2128]">Antragsweg:</strong> {guide.howToApply}
                </p>
              </div>

              <div className="pt-2 border-t border-[#ECEAE2]">
                <a
                  href={guide.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B6B4A] hover:underline"
                >
                  Offizielle Seite öffnen ({guide.linkLabel})
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
