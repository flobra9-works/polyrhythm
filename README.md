# Polyrhythm

Visuelles Polyrhythmus-Metronom — Nachbau der Base44-App *RhythmCircle* als
eigenständige, lokal laufende Web-App (Grundlage für die spätere Android-App).

**Live: <https://flobra9-works.github.io/polyrhythm/>**

Auf dem Handy im Browser öffnen und über das Menü „Zum Startbildschirm
hinzufügen" installieren — die App startet dann im Vollbild mit eigenem Icon.
Jedes Gerät hat seine eigenen Daten, es gibt keine Synchronisation.

Die rekonstruierte Funktions-Spezifikation der Original-App liegt als `SPEC.md`
nur lokal und ist bewusst nicht Teil dieses Repos.

## Entwicklung

```bash
npm install
npm run dev
```

Läuft auf <http://localhost:5699>. Jeder Push auf `main` baut und veröffentlicht
automatisch nach GitHub Pages (`.github/workflows/deploy.yml`).

| Befehl | Zweck |
|---|---|
| `npm run dev` | Dev-Server mit HMR |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Build lokal testen |
| `npm run typecheck` | TypeScript prüfen |

## Modi

| Route | Modus | Inhalt |
|---|---|---|
| `#/` | Circle | Polyrhythmus-Metronom mit konzentrischen Rhythmuskreisen |
| `#/metronome` | Metronome | Klassischer Metronom mit Pendel |
| `#/practice` | Practice | Generiertes Rhythmus-Notenlesen |
| `#/statistics` | Statistik | Übungsminuten und Durchläufe pro Tag |
| `#/settings` | Einstellungen | Theme, Display, Vibration, Daten |

Presets lassen sich in allen drei Spielmodi unter eigenem Namen speichern und
wieder laden (Lesezeichen-Symbol rechts in der Kopfzeile); jeder Modus hat seine
eigene Liste.

## Rhythmuskreis

Jedes Instrument bekommt einen Ring in einer eigenen Farbe — acht über den
Farbkreis verteilte Töne, damit sich zwei Ringe nie ähnlich sehen. Die Farben
sind Theme-Tokens (`--ring-1` … `--ring-8`) mit getrennten Werten für Hell und
Dunkel. Der farbige Punkt in der Instrumentenliste ist die Legende dazu.

Ein Instrument lässt sich antippen und **während der Wiedergabe** ändern: Klang
und Schrittzahl werden auf dem nächsten Schritt übernommen, ohne dass etwas
stoppt. Die Engine liest die Liste bei jedem Schritt über eine Referenz, deshalb
genügt dafür kein Neustart. Beim Ändern der Schrittzahl bleiben die vorhandenen
Schritte erhalten, neue kommen eingeschaltet dazu.

Über dem Bild schaltest du zwischen **Kreis** und **Raster** um — der Drumcomputer-
Ansicht. Dort bekommt jedes Instrument eine eigene Zeile, die genau einen Takt
breit ist und in seine eigene Schrittzahl geteilt wird: drei Schritte stehen also
in derselben Breite wie vier oder acht, und der Polyrhythmus ist an den
unterschiedlich breiten Feldern direkt ablesbar. Eine gemeinsame Positionslinie
über alle Zeilen zeigt, dass es dieselbe Zeit ist. Die Wahl wird gespeichert.

Damit das aufgeht, müssen die Felder die Zeile lückenlos kacheln: die Linie
bildet die Zeit linear auf die Breite ab, jeder Abstand *zwischen* den Feldern
würde sie also gegenüber dem hervorgehobenen Feld aus dem Tritt bringen. Der
sichtbare Zwischenraum entsteht deshalb durch Polsterung *innerhalb* der Felder,
Vierergruppen durch einen kräftigeren Rand statt durch größere Abstände.

In der Mitte des Kreises läuft ein Zeiger, der pro Takt genau eine Umdrehung macht und
dadurch immer auf den gerade klingenden Beat zeigt. Der Ring um die Nabe füllt
sich über den Takt, der Kern pulsiert auf jeder Zählzeit und stärker auf der
Eins, und jeder Anschlag schickt eine Welle in der Farbe des Instruments nach
außen.

## Klangbibliothek

Vierzehn Instrumente, alle in Web Audio synthetisiert — keine Samples, damit die
App klein und offlinefähig bleibt:

Metronom · Bass Drum · Snare · Hi-Hat · Hi-Hat offen · Rimshot · Clap ·
Tom hoch · Tom tief · Ride · Crash · Cowbell · Triangel · Xylophon

Die Namen folgen der eingestellten Sprache.

Trommeln entstehen aus Sinus-Sweeps und gefiltertem Rauschen, Becken und Cowbell
aus sechs inharmonischen Rechteckwellen (die klassische 808-Methode), Triangel
und Xylophon aus einem Grundton mit festen Teiltönen. Die offene Hi-Hat ist die
geschlossene, nur ausklingen gelassen und mit etwas Metall darunter.

