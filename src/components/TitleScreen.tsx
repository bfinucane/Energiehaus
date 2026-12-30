import { useState } from 'react';
import { ArrowRight, ExternalLink, RotateCcw } from 'lucide-react';
import { HOUSE_ERAS } from '../game/data';
import { formatEur } from '../game/simulation';
import { HouseEra, HouseEraId, IncomeTier, SavedBestRun } from '../game/types';
import { LegalTab } from './LegalModal';

interface TitleScreenProps {
  selectedEra: HouseEraId;
  onSelectEra: (era: HouseEraId) => void;
  selectedIncomeTier: IncomeTier;
  onSelectIncomeTier: (tier: IncomeTier) => void;
  onStart: () => void;
  hasSavedGame: boolean;
  onResume: () => void;
  bestRuns: SavedBestRun[];
  onOpenLegal: (tab: LegalTab) => void;
}

type HouseFilter = 'all' | 'detached' | 'row' | 'semi';

function difficultyLabel(diff: HouseEra['difficulty']): string {
  if (diff === 'Challenging') return 'Anspruchsvoll';
  if (diff === 'Balanced') return 'Ausgewogen';
  return 'Fokussiert';
}

function fuelLabel(fuel: HouseEra['startingHeating']): string {
  if (fuel === 'oil') return 'Öl';
  if (fuel === 'gas') return 'Gas';
  if (fuel === 'pellets') return 'Pellets';
  if (fuel === 'district') return 'Fernwärme';
  return 'Wärmepumpe';
}

