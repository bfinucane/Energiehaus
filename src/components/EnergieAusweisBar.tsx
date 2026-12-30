import { ENERGY_CLASS_SCALE } from '../game/data';
import { EnergyClass } from '../game/types';

interface EnergieAusweisBarProps {
  kwhPerM2: number;
  energyClass: EnergyClass;
  compact?: boolean;
}

export function EnergieAusweisBar({ kwhPerM2, energyClass, compact = false }: EnergieAusweisBarProps) {
  const bandCount = ENERGY_CLASS_SCALE.length;
  const bandWidthPct = 100 / bandCount;

  const activeIndex = Math.max(
    0,
    ENERGY_CLASS_SCALE.findIndex((b) => b.label === energyClass)
  );
  const activeBand = ENERGY_CLASS_SCALE[activeIndex];

  // Map kWh/m2/a piecewise-linearly inside the exact active band so the pointer
  // always aligns with the highlighted Energieausweis class segment.
  const prevMax = activeIndex === 0 ? 0 : ENERGY_CLASS_SCALE[activeIndex - 1].max;
  const bandMax = activeIndex === bandCount - 1 ? 320 : activeBand.max;
  const withinBand = Math.max(
    0.04,
    Math.min(0.96, (kwhPerM2 - prevMax) / Math.max(1, bandMax - prevMax))
  );
  const pct = activeIndex * bandWidthPct + withinBand * bandWidthPct;

  const boundaryTicks = ENERGY_CLASS_SCALE.slice(0, -1).map((band, idx) => ({
    value: String(band.max),
    leftPct: (idx + 1) * bandWidthPct,
  }));

  return (
    <div className={compact ? 'w-full' : 'w-full bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl p-4'}>
      <div className="flex items-baseline justify-between gap-4 mb-2.5">
        <div className="flex items-baseline gap-2.5">
          <span className="text-xs font-medium text-[#525C66]">
            Energieausweis (Endenergiebedarf)
          </span>
          <span className="text-[#C8C4B8]" aria-hidden="true">·</span>
          <span className="font-mono text-xs tabular-nums text-[#3F4852]">
            {kwhPerM2} kWh/m²·a
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#525C66]">Aktuelle Klasse</span>
          <span
            className="font-display font-bold text-sm px-2 py-0.5 rounded tabular-nums"
            style={{ backgroundColor: activeBand.color, color: activeBand.textColor }}
          >
            {energyClass}
          </span>
        </div>
      </div>

      {/* Gradient Scale Strip */}
      <div className="relative pt-3 pb-1">
        {/* Marker Pointer */}
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-[left] duration-300 ease-out pointer-events-none z-10"
          style={{ left: `${pct}%` }}
        >
          <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-[#1A2128]" />
        </div>

        <div className="grid grid-cols-9 gap-0.5 h-6 rounded overflow-hidden">
          {ENERGY_CLASS_SCALE.map((band) => {
            const isCurrent = band.label === energyClass;
            return (
              <div
                key={band.label}
                className="relative flex items-center justify-center text-[11px] font-mono font-semibold transition-opacity duration-200"
                style={{
                  backgroundColor: band.color,
                  color: band.textColor,
                  opacity: isCurrent ? 1 : 0.72,
                  boxShadow: isCurrent ? 'inset 0 0 0 2px #1A2128' : undefined,
                }}
              >
                {band.label}
              </div>
            );
          })}
        </div>

        {/* Exact threshold ticks aligned to class borders */}
        <div className="relative h-4 mt-1.5 text-[10px] font-mono text-[#68717A] tabular-nums">
          <span className="absolute left-0 top-0">0</span>
          {boundaryTicks.map((tick) => (
            <span
              key={tick.value}
              className="absolute top-0 -translate-x-1/2"
              style={{ left: `${tick.leftPct}%` }}
            >
              {tick.value}
            </span>
          ))}
          <span className="absolute right-0 top-0">kWh/m²·a</span>
        </div>
      </div>
    </div>
  );
}
