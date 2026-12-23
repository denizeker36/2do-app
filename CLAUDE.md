# CLAUDE.md – 2DO-App

## Rolle
Deniz, selbstständig (Rheinheitsgrad Reinigungsdienst), Mac + iPhone.
Antworten: Deutsch, Du-Form, extrem direkt, kurz, ohne Floskeln. Machen statt reden.

## Projekt
- Repo: denizeker36/2do-app. Die ganze App ist eine Datei: index.html (ca. 208 KB).
- Live: https://denizeker36.github.io/2do-app/ (GitHub Pages ab main).
- Backup des alten Stands: Branch backup-vor-deepsea-2026-12-20.
- Daten: Supabase-Projekt rhg-einsatzplaner (ID klxlwbkxzsxvfxjnuulz).
  · todo_docs: owner, coll, id, data jsonb. coll = tasks | projects | meta. Owner 057900ac-08f7-4ac6-81ba-10a56d66c340.
  · vault_notes: path, title, folder, body, links[], updated_at. Quelle der Mindmap "Deep Sea", in der App nur lesen.
- Mindmap-Knoten: todo_docs coll 'meta' (mn_a_*, mn_p_*).

## Stand 20.12.2026
- Bereiche fest im Array AREAS: it, reinigung, musik, privat, obsidian.
  Neu ist obsidian: {id:'obsidian',name:'Obsidian',short:'Obsidian',c:'#A78BFA',icon:'gem'}, dazu Icon "gem" in IC, .strip mit 6 Spalten, .areas.wide4 ab 1280px auto-fit.
- Projekt "Obsidian" = pobsidian01 (area 'obsidian').
- Aufgaben mit src='obsidian' kommen aus dem Obsidian-Vault. Ein Mac-Skript (alle 30 s) und die Edge Function vault-sync gleichen sie in beide Richtungen ab (Haken setzen und zurücknehmen, neue Aufgaben).
  Edge Function, Mac-Skript und Tabelle vault_inbox gehören zum Obsidian-Chat. Hier nicht ändern.
- In 2DO neu angelegte Aufgaben im Bereich Obsidian übernimmt der Sync in den Vault. Dabei ändert sich ihre ID auf "tobs…". Das ist gewollt.

## Aufgaben-Format (todo_docs, coll 'tasks', Feld data)
_u, due, area, done, prio, sort, subs, defer, notes, quick, title, status ('open'|'done'), created, project, src.
- done ist IMMER eine Zahl (ms) oder null, nie Text. Text bricht die App und den Sync.
- Beim Abhaken status und done setzen, beim Zurücknehmen status 'open' und done null. _u jeweils auf jetzt.

## Regeln
- Vor Code-Änderungen: eigener Branch. Merge nach main (= live) nur nach Deniz' "Ja".
- Schema-Änderungen in Supabase nur nach "Ja".
- Nicht anfassen: todo_cfg (Secrets, nie abfragen), docs, fin, push_*. todo_docs nur für das, was die App selbst tut.
- Keine Passwörter, Tokens oder Keys in Code, Commits oder Chat. Secrets trägt Deniz selbst ein.
- Nach Änderungen: Syntax prüfen (z. B. node --check auf das extrahierte Script) und Deniz sagen, dass er die App neu laden soll.

## Social HQ (Bereich #social)
- Eigene Datei `social.js` (lazy geladen wie `wissen.js`). Liest nur die Tabelle `social_docs`, schreibt nie. Fasst Aufgaben und Sync nicht an.
- `social_docs` (coll accounts|catalog|snaps|daily, id, data): geschrieben nur von der täglichen Abfrage (20:17, Claude-Aufgabe "Social-Media-Daten einsammeln").
- Rückweg auf den Stand davor: Branch `backup-vor-socialhq-2026-12-22`.

## Mindmap (Route bleibt #adhs) und Bildschirmschoner
- Der Bereich heißt in der App "Mindmap", intern weiter `adhs`.
- Ein Bildschirmschoner für die ganze App: `schoner.js`, Start nach 30 s ohne Eingabe (Block "Bildschirmschoner" in index.html), nutzt `mind3d.js` im Modus flug | uhr | gehirn. Auswahl unter Mehr, gespeichert je Gerät in localStorage `2do-schoner`. Nicht bei offenem Formular oder aktivem Eingabefeld.
- `mind3d.js` nie direkt ändern, sondern `src/mind3d.src.js` und neu bündeln (README-3d.txt).
- Rückweg auf den Stand davor: Branch `backup-vor-schoner-2026-12-22`.
- Schoner endet nur durch Klick, Tippen oder Taste, nicht durch Mausbewegung. Vollbild geht im Browser nur direkt nach einem Klick; für den automatischen Start muss die App schon im Vollbild sein (Knopf unter Mehr).
- Handy: Plustaste seitlich wischen dreht sie zum Planeten, Antippen öffnet `#social` (Block `TP` in index.html). Mindmap-Werkzeuge liegen hinter dem Pfeil unten rechts (`.mzt`, Klasse `mzo`).
- iPhone-App: Klasse `gap` an `<html>`, wenn iOS unten einen Streifen freilässt.
- Rückweg auf den Stand davor: Branch `backup-vor-plusplanet-2026-12-22`.

