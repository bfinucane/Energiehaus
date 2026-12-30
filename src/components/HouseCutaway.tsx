import { EnergyBreakdown, HouseEra, HouseZoneId, WeatherKind } from '../game/types';
import { ZONE_META } from '../game/data';
import { Eye, Layers, Snowflake, Sun, Zap, AlertTriangle } from 'lucide-react';

interface HouseCutawayProps {
  era: HouseEra;
  installedUpgrades: string[];
  breakdown: EnergyBreakdown;
  selectedZone: HouseZoneId;
  onSelectZone: (zone: HouseZoneId) => void;
  thermalView: boolean;
  onToggleThermal: () => void;
  weather: WeatherKind;
}

function getThermalColor(lossShare: number, isGood: boolean): string {
  if (isGood) return '#2B8A6E';
  if (lossShare >= 0.25) return '#D93B2B';
  if (lossShare >= 0.16) return '#EA7B24';
  if (lossShare >= 0.09) return '#E5B832';
  return '#3B82A6';
}

export function HouseCutaway({
  era,
  installedUpgrades,
  breakdown,
  selectedZone,
  onSelectZone,
  thermalView,
  onToggleThermal,
  weather,
}: HouseCutawayProps) {
  const hasAtticFloor = installedUpgrades.includes('attic_floor_insulation');
  const hasFullRoof = installedUpgrades.includes('roof_full_renovation');
  const hasCavity = installedUpgrades.includes('cavity_insulation');
  const hasWdvs = installedUpgrades.includes('wdvs_facade');
  const hasWindowSeals = installedUpgrades.includes('window_seals_doors');
  const hasTripleGlass = installedUpgrades.includes('triple_glazing');
  const hasAirHp = breakdown.heatingFuel === 'heat_pump';
  const hasGeoHp = breakdown.heatingFuel === 'heat_pump_geo';
  const hasPellets = breakdown.heatingFuel === 'pellets';
  const hasDistrict = breakdown.heatingFuel === 'district';
  const hasHeatPump = hasAirHp || hasGeoHp;
  const hasHydraulic = installedUpgrades.includes('hydraulic_balance');
  const hasPv = installedUpgrades.includes('pv_system_10kwp');
  const hasBalconySolar = installedUpgrades.includes('balcony_solar') && !hasPv;
  const hasBattery = installedUpgrades.includes('battery_storage');
  const hasVentilation = installedUpgrades.includes('ventilation_hrv');
  const hasIsfp = installedUpgrades.includes('isfp_audit');
  const hasBasementIns = installedUpgrades.includes('basement_ceiling');
  const hasWallbox = installedUpgrades.includes('ev_wallbox');

  const totalLoss = Math.max(
    1,
    breakdown.zoneLossesKwh.roof +
      breakdown.zoneLossesKwh.facade +
      breakdown.zoneLossesKwh.windows +
      breakdown.zoneLossesKwh.basement +
      breakdown.zoneLossesKwh.ventilation
  );

  const roofShare = breakdown.zoneLossesKwh.roof / totalLoss;
  const facadeShare = breakdown.zoneLossesKwh.facade / totalLoss;
  const windowShare = breakdown.zoneLossesKwh.windows / totalLoss;
  const basementShare = breakdown.zoneLossesKwh.basement / totalLoss;
  const ventShare = breakdown.zoneLossesKwh.ventilation / totalLoss;

  // Era-specific base palette
  const baseWallColor =
    era.id === 'altbau_1958'
      ? '#EFEAE0'
      : era.id === 'siedlungshaus_1978'
      ? '#E3C394'
      : era.id === 'reihenmittelhaus_1966'
      ? '#EAE3D5'
      : era.id === 'reihenendhaus_1982'
      ? '#DDD4C3'
      : era.id === 'doppelhaushaelfte_1974'
      ? '#E6CFA8'
      : '#DEDCD5';
  const baseRoofColor =
    era.id === 'fertighaus_1994'
      ? '#49535E'
      : era.id === 'doppelhaushaelfte_1974'
      ? '#7B4033'
      : '#964734';
  const hasNeighborLeft = era.sharedWalls === 'both';
  const hasNeighborRight = era.sharedWalls === 'right' || era.sharedWalls === 'both';

  const skyTop = thermalView
    ? '#141B29'
    : weather === 'cold_snap'
    ? '#CDD7DF'
    : weather === 'sunny'
    ? '#CFE5F2'
    : weather === 'price_spike'
    ? '#D9D6CE'
    : '#D7E3EA';

  const skyBottom = thermalView
    ? '#1E2A3F'
    : weather === 'cold_snap'
    ? '#E8EDF0'
    : weather === 'sunny'
    ? '#F3EFE4'
    : '#EFECE4';

  const roofVisualColor = thermalView
    ? getThermalColor(roofShare, hasFullRoof)
    : hasFullRoof
    ? '#6B3427'
    : baseRoofColor;

  const facadeVisualColor = thermalView
    ? getThermalColor(facadeShare, hasWdvs)
    : hasWdvs
    ? '#F7F5EF'
    : baseWallColor;

  const windowGlassColor = thermalView
    ? getThermalColor(windowShare, hasTripleGlass)
    : hasTripleGlass
    ? '#87B8D4'
    : hasWindowSeals
    ? '#A7CBE0'
    : '#C3DCE8';

  const basementSlabColor = thermalView
    ? getThermalColor(basementShare, hasBasementIns)
    : hasBasementIns
    ? '#D6B86C'
    : '#9C968C';

  const groundTop = thermalView
    ? '#1B2838'
    : weather === 'cold_snap'
    ? '#E4EAEF'
    : '#C2CFB3';

  const soilColor = thermalView ? '#121A26' : '#857766';

  const zoneRing = (zone: HouseZoneId) =>
    selectedZone === zone ? (thermalView ? '#FFFFFF' : '#1B6B4A') : 'transparent';

  const zoneStrokeWidth = (zone: HouseZoneId) => (selectedZone === zone ? 3 : 0);

  return (
    <div className="relative bg-[#FAF9F5] border border-[#DDDAD0] rounded-xl overflow-hidden flex flex-col">
      {/* Stage Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E6E3DA] bg-[#FAF9F5]">
        <div className="flex items-center gap-2.5 text-sm">
          <span className="font-display font-semibold text-[#1A2128]">{era.germanTitle}</span>
          <span className="text-[#C8C4B8]" aria-hidden="true">·</span>
          <span className="text-xs text-[#525C66]">
            {era.buildingType} · {era.floorAreaM2} m² · Bereich anklicken
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#ECEAE2] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => thermalView && onToggleThermal()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !thermalView
                ? 'bg-white text-[#1A2128] shadow-xs'
                : 'text-[#525C66] hover:text-[#1A2128]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Architektur
          </button>
          <button
            type="button"
            onClick={() => !thermalView && onToggleThermal()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              thermalView
                ? 'bg-[#1A2128] text-white shadow-xs'
                : 'text-[#525C66] hover:text-[#1A2128]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Wärmebild
          </button>
        </div>
      </div>

      {/* Main SVG Cutaway Stage */}
      <div className="relative w-full aspect-[16/10] min-h-[340px] max-h-[540px] select-none">
        <svg
          viewBox="0 0 880 540"
          className="w-full h-full block"
          role="img"
          aria-label={`Interaktiver Querschnitt von ${era.germanTitle}`}
        >
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBottom} />
            </linearGradient>
            <linearGradient id="pvGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B3A5C" />
              <stop offset="50%" stopColor="#265480" />
              <stop offset="100%" stopColor="#152B47" />
            </linearGradient>
            <pattern id="insPattern" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 4 Q2 0 4 4 T8 4" fill="none" stroke="#C59D3B" strokeWidth="1.2" />
            </pattern>
            <pattern id="tilePattern" width="16" height="10" patternUnits="userSpaceOnUse">
              <path
                d="M0 10 Q8 2 16 10"
                fill="none"
                stroke="rgba(0,0,0,0.16)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Sky backdrop */}
          <rect x="0" y="0" width="880" height="390" fill="url(#skyGrad)" />

          {/* Sun / Clouds depending on weather */}
          {!thermalView && (
            <g>
              {weather === 'sunny' ? (
                <g transform="translate(745, 76)">
                  <circle r="32" fill="#F4C152" opacity="0.28" />
                  <circle r="21" fill="#EBA628" />
                </g>
              ) : weather === 'cold_snap' ? (
                <g opacity="0.8">
                  <ellipse cx="135" cy="74" rx="52" ry="20" fill="#FFFFFF" />
                  <ellipse cx="168" cy="68" rx="34" ry="18" fill="#F4F7FA" />
                  <ellipse cx="720" cy="84" rx="56" ry="19" fill="#FFFFFF" />
                  <ellipse cx="690" cy="78" rx="32" ry="16" fill="#F4F7FA" />
                </g>
              ) : (
                <g>
                  <circle cx="742" cy="80" r="20" fill="#F2CA69" opacity="0.78" />
                  <ellipse cx="160" cy="82" rx="44" ry="15" fill="#FFFFFF" opacity="0.7" />
                </g>
              )}
            </g>
          )}

          {/* Subtle snowflakes in cold snap */}
          {!thermalView && weather === 'cold_snap' && (
            <g fill="#FFFFFF">
              {[80, 150, 230, 340, 560, 650, 740, 810].map((cx, i) => (
                <circle
                  key={cx}
                  cx={cx}
                  cy={30 + (i % 3) * 28}
                  r={2.5 + (i % 2)}
                  className="animate-snow-fall"
                  style={{ animationDelay: `${i * 0.45}s` }}
                />
              ))}
            </g>
          )}

          {/* Distant trees (hidden where neighboring row/semi-detached house connects) */}
          {!thermalView && (
            <g opacity="0.75">
              {!hasNeighborLeft && (
                <>
                  <circle cx="108" cy="340" r="46" fill="#9BB094" />
                  <circle cx="145" cy="354" r="34" fill="#89A183" />
                  <rect x="104" y="362" width="8" height="32" fill="#6D5C4E" />
                </>
              )}
              {!hasNeighborRight && (
                <>
                  <circle cx="775" cy="345" r="48" fill="#95AA8F" />
                  <rect x="771" y="366" width="8" height="28" fill="#6D5C4E" />
                </>
              )}
            </g>
          )}

          {/* Neighboring Houses for Reihenmittelhaus / Reihenendhaus / Doppelhaushälfte */}
          {hasNeighborLeft && (
            <g opacity={thermalView ? 0.45 : 0.72}>
              <polygon points="0,218 118,86 236,218" fill={thermalView ? '#223347' : '#A9786A'} stroke="#57514A" strokeWidth="1.5" />
              <rect x="0" y="214" width="230" height="176" fill={thermalView ? '#1F2F42' : '#DCD7CB'} stroke="#6F695F" strokeWidth="1.5" />
              <rect x="0" y="390" width="230" height="96" fill={thermalView ? '#182433' : '#BDB9AF'} stroke="#6F695F" strokeWidth="1" />
              <rect x="74" y="246" width="52" height="38" fill={thermalView ? '#2D4157' : '#B7C7CE'} stroke="#6F695F" strokeWidth="1" />
              <rect x="74" y="328" width="52" height="40" fill={thermalView ? '#2D4157' : '#B7C7CE'} stroke="#6F695F" strokeWidth="1" />
              <text x="115" y="446" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill={thermalView ? '#94A3B8' : '#57524A'}>
                Nachbarhaus
              </text>
            </g>
          )}
          {hasNeighborRight && (
            <g opacity={thermalView ? 0.45 : 0.72}>
              <polygon points="644,218 762,86 880,218" fill={thermalView ? '#223347' : '#A9786A'} stroke="#57514A" strokeWidth="1.5" />
              <rect x="650" y="214" width="230" height="176" fill={thermalView ? '#1F2F42' : '#DCD7CB'} stroke="#6F695F" strokeWidth="1.5" />
              <rect x="650" y="390" width="230" height="96" fill={thermalView ? '#182433' : '#BDB9AF'} stroke="#6F695F" strokeWidth="1" />
              <rect x="728" y="246" width="52" height="38" fill={thermalView ? '#2D4157' : '#B7C7CE'} stroke="#6F695F" strokeWidth="1" />
              <rect x="728" y="328" width="52" height="40" fill={thermalView ? '#2D4157' : '#B7C7CE'} stroke="#6F695F" strokeWidth="1" />
              <text x="765" y="446" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill={thermalView ? '#94A3B8' : '#57524A'}>
                {era.buildingType === 'Doppelhaushälfte' ? 'Nachbarhälfte' : 'Nachbarhaus'}
              </text>
            </g>
          )}

          {/* Ground & Soil */}
          <rect x="0" y="388" width="880" height="24" fill={groundTop} />
          <rect x="0" y="410" width="880" height="130" fill={soilColor} />
          <line x1="0" y1="388" x2="880" y2="388" stroke={thermalView ? '#314459' : '#6F7D63'} strokeWidth="2" />

          {/* Geothermal Deep Borehole Loops (if Geo Heat Pump installed) */}
          {hasGeoHp && (
            <g>
              <line x1="128" y1="395" x2="128" y2="520" stroke="#2CA0C8" strokeWidth="5" strokeLinecap="round" />
              <line x1="142" y1="395" x2="142" y2="520" stroke="#E06D44" strokeWidth="4" strokeLinecap="round" />
              <path
                d="M128 520 Q135 532 142 520"
                fill="none"
                stroke="#43B0D1"
                strokeWidth="4.5"
              />
              <path
                d="M135 405 L135 375 L220 375"
                fill="none"
                stroke="#2CA0C8"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                className="animate-dash-flow"
              />
              <text x="80" y="512" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#EAF4F8">
                Sole 100m
              </text>
            </g>
          )}

          {/* Main House Structural Shadow */}
          <rect x="234" y="218" width="414" height="270" fill="rgba(0,0,0,0.06)" />

          {/* === CHIMNEY (only active smoke when fossil fuel heating) === */}
          <g>
            <rect x="285" y="92" width="32" height="72" fill={thermalView ? '#3A4A5E' : '#8E5949'} stroke="#1A2128" strokeWidth="1.5" />
            <rect x="280" y="88" width="42" height="8" fill={thermalView ? '#4B5B70' : '#574F49'} />
            {!hasHeatPump && !hasDistrict && !thermalView && (
              <g>
                <circle cx="300" cy="74" r="9" fill="#B5B8BC" className="animate-smoke-drift" />
                <circle
                  cx="306"
                  cy="64"
                  r="12"
                  fill="#C4C7CB"
                  className="animate-smoke-drift"
                  style={{ animationDelay: '1.1s' }}
                />
                <circle
                  cx="298"
                  cy="56"
                  r="10"
                  fill="#A9AEB3"
                  className="animate-smoke-drift"
                  style={{ animationDelay: '2.1s' }}
                />
              </g>
            )}
          </g>

          {/* === BASEMENT SHELL (y: 392..492) === */}
          <g
            className="cursor-pointer transition-opacity"
            onClick={() => onSelectZone('basement')}
          >
            <rect
              x="230"
              y="390"
              width="420"
              height="96"
              fill={thermalView ? '#203040' : '#CAC6BC'}
              stroke={thermalView ? '#4E6278' : '#2C343D'}
              strokeWidth="2.5"
            />
            {/* Interior boiler/storage room partition */}
            <line x1="435" y1="392" x2="435" y2="486" stroke="#2C343D" strokeWidth="2" />

            {/* Cellar Ceiling Insulation Strip */}
            <rect
              x="234"
              y="392"
              width="412"
              height={hasBasementIns ? 14 : 5}
              fill={basementSlabColor}
              stroke="#1A2128"
              strokeWidth="1"
            />
            {hasBasementIns && !thermalView && (
              <rect x="234" y="392" width="412" height="14" fill="url(#insPattern)" opacity="0.65" />
            )}

            {/* Selection highlight for Basement */}
            <rect
              x="228"
              y="388"
              width="424"
              height="100"
              fill="none"
              stroke={zoneRing('basement')}
              strokeWidth={zoneStrokeWidth('basement')}
              strokeDasharray={selectedZone === 'basement' ? '8 4' : undefined}
              rx="2"
            />
          </g>

          {/* === EXTERIOR WALLS & INTERIOR FLOORS === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('facade')}
          >
            {/* Outer WDVS thick insulation wrap if installed */}
            {hasWdvs && (
              <rect
                x="216"
                y="214"
                width="448"
                height="176"
                fill={thermalView ? '#2B8A6E' : '#F4EEE0'}
                stroke={thermalView ? '#5BC4A2' : '#1B6B4A'}
                strokeWidth="2"
              />
            )}
            {/* Main Facade Walls */}
            <rect
              x="230"
              y="214"
              width="420"
              height="176"
              fill={facadeVisualColor}
              stroke="#2C343D"
              strokeWidth="2.5"
            />
            {/* Cavity fill indicator */}
            {hasCavity && !hasWdvs && !thermalView && (
              <g>
                <rect x="232" y="216" width="9" height="172" fill="#E3C468" />
                <rect x="639" y="216" width="9" height="172" fill="#E3C468" />
              </g>
            )}
            {/* Cutaway interior warm living rooms */}
            <rect
              x="248"
              y="222"
              width="384"
              height="166"
              fill={thermalView ? 'rgba(20, 30, 44, 0.35)' : '#F8F5EE'}
            />
            {/* Floor slab between Ground and First Floor */}
            <rect x="246" y="302" width="388" height="11" fill={thermalView ? '#2E435A' : '#CFCBC0'} stroke="#2C343D" strokeWidth="1" />
            {/* Partition walls */}
            <line x1="450" y1="222" x2="450" y2="302" stroke={thermalView ? '#4E6278' : '#CFCBC0'} strokeWidth="4" />
            <line x1="418" y1="313" x2="418" y2="388" stroke={thermalView ? '#4E6278' : '#CFCBC0'} strokeWidth="4" />

            {/* Subtle interior furniture silhouettes (only in architectural view) */}
            {!thermalView && (
              <g fill="#DED9CC" stroke="#ABA497" strokeWidth="1">
                {/* Ground floor sofa & lamp */}
                <rect x="466" y="362" width="68" height="22" rx="3" />
                <rect x="466" y="352" width="12" height="32" rx="2" />
                <rect x="522" y="352" width="12" height="32" rx="2" />
                {/* Dining table */}
                <rect x="308" y="362" width="56" height="4" />
                <line x1="316" y1="366" x2="316" y2="388" stroke="#ABA497" strokeWidth="2" />
                <line x1="356" y1="366" x2="356" y2="388" stroke="#ABA497" strokeWidth="2" />
                {/* Upstairs bed */}
                <rect x="280" y="280" width="76" height="20" rx="2" />
                <rect x="284" y="274" width="22" height="8" rx="2" fill="#ECE9E0" />
                {/* Bookshelf */}
                <rect x="558" y="254" width="38" height="46" />
              </g>
            )}

            {/* Selection highlight for Facade */}
            <rect
              x={hasWdvs ? 212 : 226}
              y="211"
              width={hasWdvs ? 456 : 428}
              height="182"
              fill="none"
              stroke={zoneRing('facade')}
              strokeWidth={zoneStrokeWidth('facade')}
              strokeDasharray={selectedZone === 'facade' ? '8 4' : undefined}
            />
          </g>

          {/* === RADIATORS / UNDERFLOOR HEATING PIPES === */}
          <g>
            {hasHeatPump ? (
              /* Warm low-temperature hydronic distribution lines */
              <g>
                <line
                  x1="262"
                  y1="305"
                  x2="618"
                  y2="305"
                  stroke="#E06F2B"
                  strokeWidth="3.5"
                  strokeDasharray="10 6"
                  className="animate-dash-flow"
                />
                <line
                  x1="262"
                  y1="386"
                  x2="618"
                  y2="386"
                  stroke="#E06F2B"
                  strokeWidth="3.5"
                  strokeDasharray="10 6"
                  className="animate-dash-flow"
                />
                <line
                  x1="290"
                  y1="388"
                  x2="290"
                  y2="442"
                  stroke="#E06F2B"
                  strokeWidth="3"
                />
              </g>
            ) : (
              /* Classic wall radiators */
              <g fill={hasHydraulic ? '#DF6A2B' : '#9B9DA1'} stroke="#2C343D" strokeWidth="1">
                <rect x="276" y="366" width="22" height="18" rx="1" />
                <rect x="590" y="366" width="22" height="18" rx="1" />
                <rect x="466" y="280" width="22" height="18" rx="1" />
              </g>
            )}
          </g>

          {/* === WINDOWS === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('windows')}
          >
            {[
              { x: 266, y: 238, w: 66, h: 42 },
              { x: 478, y: 238, w: 66, h: 42 },
              { x: 266, y: 326, w: 72, h: 42 },
              { x: 548, y: 326, w: 64, h: 42 },
            ].map((win, idx) => (
              <g key={idx}>
                <rect
                  x={win.x}
                  y={win.y}
                  width={win.w}
                  height={win.h}
                  fill={windowGlassColor}
                  stroke={hasTripleGlass ? '#1B6B4A' : '#2C343D'}
                  strokeWidth={hasTripleGlass ? 3 : 2}
                />
                <line
                  x1={win.x + win.w / 2}
                  y1={win.y}
                  x2={win.x + win.w / 2}
                  y2={win.y + win.h}
                  stroke={hasTripleGlass ? '#1B6B4A' : '#2C343D'}
                  strokeWidth="1.5"
                />
                {hasTripleGlass && !thermalView && (
                  <line
                    x1={win.x + 6}
                    y1={win.y + 8}
                    x2={win.x + 18}
                    y2={win.y + win.h - 8}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    opacity="0.55"
                  />
                )}
              </g>
            ))}

            {/* Selection outline around main lower window */}
            {selectedZone === 'windows' && (
              <rect
                x="542"
                y="320"
                width="76"
                height="54"
                fill="none"
                stroke={zoneRing('windows')}
                strokeWidth="3"
                strokeDasharray="6 3"
              />
            )}
          </g>

          {/* === VENTILATION DUCTS & HEAT RECOVERY UNIT === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('ventilation')}
          >
            {hasVentilation ? (
              <g>
                {/* Ductwork running across attic & rooms */}
                <path
                  d="M440 202 L440 232 L365 232 M440 232 L545 232 M440 232 L440 318 L395 318 M440 318 L515 318"
                  fill="none"
                  stroke="#2B89B5"
                  strokeWidth="4"
                  strokeDasharray="6 4"
                  className="animate-dash-flow"
                />
                <rect x="424" y="182" width="32" height="24" rx="3" fill="#2B89B5" stroke="#1A2128" strokeWidth="1.5" />
                <text x="431" y="198" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#FFFFFF" fontWeight="600">
                  WRG
                </text>
              </g>
            ) : (
              /* Clickable subtle icon badge in attic hallway */
              <g transform="translate(425, 178)">
                <rect
                  x="0"
                  y="0"
                  width="32"
                  height="24"
                  rx="4"
                  fill={breakdown.moldRisk ? '#B91C1C' : '#FAF9F5'}
                  stroke={selectedZone === 'ventilation' ? '#1B6B4A' : '#8A939C'}
                  strokeWidth={selectedZone === 'ventilation' ? 2.5 : 1.5}
                />
                <text
                  x="16"
                  y="15"
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={breakdown.moldRisk ? '#FFFFFF' : '#3F4852'}
                  fontWeight="600"
                >
                  AIR
                </text>
              </g>
            )}
            {selectedZone === 'ventilation' && (
              <rect
                x="418"
                y="172"
                width="46"
                height="36"
                fill="none"
                stroke={zoneRing('ventilation')}
                strokeWidth="2.5"
                strokeDasharray="5 3"
              />
            )}
          </g>

          {/* === ROOF & ATTIC === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('roof')}
          >
            {/* Outer roof slope */}
            <polygon
              points="194,218 440,66 686,218"
              fill={roofVisualColor}
              stroke="#2C343D"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {!thermalView && (
              <polygon points="194,218 440,66 686,218" fill="url(#tilePattern)" opacity="0.7" />
            )}

            {/* Attic interior cutaway triangle */}
            <polygon
              points="248,212 440,94 632,212"
              fill={thermalView ? '#203040' : '#E8E2D4'}
              stroke="#2C343D"
              strokeWidth="1.5"
            />

            {/* Full Rafter Insulation Layer */}
            {hasFullRoof && (
              <polygon
                points="232,212 440,84 648,212 630,212 440,98 250,212"
                fill={thermalView ? '#2B8A6E' : '#E2BA55'}
                stroke="#1B6B4A"
                strokeWidth="1.2"
              />
            )}

            {/* Attic floor slab insulation */}
            <rect
              x="244"
              y="206"
              width="392"
              height={hasAtticFloor || hasFullRoof ? 12 : 5}
              fill={hasAtticFloor || hasFullRoof ? (thermalView ? '#2B8A6E' : '#DFBC61') : '#9E968A'}
              stroke="#2C343D"
              strokeWidth="1"
            />

            {/* Selection highlight for Roof */}
            <polygon
              points="188,221 440,60 692,221"
              fill="none"
              stroke={zoneRing('roof')}
              strokeWidth={zoneStrokeWidth('roof')}
              strokeDasharray={selectedZone === 'roof' ? '9 4' : undefined}
            />
          </g>

          {/* === SOLAR PV ARRAY (on right south slope) === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('solar')}
          >
            {hasPv ? (
              <g>
                {/* Angled panel bank mounted flush on right slope */}
                <polygon
                  points="474,94 642,198 622,208 456,104"
                  fill="url(#pvGrad)"
                  stroke="#0F1F33"
                  strokeWidth="2"
                />
                {/* Solar cell divider grid lines */}
                {[0.25, 0.5, 0.75].map((t) => (
                  <line
                    key={t}
                    x1={474 + (642 - 474) * t}
                    y1={94 + (198 - 94) * t}
                    x2={456 + (622 - 456) * t}
                    y2={104 + (208 - 104) * t}
                    stroke="rgba(180,215,245,0.45)"
                    strokeWidth="1.2"
                  />
                ))}
                {/* Animated golden electricity flow down to battery/inverter */}
                <path
                  d="M580 174 L636 212 L636 446 L592 446"
                  fill="none"
                  stroke="#F0B129"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  className="animate-dash-flow"
                />
                {/* Sun rays hitting array */}
                {!thermalView && (
                  <g stroke="#F0B129" strokeWidth="1.8" strokeDasharray="4 4" opacity="0.72">
                    <line x1="710" y1="96" x2="545" y2="128" className="animate-dash-flow" />
                    <line x1="718" y1="112" x2="590" y2="154" className="animate-dash-flow" />
                  </g>
                )}
              </g>
            ) : (
              /* Ghost outline inviting solar click */
              <g opacity="0.72">
                <polygon
                  points="478,99 634,196 620,204 464,107"
                  fill="rgba(255,255,255,0.16)"
                  stroke={selectedZone === 'solar' ? '#F0B129' : '#FAF9F5'}
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <text
                  x="552"
                  y="156"
                  transform="rotate(31.5 552 156)"
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#FAF9F5"
                  fontWeight="600"
                >
                  + PV-DACH
                </text>
              </g>
            )}
            {hasBalconySolar && (
              <g>
                {/* Compact 800 W Balcony Solar module mounted under upper right window */}
                <rect x="476" y="286" width="70" height="18" rx="1.5" fill="url(#pvGrad)" stroke="#0F1F33" strokeWidth="1.5" />
                <line x1="499" y1="286" x2="499" y2="304" stroke="rgba(180,215,245,0.45)" strokeWidth="1" />
                <line x1="523" y1="286" x2="523" y2="304" stroke="rgba(180,215,245,0.45)" strokeWidth="1" />
                <text x="511" y="298" textAnchor="middle" fontSize="7" fontFamily="IBM Plex Mono, monospace" fill="#EAF4F8" fontWeight="600">
                  800 W
                </text>
              </g>
            )}
          </g>

          {/* === HEATING PLANT (Boiler Room + Outdoor Heat Pump) === */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectZone('heating')}
          >
            {hasHeatPump ? (
              <g>
                {/* Outdoor sleek Heat Pump unit on left lawn */}
                <g transform="translate(150, 326)">
                  <rect width="58" height="62" rx="4" fill="#ECEBE6" stroke="#2C343D" strokeWidth="2" />
                  <circle cx="29" cy="30" r="18" fill="#323C46" stroke="#1A2128" strokeWidth="1.5" />
                  <circle cx="29" cy="30" r="5" fill="#7D8894" />
                  <line x1="16" y1="30" x2="42" y2="30" stroke="#9BA6B2" strokeWidth="2" />
                  <line x1="29" y1="17" x2="29" y2="43" stroke="#9BA6B2" strokeWidth="2" />
                  <rect x="0" y="54" width="58" height="8" fill="#1B6B4A" rx="1" />
                </g>
                {/* Indoor Buffer Tank */}
                <rect x="266" y="416" width="44" height="66" rx="12" fill="#E6E9EC" stroke="#2C343D" strokeWidth="2" />
                <rect x="274" y="432" width="28" height="24" rx="2" fill="#1B6B4A" />
                <text x="288" y="447" textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#FFFFFF" fontWeight="600">
                  {hasGeoHp ? 'SOLE' : 'WP'}
                </text>
                {/* Flow pipe from outdoor unit */}
                <line x1="208" y1="368" x2="266" y2="430" stroke="#1B6B4A" strokeWidth="3" />
              </g>
            ) : hasPellets ? (
              <g>
                {/* Pellet Boiler + Fuel Silo */}
                <rect x="266" y="420" width="52" height="62" rx="3" fill="#6F767D" stroke="#2C343D" strokeWidth="2" />
                <rect x="274" y="432" width="36" height="18" fill="#1B6B4A" rx="1" />
                <text x="292" y="444" textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#FFFFFF" fontWeight="600">
                  PELLET
                </text>
                <rect x="330" y="426" width="64" height="56" rx="4" fill="#B5925B" stroke="#2C343D" strokeWidth="2" />
                <text x="362" y="458" textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#2A2012" fontWeight="600">
                  Lager
                </text>
              </g>
            ) : hasDistrict ? (
              <g>
                {/* District Heating Transfer Station */}
                <rect x="266" y="426" width="46" height="52" rx="4" fill="#E6E9EC" stroke="#2C343D" strokeWidth="2" />
                <rect x="273" y="436" width="32" height="20" fill="#1B6B4A" rx="1" />
                <text x="289" y="449" textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#FFFFFF" fontWeight="600">
                  FW
                </text>
                <line x1="150" y1="454" x2="266" y2="454" stroke="#E06F2B" strokeWidth="4" />
                <line x1="150" y1="464" x2="266" y2="464" stroke="#2B89B5" strokeWidth="3.5" />
                <text x="196" y="446" textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#F8FAFC" fontWeight="600">
                  Wärmenetz
                </text>
              </g>
            ) : (
              <g>
                {/* Legacy Oil or Gas Boiler */}
                <rect
                  x="266"
                  y="420"
                  width="54"
                  height="62"
                  rx="3"
                  fill={era.startingHeating === 'oil' ? '#705A4E' : '#858B92'}
                  stroke="#2C343D"
                  strokeWidth="2"
                />
                <rect x="276" y="432" width="34" height="18" fill="#D95338" rx="1" />
                <text x="293" y="444" textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#FFFFFF" fontWeight="600">
                  {era.startingHeating === 'oil' ? 'ÖL' : 'GAS'}
                </text>
                {/* Fuel tank for oil */}
                {era.startingHeating === 'oil' && (
                  <rect x="336" y="428" width="62" height="54" rx="6" fill="#59504A" stroke="#2C343D" strokeWidth="2" />
                )}
              </g>
            )}
            {selectedZone === 'heating' && (
              <rect
                x="144"
                y="320"
                width="184"
                height="168"
                fill="none"
                stroke={zoneRing('heating')}
                strokeWidth="2.5"
                strokeDasharray="6 3"
              />
            )}
          </g>

          {/* === INDOOR BATTERY STORAGE & INVERTER === */}
          <g className="cursor-pointer" onClick={() => onSelectZone('solar')}>
            {hasBattery ? (
              <g transform="translate(534, 424)">
                <rect width="48" height="58" rx="4" fill="#1F2933" stroke="#1A2128" strokeWidth="2" />
                <rect x="10" y="14" width="28" height="6" rx="1" fill="#299A3B" />
                <rect x="10" y="24" width="28" height="6" rx="1" fill="#299A3B" />
                <rect x="10" y="34" width="28" height="6" rx="1" fill="#299A3B" />
                <text x="24" y="51" textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#E6E9EC">
                  10kWh
                </text>
              </g>
            ) : hasPv ? (
              <g transform="translate(556, 426)">
                <rect width="28" height="36" rx="2" fill="#E2E5E8" stroke="#2C343D" strokeWidth="1.5" />
                <circle cx="14" cy="18" r="4" fill="#F0B129" />
              </g>
            ) : null}
          </g>

          {/* === EV WALLBOX (Right Garden Side) === */}
          <g className="cursor-pointer" onClick={() => onSelectZone('basement')}>
            {hasWallbox && (
              <g>
                {/* Wallbox charger on right wall */}
                <rect x="656" y="328" width="18" height="28" rx="3" fill="#1B6B4A" stroke="#1A2128" strokeWidth="1.5" />
                <path
                  d="M674 342 Q698 348 708 368"
                  fill="none"
                  stroke="#F0B129"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  className="animate-dash-flow"
                />
                {/* Clean EV Car Silhouette */}
                <g transform="translate(696, 354)">
                  <path
                    d="M8 22 L20 6 L64 6 L82 22 L92 22 L92 36 L4 36 L4 22 Z"
                    fill="#34404A"
                    stroke="#1A2128"
                    strokeWidth="1.5"
                  />
                  <circle cx="24" cy="36" r="8" fill="#1A2128" />
                  <circle cx="24" cy="36" r="3" fill="#B5BDC4" />
                  <circle cx="72" cy="36" r="8" fill="#1A2128" />
                  <circle cx="72" cy="36" r="3" fill="#B5BDC4" />
                </g>
              </g>
            )}
          </g>

          {/* === ANIMATED HEAT ESCAPE ARROWS (when insulation weak) === */}
          {(!hasFullRoof && !hasAtticFloor) && (
            <g stroke={thermalView ? '#FF6B52' : '#DC4720'} strokeWidth="2.5" fill="none" strokeLinecap="round">
              <path d="M350 116 L350 86 M343 93 L350 86 L357 93" className="animate-heat-rise" />
              <path d="M405 88 L405 58 M398 65 L405 58 L412 65" className="animate-heat-rise" style={{ animationDelay: '0.8s' }} />
            </g>
          )}
          {!hasWdvs && !hasCavity && (
            <g stroke={thermalView ? '#FF6B52' : '#E8731E'} strokeWidth="2" fill="none" strokeLinecap="round">
              {!hasNeighborLeft && (
                <path d="M224 274 L196 274 M203 268 L196 274 L203 280" className="animate-heat-rise" />
              )}
              {!hasNeighborRight && (
                <path d="M656 286 L684 286 M677 280 L684 286 L677 292" className="animate-heat-rise" style={{ animationDelay: '1.1s' }} />
              )}
            </g>
          )}

          {/* === CLEAN ZONE LOSS / CALLOUT LABELS === */}
          {[
            { zone: 'roof' as HouseZoneId, x: 440, y: 152, text: `Dach ${Math.round(roofShare * 100)}%` },
            { zone: 'facade' as HouseZoneId, x: 382, y: 268, text: `Wand ${Math.round(facadeShare * 100)}%` },
            { zone: 'windows' as HouseZoneId, x: 580, y: 312, text: `Glas ${Math.round(windowShare * 100)}%` },
            { zone: 'basement' as HouseZoneId, x: 486, y: 468, text: `Keller ${Math.round(basementShare * 100)}%` },
            { zone: 'heating' as HouseZoneId, x: 325, y: 406, text: hasHeatPump ? (hasGeoHp ? 'Sole-WP' : `WP JAZ ${breakdown.heatPumpCop?.toFixed(1).replace('.', ',')}`) : hasPellets ? 'Pellets' : hasDistrict ? 'Fernwärme' : `${era.startingHeating === 'oil' ? 'Öl' : 'Gas'}-Kessel` },
          ].map((tag) => {
            const isActive = selectedZone === tag.zone;
            return (
              <g
                key={tag.zone}
                className="cursor-pointer"
                onClick={() => onSelectZone(tag.zone)}
              >
                <rect
                  x={tag.x - 42}
                  y={tag.y - 12}
                  width="84"
                  height="21"
                  rx="4"
                  fill={isActive ? '#1B6B4A' : thermalView ? 'rgba(15,23,42,0.86)' : 'rgba(250,249,245,0.92)'}
                  stroke={isActive ? '#124C34' : thermalView ? 'rgba(255,255,255,0.28)' : 'rgba(26,33,40,0.2)'}
                  strokeWidth="1"
                />
                <text
                  x={tag.x}
                  y={tag.y + 2}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                  fill={isActive ? '#FFFFFF' : thermalView ? '#F8FAFC' : '#1A2128'}
                >
                  {tag.text}
                </text>
              </g>
            );
          })}

          {/* Thermal View Scale Legend */}
          {thermalView && (
            <g transform="translate(24, 24)">
              <rect x="0" y="0" width="166" height="52" rx="6" fill="rgba(10,16,28,0.86)" stroke="rgba(255,255,255,0.18)" />
              <text x="12" y="18" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#CBD5E1">
                Infrarot-Wärmeverlust
              </text>
              <defs>
                <linearGradient id="thermLegend" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2B8A6E" />
                  <stop offset="35%" stopColor="#3B82A6" />
                  <stop offset="65%" stopColor="#E5B832" />
                  <stop offset="85%" stopColor="#EA7B24" />
                  <stop offset="100%" stopColor="#D93B2B" />
                </linearGradient>
              </defs>
              <rect x="12" y="26" width="142" height="8" rx="2" fill="url(#thermLegend)" />
              <text x="12" y="45" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#94A3B8">
                Dicht
              </text>
              <text x="154" y="45" textAnchor="end" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#FCA5A5">
                Hoher Verlust
              </text>
            </g>
          )}
        </svg>

        {/* Contextual Zone Status Strip Overlaid Cleanly at Bottom */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1A2128]/88 text-[#FAF9F5] text-xs backdrop-blur-xs">
            <span className="font-medium">{ZONE_META[selectedZone].label}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-white/85">
              {selectedZone === 'solar'
                ? breakdown.pvGenerationKwh > 0
                  ? `${breakdown.pvGenerationKwh} kWh/Jahr Solarstrom`
                  : 'Keine PV installiert'
                : selectedZone === 'heating'
                ? breakdown.heatPumpCop
                  ? `Wärmepumpe JAZ ${String(breakdown.heatPumpCop).replace('.', ',')} · Vorlauf ca. ${breakdown.flowTemperatureC} °C`
                  : `${breakdown.heatingFuel === 'oil' ? 'Öl' : breakdown.heatingFuel === 'pellets' ? 'Pellet' : breakdown.heatingFuel === 'district' ? 'Fernwärme' : 'Gas'}-Heizung · Vorlauf ca. ${breakdown.flowTemperatureC} °C`
                : selectedZone === 'ventilation'
                ? `${Math.round(ventShare * 100)}% Verlust${hasIsfp ? ' · iSFP +5%' : ''}`
                : `${Math.round(
                    (selectedZone === 'roof'
                      ? roofShare
                      : selectedZone === 'facade'
                      ? facadeShare
                      : selectedZone === 'windows'
                      ? windowShare
                      : basementShare) * 100
                  )}% der Wärmeverluste`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {breakdown.moldRisk && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#B91C1C]/92 text-white text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Schimmelrisiko – Lüftung ergänzen
              </div>
            )}
            {breakdown.oversizedHeatPump && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#C26A14]/92 text-white text-xs font-medium">
                <Zap className="w-3.5 h-3.5" />
                Hülle dämmen für höhere JAZ
              </div>
            )}
            {!breakdown.moldRisk && !breakdown.oversizedHeatPump && weather === 'cold_snap' && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A2128]/82 text-white text-xs">
                <Snowflake className="w-3.5 h-3.5" />
                Kältewelle aktiv
              </div>
            )}
            {!breakdown.moldRisk && !breakdown.oversizedHeatPump && weather === 'sunny' && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A2128]/82 text-white text-xs">
                <Sun className="w-3.5 h-3.5 text-[#F0B129]" />
                Hoher Solarertrag
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Quick-Jump Zone Selector */}
      <div className="flex flex-wrap items-center gap-1 px-4 py-2.5 border-t border-[#E6E3DA] bg-[#F4F2EC]">
        {(Object.keys(ZONE_META) as HouseZoneId[]).map((zone) => {
          const isActive = selectedZone === zone;
          return (
            <button
              key={zone}
              type="button"
              onClick={() => onSelectZone(zone)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#1B6B4A] text-white'
                  : 'text-[#4A535C] hover:bg-[#E7E4DC] hover:text-[#1A2128]'
              }`}
            >
              {ZONE_META[zone].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
