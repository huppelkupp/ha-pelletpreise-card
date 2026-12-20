# 🌲 Pelletpreise Card für Home Assistant

[![HACS Custom](https://shields.io)](https://github.com)
[![License: MIT](https://shields.io)](LICENSE)

Eine moderne, eigenständige **Lovelace-Dashboard-Card** zur übersichtlichen Darstellung und Analyse von Holzpellet-Preisen in Home Assistant.

Die Karte wurde speziell als visuelle Ergänzung zur Integration **[chicohaager/ha-pelletpreise](https://github.com)** (Deutschland, Österreich & Schweiz) entwickelt, funktioniert aber ebenso flexibel mit beliebigen anderen Pelletpreis-Sensoren.

---

## ✨ Funktionen im Überblick

* **Aktueller Marktpreis & Kilopreis:** Zeigt den Tonnenpreis (`/t`) sowie automatisch umgerechnet den Preis pro Kilogramm (`/kg`) an – erkennt selbstständig **Euro (€)** und **Schweizer Franken (CHF)**.
* **Wochentrend-Badge:** Zeigt bei hinterlegtem Trend-Sensor die prozentuale Preisentwicklung zur Vorwoche inklusive Richtungspfeil (`↗` / `↘`).
* **Preisbereichs-Ampel:** Setzt den aktuellen Marktpreis ins Verhältnis zu deinen Tiefst- und Höchstpreisen (z. B. 3-Jahres-Werte oder beobachtete Rekorde) und zeigt auf einen Blick, ob das Preisniveau aktuell günstig (`🟢`), mittel (`🟡`) oder hoch (`🔴`) ist.
* **Interaktiver Mengenrechner (1–20 t):** Berechnet den voraussichtlichen Gesamtpreis für deine Wunschmenge (in 0,5-t-Schritten) und addiert automatisch eine im Sensor hinterlegte **Einblaspauschale**.
* **Aufgezeichneter Preisverlauf:** Integriertes Liniendiagramm für die im Home-Assistant-Recorder gespeicherten Werte (wahlweise **7 Tage, 30 Tage, 90 Tage oder 1 Jahr**).
* **Visueller Konfigurations-Editor:** Alle Sensoren lassen sich bequem über Dropdown-Menüs direkt in der Home-Assistant-Oberfläche auswählen – ganz ohne YAML.

---

## 📋 Voraussetzungen

Für die automatische Bereitstellung der deutschen, österreichischen oder Schweizer Pelletpreise wird die Integration **[ha-pelletpreise](https://github.com)** empfohlen. Alternativ kann jeder beliebige Sensor mit einem numerischen Tonnenpreis verwendet werden.

---

## 🚀 Installation über HACS

1. Öffne in Home Assistant **HACS** → **Frontend** (bzw. *Dashboard*).
2. Klicke oben rechts auf das **Drei-Punkte-Menü** und wähle **Benutzerdefinierte Repositories**.
3. Trage folgende URL ein und wähle als Typ **Dashboard** (bzw. *Lovelace*):
   ```text
   https://github.com
   ```
4. Suche in HACS nach **Pelletpreise Card**, klicke auf **Herunterladen** und lade die Seite im Browser neu (`Strg + F5` bzw. `Cmd + Shift + R`).

---

## 🛠️ Einrichtung im Dashboard

1. Öffne dein gewünschtes Dashboard und klicke oben rechts auf das **Stift-Symbol** (*Dashboard bearbeiten*).
2. Klicke unten rechts auf **+ Karte hinzufügen** und wähle **Benutzerdefiniert: Pelletpreise Card**.
3. Wähle im visuellen Editor deinen **Hauptpreis-Sensor** aus. Optional kannst du zusätzlich Sensoren für **Tiefstpreis**, **Höchstpreis** und **Wochentrend** zuweisen.

### Beispiel-Konfiguration (YAML)

Falls du die Karte lieber per YAML einbindest, hier ein vollständiges Beispiel für Deutschland mit `ha-pelletpreise`:

```yaml
type: custom:pelletpreise-card
title: Pelletpreis Deutschland
entity: sensor.pelletpreise_deutschland_lose_ware
low: sensor.pelletpreise_deutschland_lose_ware_tiefstwert_3_jahre
high: sensor.pelletpreise_deutschland_lose_ware_hochstwert_3_jahre
trend: sensor.pelletpreise_deutschland_lose_ware_anderung_zur_vorwoche
```

### Konfigurationsoptionen

| Option | Pflicht | Beschreibung |
| :--- | :---: | :--- |
| `entity` | **Ja** | Hauptpreis-Sensor in `€/t` oder `CHF/t` (z. B. `sensor.pelletpreise_deutschland_lose_ware`). |
| `title` | Nein | Überschrift der Karte (Standard: `Pelletpreis-Analyse`). |
| `subtitle` | Nein | Eigener Untertitel (wird sonst automatisch aus dem Sensornamen und Land gebildet). |
| `low` | Nein | Sensor für den Tiefstpreis (aktiviert zusammen mit `high` die Preisbereichs-Ampel). |
| `high` | Nein | Sensor für den Höchstpreis (aktiviert zusammen mit `low` die Preisbereichs-Ampel). |
| `trend` | Nein | Sensor für die prozentuale Änderung zur Vorwoche. |

---

## ℹ️ Hinweise

* **Unabhängiges Projekt:** Dies ist eine eigenständige Community-Erweiterung und steht in keiner Verbindung zu HeizPellets24 oder dem Entwickler der Integration `ha-pelletpreise`.
* **Kalkulation:** Der Mengenrechner skaliert den Tonnenpreis (Bezugsgröße 6 t) linear auf die gewählte Bestellmenge und addiert – sofern im Sensorattribut `einblaspauschale` vorhanden – einmalig die Einblaspauschale hinzu. Alle Werte dienen ausschließlich zur Orientierung und ersetzen kein verbindliches Händlerangebot.
* **Verlaufschart:** Das Diagramm greift auf die lokale Datenbank (Recorder) deiner Home-Assistant-Installation zurück. Nach einer Neuinstallation füllt sich der Verlauf daher erst schrittweise mit neuen Messwerten.

---

## 📄 Lizenz

Dieses Projekt steht unter der **MIT-Lizenz** – Details siehe [LICENSE](LICENSE).
