/* Pelletpreise Card
 * Kompakte Lovelace-Card für Home Assistant
 * Mit automatischer Sensorerkennung
 */

const PELLET_SENSOR_SUFFIXES = {
  low: [
    "lose_ware_tiefstwert_3_jahre",
    "lose_ware_tiefstpreis_beobachtet",
    "lose_ware_tiefstpreis"
  ],
  high: [
    "lose_ware_hochstwert_3_jahre",
    "lose_ware_hochstpreis_beobachtet",
    "lose_ware_hochstpreis"
  ],
  trend: [
    "lose_ware_anderung_zur_vorwoche",
    "lose_ware_aenderung_zur_vorwoche"
  ]
};

function detectPelletSensors(hass, preferred = "") {
  const states = hass?.states || {};
  const ids = Object.keys(states).filter(id => id.startsWith("sensor."));

  const candidates = ids.filter(id => {
    const state = states[id]?.state;
    return (
      id.includes("pelletpreise") &&
      /(?:lose_ware|lose_tonne)$/.test(id) &&
      state !== undefined &&
      state !== "" &&
      state !== "unknown" &&
      state !== "unavailable" &&
      Number.isFinite(Number(state))
    );
  });

  const entity =
    (candidates.includes(preferred) ? preferred : "") ||
    candidates.find(id => id === "sensor.pelletpreise_deutschland_lose_ware") ||
    candidates.find(id => id.includes("deutschland")) ||
    candidates[0];

  if (!entity) return {};

  const prefix = entity.replace(/(?:lose_ware|lose_tonne)$/, "");
  const result = { entity };

  for (const [field, suffixes] of Object.entries(PELLET_SENSOR_SUFFIXES)) {
    result[field] =
      suffixes.map(suffix => prefix + suffix).find(id => ids.includes(id)) || "";
  }

  return result;
}

