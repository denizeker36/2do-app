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