Im **Metronome**-Tab ist der Klang für die Eins, die übrigen Zählzeiten und die
Unterteilungen getrennt wählbar; im **Practice**-Tab wählst du den Klang der
Noten. Ein Wechsel spielt den Sound sofort zur Probe an.

## Practice-Tab

- **Takte/Zeile** und **Zeilen** getrennt einstellbar (je 1–4). Zwei Takte pro
  Zeile ist die Voreinstellung; bis zu vier Zeilen stehen untereinander wie in
  gedruckten Noten, Taktart nur auf der ersten.
- **Kombinationen** — bei Achteln und Sechzehnteln wählst du aus, welche
  Ein-Zählzeit-Rhythmuszellen vorkommen dürfen (4 bzw. 16 Stück, als echte
  Notenbilder dargestellt). Jede Zählzeit wird dann zufällig aus dem gewählten
  Vorrat gebaut — so übst du gezielt eine Figur statt beliebiger Zufallsrhythmen.
- **Endloses Lesen** — sobald der Playhead eine Zeile verlassen hat, wird genau
  diese Zeile im Hintergrund durch neues Material ersetzt. Es kommt also
  ununterbrochen Neues nach, ohne dass sich je die Zeile ändert, die du gerade
  liest. Braucht mindestens zwei Zeilen.
- **Metronom** — zählt zusätzlich Viertel mit und betont die Eins jedes Takts,
  mit eigenen Klängen und eigener Lautstärke. Der Klick läuft auf dem
  Viertel-Raster, nicht auf dem der Übung: bei ganzen und halben Noten liegen
  mehrere Klicks innerhalb eines Schritts, bei Achteln und Sechzehnteln teilen
  sich mehrere Schritte eine Viertel. Beide Fälle sind nachgemessen — Klicks
  exakt im Viertelabstand, Akzent exakt auf jedem Taktanfang.
- **Vollbild** — blendet alles außer Noten, Tempo und Start/Stopp aus und
  fordert, wo die Plattform es zulässt, echtes Vollbild samt Querformat an.
  Beides ist optional: iOS Safari kennt weder das eine noch das andere, dort
  bleibt der Ablenkungsfrei-Modus trotzdem nutzbar.

## Sprache

Die Oberfläche gibt es auf **Englisch** (Voreinstellung) und **Deutsch**,
umschaltbar in den Einstellungen. Alle Texte liegen in `src/lib/i18n.tsx`; das
deutsche Wörterbuch ist so typisiert, dass ein fehlender Schlüssel den Build
bricht statt still auf Englisch zurückzufallen.

## Bedienung

Start/Stopp ist auf allen drei Spielseiten ein schwebender Button unten rechts —
er bleibt beim Scrollen immer erreichbar, denn am Notenständer greift man
danach, ohne hinzusehen.

Der Drehregler für das Tempo wird gedreht, nicht geschoben: der Winkel um die
Mitte wird verfolgt und aufsummiert, 1° entspricht 0,55 BPM. Über den Punkt
hinter dem Regler springt nichts, weil der Winkelsprung bei ±180° abgefangen
wird; ganz nah an der Mitte, wo der Winkel bedeutungslos wird, greift eine
Totzone. Im Metronome-Tab liegt zusätzlich eine kompakte Variante links unten,
gegenüber vom Start/Stopp-Knopf.

Die Kopfzeile ist auf jeder Seite gleich aufgebaut: links Zeichen und Schriftzug,
mittig der Name des Tabs, rechts die Aktionen der Seite (Presets, im Practice-Tab
zusätzlich Vollbild). Die Seiten tragen keine eigene Überschrift mehr — das
spart oben rund 60 Pixel, die auf dem Handy der Darstellung zugutekommen. Einen
Zurück-Knopf gibt es nicht, navigiert wird über die Leiste unten.

Ihre Steuerelemente reichen die Seiten per Portal in die Kopfzeile
(`HeaderActions`), damit das Layout nichts über den Zustand der einzelnen Seiten
wissen muss.

## Serie

Ein Tag zählt ab **5 Minuten** Übung im Practice-Tab. Die Statistik zeigt, wie
viele solcher Tage ohne Unterbrechung aufeinanderfolgen. Ein noch nicht geübter
heutiger Tag bricht die Serie nicht — erst ein ganz ausgelassener Tag tut das.
Darunter steht, wie viele Minuten heute noch fehlen.

## Unterschiede zum Original

**Timing.** Das Original taktete per `setInterval`, was hörbar driftet. Hier
läuft ein Lookahead-Scheduler (`src/lib/scheduler.ts`): ein 25-ms-Timer stellt
Töne 120 ms im Voraus in die Web-Audio-Queue, die Ausgabe hängt damit an der
Audio-Clock statt am JS-Event-Loop. Gemessen über 55 Schläge: 0 ms Abweichung.
Die Visualisierung wird aus derselben Queue per `requestAnimationFrame`
nachgezogen, Bild und Ton bleiben synchron.