class PelletpreiseCard extends HTMLElement {
  constructor() {
    super();
    this._built = false;
    this._hass = null;
    this.amount = 6;
    this.days = 90;
    this._lastEntity = null;
    this._lastDays = null;
    this._historyToken = null;
  }

  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("Ungültige Pelletpreise-Card-Konfiguration");
    }

    this._userConfig = { ...config };
    this.config = {
      title: "Pelletpreis-Analyse",
      subtitle: "",
      entity: "",
      low: "",
      high: "",
      trend: "",
      ...config
    };

    this._lastEntity = null;
    this._lastDays = null;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this.config) return;

    const detected = detectPelletSensors(hass, this._userConfig.entity);

    for (const field of ["entity", "low", "high", "trend"]) {
      if (!this._userConfig[field]) {
        this.config[field] = detected[field] || "";
      }
    }

    if (!this._built) this.build();
    this.render();

    if (
      this.config.entity &&
      (this._lastEntity !== this.config.entity || this._lastDays !== this.days)
    ) {
      this._lastEntity = this.config.entity;
      this._lastDays = this.days;
      this.loadHistory();
    }
  }

  getCardSize() {
    return 3;
  }

  static getStubConfig(hass) {
    return {
      title: "Pelletpreis-Analyse",
      ...detectPelletSensors(hass)
    };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entity", selector: { entity: { domain: "sensor" } } },
        { name: "low", selector: { entity: { domain: "sensor" } } },
        { name: "high", selector: { entity: { domain: "sensor" } } },
        { name: "trend", selector: { entity: { domain: "sensor" } } }
      ],
      computeLabel: schema => ({
        title: "Kartentitel",
        entity: "Hauptpreis-Sensor",
        low: "Tiefstpreis-Sensor",
        high: "Höchstpreis-Sensor",
        trend: "Wochentrend-Sensor"
      })[schema.name] || schema.name
    };
  }

  build() {
    if (this._built) return;
    this._built = true;

    this.attachShadow({ mode: "open" });

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          color: var(--primary-text-color);
        }

        ha-card {
          display: block;
          overflow: hidden;
          border-radius: 16px;
          background: var(--ha-card-background, var(--card-background-color));
        }

        .header {
          padding: 15px 17px;
          background: linear-gradient(115deg, #173c36, #203d57);
          color: #fff;
        }

        .eyebrow {
          font-size: 10px;
          font-weight: 650;
          letter-spacing: 1.2px;
          opacity: 0.8;
        }

        .title {
          font-size: 16px;
          font-weight: 750;
          margin: 5px 0 8px;
        }

        .price-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 9px;
        }

        .price {
          font-size: clamp(26px, 5vw, 35px);
          font-weight: 800;
          line-height: 1.15;
        }

        .trend {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.15);
        }

        .meta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 8px;
          font-size: 11px;
          opacity: 0.8;
        }

        .body {
          padding: 14px 17px;
        }

        .summary {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }

        .label, .hint {
          color: var(--secondary-text-color);
          font-size: 11px;
        }

        .total {
          font-size: 21px;
          font-weight: 750;
          margin-top: 3px;
        }

        .controls {
          display: flex;
          gap: 9px;
          align-items: center;
        }

        .controls label {
          display: grid;
          gap: 4px;
          font-size: 11px;
        }

        input, select {
          box-sizing: border-box;
          background: var(--secondary-background-color, #26374b);
          color: var(--primary-text-color);
          border: 1px solid var(--divider-color, #60738b);
          border-radius: 8px;
          padding: 6px;
          font-size: 12px;
        }

        input {
          width: 68px;
        }

        select {
          width: 92px;
        }

        .signal {
          margin: 11px 0 4px;
          font-size: 12px;
          font-weight: 700;
        }

        .range {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          margin-top: 8px;
          font-size: 11px;
          color: var(--secondary-text-color);
        }

        .range strong {
          color: var(--primary-text-color);
        }

        svg {
          display: block;
          width: 100%;
          height: 125px;
          margin-top: 8px;
        }

        .gridline {
          stroke: var(--divider-color, #526275);
          stroke-width: 0.5;
        }

        .line {
          fill: none;
          stroke: #29b68b;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 5px;
          font-size: 11px;
          color: var(--secondary-text-color);
        }

        @media (max-width: 380px) {
          .header { padding: 13px; }
          .body { padding: 12px 13px; }
        }
      </style>

      <ha-card>
        <div class="header">
          <div class="eyebrow">🌲 PELLETPREISE</div>
          <div class="title" id="title">Pelletpreis-Analyse</div>

          <div class="price-row">
            <div class="price" id="price">–</div>
            <span class="trend" id="trend" hidden></span>
          </div>

          <div class="meta">
            <span id="subtitle">Marktpreis · Basis 6 t</span>
            <span id="stamp"></span>
          </div>
        </div>

        <div class="body">
          <div class="summary">
            <div>
              <div class="label">Gesamtpreis (Richtwert)</div>
              <div class="total" id="total">–</div>
            </div>

            <div class="controls">
              <label>
                Menge (t)
                <input id="amount" type="number" min="1" max="20" step="0.5" value="6">
              </label>

              <label>
                Zeitraum
                <select id="days">
                  <option value="7">7 Tage</option>
                  <option value="30">30 Tage</option>
                  <option value="90" selected>90 Tage</option>
                  <option value="365">1 Jahr</option>
                </select>
              </label>
            </div>
          </div>

          <div class="hint" id="amountnote"></div>

          <div class="signal" id="signal" hidden></div>

          <div class="range" id="range" hidden>
            <span>Tief: <strong id="low">–</strong></span>
            <span>Hoch: <strong id="high">–</strong></span>
          </div>

          <svg id="plot" viewBox="0 0 320 155" role="img"
               aria-label="Aufgezeichnete Pelletpreis-Entwicklung">
            <text x="12" y="78" fill="currentColor" font-size="12">
              Lade Verlauf …
            </text>
          </svg>

          <div class="footer">
            <span>Verlauf aus Home Assistant</span>
            <span id="perkg"></span>
          </div>
        </div>
      </ha-card>
    `;

    this.shadowRoot.getElementById("amount").addEventListener("change", e => {
      let value = Number(e.target.value);
      if (!Number.isFinite(value)) value = 6;

      this.amount = Math.max(1, Math.min(20, Math.round(value * 2) / 2));
      e.target.value = this.amount;
      this.render();
    });

    this.shadowRoot.getElementById("days").addEventListener("change", e => {
      this.days = Number(e.target.value);
      this._lastDays = null;
      this.loadHistory();
    });
  }

  currencyInfo(stateObj) {
    const currency = stateObj?.attributes?.waehrung;
    const unit = stateObj?.attributes?.unit_of_measurement || "";
    const isCHF = currency === "CHF" || unit.includes("CHF");

    return {
      code: isCHF ? "CHF" : "EUR",
      locale: isCHF ? "de-CH" : "de-DE"
    };
  }

  format(value, currency) {
    if (!Number.isFinite(value)) return "–";

    return new Intl.NumberFormat(currency.locale, {
      style: "currency",
      currency: currency.code
    }).format(value);
  }

  number(entityId) {
    if (!entityId) return null;

    const state = this._hass?.states[entityId]?.state;
    if (state === undefined || state === null ||
        state === "" || state === "unknown" || state === "unavailable") {
      return null;
    }

    const value = Number(state);
    return Number.isFinite(value) ? value : null;
  }

  render() {
    if (!this._built || !this._hass) return;

    const $ = id => this.shadowRoot.getElementById(id);
    const obj = this._hass.states[this.config.entity];
    const currency = this.currencyInfo(obj);

    const price = this.number(this.config.entity);
    const low = this.number(this.config.low);
    const high = this.number(this.config.high);
    const trend = this.number(this.config.trend);

    $("title").textContent = this.config.title || "Pelletpreis-Analyse";

    const friendly = obj?.attributes?.friendly_name || "";
    const land = obj?.attributes?.land || "";

    $("subtitle").textContent =
      this.config.subtitle ||
      (land ? `${friendly} · ${land}` : friendly || "Kein Preissensor gefunden");

    $("price").textContent =
      this.format(price, currency) + (price !== null ? " /t" : "");

    $("perkg").textContent =
      price !== null ? `≈ ${this.format(price / 1000, currency)} /kg` : "";

    const trendElement = $("trend");
    trendElement.hidden = trend === null;

    if (trend !== null) {
      const arrow = trend > 0 ? "↗" : trend < 0 ? "↘" : "→";
      const sign = trend > 0 ? "+" : "";
      trendElement.textContent =
        `${arrow} ${sign}${trend.toFixed(1).replace(".", ",")} % Vorwoche`;
    }

    $("range").hidden = low === null && high === null;
    $("low").textContent = this.format(low, currency);
    $("high").textContent = this.format(high, currency);

    const attributes = obj?.attributes || {};
    const fee = Number(
      attributes.einblaspauschale_eur ??
      attributes.einblaspauschale ??
      0
    );

    const validFee = Number.isFinite(fee) && fee > 0 ? fee : 0;

    if (price !== null) {
      $("total").textContent =
        this.format(price * this.amount + validFee, currency);

      let note = `${this.amount.toString().replace(".", ",")} t × ${this.format(price, currency)}`;

      if (validFee > 0) {
        note += ` + ${this.format(validFee, currency)} Einblaspauschale`;
      }

      if (this.amount !== 6) {
        note += " · lineare Hochrechnung";
      }

      $("amountnote").textContent = note;
    } else {
      $("total").textContent = "–";
      $("amountnote").textContent = "Keine aktuellen Preisdaten";
    }

    $("stamp").textContent = obj?.last_updated
      ? "Stand: " + new Date(obj.last_updated).toLocaleString("de-DE", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        })
      : "";

    const signal = $("signal");

    if (price !== null && low !== null && high !== null && high > low) {
      const position = (price - low) / (high - low);
      signal.hidden = false;

      signal.textContent =
        position <= 0.25 ? "🟢 Unterer Preisbereich" :
        position >= 0.75 ? "🔴 Oberer Preisbereich" :
        "🟡 Mittlerer Preisbereich";
    } else {
      signal.hidden = true;
    }
  }

  async loadHistory() {
    if (!this._hass || !this._built || !this.config.entity) return;

    const token = Symbol();
    this._historyToken = token;

    const start = new Date(
      Date.now() - this.days * 86400000
    ).toISOString();

    try {
      const data = await this._hass.callApi(
        "GET",
        "history/period/" + start +
          "?filter_entity_id=" + encodeURIComponent(this.config.entity) +
          "&minimal_response"
      );

      if (token !== this._historyToken) return;

      const rows = (data?.[0] || [])
        .map(item => ({
          time: Date.parse(item.last_changed || item.last_updated),
          value: Number(item.state)
        }))
        .filter(item =>
          Number.isFinite(item.time) &&
          Number.isFinite(item.value) &&
          item.value > 0
        );

      this.draw(rows);
    } catch (error) {
      if (token === this._historyToken) this.draw([]);
    }
  }

  draw(rows) {
    const svg = this.shadowRoot.getElementById("plot");
    svg.replaceChildren();

    const ns = "http://www.w3.org/2000/svg";

    const add = (tag, attrs, text = "") => {
      const element = document.createElementNS(ns, tag);

      for (const [key, value] of Object.entries(attrs)) {
        element.setAttribute(key, value);
      }

      if (text) element.textContent = text;
      svg.append(element);
    };

    if (rows.length < 2) {
      add("text", {
        x: 12, y: 78, fill: "currentColor", "font-size": 12
      }, "Noch keine ausreichende Historie");
      return;
    }

    const values = rows.map(row => row.value);
    const times = rows.map(row => row.time);

    const min = Math.min(...values) - 1;
    const max = Math.max(...values) + 1;
    const first = Math.min(...times);
    const last = Math.max(...times);

    for (let i = 0; i < 4; i++) {
      add("line", {
        x1: 8, x2: 312,
        y1: 15 + i * 42,
        y2: 15 + i * 42,
        class: "gridline"
      });
    }

    const points = rows.map(row => {
      const x = 8 + ((row.time - first) / Math.max(1, last - first)) * 304;
      const y = 142 - ((row.value - min) / (max - min)) * 125;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");

    add("polyline", { points, class: "line" });

    add("text", {
      x: 10, y: 153, fill: "currentColor", "font-size": 9
    }, new Date(first).toLocaleDateString("de-DE"));

    add("text", {
      x: 255, y: 153, fill: "currentColor", "font-size": 9
    }, new Date(last).toLocaleDateString("de-DE"));
  }
}

if (!customElements.get("pelletpreise-card")) {
  customElements.define("pelletpreise-card", PelletpreiseCard);
}

window.customCards = window.customCards || [];

if (!window.customCards.some(card => card.type === "pelletpreise-card")) {
  window.customCards.push({
    type: "pelletpreise-card",
    name: "Pelletpreise Card",
    description: "Kompakte Pelletpreis-Card mit automatischer Sensorerkennung",
    preview: true
  });
}