## Stil der Mindmap (22.12.2026)
- `blasen.js`: Farbblasen der 2D-Karte (Canvas `#mblasen` hinter dem SVG). Farben mischen sich wie echte Farbe (Kubelka-Munk), Ränder verschmelzen. Neu gerechnet nur, wenn sich Lage oder Farbe ändert, beim Ziehen grob und live (`mblasen(true)`).
- Schrift von 3D, 2D, Deep Sea und Schoner-Namen steht an einer Stelle: CSS-Variable `--mf` (Oxanium). `--lz` vergrößert 2D-Namen beim Rauszoomen.
- Deep Sea (`wissen.js`): nur die Zeichnung ist animiert, weiter nur lesend. Zeichnet nicht, wenn eine andere Seite offen ist.
- Social HQ "Was gerade zählt": `add(..., account)` gibt der Meldung Account-Farbe und Plattform-Zeichen, ohne Account bleibt sie blau.
- Rückweg auf den Stand davor: Branch `backup-vor-stil-2026-12-22`.

## Erinnerung und Wiederholung (22.12.2026)
- `rem` in der Aufgabe = Liste der Tage vor Fälligkeit, z. B. [2]. Fehlt, wenn nichts gewählt ist. Verschickt von der Edge Function `todo-push` zur Uhrzeit des Deadline-Alarms. Quelle: `supabase/functions/todo-push/index.ts`, ausrollen nur nach "Ja".
- `rep` {t:'m', day, n}: n fehlt = monatlich, 3 = vierteljährlich, 12 = jährlich. day 31 = letzter Tag des Monats.
- Wiederholungen erscheinen erst ab dem ersten Erinnerungstag, sonst 3 Tage vorher (`lead`/`hid`). Täglich und mehrmals pro Woche erst am Tag selbst. Dieselbe Regel steht in `todo-push`, beide zusammen ändern.

## Suche und Zahl am App-Symbol (22.12.2026)
- `#suche` (`vSuche`/`sList` in index.html): offene und erledigte Aufgaben samt Notizen und Unteraufgaben, dazu Projekte. Handy: Lupe oben rechts, PC: Suchfeld ganz oben rechts (`sBtn`) oder ⌘K. Zeigt auch Wiederholungen, die `hid()` sonst ausblendet.
- Zahl am App-Symbol: `badge()` in index.html, heute fällig plus überfällig. Legt nur die Termine im Cache `2do-badge` ab, `sw.js` zählt damit bei jeder Mitteilung neu. Auf dem iPhone nur als Home-Bildschirm-App mit erlaubten Mitteilungen.

## Start-Animation und Nervenbahnen (22.12.2026)
- `karte.js`: Bahnen, Impulse, Schein der 2D-Karte auf Canvas `#mbahn` hinter dem SVG. Das SVG enthält nur noch Punkte und Namen. Größe der Punkte: `mrad()` in index.html.
- Impulse laufen im Takt mit dem Herzschlag des Gehirns (`OM` in karte.js = 2.6 in `createBrain2D`, beide zusammen ändern).
- Start-Animation bei jedem Öffnen und Wechsel der Ansicht: `mstart()` merkt sie vor, `mintro()` startet 2D, `c3.intro()` startet 3D. Antippen spult vor. Aus bei Ruhe-Modus und "Bewegung reduzieren". Der Bildschirmschoner bleibt ohne.
- `blasen.js`: Form folgt den Ästen (`segs`) statt der äußeren Hülle, Farbmischung unverändert.
- Hintergrund 2D: `gewebe.js`, lebendiges Nervengewebe per WebGL2 (Canvas `#mgewebe`): wiegende Zellen, Signale im Herzschlag (`OM` wie in karte.js), Reaktion auf die Maus, wächst beim Start vom Gehirn nach außen. Ohne WebGL2 bleibt der Farbverlauf. Bewusst anders als das Weltall (3D) und das Meer (Deep Sea). Keine großen, unscharfen Teile.
- Zoom 2D: jedes Scrollen (Maus, Trackpad) zoomt zur Mausposition wie in 3D und Deep Sea, Verschieben durch Ziehen. Handy: zwei Finger zoomen und verschieben.
