import { ExternalLink, X } from 'lucide-react';
import { createKfwLoan, formatEur } from '../game/simulation';
import { IncomeTier } from '../game/types';

interface LoanModalProps {
  currentBudget: number;
  incomeTier: IncomeTier;
  onBorrow: (amount: number) => void;
  onClose: () => void;
}

export function LoanModal({ currentBudget, incomeTier, onBorrow, onClose }: LoanModalProps) {
  const is358 = incomeTier === 'low' || incomeTier === 'mid';
  const program = is358 ? 'KfW 358' : 'KfW 359';
  const rateLabel = is358 ? '1,2 %' : '2,4 %';
  const infoUrl = is358 ? 'https://www.kfw.de/358' : 'https://www.kfw.de/359';
  const infoLabel = is358 ? 'kfw.de/358' : 'kfw.de/359';

  const options = [
    {
      amount: 15000,
      annualEst: createKfwLoan(15000, 1, incomeTier).annualPayment,
      desc: 'Ideal für Fenster, Dämmung oder einen Stromspeicher.',
    },
    {
      amount: 30000,
      annualEst: createKfwLoan(30000, 1, incomeTier).annualPayment,
      desc: 'Überbrückt eine komplette Wärmepumpe samt Fassade.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A2128]/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-modal-title"
    >
      <div className="w-full max-w-md bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-6 animate-panel-in">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h3 id="loan-modal-title" className="font-display font-semibold text-xl text-[#1A2128]">
              {program} Ergänzungskredit
            </h3>
            <p className="text-xs text-[#68717A] mt-0.5">
              {rateLabel} Förderzins · 6 Jahre Laufzeit · Aktuelles Budget {formatEur(currentBudget)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kreditdialog schließen"
            className="p-1.5 rounded-md text-[#68717A] hover:text-[#1A2128] hover:bg-[#EAE7DE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 mt-4">
          {options.map((opt) => (
            <div
              key={opt.amount}
              className="p-4 rounded-lg bg-[#F4F2EC] border border-[#DFDDD5] flex items-center justify-between gap-4"
            >
              <div>
                <div className="font-mono font-semibold text-base tabular-nums text-[#1A2128]">
                  {formatEur(opt.amount)}
                </div>
                <div className="text-xs text-[#525C66] mt-0.5">{opt.desc}</div>
                <div className="text-[11px] font-mono text-[#68717A] tabular-nums mt-1">
                  Ca. {formatEur(opt.annualEst)}/Jahr Tilgung &amp; Zins
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onBorrow(opt.amount);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-[#1B6B4A] text-white text-xs font-semibold hover:bg-[#15573C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Aufnehmen
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-[#E6E3DA] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525C66]">
          <span>
            {is358
              ? 'Zinsvorteil für Haushalte bis 90.000 € zvE.'
              : 'Standardkondition über 90.000 € zvE.'}
          </span>
          <a
            href={infoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#1B6B4A] hover:underline whitespace-nowrap"
          >
            Infos auf {infoLabel}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2 rounded-lg text-xs font-medium text-[#525C66] hover:bg-[#EAE7DE] transition-colors cursor-pointer"
        >
          Abbrechen
        </button>
      </div>
    </div>
  );
}
