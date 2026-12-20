class PelletpreiseCard extends HTMLElement {
  setConfig(config) {
    this.config = {
      entity: "sensor.pelletpreise_deutschland_lose_ware",
      high: "",
      low: "",
      trend: "",
      title: "Pelletpreis-Analyse",
      subtitle: "",
      ...config,
    };
    this.amount = 6;
    this.days = 90;
    this._built = false;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) this.build();
    this.render();

    if (this._lastEntity !== this.config.entity || this._lastDays !== this.days) {
      this._lastEntity = this.config.entity;
      this._lastDays = this.days;
      this.loadHistory();
    }
  }

  getCardSize() {
    return 5;
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "entity",
          required: true,
          selector: { entity: { domain: "sensor" } },
        },
        {
          name: "low",
          selector: { entity: { domain: "sensor" } },
        },
        {
          name: "high",
          selector: { entity: { domain: "sensor" } },
        },
        {
          name: "trend",
          selector: { entity: { domain: "sensor" } },
        },
      ],
      computeLabel: (schema) => {
        const labels = {
          title: "Kartentitel",
          entity: "Hauptpreis-Sensor (€/t oder CHF/t)",
          low: "Tiefstpreis-Sensor (optional, für Preisbereich)",
          high: "Höchstpreis-Sensor (optional, für Preisbereich)",
          trend: "Trend-Sensor Vorwoche in % (optional)",
        };
        return labels[schema.name] || schema.name;
      },
    };
  }

  static getStubConfig(hass) {
    const states = hass ? Object.keys(hass.states) : [];
    const autoMain =
      states.find((id) => id.includes("pelletpreise") && id.endsWith("lose_ware")) ||
      "sensor.pelletpreise_deutschland_lose_ware";

    return {
      entity: autoMain,
      title: "Pelletpreis-Analyse",
    };
  }

  build() {
    this._built = true;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          color: var(--primary-text-color);
        }
        .wrap {
          border-radius: 22px;
          overflow: hidden;
          background: var(--ha-card-background, var(--card-background-color, #1c293b));
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.14);
          border: 1px solid var(--divider-color, #526275);
        }
        .head {
          padding: 22px 22px 16px;
          background: linear-gradient(120deg, #163d38, #1b3b57);
          color: #fff;
        }
        .eyebrow {
          opacity: 0.85;
          font-size: 12px;
          letter-spacing: 1.4px;
          text-transform: uppercase;
        }
        .title {
          font-size: 22px;
          font-weight: 800;
          margin: 7px 0;
        }
        .main {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          align-items: flex-end;
          flex-wrap: wrap;
        }
        .price-row {
          display: flex;
          align-items: baseline;
          gap: 10px;
          flex-wrap: wrap;
        }
        .price {
          font-size: clamp(27px, 6vw, 42px);
          font-weight: 800;
        }
        .badge {
          font-size: 13px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.16);
        }
        .small {
          font-size: 12px;
          opacity: 0.85;
        }
        .body {
          padding: 18px 22px;
        }
        .stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 14px;
        }
        .stat {
          padding: 13px;
          border-radius: 12px;
          background: var(--secondary-background-color, #26374b);
        }
        .stat strong {
          display: block;
          font-size: 20px;
          margin-top: 6px;
        }
        .controls {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
          margin: 14px 0;
        }
        .controls label {
          font-size: 12px;
          font-weight: 600;
          display: grid;
          gap: 5px;
          flex: 1;
          min-width: 110px;
        }
        select,
        input {
          background: var(--secondary-background-color, #26374b);
          color: var(--primary-text-color);
          border: 1px solid var(--divider-color, #60738b);
          padding: 8px;
          border-radius: 9px;
          width: 100%;
          box-sizing: border-box;
          font-size: 14px;
        }
        .signal {
          padding: 12px;
          border-radius: 12px;
          background: var(--secondary-background-color, #26374b);
          margin: 12px 0;
          font-weight: 700;
        }
        .hint {
          font-size: 12px;
          line-height: 1.5;
          color: var(--secondary-text-color, #aab8ca);
        }
        svg {
          display: block;
          width: 100%;
          height: 155px;
          margin-top: 8px;
        }
        .line {
          fill: none;
          stroke: #29b68b;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .gridline {
          stroke: var(--divider-color, #526275);
          stroke-width: 0.5;
        }
        .footer {
          font-size: 11px;
          padding: 12px 22px;
          border-top: 1px solid var(--divider-color, #526275);
          color: var(--secondary-text-color);
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
        }
        @media (max-width: 380px) {
          .body,
          .head {
            padding: 15px;
          }
        }
      </style>

      <ha-card class="wrap">
        <div class="head">
          <div class="eyebrow">🌲 Pelletpreise Monitor</div>
          <div class="title" id="title">Pelletpreis-Analyse</div>
          <div class="main">
            <div>
              <div class="price-row">
                <div class="price" id="price">–</div>
                <span class="badge" id="trend" style="display:none"></span>
              </div>
              <div class="small" id="subtitle">Marktpreis · Basis 6 t</div>
            </div>
            <div class="small" id="stamp"></div>
          </div>
        </div>

        <div class="body">
          <div class="stats" id="stats-box">
            <div class="stat">
              <span class="hint">Tiefstpreis</span>
              <strong id="low">–</strong>
            </div>
            <div class="stat">
              <span class="hint">Höchstpreis</span>
              <strong id="high">–</strong>
            </div>
          </div>

          <div class="controls">
            <label>
              Bestellmenge (1–20 t)
              <input id="amount" type="number" min="1" max="20" step="0.5" value="6" />
            </label>
            <label>
              Verlauf
              <select id="days">
                <option value="7">7 Tage</option>
                <option value="30">30 Tage</option>
                <option value="90" selected>90 Tage</option>
                <option value="365">1 Jahr</option>
              </select>
            </label>
          </div>

          <div class="stat">
            <span class="hint">Kalkulierter Gesamtpreis</span>
            <strong id="total">–</strong>
            <div class="hint" id="amountnote"></div>
          </div>

          <div class="signal" id="signal" style="display:none"></div>

          <svg id="plot" viewBox="0 0 320 155" role="img" aria-label="Aufgezeichnete Preisentwicklung">
            <text x="12" y="78" fill="currentColor" font-size="12">Lade Verlauf …</text>
          </svg>
          <div class="hint">
            Verlauf der in Home Assistant aufgezeichneten Sensorwerte.
          </div>
        </div>

        <div class="footer">
          <span>Pelletpreise Card</span>
          <span id="footer-kg"></span>
        </div>
      </ha-card>
    `;

    this.shadowRoot.getElementById("amount").addEventListener("change", (e) => {
      let n = Number(e.target.value);
      if (!Number.isFinite(n)) n = 6;
      this.amount = Math.max(1, Math.min(20, Math.round(n * 2) / 2));
      e.target.value = this.amount;
      this.render();
    });

    this.shadowRoot.getElementById("days").addEventListener("change", (e) => {
      this.days = Number(e.target.value);
      this._lastDays = null;
      this.loadHistory();
    });
  }

  getCurrencyInfo(stateObj) {
    const attrCurrency = stateObj?.attributes?.waehrung || "";
    const unit = stateObj?.attributes?.unit_of_measurement || "";
    const isCHF = attrCurrency === "CHF" || unit.includes("CHF");

    return {
      code: isCHF ? "CHF" : "EUR",
      locale: isCHF ? "de-CH" : "de-DE",
    };
  }

  format(n, currencyInfo) {
    if (!Number.isFinite(n)) return "–";
    return new Intl.NumberFormat(currencyInfo.locale, {
      style: "currency",
      currency: currencyInfo.code,
    }).format(n);
  }

  num(entity) {
    if (!entity) return null;
    const state = this._hass?.states[entity]?.state;
    const v = Number(state);
    return Number.isFinite(v) && state !== "unknown" && state !== "unavailable" ? v : null;
  }

  render() {
    if (!this._built || !this._hass) return;

    const $ = (id) => this.shadowRoot.getElementById(id);
    const mainObj = this._hass.states[this.config.entity];
    const currency = this.getCurrencyInfo(mainObj);

    const avg = this.num(this.config.entity);
    const low = this.num(this.config.low);
    const high = this.num(this.config.high);
    const trend = this.num(this.config.trend);

    $("title").textContent = this.config.title || "Pelletpreis-Analyse";
    const friendly = mainObj?.attributes?.friendly_name || "";
    const land = mainObj?.attributes?.land || "";
    $("subtitle").textContent =
      this.config.subtitle ||
      (land ? `${friendly} · ${land}` : friendly || "Marktpreis · Basis 6 t");

    $("price").textContent = this.format(avg, currency) + (avg !== null ? " /t" : "");
    $("footer-kg").textContent =
      avg !== null ? `≈ ${this.format(avg / 1000, currency)} /kg` : "";

    const trendEl = $("trend");
    if (trend !== null) {
      const sign = trend > 0 ? "+" : "";
      const arrow = trend > 0 ? "↗" : trend < 0 ? "↘" : "→";
      trendEl.textContent = `${arrow} ${sign}${trend.toFixed(1).replace(".", ",")} % Vorwoche`;
      trendEl.style.display = "inline-block";
    } else {
      trendEl.style.display = "none";
    }

    const hasMinMax = Boolean(this.config.low || this.config.high);
    $("stats-box").style.display = hasMinMax ? "grid" : "none";
    if (hasMinMax) {
      $("low").textContent = this.format(low, currency);
      $("high").textContent = this.format(high, currency);
    }

    const einblaspauschale = Number(mainObj?.attributes?.einblaspauschale) || 0;

    if (avg !== null) {
      const total = avg * this.amount + einblaspauschale;
      $("total").textContent = this.format(total, currency);

      let note = `${this.amount.toString().replace(".", ",")} t × ${this.format(avg, currency)}`;
      if (einblaspauschale > 0) {
        note += ` + ${this.format(einblaspauschale, currency)} Einblaspauschale`;
      }
      if (this.amount !== 6) {
        note += " (lineare Hochrechnung von 6-t-Basis)";
      }
      $("amountnote").textContent = note;
    } else {
      $("total").textContent = "–";
      $("amountnote").textContent = "Keine aktuellen Preisdaten verfügbar.";
    }

    $("stamp").textContent = mainObj?.last_updated
      ? "Stand: " +
        new Date(mainObj.last_updated).toLocaleString("de-DE", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    const signalEl = $("signal");
    if (avg !== null && low !== null && high !== null && high > low) {
      const position = (avg - low) / (high - low);
      signalEl.style.display = "block";
      signalEl.textContent =
        position <= 0.25
          ? "🟢 Im unteren Preisbereich"
          : position >= 0.75
          ? "🔴 Im oberen Preisbereich"
          : "🟡 Im mittleren Preisbereich";
    } else {
      signalEl.style.display = "none";
    }
  }

  async loadHistory() {
    if (!this._hass || !this._built) return;
    const entity = this.config.entity;
    const days = this.days;
    const token = Symbol();
    this._token = token;

    const start = new Date(Date.now() - days * 86400000).toISOString();
    try {
      const data = await this._hass.callApi(
        "GET",
        "history/period/" +
          start +
          "?filter_entity_id=" +
          encodeURIComponent(entity) +
          "&minimal_response"
      );
      if (this._token !== token) return;

      const rows = (data && data[0] ? data[0] : [])
        .map((r) => ({
          t: Date.parse(r.last_changed || r.last_updated),
          v: Number(r.state),
        }))
        .filter((r) => Number.isFinite(r.t) && Number.isFinite(r.v) && r.v > 0);

      this.draw(rows);
    } catch (e) {
      this.draw([]);
    }
  }

  draw(rows) {
    const svg = this.shadowRoot.getElementById("plot");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const NS = "http://www.w3.org/2000/svg";

    const add = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      if (text) n.textContent = text;
      svg.append(n);
    };

    if (!rows || rows.length < 2) {
      add(
        "text",
        { x: 12, y: 78, fill: "currentColor", "font-size": 12 },
        "Noch keine ausreichende Historie"
      );
      return;
    }

    const values = rows.map((r) => r.v);
    const times = rows.map((r) => r.t);
    const lo = Math.min(...values) - 1;
    const hi = Math.max(...values) + 1;
    const t0 = Math.min(...times);
    const t1 = Math.max(...times);

    for (let i = 0; i < 4; i++) {
      add("line", {
        x1: 8,
        x2: 312,
        y1: 15 + i * 42,
        y2: 15 + i * 42,
        class: "gridline",
      });
    }

    const points = rows
      .map(
        (r) =>
          (8 + ((r.t - t0) / Math.max(1, t1 - t0)) * 304).toFixed(1) +
          "," +
          (142 - ((r.v - lo) / (hi - lo)) * 125).toFixed(1)
      )
      .join(" ");

    add("polyline", { points, class: "line" });
    add(
      "text",
      { x: 10, y: 153, fill: "currentColor", "font-size": 9 },
      new Date(t0).toLocaleDateString("de-DE")
    );
    add(
      "text",
      { x: 255, y: 153, fill: "currentColor", "font-size": 9 },
      new Date(t1).toLocaleDateString("de-DE")
    );
  }
}

if (!customElements.get("pelletpreise-card")) {
  customElements.define("pelletpreise-card", PelletpreiseCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "pelletpreise-card",
  name: "Pelletpreise Card",
  description: "Pelletpreis-Analyse mit Verlaufschart, Mengenrechner und Preisbereichsampel",
  preview: true,
});