export function TitleScreen({
  selectedEra,
  onSelectEra,
  selectedIncomeTier,
  onSelectIncomeTier,
  onStart,
  hasSavedGame,
  onResume,
  bestRuns,
  onOpenLegal,
}: TitleScreenProps) {
  const [filter, setFilter] = useState<HouseFilter>('all');
  const allEras = Object.values(HOUSE_ERAS);

  const visibleEras = allEras.filter((era) => {
    if (filter === 'detached') return era.buildingType === 'Einfamilienhaus';
    if (filter === 'row')
      return era.buildingType === 'Reihenmittelhaus' || era.buildingType === 'Reihenendhaus';
    if (filter === 'semi') return era.buildingType === 'Doppelhaushälfte';
    return true;
  });

  const filters: { id: HouseFilter; label: string }[] = [
    { id: 'all', label: 'Alle (6)' },
    { id: 'detached', label: 'Einfamilienhaus (3)' },
    { id: 'row', label: 'Reihenhaus (2)' },
    { id: 'semi', label: 'Doppelhaushälfte (1)' },
  ];

  return (
    <div className="min-h-screen drafting-paper flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full max-w-[1200px] mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-[#DDDAD0]">
        <span className="font-display font-bold text-xl tracking-tight text-[#1A2128] whitespace-nowrap shrink-0">
          EnergieHaus
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm text-[#525C66]">
          <a href="#choose-house" className="hover:text-[#1A2128] transition-colors whitespace-nowrap shrink-0">
            Haus wählen
          </a>
          <a href="#how-it-works" className="hover:text-[#1A2128] transition-colors whitespace-nowrap shrink-0">
            Spielregeln
          </a>
          {bestRuns.length > 0 && (
            <a href="#best-runs" className="hover:text-[#1A2128] transition-colors whitespace-nowrap shrink-0">
              Bestleistungen
            </a>
          )}
        </nav>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStart}
            className="px-4 py-2 rounded-lg bg-[#1B6B4A] text-white text-sm font-medium hover:bg-[#15573C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Spiel starten
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-10 md:py-14">
        {/* Hero Intro */}
        <section className="max-w-3xl">
          <p className="text-xs font-medium text-[#1B6B4A] tracking-normal mb-3">
            Deutscher Sanierungs-Simulator · 10-Jahres-Planung
          </p>
          <h1
            className="font-display font-bold text-[#1A2128] tracking-tight leading-[1.08]"
            style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
          >
            Machen Sie aus einem Altbau ein sparsames Effizienzhaus
          </h1>
          <p className="text-base md:text-lg text-[#4D565F] leading-relaxed mt-4 max-w-2xl">
            Meistern Sie steigende CO₂-Preise, strenge Winter und echte KfW- &amp; BAFA-Förderrichtlinien über zehn Jahre. Wählen Sie zwischen Einfamilienhaus, Reihenhaus oder Doppelhaushälfte und sanieren Sie in der richtigen Reihenfolge.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1B6B4A] text-white text-sm font-semibold hover:bg-[#15573C] transition-colors whitespace-nowrap cursor-pointer"
            >
              Mit {HOUSE_ERAS[selectedEra].germanTitle} starten
              <ArrowRight className="w-4 h-4" />
            </button>
            {hasSavedGame && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#FAF9F5] border border-[#C9C5B9] text-[#1A2128] text-sm font-medium hover:bg-[#ECEAE2] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Spielstand fortsetzen
              </button>
            )}
          </div>

          {/* Real German Income Tier Selector (KfW 458 / 358 / 359) */}
          <div className="mt-6 pt-5 border-t border-[#E2DFD6] flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <div className="text-xs text-[#525C66]">
              <div className="font-medium text-[#1A2128]">Haushaltseinkommen (zvE)</div>
              <div>Steuert KfW-458-Einkommensbonus &amp; Kreditzins</div>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-[#E9E6DD] p-1 rounded-lg">
              {(
                [
                  { id: 'low', label: '≤ 40.000 € (+30 % & KfW 358)' },
                  { id: 'mid', label: '40–90.000 € (KfW 358)' },
                  { id: 'high', label: '> 90.000 € (KfW 359)' },
                ] as { id: IncomeTier; label: string }[]
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectIncomeTier(tier.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedIncomeTier === tier.id
                      ? 'bg-[#FAF9F5] text-[#1A2128] shadow-xs'
                      : 'text-[#525C66] hover:text-[#1A2128]'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* House Era Selection Cards */}
        <section id="choose-house" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1A2128]">
                01. Starthaus auswählen
              </h2>
              <span className="text-xs text-[#68717A]">
                Sechs typische deutsche Wohngebäude mit unterschiedlichen Wärmeverlusten durch Nachbarwände
              </span>
            </div>

            {/* Interactive Type Filter */}
            <div className="flex flex-wrap items-center gap-1 bg-[#E9E6DD] p-1 rounded-lg">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filter === item.id
                      ? 'bg-[#FAF9F5] text-[#1A2128] shadow-xs'
                      : 'text-[#525C66] hover:text-[#1A2128]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleEras.map((era) => {
              const isSelected = selectedEra === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => onSelectEra(era.id)}
                  className={`text-left rounded-xl overflow-hidden transition-all cursor-pointer flex flex-col border ${
                    isSelected
                      ? 'bg-[#FAF9F5] border-[#1B6B4A] ring-2 ring-[#1B6B4A]/20'
                      : 'bg-[#FAF9F5] border-[#DDDAD0] hover:border-[#A9A598]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full bg-[#E5E2D9] overflow-hidden relative">
                    <img
                      src={era.imageUrl}
                      alt={`Architektur-Illustration des Hauses ${era.germanTitle}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#68717A] mb-1">
                      <span>{era.buildingType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{difficultyLabel(era.difficulty)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{era.floorAreaM2} m²</span>
                      <span aria-hidden="true">·</span>
                      <span>{fuelLabel(era.startingHeating)}</span>
                    </div>
                    <h3 className="font-display font-semibold text-xl text-[#1A2128]">
                      {era.germanTitle}
                    </h3>
                    <p className="text-sm text-[#4D565F] leading-relaxed mt-2 flex-1">
                      {era.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#E6E3DA] grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-[#68717A]">Startbudget</div>
                        <div className="font-mono font-semibold text-[#1A2128] tabular-nums">
                          {formatEur(era.startingBudget)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#68717A]">Jährliche Sparrate</div>
                        <div className="font-mono font-semibold text-[#1A2128] tabular-nums">
                          +{formatEur(era.annualSavingsContribution)}/Jahr
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Concise Rules */}
        <section id="how-it-works" className="mt-14 pt-10 border-t border-[#DDDAD0]">
          <h2 className="font-display text-2xl font-semibold text-[#1A2128] mb-6">
            02. So funktioniert die Simulation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-[#4D565F] leading-relaxed">
            <div>
              <h3 className="font-display font-semibold text-base text-[#1A2128] mb-1.5">
                Erst die Hülle, dann die Heizung
              </h3>
              <p>
                Wenn Sie Dach, Fassade und Kellerdecke vor dem Einbau einer Wärmepumpe dämmen, sinkt die Heizlast und die Jahresarbeitszahl (JAZ) steigt deutlich. Beim Reihenmittelhaus schützen zudem die Nachbarwände.
              </p>
            </div>
            <div>
              <h3 className="font-display font-semibold text-base text-[#1A2128] mb-1.5">
                Deutsche Förderungen kombinieren
              </h3>
              <p>
                Beauftragen Sie früh eine Energieberatung (iSFP) für +5 % Extrabonus auf Dämmung und Fenster. Der Umstieg von Öl oder Gas auf eine Wärmepumpe aktiviert die hohe KfW-458-Förderung samt Geschwindigkeitsbonus.
              </p>
            </div>
            <div>
              <h3 className="font-display font-semibold text-base text-[#1A2128] mb-1.5">
                Schutz vor steigenden Energiepreisen
              </h3>
              <p>
                Pro Jahr stehen zwei große Bauprojekte sowie schnelle Sofortmaßnahmen wie Balkonkraftwerk oder Kellerdeckendämmung bereit. Steuern Sie Liquidität, KfW-358/359-Kredite und Solarstrom klug.
              </p>
            </div>
          </div>
        </section>

        {/* Best Runs Leaderboard (localStorage) */}
        {bestRuns.length > 0 && (
          <section id="best-runs" className="mt-14 pt-10 border-t border-[#DDDAD0]">
            <h2 className="font-display text-2xl font-semibold text-[#1A2128] mb-4">
              03. Ihre besten Sanierungen
            </h2>
            <div className="overflow-x-auto bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E6E3DA] text-xs text-[#68717A]">
                    <th className="py-3 px-4 font-medium">Haus</th>
                    <th className="py-3 px-4 font-medium">Endklasse</th>
                    <th className="py-3 px-4 font-medium text-right">Bedarf</th>
                    <th className="py-3 px-4 font-medium text-right">Ersparnis (10 J.)</th>
                    <th className="py-3 px-4 font-medium text-right">CO₂ gespart</th>
                    <th className="py-3 px-4 font-medium text-right">Punkte</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE2]">
                  {bestRuns.map((run, idx) => (
                    <tr key={`${run.date}-${idx}`} className="tabular-nums">
                      <td className="py-3 px-4 font-medium text-[#1A2128]">{run.eraName}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#1B6B4A]">
                        Klasse {run.finalClass}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#4D565F]">
                        {run.finalKwhM2} kWh/m²·a
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#1A2128]">
                        {formatEur(run.totalSavingsEur)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#4D565F]">
                        {run.co2SavedTons.toFixed(1).replace('.', ',')} t
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#1A2128]">
                        {run.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <footer className="w-full max-w-[1200px] mx-auto px-6 py-6 border-t border-[#DDDAD0] text-xs text-[#68717A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span>EnergieHaus · Sanierungssimulation (keine Rechts- oder Energieberatung).</span>
          <button
            type="button"
            onClick={() => onOpenLegal('impressum')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Impressum
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('datenschutz')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Datenschutz
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('hinweis')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Hinweis
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('go_live')}
            className="hover:text-[#1A2128] underline-offset-2 hover:underline cursor-pointer"
          >
            Veröffentlichung
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href="https://www.energiewechsel.de"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#1B6B4A] hover:underline whitespace-nowrap"
          >
            Förderwegweiser (energiewechsel.de)
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="https://www.verbraucherzentrale-energieberatung.de"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#1B6B4A] hover:underline whitespace-nowrap"
          >
            Verbraucherzentrale
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}
