# Konzerte in der Petruskirche

Website für die Petruskirche Kiel: Astro mit Cloudflare Workers, ChurchTools-Konzertdaten
und Kontakt-/Raumanfragen. Gestaltung: [DESIGN.md](DESIGN.md).
Lizenzen und Quellen: [COPYRIGHT.md](COPYRIGHT.md).

## Entwicklung

[Nix](https://nix.dev/install-nix) mit `nix-command` und `flakes` sowie
[devenv](https://devenv.sh/getting-started/) installieren. Die Projektumgebung liefert
Node.js, pnpm und die benötigten Laufzeitbibliotheken; Versionen sind gesperrt.

```sh
devenv tasks run project:setup
cp .dev.vars.example .dev.vars
# Lokale Secrets in .dev.vars ergänzen, dann:
devenv up
```

Die lokale URL steht im Serverlog; der Server bindet nur an `127.0.0.1`.
Ctrl+C beendet ihn, nach `devenv up -d` stattdessen `devenv processes down`.
Das bloße Öffnen von `devenv shell` installiert keine Abhängigkeiten.

## Prüfen und bauen

```sh
devenv shell -- pnpm exec vp run test  # Vitest: Fachlogik und Sicherheitsgrenzen
devenv tasks run project:quality      # Zusätzlich Format/Lint, Typen und Buildprüfungen
devenv tasks run project:build        # Produktionsbuild nach dist/
devenv test --clean                   # CI-Prüfung mit bereinigter Umgebung
```

Ohne Nix, etwa in Cloudflare Builds:

```sh
pnpm install --frozen-lockfile
pnpm exec vp run quality
```

Astro baut die Website; `vp run build` verwenden, nicht `vp build`.
Tests laufen ausschließlich mit Vitest und synthetischen Daten, ohne echten Versand.
Nur konkrete Fehler- und Sicherheitsrisiken automatisiert prüfen; Layout,
Tastaturbedienung und Browserabläufe bei betroffenen Änderungen manuell prüfen.
Build und laufenden Dev-/Preview-Server im selben Worktree nicht parallel betreiben.

## Inhalte pflegen

Adresse, Konzerttelefon und Angaben zu Seiteneingang, WC und Rollstuhlplätzen liegen in
`src/data/venue.ts`. Anfahrt und Zugang werden unter `/besuch-planen/` erläutert.
Fehlende Adressfelder für Konzerte in der Petruskirche ergänzt die Website aus
`src/data/venue.ts`, sofern die vorhandenen Angaben dazu passen. Abweichende Orte
oder Adressen in ChurchTools werden nicht mit der Standardadresse vermischt.

Das Favicon-Motiv liegt in `public/favicon.svg`. Bei einer Änderung daran auch
`public/favicon.png` (96 × 96, im HTML für Google verlinkt) und `public/favicon.ico`
(16, 32 und 48 px, Browser-Fallback) aus derselben Vorlage exportieren.

Für neue Konzerte die CT-Vorlagen 90, 93 oder 96 verwenden. Titel, Untertitel, Beginn,
Ende, Ort und Ticketlink sind native Felder. Das Ende dient nur der internen Zuordnung zu
Programm und Archiv. Öffentlich wird keine Endzeit oder berechnete Dauer angezeigt.
In der Beschreibung steht jede Überschrift auf einer eigenen Zeile; den Inhalt nach
einer Leerzeile eintragen:

```text
--- Kurzbeschreibung

--- Langbeschreibung

--- Programm

--- Programmhinweise

--- Einlass

--- Pause

--- Mitwirkende

--- Veranstalter

--- Barrierefreiheit

--- Intern
```

Die Konzertdetailseite unterstützt in den Beschreibungstexten `**Fettdruck**`,
`*Kursivschrift*`, Aufzählungen (`- `), nummerierte Listen (`1. `) und Links wie
`[Zum Ensemble](https://example.org/)`. Als Linkziele sind nur vollständige HTTP- und
HTTPS-Adressen ohne Zugangsdaten erlaubt. HTML wird nicht ausgeführt. Abschnitte mit
Vorlagen wie `[Bitte ergänzen]` oder Markdown-Bildern bleiben vollständig ausgeblendet.
Konzertkarten, Suche und Suchmaschinen verwenden Klartext mit dem sichtbaren Linktext.

Nur bekannte öffentliche Abschnitte befüllen; vertrauliche Notizen gehören unter
`--- Intern`, nicht mitten in einen öffentlichen Abschnitt. Auch vom CT-Editor als
`\--- Intern` gespeicherte Überschriften werden erkannt. Fehlende Angaben bleiben
leer. Ohne Ortsangabe gilt die Petruskirche Kiel; bei abweichendem Ort die zugehörige
Adresse in CT pflegen.

Nur Termine mit ausdrücklich öffentlicher Sichtbarkeit (`isInternal: false`) werden übernommen.
Der CT-Datencache ist fünf Minuten frisch, bei Ausfällen höchstens 24 Stunden ab letztem
Erfolg nutzbar. Für sofortige Rücknahmen auch die betroffenen CDN-Caches leeren und den
statischen Startseiten-Fallback neu bauen; die Datencache-Frist löscht keine Seitenkopien.

## Konfiguration und Betrieb

- `astro.config.mjs`: kanonische Domain und Astro-Konfiguration.
- `wrangler.toml`: öffentliche Variablen, Worker-Bindings und Formularaktivierung.
  ChurchTools zeigt den Konzertkalender als **#5** an; seine REST-API-ID ist **3**.
- `.dev.vars`: lokale Secrets gemäß `.dev.vars.example`, niemals einchecken.
  `CHURCHTOOLS_TOKEN` braucht Leserechte für den Konzertkalender; Ressourcen und
  Buchungen sind erst bei einer Reaktivierung der Verfügbarkeitsvorschau erforderlich.
  `TURNSTILE_SECRET` gehört ausschließlich auf den Server. Produktionssecrets separat
  über Cloudflare/Wrangler verwalten.
- Die öffentliche Verfügbarkeitsvorschau ist vorerst deaktiviert, da interne Belegungen
  (z. B. Reinigung) keine verlässliche Aussage zur Terminverfügbarkeit erlauben. Die
  Kalenderkomponente und Fachlogik bleiben unter `src/features/availability/` erhalten;
  vor einer Reaktivierung der Komponente und des API-Endpunkts die Belegungslogik klären.
- Änderungen an Formularadressen oder Versandmodus erfordern einen gemeinsamen Neubau
  von statischem HTML und Worker. Versand nutzt die getrennte Absender-Subdomain
  `formmail.petruskirche.events`; MX/SPF der Hauptdomain bei IONOS nicht dafür umstellen.
- Die Indexierung auf `petruskirche.events` ist freigegeben (`src/lib/seo.ts`).
  Vorschauversionen, technische Endpunkte, Fehlerseiten und gefilterte Suchergebnisse
  bleiben `noindex`. Die Indexierungsfreigabe ersetzt keine Datenschutz- oder
  Versandfreigabe; echte Testnachrichten benötigen weiterhin eine ausdrückliche Freigabe.
- Cloudflare Builds verwendet `pnpm exec vp run build`. Versionsvorschauen verwenden
  `pnpm exec wrangler versions upload --keep-vars`, ohne Produktionstraffic umzuschalten.
- `src/lib/security.ts` setzt CSP, Framing-Schutz, COOP und HSTS (nur HTTPS auf der
  Hauptdomain, ohne `includeSubDomains` oder Preload). Astro erzeugt beim Build die
  SHA-256-Hashes des Startseiten-Server-Islands; `astro.config.mjs` übernimmt sie in
  die Asset-Header. Die übrigen Module werden extern geladen, damit Programm- und
  Archivwechsel mit ClientRouter funktionieren. Links zur Startseite laden ein neues
  Dokument mit dessen eigenen Hashes. Bei Änderungen an Skripten, Bildern oder
  Formularen CSP im Produktionsbuild prüfen, einschließlich Turnstile.
  Trusted Types wurden im Report-Only-Modus geprüft: Astro verwendet derzeit
  inkompatible DOM-Sinks beim Router und Server-Island. Daher noch nicht erzwingen
  und keine pauschal alles akzeptierende Trusted-Types-Policy einführen.
- `public/llms.txt` führt zu öffentlichen, aktuellen Inhalten; keine Kopie der
  Konzertdaten pflegen. Das experimentelle WebMCP-Tool `find_concerts` ist nur auf
  Programm und Archiv für die bestehende GET-Suche verfügbar. Kontakt- und
  Raumanfragen werden nicht als Agenten-Tools angeboten. Für Browser, die WebMCP
  noch im [Origin Trial](https://developer.chrome.com/docs/ai/webmcp/) anbieten,
  den öffentlichen, domain-spezifischen Token in `WEBMCP_ORIGIN_TRIAL_TOKEN` in
  der Produktionskonfiguration setzen. Lokal kann die Funktion mit Chromes
  experimenteller WebMCP-Option getestet werden; ohne Unterstützung bleibt die
  gewöhnliche HTML-Suche unverändert. Eine ARD-Datei ist erst sinnvoll, wenn
  tatsächlich Agenten-Dienste katalogisiert werden können.
