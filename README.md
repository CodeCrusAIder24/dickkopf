# Dickkopf

Baukasten für Chibi-Figuren mit vier Mini-Games. PWA in TypeScript und Canvas 2D, ohne Framework und ohne Laufzeit-Abhängigkeiten.

```
npm install
npm run dev       # Entwicklung
npm run build     # nach dist/, mit Service Worker
npm run preview   # dist/ ansehen, Port 4173
npm test          # Figuren-Codes
npm run icons     # Icons und Startbilder neu zeichnen (braucht Playwright)
```

**Hosten:** Inhalt von `dist/` auf einen beliebigen statischen Server mit HTTPS legen, auch in einen Unterordner. Ohne HTTPS gibt es weder Installation noch Offline-Betrieb. `sw.js` und `index.html` sollten nicht lange zwischengespeichert werden.

**Adresse nicht wechseln:** Der Browser speichert Figuren je Domain. Eine neue Adresse beginnt leer.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/figure` | Figur: Optionen, Zeichnung, Zufall, Code |
| `src/world` | Essen, Gegner, Orte, Fassade und die Notlösungen für freie Eingaben |
| `src/games` | Spiele. `kit.ts` enthält die Schnittstelle, `registry.ts` die Liste |
| `src/platform` | Alles, was vom Gerät abhängt: je eine Datei für Speichern, Teilen, Vibration, Ton, Unterbrechung, Update |
| `src/ui` | Bildschirme |
| `lab.html` | Prüfstand, nur in der Entwicklung: `?n=40`, `?mx=glasses,nose`, `?game=run&at=5` |

**Neues Spiel:** Datei mit einem `GameDef` anlegen und in `registry.ts` eintragen. Auswahl, Pause, Bestwerte, Ende und Teilen kommen von selbst.

**Neue Optionen:** nur hinten an die Listen in `options.ts` anhängen, nie umsortieren. Alte Figuren und Codes verweisen auf die Position.

**Neues Speicherformat:** `SCHEMA` erhöhen und einen Schritt in `MIGRATE` ergänzen (`storage.ts`).

## Als App verpacken

```
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build && npx cap add ios && npx cap add android
```

`appId` in `capacitor.config.json` vorher ersetzen. Danach tauschen:

- `storage.ts`: `useBackend()` mit `@capacitor/preferences`
- `share.ts`: `@capacitor/share`, `haptics.ts`: `@capacitor/haptics`
- `lifecycle.ts`: Ereignisse `pause` und `resume` aus `@capacitor/app`; Zurück-Taste ruft `goBack()` aus `ui/nav.ts`
- Hochformat in Xcode und im Android-Manifest festlegen

Schriften: Sofia Sans, SIL Open Font License.
