const FIELDS = {
  low: [
    "lose_ware_tiefstwert_3_jahre",
    "lose_ware_tiefstpreis_beobachtet"
  ],
  high: [
    "lose_ware_hochstwert_3_jahre",
    "lose_ware_hochstpreis_beobachtet"
  ],
  trend: [
    "lose_ware_anderung_zur_vorwoche",
    "lose_ware_aenderung_zur_vorwoche"
  ]
};

function detectPelletSensors(hass, preferred = "") {
  const states = hass?.states || {};

  const ids = Object.keys(states).filter(
    id => id.startsWith("sensor.")
  );

  const candidates = ids.filter(id =>
    /pelletpreise/.test(id) &&
    /(lose_ware|lose_tonne)$/.test(id) &&
    !["unknown", "unavailable", ""].includes(states[id].state) &&
    Number.isFinite(Number(states[id].state))
  );

  const entity =
    (candidates.includes(preferred) && preferred) ||
    candidates.find(
      id => id === "sensor.pelletpreise_deutschland_lose_ware"
    ) ||
    candidates.find(id => id.includes("deutschland")) ||
    candidates[0];

  if (!entity) return {};

  const prefix = entity.replace(
    /(lose_ware|lose_tonne)$/,
    ""
  );

  const result = { entity };

  for (const [key, suffixes] of Object.entries(FIELDS)) {
    result[key] =
      suffixes
        .map(suffix => prefix + suffix)
        .find(id => ids.includes(id)) || "";
  }

  return result;
}

class PelletpreiseCard extends HTMLElement {

  setConfig(config) {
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

    this.amount = 6;
    this.days = 90;
    this._built = false;
    this._lastEntity = null;
    this._lastDays = null;
  }

  set hass(hass) {
    this._hass = hass;

    if (!this.config) return;

    const detected = detectPelletSensors(
      hass,
      this._userConfig.entity
    );

    for (const key of ["entity", "low", "high", "trend"]) {
      if (!this._userConfig[key]) {
        this.config[key] = detected[key] || "";
      }
    }

    if (!this._built) {
      this.build();
    }

    this.render();

    if (
      this.config.entity &&
      (
        this._lastEntity !== this.config.entity ||
        this._lastDays !== this.days
      )
    ) {
      this._lastEntity = this.config.entity;
      this._lastDays = this.days;
      this.loadHistory();
    }
  }

  getCardSize() {
    return 3;
  }

  static getConfigForm() {
    return {
      schema: [
        {
          name: "title",
          selector: { text: {} }
        },
        ...["entity", "low", "high", "trend"].map(name => ({
          name,
          selector: {
            entity: { domain: "sensor" }
          }
        }))
      ],

      computeLabel: schema => {
        const labels = {
          title: "Kartentitel",
          entity: "Hauptpreis",
          low: "Tiefstpreis",
          high: "Höchstpreis",
          trend: "Wochentrend"
        };

        return labels[schema.name] || schema.name;
      }
    };
  }

  static getStubConfig(hass) {
    return {
      title: "Pelletpreis-Analyse",
      ...detectPelletSensors(hass)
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
          border-radius: 16px;
          overflow: hidden;
          background: var(
            --ha-card-background,
            var(--card-background-color, #1c293b)
          );
          border: 1px solid var(--divider-color, #526275);
        }

        .head {
          padding: 16px 18px 14px;
          background: linear-gradient(
            115deg,
            #173c36,
            #203d57
          );
          color: #fff;
        }

        .eyebrow {
          font-size: 11px;
          letter-spacing: 1px;
          opacity: 0.8;
        }

        .title {
          font-size: 17px;
          font-weight: 750;
          margin: 5px 0 8px;
        }

        .price-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .price {
          font-size: clamp(25px, 5vw, 34px);
          font-weight: 800;
          line-height: 1.15;
        }

        .badge {
          font-size: 12px;
          font-weight: 650;
          padding: 4px 7px;
          border-radius: 7px;
          background: #ffffff26;
        }

        .meta {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 11px;
          opacity: 0.82;
          margin-top: 7px;
        }

        .body {
          padding: 12px 18px 15px;
        }

        .summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .total-label,
        .hint {
          font-size: 11px;
          color: var(
            --secondary-text-color,
            #aab8ca
          );
        }

        .total {
          font-size: 20px;
          font-weight: 750;
          margin-top: 3px;
        }

        .controls {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .controls label {
          font-size: 11px;
          display: grid;
          gap: 3px;
        }

        select,
        input {
          background: var(
            --secondary-background-color,
            #26374b
          );
          color: var(--primary-text-color);
          border: 1px solid var(--divider-color, #60738b);
          border-radius: 8px;
          padding: 6px;
          font-size: 12px;
          box-sizing: border
