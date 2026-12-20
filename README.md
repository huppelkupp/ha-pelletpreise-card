#### 3. `README.md`
```markdown
# 🌲 Pelletpreise Card für Home Assistant

Eine eigenständige Lovelace-Dashboard-Card zur visuellen Analyse von Holzpellet-Preisen in Home Assistant – entwickelt als passende Ergänzung zur Integration **[chicohaager/ha-pelletpreise](https://github.com/chicohaager/ha-pelletpreise)** (Deutschland, Österreich & Schweiz), aber auch mit beliebigen anderen Pelletpreis-Sensoren nutzbar.

## Funktionen
- **Aktueller Marktpreis:** Zeigt den Tonnenpreis (`/t`) sowie den umgerechneten Kilopreis (`/kg`) an – erkennt automatisch **€ (EUR)** und **CHF**.
- **Wochentrend:** Optionales Trend-Badge für die prozentuale Veränderung zur Vorwoche.
- **Preisbereichsampel:** Vergleicht den aktuellen Preis mit optionalen Tiefst- und Höchstpreis-Sensoren (z. B. 3-Jahres-Werte oder beobachtete Rekorde).
- **Interaktiver Mengenrechner (1–20 t):** Berechnet den Gesamtpreis inklusive einer im Sensor hinterlegten **Einblaspauschale**.
- **Verlaufschart:** Zeigt die in Home Assistant aufgezeichnete Preisentwicklung (7 Tage, 30 Tage, 90 Tage oder 1 Jahr).
- **Visueller Editor:** Alle Sensoren lassen sich bequem über Dropdown-Menüs direkt in der Home-Assistant-Oberfläche auswählen.

## Voraussetzungen
Für die automatische Bereitstellung der Sensoren wird die Integration **[ha-pelletpreise](https://github.com/chicohaager/ha-pelletpreise)** empfohlen.

## Installation über HACS
1. Öffne in Home Assistant **HACS** → **Frontend** (bzw. *Dashboard*) → Drei-Punkte-Menü oben rechts → **Benutzerdefinierte Repositories**.
2. Füge die URL dieses GitHub-Repositories (`https://github.com/DEIN-BENUTZERNAME/ha-pelletpreise-card`) hinzu und wähle als Typ **Dashboard** (bzw. *Lovelace*).
3. Suche nach **Pelletpreise Card**, klicke auf **Herunterladen** und lade die Seite im Browser neu.

## Einrichtung im Dashboard
1. Öffne dein gewünschtes Dashboard und klicke oben rechts auf das **Stift-Symbol** (*Dashboard bearbeiten*).
2. Klicke auf **+ Karte hinzufügen** und wähle **Benutzerdefiniert: Pelletpreise Card**.
3. Wähle im visuellen Editor deinen Hauptpreis-Sensor (und optional Tiefstpreis, Höchstpreis und Trend) aus.

### Beispiel-Konfiguration (YAML)
```yaml
type: custom:pelletpreise-card
title: Pelletpreis Deutschland
entity: sensor.pelletpreise_deutschland_lose_ware
low: sensor.pelletpreise_deutschland_lose_ware_tiefstwert_3_jahre
high: sensor.pelletpreise_deutschland_lose_ware_hochstwert_3_jahre
trend: sensor.pelletpreise_deutschland_lose_ware_anderung_zur_vorwoche