**Persistenz.** BPM, Instrumente, Taktart, Presets und Statistik liegen im
`localStorage` — nach einem Neustart ist alles noch da. Das Original hielt
alles nur im Speicher, ein Reload setzte zurück.

**Kein Konto.** Kein Login, keine Datenübertragung, keine Fremd-Requests zur
Laufzeit — alle Daten bleiben im Browser des Geräts. Zum *Laden* der Seite
braucht es über GitHub Pages allerdings Netz: es gibt noch keinen Service
Worker, die App ist also nicht echt offlinefähig.

**Tap-Tempo.** Tempo antippen statt am Regler suchen; Mittelwert über die
letzten sechs Taps, Pause > 2,5 s startet eine neue Messung.

**Wake-Lock.** Der Bildschirm bleibt während der Wiedergabe an
(abschaltbar in den Einstellungen).

**Haptik.** Kurze Vibration auf Zählzeiten und beim Tappen (abschaltbar).

**Notation.** Achtel und Sechzehntel werden gebalkt statt einzeln gefähnelt.
Gruppiert wird pro Zählzeit — Balken überschreiten nie eine Zählzeit, genau das
macht das Metrum lesbar. Innerhalb einer Zählzeit bekommt jede ununterbrochene
Folge von zwei oder mehr Noten einen Balken (bei Sechzehnteln doppelt), eine
allein stehende Note behält ihr Fähnchen. Die Taktbreite wächst mit der
Notendichte; wird eine Übung zu breit für die Karte, scrollt das System
horizontal und zieht beim Abspielen automatisch zum aktuellen Takt mit.

**Pendel.** Im Original schlug das Pendel eine volle Sinuswelle pro Takt, die
Zählzeiten fielen dadurch abwechselnd auf die Mitte und die Umkehrpunkte. Jetzt
braucht es genau eine Zählzeit von links nach rechts — jeder Ton fällt auf einen
Umkehrpunkt, wie bei einem mechanischen Metronom.

**Statistik.** Das Original zeigte eine „Genauigkeit", die keine Messung war,
sondern die Formel `40 + Durchläufe × 20`. Stattdessen werden hier die
tatsächlichen **Durchläufe** gezählt und offen so benannt. Nur Sessions ab
30 Sekunden werden gespeichert.

## Icon

Das Motiv ist die Aussage der App in einem Bild: ein Vierer- und ein
Dreier-Zyklus als Quadrat und Dreieck übereinander, die sich nur auf der Eins
treffen — dort sitzt der hervorgehobene Punkt.

| Datei | Zweck |
|---|---|
| `public/icon.svg` | Master, abgerundetes Quadrat |
| `public/icon-maskable.svg` | Android-Adaptive, Motiv auf 70 % in der Safe Zone |
| `public/favicon.svg` | reduziert, lesbar bis 16 px |
| `public/icons/*.png` | gerenderte Größen (1024 – 32, Apple-Touch, maskable) |

PNGs neu erzeugen nach einer Änderung an den SVGs:

```bash
node scripts/render-icons.mjs
```

## Aufbau

```
src/
  lib/
    audio.ts        Web-Audio-Synthese aller vierzehn Sounds (keine Samples)
    rhythm.ts       Rhythmuszellen und Takt-Generator
    scheduler.ts    Lookahead-Scheduler
    storage.ts      localStorage-Helfer, persistente Hooks, Migrationen
    device.ts       Wake-Lock und Vibration
    utils.ts        kgV, Winkel, Klassen-Helfer
  store/            Metronom-State und Theme (React Context, persistiert)
  components/       Layout, Rhythmuskreis, Notensystem, BPM-Regler, UI-Bausteine
  pages/            Ein Modul pro Route
```

Der Kern des Polyrhythmus liegt in `CirclePage`: alle Instrumente teilen sich
ein Raster von `kgV(alle Beat-Zahlen)` Schritten pro 4/4-Takt. Ein Instrument
mit N Beats spielt also alle `kgV / N` Schritte — so laufen 4 gegen 3 gegen 7
exakt zusammen und treffen sich beim Taktanfang wieder.

## Nächster Schritt: Android

Geplant über Capacitor (gleicher Code, nativer Container):

```bash
npm i -D @capacitor/cli && npm i @capacitor/core @capacitor/android
npx cap init Polyrhythm com.deinname.polyrhythm --web-dir=dist
npm run build && npx cap add android && npx cap sync
```

Das Routing läuft bereits über Hash-Routen und der Build nutzt relative Pfade,
damit die App aus dem Dateisystem des WebViews funktioniert. Für den Play Store
kommen dann noch App-Icons, Splash-Screen, Signing-Key und ein AAB-Release-Build
dazu.
