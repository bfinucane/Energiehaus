import { useState } from 'react';
import { X, Check, Trash2 } from 'lucide-react';

export type LegalTab = 'impressum' | 'datenschutz' | 'hinweis' | 'go_live';

interface LegalModalProps {
  initialTab: LegalTab;
  onClose: () => void;
  onClearLocalData: () => void;
}

export function LegalModal({ initialTab, onClose, onClearLocalData }: LegalModalProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);
  const [cleared, setCleared] = useState(false);

  const tabs: { id: LegalTab; label: string }[] = [
    { id: 'impressum', label: 'Impressum' },
    { id: 'datenschutz', label: 'Datenschutz' },
    { id: 'hinweis', label: 'Hinweis' },
    { id: 'go_live', label: 'Veröffentlichung' },
  ];

  const handleClear = () => {
    onClearLocalData();
    setCleared(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A2128]/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-[#FAF9F5] border border-[#DDDAD0] rounded-2xl flex flex-col overflow-hidden animate-panel-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E3DA] flex items-center justify-between gap-4">
          <h3 id="legal-modal-title" className="font-display font-semibold text-xl text-[#1A2128]">
            Rechtliches &amp; Veröffentlichung
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schließen"
            className="p-1.5 rounded-md text-[#68717A] hover:text-[#1A2128] hover:bg-[#EAE7DE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 py-2.5 bg-[#F4F2EC] border-b border-[#E6E3DA] flex flex-wrap items-center gap-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#FAF9F5] text-[#1A2128] shadow-xs'
                  : 'text-[#525C66] hover:text-[#1A2128]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto text-sm text-[#424B54] leading-relaxed space-y-4">
          {tab === 'impressum' && (
            <>
              <div className="space-y-2.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Angaben gemäß § 5 DDG
                </h4>
                <img
                  src="/impressum-kontakt.png"
                  alt="Betreiberangaben und Kontaktdaten gemäß § 5 DDG"
                  className="block w-full max-w-[390px] h-auto select-none"
                  draggable={false}
                />
              </div>
            </>
          )}

          {tab === 'datenschutz' && (
            <>
              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Datenschutz auf einen Blick (DSGVO)
                </h4>
                <p>
                  Diese Anwendung wurde datensparsam umgesetzt. Es werden keine Analyse-Tools, Werbe-Cookies oder externen Schriftarten-Server (wie Google Fonts) geladen. Alle Schriftarten werden lokal mit der Webseite ausgeliefert.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Lokale Speicherung im Browser (localStorage)
                </h4>
                <p>
                  Damit Ihr Spielstand und Ihre Bestenliste erhalten bleiben, speichert die App diese Daten ausschließlich lokal im Speicher Ihres Browsers (<code>localStorage</code>). Eine Übertragung an den Betreiber oder Dritte findet nicht statt.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C9C5B9] bg-white text-xs font-medium text-[#1A2128] hover:bg-[#ECEAE2] transition-colors cursor-pointer"
                  >
                    {cleared ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#1B6B4A]" />
                        Lokale Spielstände gelöscht
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                        Alle lokalen Daten löschen
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Hosting &amp; Server-Logs
                </h4>
                <p>
                  Beim Aufruf einer öffentlich gehosteten Webseite verarbeitet der Hosting-Anbieter (united-domains.de) aus technischen Gründen kurzzeitig IP-Adresse und Zugriffsdaten in Server-Logfiles (Art. 6 Abs. 1 lit. f DSGVO). Weitere Informationen finden Sie in den Datenschutzhinweisen von united-domains.de.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">Externe Links</h4>
                <p>
                  Die Links zu KfW, BAFA, Energieeffizienz-Expertenliste, Energiewechsel und Verbraucherzentrale öffnen sich in einem neuen Tab und unterliegen den Datenschutzbestimmungen der jeweiligen Anbieter.
                </p>
              </div>
            </>
          )}

          {tab === 'hinweis' && (
            <>
              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Simulations- und Beratungshinweis
                </h4>
                <p>
                  Alle im Spiel dargestellten Baukosten, Energieeinsparungen, CO₂-Preise, Wärmeverluste, Kreditzinsen und Förderquoten sind vereinfachte Modell- und Richtwerte zu Bildungs- und Orientierungszwecken.
                </p>
                <p>
                  EnergieHaus ersetzt keine individuelle Energieberatung durch zertifizierte Energieeffizienz-Experten, keine Heizlastberechnung und keine verbindliche Rechts- oder Fördermittelberatung. Maßgeblich sind stets die aktuellen technischen Mindestanforderungen und Bedingungen von KfW und BAFA.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Haftung für externe Links
                </h4>
                <p>
                  Für Inhalte verlinkter externer Seiten sind ausschließlich deren jeweilige Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverstößen oder geänderten Programmadressen werden die Verweise entfernt bzw. aktualisiert.
                </p>
              </div>
            </>
          )}

          {tab === 'go_live' && (
            <>
              <div className="space-y-1.5">
                <h4 className="font-display font-semibold text-[#1A2128]">
                  Checkliste für den öffentlichen Livegang
                </h4>
                <p className="text-xs text-[#525C66]">
                  Die technischen Voraussetzungen sind bereits in dieser App umgesetzt. Für einen sauberen Start in Deutschland bleiben nur noch folgende Schritte:
                </p>
              </div>

              <ul className="space-y-2.5 text-xs">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1B6B4A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#1A2128]">Lokale Schriftarten (erledigt):</strong> Alle Fonts werden DSGVO-konform lokal ausgeliefert – keine externen Anfragen an Google Fonts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1B6B4A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#1A2128]">Favicon, Social-Vorschau &amp; robots.txt (erledigt):</strong> Grundlegende SEO- und Sharing-Dateien sind integriert.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1B6B4A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#1A2128]">Datenschutz- &amp; Simulationshinweis (erledigt):</strong> Inklusive Löschbutton für lokale Spielstände.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1B6B4A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#1A2128]">Impressum &amp; Hosting-Hinweis (erledigt):</strong> Kontaktdaten als Grafik eingebunden und Hosting-Hinweis für united-domains.de ergänzt.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-4 h-4 rounded-full border border-[#8E969E] text-[10px] font-mono flex items-center justify-center shrink-0 mt-0.5 text-[#525C66]">
                    1
                  </span>
                  <span>
                    <strong className="text-[#1A2128]">Gebaute Dateien hochladen:</strong> Den Inhalt des Ordners <code>dist/</code> (nach <code>npm run build</code>) per SFTP/FTP in das Webspace-Verzeichnis bei united-domains.de hochladen und HTTPS (SSL) aktivieren.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-4 h-4 rounded-full border border-[#8E969E] text-[10px] font-mono flex items-center justify-center shrink-0 mt-0.5 text-[#525C66]">
                    2
                  </span>
                  <span>
                    <strong className="text-[#1A2128]">Fördersätze jährlich prüfen:</strong> KfW- und BAFA-Konditionen sowie CO₂-Preispfad gelegentlich gegen die verlinkten offiziellen Seiten abgleichen.
                  </span>
                </li>
              </ul>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E6E3DA] bg-[#F4F2EC] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1A2128] text-white text-xs font-medium hover:bg-[#2B3540] transition-colors cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
