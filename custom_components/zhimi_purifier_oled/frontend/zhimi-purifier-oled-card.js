class ZhimiPurifierOledCard extends HTMLElement {
  static getStubConfig(hass) {
    const states = hass ? hass.states : {};
    const ringSensor = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && id.endsWith("_oled_ring_status")
    );
    const fanEntity = Object.keys(states).find(
      (id) => id.startsWith("fan.") && id.includes("purifier")
    );
    const pm25Entity = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && (id.includes("pm2_5") || id.includes("pm25"))
    );
    const tempEntity = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && id.includes("purifier") && id.includes("temperature")
    );
    const humEntity = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && id.includes("purifier") && id.includes("humidity")
    );
    const lightEntity = Object.keys(states).find(
      (id) => id.startsWith("light.") && (id.includes("purifier") || id.includes("indicator_light"))
    );
    const lockEntity = Object.keys(states).find(
      (id) => id.startsWith("switch.") && (id.includes("locked") || id.includes("child_lock"))
    );
    const soundEntity = Object.keys(states).find(
      (id) => id.startsWith("switch.") && (id.includes("alarm") || id.includes("buzzer") || id.includes("sound"))
    );

    return {
      ring_sensor: ringSensor || "",
      entity: fanEntity || "",
      pm25_entity: pm25Entity || "",
      temp_entity: tempEntity || "",
      hum_entity: humEntity || "",
      light_entity: lightEntity || "",
      lock_entity: lockEntity || "",
      sound_entity: soundEntity || "",
      pm25_warn: 75,
      pm25_danger: 150,
      card_scale: 1,
      airflow_density: 2,
      airflow_style: "bubbles"
    };
  }

  static _isPolish() {
    try {
      const haEl = document.querySelector("home-assistant");
      const haLang = haEl?.hass?.locale?.language || haEl?.hass?.language || "";
      const docLang = document.documentElement?.lang || navigator.language || "";
      return String(haLang || docLang).toLowerCase().startsWith("pl");
    } catch (_e) {
      return false;
    }
  }

  static getConfigForm() {
    const isPl = ZhimiPurifierOledCard._isPolish();
    return {
      schema: [
        { name: "ring_sensor", selector: { entity: { domain: "sensor" } } },
        { name: "entity", selector: { entity: { domain: "fan" } } },
        { name: "pm25_entity", selector: { entity: { domain: "sensor" } } },
        { name: "temp_entity", selector: { entity: { domain: "sensor" } } },
        { name: "hum_entity", selector: { entity: { domain: "sensor" } } },
        { name: "light_entity", selector: { entity: { domain: "light" } } },
        { name: "lock_entity", selector: { entity: { domain: "switch" } } },
        { name: "sound_entity", selector: { entity: { domain: "switch" } } },
        { name: "pm25_warn", selector: { number: { min: 1, max: 999, mode: "box" } } },
        { name: "pm25_danger", selector: { number: { min: 2, max: 1500, mode: "box" } } },
        { name: "card_scale", selector: { number: { min: 0.4, max: 1.6, step: 0.05, mode: "slider" } } },
        { name: "airflow_density", selector: { number: { min: 0, max: 3, step: 1, mode: "slider" } } },
        {
          name: "airflow_style",
          selector: {
            select: {
              mode: "dropdown",
              options: isPl
                ? [
                    { value: "bubbles", label: "1. Bąbelki" },
                    { value: "dots", label: "2. Kropki" },
                    { value: "ribbons", label: "3. Wstążki" }
                  ]
                : [
                    { value: "bubbles", label: "1. Bubbles" },
                    { value: "dots", label: "2. Dots" },
                    { value: "ribbons", label: "3. Ribbons" }
                  ]
            }
          }
        }
      ],
      computeLabel: (schema) => {
        const isPl = ZhimiPurifierOledCard._isPolish();
        const labelsPl = {
          ring_sensor: "Sensor pierścienia OLED",
          entity: "Encja oczyszczacza (fan)",
          pm25_entity: "Sensor PM2.5",
          temp_entity: "Sensor temperatury",
          hum_entity: "Sensor wilgotności",
          light_entity: "Podświetlenie ekranu (light)",
          lock_entity: "Blokada rodzicielska (switch)",
          sound_entity: "Dźwięk przycisków (switch)",
          pm25_warn: "Próg ostrzegawczy PM2.5",
          pm25_danger: "Próg alarmowy PM2.5",
          card_scale: "Skala karty",
          airflow_density: "Gęstość przepływu powietrza (0–3)",
          airflow_style: "Styl animacji przepływu"
        };
        const labelsEn = {
          ring_sensor: "OLED ring sensor",
          entity: "Purifier entity (fan)",
          pm25_entity: "PM2.5 sensor",
          temp_entity: "Temperature sensor",
          hum_entity: "Humidity sensor",
          light_entity: "Screen backlight (light)",
          lock_entity: "Child lock (switch)",
          sound_entity: "Buzzer / sound (switch)",
          pm25_warn: "PM2.5 warning threshold",
          pm25_danger: "PM2.5 danger threshold",
          card_scale: "Card scale",
          airflow_density: "Airflow density (0–3)",
          airflow_style: "Airflow animation style"
        };
        return (isPl ? labelsPl : labelsEn)[schema.name] || undefined;
      }
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._zoomed = false;
    this._initialized = false;
  }

  setConfig(config) {
    this._config = {
      pm25_warn: 75,
      pm25_danger: 150,
      card_scale: 1,
      airflow_density: 2,
      airflow_style: "bubbles",
      ...config
    };
    this._renderShell();
    this._applyScale();
    if (this._hass) {
      this._update();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._initialized) {
      this._renderShell();
      this._applyScale();
    }
    this._update();
  }

  getCardSize() {
    const scale = Number(this._config?.card_scale ?? 1);
    return Math.max(2, Math.round(6 * scale));
  }

  _applyScale() {
    if (!this.shadowRoot) return;
    const rawScale = Number(this._config?.card_scale ?? 1);
    const scale = !isNaN(rawScale) && rawScale > 0 ? Math.min(2, Math.max(0.3, rawScale)) : 1;
    this.style.setProperty("--card-scale", String(scale));
    const wrapper = this.shadowRoot.querySelector(".wrapper");
    if (wrapper) {
      wrapper.style.width = `${Math.round(scale * 10000) / 100}%`;
    }
  }

  _resolvedConfig() {
    const cfg = { ...this._config };
    const hass = this._hass;
    if (!hass) return cfg;

    let ringId = cfg.ring_sensor;
    if (!ringId && !cfg.entity) {
      ringId = Object.keys(hass.states).find(
        (id) => id.startsWith("sensor.") && id.endsWith("_oled_ring_status")
      );
    }

    const ringState = ringId ? hass.states[ringId] : null;
    if (ringState && ringState.attributes) {
      const a = ringState.attributes;
      if (!cfg.entity && a.fan_entity) cfg.entity = a.fan_entity;
      if (!cfg.pm25_entity && a.pm25_entity) cfg.pm25_entity = a.pm25_entity;
      if (!cfg.temp_entity && a.temp_entity) cfg.temp_entity = a.temp_entity;
      if (!cfg.hum_entity && a.hum_entity) cfg.hum_entity = a.hum_entity;
      if (!cfg.light_entity && a.light_entity) cfg.light_entity = a.light_entity;
      if (!cfg.lock_entity && a.lock_entity) cfg.lock_entity = a.lock_entity;
      if (!cfg.sound_entity && a.sound_entity) cfg.sound_entity = a.sound_entity;
      if (this._config.pm25_warn === undefined && a.pm25_warn !== undefined) {
        cfg.pm25_warn = Number(a.pm25_warn);
      }
      if (this._config.pm25_danger === undefined && a.pm25_danger !== undefined) {
        cfg.pm25_danger = Number(a.pm25_danger);
      }
    }
    return cfg;
  }

  _cycleBrightness(cfg) {
    if (!this._hass || !cfg.light_entity) return;
    const lightObj = this._hass.states[cfg.light_entity];
    if (!lightObj) return;

    const effects = lightObj.attributes?.effect_list;
    const currentEff = (lightObj.attributes?.effect || "").toLowerCase();
    if (Array.isArray(effects) && effects.length > 0) {
      const idx = effects.findIndex((item) => String(item).toLowerCase() === currentEff);
      const nextEff = effects[(idx + 1) % effects.length];
      this._callService("light", "turn_on", {
        entity_id: cfg.light_entity,
        effect: nextEff
      });
      return;
    }

    if (lightObj.state === "off") {
      this._callService("light", "turn_on", {
        entity_id: cfg.light_entity,
        brightness_pct: 100
      });
    } else {
      const pct = Math.round(((lightObj.attributes?.brightness ?? 255) / 255) * 100);
      if (pct > 60) {
        this._callService("light", "turn_on", {
          entity_id: cfg.light_entity,
          brightness_pct: 40
        });
      } else {
        this._callService("light", "turn_off", {
          entity_id: cfg.light_entity
        });
      }
    }
  }

  _cycleMode(cfg) {
    if (!this._hass || !cfg.entity) return;
    const fanObj = this._hass.states[cfg.entity];
    if (!fanObj) return;

    const presets = Array.isArray(fanObj.attributes?.preset_modes)
      ? fanObj.attributes.preset_modes
      : [];
    const currentPreset = (fanObj.attributes?.preset_mode || "").toLowerCase();
    const pct = Number(fanObj.attributes?.percentage ?? 33);
    const level = pct > 80 ? 3 : pct > 45 ? 2 : 1;

    if (currentPreset === "mode" && level < 3) {
      const nextPct = level === 1 ? 66 : 100;
      this._callService("fan", "set_percentage", {
        entity_id: cfg.entity,
        percentage: nextPct
      });
      return;
    }

    if (presets.length > 0) {
      const idx = presets.findIndex((item) => String(item).toLowerCase() === currentPreset);
      const nextPreset = presets[(idx + 1) % presets.length];
      this._callService("fan", "set_preset_mode", {
        entity_id: cfg.entity,
        preset_mode: nextPreset
      });
      if (String(nextPreset).toLowerCase() === "mode") {
        this._callService("fan", "set_percentage", {
          entity_id: cfg.entity,
          percentage: 33
        });
      }
      return;
    }

    const nextPct = pct > 80 ? 33 : pct > 45 ? 100 : 66;
    this._callService("fan", "set_percentage", {
      entity_id: cfg.entity,
      percentage: nextPct
    });
  }

  _callService(domain, service, data) {
    if (!this._hass) return;
    this._hass.callService(domain, service, data || {});
  }

  _renderShell() {
    if (!this.shadowRoot || this._initialized) return;
    this._initialized = true;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          background: none;
          padding: calc(14px * var(--card-scale, 1)) calc(12px * var(--card-scale, 1)) 0 calc(12px * var(--card-scale, 1));
          box-sizing: border-box;
          border-radius: 22px;
          overflow: hidden;
          cursor: zoom-in;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
        :host(.zoomed) {
          cursor: zoom-out;
        }
        .wrapper {
          position: relative;
          width: 100%;
          max-width: 100%;
          margin: 0 auto;
        }
        #purifier {
          width: 100%;
          display: block;
          position: relative;
          z-index: 1;
          transform-origin: 50% 24%;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        :host(.zoomed) #purifier {
          transform: scale(1.45);
        }
        .overlay-btn {
          position: absolute;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          margin: 0;
          pointer-events: none;
          opacity: 0;
          cursor: pointer;
          box-sizing: border-box;
          transition: left 0.35s cubic-bezier(0.22, 1, 0.36, 1),
                      top 0.35s cubic-bezier(0.22, 1, 0.36, 1),
                      width 0.25s ease,
                      height 0.25s ease,
                      opacity 0.25s ease,
                      background 0.2s ease,
                      box-shadow 0.2s ease;
        }
        :host(.zoomed) .overlay-btn {
          pointer-events: auto;
          opacity: 1;
        }
        .overlay-btn ha-icon {
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        #btn_brightness {
          left: 36.67%;
          top: 24.58%;
          width: calc(32px * var(--card-scale, 1));
          height: calc(32px * var(--card-scale, 1));
          z-index: 6;
          background: transparent;
          border: none;
        }
        #btn_mode {
          left: 63.33%;
          top: 24.58%;
          width: calc(32px * var(--card-scale, 1));
          height: calc(32px * var(--card-scale, 1));
          z-index: 6;
          background: transparent;
          border: none;
        }
        #btn_brightness:hover,
        #btn_mode:hover {
          background: rgba(255, 255, 255, 0.16);
          box-shadow: 0 0 0 1.5px #fff;
        }
        #btn_lock {
          left: 45.2%;
          top: 18.4%;
          width: calc(24px * var(--card-scale, 1));
          height: calc(24px * var(--card-scale, 1));
          z-index: 6;
          background: rgba(30, 35, 40, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.45);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        }
        #btn_sound {
          left: 54.8%;
          top: 18.4%;
          width: calc(24px * var(--card-scale, 1));
          height: calc(24px * var(--card-scale, 1));
          z-index: 6;
          background: rgba(30, 35, 40, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.45);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        }
        #btn_power {
          left: 51.2%;
          top: 33.4%;
          width: calc(28px * var(--card-scale, 1));
          height: calc(28px * var(--card-scale, 1));
          z-index: 7;
          background: rgba(30, 35, 40, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.45);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        }
        #btn_lock:hover,
        #btn_sound:hover,
        #btn_power:hover {
          background: rgba(255, 255, 255, 0.18);
          box-shadow: 0 0 0 1.5px #fff;
        }
        #btn_level {
          position: absolute;
          left: 50%;
          top: 40.5%;
          transform: translate(-50%, -50%);
          width: calc(42px * var(--card-scale, 1));
          height: calc(18px * var(--card-scale, 1));
          z-index: 8;
          display: none;
          align-items: center;
          justify-content: center;
          background: rgba(31, 36, 40, 0.85);
          border: 1px solid rgba(255, 255, 255, 0.25);
          border-radius: calc(10px * var(--card-scale, 1));
          font-family: var(--paper-font-body1_-_font-family, sans-serif);
          font-size: calc(9px * var(--card-scale, 1));
          font-weight: 500;
          color: #ffffff;
          letter-spacing: 0.3px;
          pointer-events: none;
          opacity: 0;
          transition: left 0.35s cubic-bezier(0.22, 1, 0.36, 1),
                      top 0.35s cubic-bezier(0.22, 1, 0.36, 1),
                      opacity 0.25s ease;
        }
        :host(.zoomed) #btn_level {
          opacity: 1;
          left: 50%;
          top: 45.8%;
        }
        :host(.zoomed) #btn_brightness {
          left: 30.0%;
          top: 24.7%;
          width: calc(30px * var(--card-scale, 1));
          height: calc(30px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_mode {
          left: 69.3%;
          top: 24.7%;
          width: calc(30px * var(--card-scale, 1));
          height: calc(30px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_lock {
          left: 43.04%;
          top: 15.88%;
          width: calc(28px * var(--card-scale, 1));
          height: calc(28px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_sound {
          left: 56.96%;
          top: 15.88%;
          width: calc(28px * var(--card-scale, 1));
          height: calc(28px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_power {
          left: 51.74%;
          top: 35.6%;
          width: calc(36px * var(--card-scale, 1));
          height: calc(36px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_brightness ha-icon,
        :host(.zoomed) #btn_mode ha-icon {
          --mdc-icon-size: calc(17px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_lock ha-icon,
        :host(.zoomed) #btn_sound ha-icon {
          --mdc-icon-size: calc(16px * var(--card-scale, 1));
        }
        :host(.zoomed) #btn_power ha-icon {
          --mdc-icon-size: calc(21px * var(--card-scale, 1));
        }
      </style>
      <div class="wrapper">
        <div id="purifier"><svg id="purifier-svg" viewBox="0 0 240 480" style="width:100%;height:auto;display:block;overflow:hidden"><defs><linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f2f3f5"/><stop offset="50%" stop-color="#fff"/><stop offset="100%" stop-color="#e5e7eb"/></linearGradient><linearGradient id="topGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#d1d5db"/><stop offset="100%" stop-color="#f3f4f6"/></linearGradient><pattern id="perf" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#9ca3af" opacity="0.65"/><circle cx="8" cy="8" r="1.4" fill="#9ca3af" opacity="0.65"/></pattern><filter id="ringBloom" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="3.2" result="blur1"/><feGaussianBlur stdDeviation="7" result="blur2"/><feMerge><feMergeNode in="blur2"/><feMergeNode in="blur1"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="34" y="458" width="24" height="10" rx="4" fill="#4b5563"/><rect x="182" y="458" width="24" height="10" rx="4" fill="#4b5563"/><rect x="20" y="20" width="200" height="440" rx="22" fill="url(#bodyGrad)" stroke="#d1d5db" stroke-width="2"/><path d="M 38 20 L 202 20 C 212 20 218 25 218 32 L 22 32 C 22 25 28 20 38 20 Z" fill="url(#topGrad)"/><line x1="45" y1="25" x2="195" y2="25" stroke="#9ca3af" stroke-width="2" stroke-linecap="round"/><g id="oled-dial"><circle id="oled-ring" cx="120" cy="115" r="50" fill="none" stroke="#6b7280" stroke-width="3.6" style="opacity:0.35;transition:stroke .35s, opacity .3s, filter .35s"/><circle cx="120" cy="115" r="46" fill="#1f2428" stroke="#e5e7eb" stroke-width="3"/><g id="oled-screen" style="opacity:1;transition:opacity .3s"><text id="oled-pm" x="120" y="115" font-family="sans-serif" font-size="22" font-weight="300" fill="#fff" text-anchor="middle" letter-spacing="1">OFF</text><g font-family="sans-serif" font-size="7.5" fill="#d1d5db"><text id="oled-temp" x="113" y="135" text-anchor="end">--°C</text><text id="oled-hum" x="130" y="135" text-anchor="end">--%</text><g transform="translate(132,129)" stroke="#d1d5db" stroke-width="0.9" fill="none" stroke-linecap="round"><path d="M 0 2 Q 3.5 -1 7 2"/><path d="M 1.5 3.8 Q 3.5 2 5.5 3.8"/><circle cx="3.5" cy="5.5" r="0.6" fill="#d1d5db" stroke="none"/></g><g id="oled-mode-icon" transform="translate(142,128.5)"></g></g></g><g id="oled-buttons" style="opacity:1;transition:opacity .3s"><circle cx="88" cy="118" r="8" fill="none" stroke="#9ca3af" stroke-width="0.8"/><circle cx="88" cy="118" r="3" fill="none" stroke="#d1d5db" stroke-width="1"/><line x1="88" y1="112" x2="88" y2="113.5" stroke="#d1d5db" stroke-width="0.9"/><line x1="88" y1="122.5" x2="88" y2="124" stroke="#d1d5db" stroke-width="0.9"/><line x1="82" y1="118" x2="83.5" y2="118" stroke="#d1d5db" stroke-width="0.9"/><line x1="92.5" y1="118" x2="94" y2="118" stroke="#d1d5db" stroke-width="0.9"/><circle cx="152" cy="118" r="8" fill="none" stroke="#9ca3af" stroke-width="0.8"/><circle cx="152" cy="118" r="4.5" fill="none" stroke="#d1d5db" stroke-width="0.9"/></g></g><g transform="translate(113,172)" fill="#9ca3af"><path d="M 0 0 H 8 V 7 H 6 V 2 H 4.5 V 7 H 2.5 V 2 H 2 V 7 H 0 Z"/><rect x="10" y="0" width="2" height="7"/></g><rect x="34" y="215" width="172" height="220" rx="8" fill="url(#perf)"/><g id="airflow-layer" style="pointer-events:none"></g></svg></div>
        <button id="btn_brightness" class="overlay-btn" title="Display brightness">
          <ha-icon icon="mdi:brightness-5"></ha-icon>
        </button>
        <button id="btn_mode" class="overlay-btn" title="Mode / Speed">
          <ha-icon icon="mdi:circle-outline"></ha-icon>
        </button>
        <button id="btn_lock" class="overlay-btn" title="Child lock">
          <ha-icon id="icon_lock" icon="mdi:lock-open-variant-outline"></ha-icon>
        </button>
        <button id="btn_sound" class="overlay-btn" title="Sound">
          <ha-icon id="icon_sound" icon="mdi:volume-high"></ha-icon>
        </button>
        <button id="btn_power" class="overlay-btn" title="Power">
          <ha-icon icon="mdi:power"></ha-icon>
        </button>
        <div id="btn_level">Speed 1</div>
      </div>
    `;

    this.shadowRoot.querySelector(".wrapper").addEventListener("click", () => {
      this._zoomed = !this._zoomed;
      this.classList.toggle("zoomed", this._zoomed);
    });

    this.shadowRoot.getElementById("btn_brightness").addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = this._resolvedConfig();
      this._cycleBrightness(cfg);
    });

    this.shadowRoot.getElementById("btn_mode").addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = this._resolvedConfig();
      this._cycleMode(cfg);
    });

    this.shadowRoot.getElementById("btn_lock").addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = this._resolvedConfig();
      if (cfg.lock_entity) {
        this._callService("switch", "toggle", { entity_id: cfg.lock_entity });
      }
    });

    this.shadowRoot.getElementById("btn_sound").addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = this._resolvedConfig();
      if (cfg.sound_entity) {
        this._callService("switch", "toggle", { entity_id: cfg.sound_entity });
      }
    });

    this.shadowRoot.getElementById("btn_power").addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = this._resolvedConfig();
      if (cfg.entity) {
        this._callService("fan", "toggle", { entity_id: cfg.entity });
      }
    });
  }

  _update() {
    if (!this._hass || !this.shadowRoot) return;
    const cfg = this._resolvedConfig();
    const states = this._hass.states;

    const entity = cfg.entity ? states[cfg.entity] : null;
    const isOn = entity && entity.state === "on";

    const pmRaw = cfg.pm25_entity ? parseFloat(states[cfg.pm25_entity]?.state) : NaN;
    const pmVal = !isNaN(pmRaw) ? Math.round(pmRaw) : null;
    const pmText = !isOn ? "OFF" : pmVal !== null ? String(pmVal).padStart(3, "0") : "---";

    const t = cfg.temp_entity ? parseFloat(states[cfg.temp_entity]?.state) : NaN;
    const h = cfg.hum_entity ? parseFloat(states[cfg.hum_entity]?.state) : NaN;
    const tempText = !isNaN(t) ? t.toFixed(1) + "°C" : "--°C";
    const humText = !isNaN(h) ? Math.round(h) + "%" : "--%";

    const warn = Number(cfg.pm25_warn ?? 75);
    const danger = Number(cfg.pm25_danger ?? 150);
    const pmForColor = pmVal ?? 0;
    const barColor = !isOn
      ? "#6b7280"
      : pmForColor > danger
      ? "#ef4444"
      : pmForColor > warn
      ? "#f59e0b"
      : "#22c55e";

    const lightObj = cfg.light_entity ? states[cfg.light_entity] : null;
    const lightEff = (lightObj?.attributes?.effect || "").toLowerCase();
    const lightOff =
      !isOn ||
      lightObj?.state === "off" ||
      lightEff.includes("off") ||
      Number(lightObj?.attributes?.brightness) === 0;

    let scrOp = "1";
    let btnOp = "1";
    if (lightOff) {
      scrOp = "0";
      btnOp = "0.35";
    } else if (lightEff === "dim light") {
      scrOp = "0.45";
      btnOp = "0.65";
    }

    const ringOp = !isOn ? "0.35" : lightOff ? "0.12" : lightEff === "dim light" ? "0.65" : "1";
    const ringGlow =
      isOn && !lightOff
        ? `drop-shadow(0 0 6px ${barColor}) drop-shadow(0 0 14px ${barColor})`
        : "none";

    const preset = (entity?.attributes?.preset_mode || "").toLowerCase();
    const pct = Number(entity?.attributes?.percentage ?? 33);
    const level = pct > 80 ? 3 : pct > 45 ? 2 : 1;

    let airSpeed = "2.1s";
    if (preset === "night") airSpeed = "2.9s";
    else if (preset === "mode" && level === 3) airSpeed = "0.8s";
    else if (preset === "mode" && level === 2) airSpeed = "1.3s";
    else if (preset === "manual" && pct > 75) airSpeed = "0.9s";

    let modeIcon =
      '<circle cx="3.5" cy="3.5" r="3.5" fill="none" stroke="#d1d5db" stroke-width="0.8"/><path d="M 3.5 5.2 L 2.1 3.8 A 0.9 0.9 0 0 1 3.5 2.7 A 0.9 0.9 0 0 1 4.9 3.8 Z" fill="none" stroke="#d1d5db" stroke-width="0.7"/>';
    if (preset === "auto") {
      modeIcon =
        '<circle cx="3.5" cy="3.5" r="3.5" fill="none" stroke="#d1d5db" stroke-width="0.8"/><text x="3.5" y="5.1" font-family="sans-serif" font-size="4.6" fill="#d1d5db" text-anchor="middle">A</text>';
    } else if (preset === "night") {
      modeIcon =
        '<circle cx="3.5" cy="3.5" r="3.5" fill="none" stroke="#d1d5db" stroke-width="0.8"/><path d="M 4.1 1.7 A 1.9 1.9 0 1 0 5.3 4.5 A 1.5 1.5 0 1 1 4.1 1.7 Z" fill="#d1d5db"/>';
    } else if (preset === "mode") {
      const l1 = '<line x1="2" y1="4.7" x2="5" y2="4.7" stroke="#d1d5db" stroke-width="0.65"/>';
      const l2 = level >= 2 ? '<line x1="2" y1="3.5" x2="5" y2="3.5" stroke="#d1d5db" stroke-width="0.65"/>' : "";
      const l3 = level >= 3 ? '<line x1="2" y1="2.3" x2="5" y2="2.3" stroke="#d1d5db" stroke-width="0.65"/>' : "";
      modeIcon = `<circle cx="3.5" cy="3.5" r="3.5" fill="none" stroke="#d1d5db" stroke-width="0.8"/>${l1}${l2}${l3}`;
    }

    const lockSt = cfg.lock_entity ? states[cfg.lock_entity]?.state : "off";
    const iconLock = this.shadowRoot.getElementById("icon_lock");
    if (iconLock) {
      iconLock.setAttribute("icon", lockSt === "on" ? "mdi:lock" : "mdi:lock-open-variant-outline");
      iconLock.style.color = lockSt === "on" ? "#fbbf24" : "#ffffff";
    }

    const soundSt = cfg.sound_entity ? states[cfg.sound_entity]?.state : "on";
    const iconSound = this.shadowRoot.getElementById("icon_sound");
    if (iconSound) {
      iconSound.setAttribute("icon", soundSt === "off" ? "mdi:volume-off" : "mdi:volume-high");
      iconSound.style.color = soundSt === "off" ? "#f87171" : "#ffffff";
    }

    const btnPower = this.shadowRoot.getElementById("btn_power");
    if (btnPower) {
      btnPower.style.opacity = this._zoomed ? (isOn ? "1" : "0.75") : "0";
    }

    const isPl = (this._hass?.locale?.language || this._hass?.language || "")
      .toLowerCase()
      .startsWith("pl");

    const titleMap = isPl
      ? {
          btn_brightness: "Jasność ekranu",
          btn_mode: "Tryb / Bieg",
          btn_lock: "Blokada przycisków",
          btn_sound: "Dźwięk",
          btn_power: "Zasilanie"
        }
      : {
          btn_brightness: "Display brightness",
          btn_mode: "Mode / Speed",
          btn_lock: "Child lock",
          btn_sound: "Sound",
          btn_power: "Power"
        };
    for (const [btnId, txt] of Object.entries(titleMap)) {
      const el = this.shadowRoot.getElementById(btnId);
      if (el && el.getAttribute("title") !== txt) el.setAttribute("title", txt);
    }

    const btnLevel = this.shadowRoot.getElementById("btn_level");
    if (btnLevel) {
      btnLevel.textContent = isPl ? `Bieg ${level}` : `Speed ${level}`;
      btnLevel.style.display = isOn && preset === "mode" ? "flex" : "none";
    }

    // 3D-inspired curved airflow streams, soft ribbons, and rising/drifting air bubbles
    const makeArcDotInLeft = (cx, cy, dx, dy, r, color, begin) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;1;0.9;0" keyTimes="0;0.18;0.82;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `</circle>`;

    const makeArcDotInRight = (cx, cy, dx, dy, r, color, begin) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;1;0.9;0" keyTimes="0;0.18;0.82;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `</circle>`;

    const makeDotUp = (cx, cy, r, color, begin) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 4" to="0 -145" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;0.88;0.75;0" keyTimes="0;0.2;0.82;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `</circle>`;

    const makeFanDotOut = (cx, cy, dx, dy, r, color, begin) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 2" to="${dx} ${dy}" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;1;0.9;0" keyTimes="0;0.18;0.85;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `</circle>`;

    const makeRibbonStream = (d, dx, dy, strokeColor, width, begin) =>
      `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${width}" stroke-linecap="round" opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 3" to="${dx} ${dy}" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;0.58;0.42;0" keyTimes="0;0.22;0.82;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `</path>`;

    const makeBubble = (cx, cy, r, dx, dy, strokeColor, fillColor, begin) =>
      `<g opacity="0">` +
      `<animateTransform attributeName="transform" type="translate" from="0 2" to="${dx} ${dy}" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;0.92;0.75;0" keyTimes="0;0.2;0.85;1" dur="${airSpeed}" begin="${begin}" repeatCount="indefinite"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="0.95"/>` +
      `<circle cx="${(cx - r * 0.32).toFixed(1)}" cy="${(cy - r * 0.32).toFixed(1)}" r="${Math.max(0.6, (r * 0.28)).toFixed(1)}" fill="#ffffff" opacity="0.8"/>` +
      `</g>`;

    const rawDensity = Number(cfg.airflow_density ?? 2);
    const density = !isNaN(rawDensity) ? Math.min(3, Math.max(0, Math.round(rawDensity))) : 2;

    const validStyles = ["bubbles", "dots", "ribbons"];
    const rawStyle = String(cfg.airflow_style ?? "bubbles").toLowerCase();
    const airflowStyle = validStyles.includes(rawStyle) ? rawStyle : "bubbles";

    const buildAirflowSvg = (levelDensity, styleMode) => {
      if (!isOn || levelDensity === 0) return "";
      const presets = {
        1: { side: 5, grille: 5, exhaust: 5, ribbons: 4 },
        2: { side: 7, grille: 7, exhaust: 7, ribbons: 6 },
        3: { side: 14, grille: 13, exhaust: 13, ribbons: 9 }
      };
      const counts = presets[levelDensity] || presets[2];
      const sideColors = ["#38bdf8", "#0ea5e9", "#7dd3fc", "#bae6fd"];
      const grilleColors = ["#38bdf8", "#60a5fa", "#93c5fd", "#7dd3fc"];
      const exhaustColors = ["#10b981", "#34d399", "#6ee7b7"];

      let parts = ['<g style="pointer-events:none">'];

      if (styleMode === "dots") {
        for (let i = 0; i < counts.side; i++) {
          const t = counts.side === 1 ? 0.5 : i / (counts.side - 1);
          const y = Math.round(226 + t * 200);
          const arc = Math.sin(t * Math.PI);
          const xLeft = Math.round(8 - arc * 7);
          const dxLeft = Math.round(31 + arc * 7);
          const dy = Math.round(-8 + t * 13);
          const r = Number((1.7 + arc * 0.5).toFixed(1));
          const col = sideColors[i % sideColors.length];
          const beginL = `${((i * 1.45) / counts.side).toFixed(2)}s`;
          const beginR = `${(((i + 0.5) * 1.45) / counts.side).toFixed(2)}s`;
          parts.push(makeArcDotInLeft(xLeft, y, dxLeft, dy, r, col, beginL));
          parts.push(makeArcDotInRight(240 - xLeft, y, -dxLeft, dy, r, col, beginR));
        }

        for (let i = 0; i < counts.grille; i++) {
          const t = counts.grille === 1 ? 0.5 : i / (counts.grille - 1);
          const x = Math.round(46 + t * 148);
          const arc = Math.sin(t * Math.PI);
          const y = Math.round(409 + arc * 11);
          const r = Number((1.6 + arc * 0.6).toFixed(1));
          const col = grilleColors[i % grilleColors.length];
          const begin = `${(((i * 3) % counts.grille) * (0.95 / counts.grille)).toFixed(2)}s`;
          parts.push(makeDotUp(x, y, r, col, begin));
        }

        for (let i = 0; i < counts.exhaust; i++) {
          const t = counts.exhaust === 1 ? 0.5 : i / (counts.exhaust - 1);
          const x = Math.round(50 + t * 140);
          const arc = Math.sin(t * Math.PI);
          const y = Math.round(22 - arc * 3);
          const dx = Math.round(-27 + t * 54);
          const dy = Math.round(-16 - arc * 5);
          const r = Number((1.8 + arc * 0.5).toFixed(1));
          const col = exhaustColors[i % exhaustColors.length];
          const begin = `${((i * 1.25) / counts.exhaust).toFixed(2)}s`;
          parts.push(makeFanDotOut(x, y, dx, dy, r, col, begin));
        }
      } else if (styleMode === "ribbons") {
        // 1) Boczne łukowate wstążki zasysania (lewa i prawa strona)
        for (let i = 0; i < counts.side; i++) {
          const t = counts.side === 1 ? 0.5 : i / (counts.side - 1);
          const y = Math.round(230 + t * 192);
          const arc = Math.sin(t * Math.PI);
          const xStartL = Math.round(6 - arc * 5);
          const xMidL = Math.round(20 - arc * 2);
          const xEndL = Math.round(33 + arc * 3);
          const dy = Math.round(-7 + t * 12);
          const w = Number((1.7 + arc * 0.6).toFixed(1));
          const col = sideColors[i % sideColors.length];
          const beginL = `${((i * 1.45) / counts.side).toFixed(2)}s`;
          const beginR = `${(((i + 0.5) * 1.45) / counts.side).toFixed(2)}s`;

          const dLeft = `M ${xStartL} ${y} Q ${xMidL} ${y - 4} ${xEndL} ${y + Math.round(dy * 0.4)}`;
          const dRight = `M ${240 - xStartL} ${y} Q ${240 - xMidL} ${y - 4} ${240 - xEndL} ${y + Math.round(dy * 0.4)}`;
          parts.push(makeRibbonStream(dLeft, 10, dy, col, w, beginL));
          parts.push(makeRibbonStream(dRight, -10, dy, col, w, beginR));
        }

        // 2) Pionowe falujące smugi unoszące się wewnątrz dolnej perforowanej kratki
        for (let i = 0; i < counts.grille; i++) {
          const t = counts.grille === 1 ? 0.5 : i / (counts.grille - 1);
          const x = Math.round(48 + t * 144);
          const arc = Math.sin(t * Math.PI);
          const yStart = Math.round(414 + arc * 8);
          const wave = i % 2 === 0 ? 5 : -5;
          const w = Number((1.6 + arc * 0.6).toFixed(1));
          const col = grilleColors[i % grilleColors.length];
          const begin = `${(((i * 3) % counts.grille) * (0.95 / counts.grille)).toFixed(2)}s`;
          const dUp = `M ${x} ${yStart} Q ${x + wave} ${yStart - 22} ${x} ${yStart - 44} T ${x} ${yStart - 82}`;
          parts.push(makeRibbonStream(dUp, 0, -68, col, w, begin));
        }

        // 3) Wachlarz falujących wstęg nad górnym wylotem
        for (let i = 0; i < counts.exhaust; i++) {
          const t = counts.exhaust === 1 ? 0.5 : i / (counts.exhaust - 1);
          const x = Math.round(54 + t * 132);
          const arc = Math.sin(t * Math.PI);
          const y = Math.round(22 - arc * 3);
          const spread = Math.round((t - 0.5) * 34);
          const wave = i % 2 === 0 ? -7 : 7;
          const w = Number((1.9 + arc * 0.8).toFixed(1));
          const col = i % 3 === 1 ? "#38bdf8" : exhaustColors[i % exhaustColors.length];
          const begin = `${((i * 1.25) / counts.exhaust).toFixed(2)}s`;
          const dTop = `M ${x} ${y} Q ${x + wave + Math.round(spread * 0.35)} ${y - 8} ${x + spread} ${y - 16}`;
          parts.push(makeRibbonStream(dTop, Math.round(spread * 0.45), -11, col, w, begin));
        }
      } else {
        // Style "bubbles": bąbelki zamiast kropek (boczne łuki, wnętrze kratki oraz górny wylot)
        for (let i = 0; i < counts.side; i++) {
          const t = counts.side === 1 ? 0.5 : i / (counts.side - 1);
          const y = Math.round(226 + t * 200);
          const arc = Math.sin(t * Math.PI);
          const xLeft = Math.round(8 - arc * 7);
          const dxLeft = Math.round(31 + arc * 7);
          const dy = Math.round(-8 + t * 13);
          const r = Number((2.0 + arc * 0.9).toFixed(1));
          const col = sideColors[i % sideColors.length];
          const fill = "rgba(125,211,252,0.18)";
          const beginL = `${((i * 1.45) / counts.side).toFixed(2)}s`;
          const beginR = `${(((i + 0.5) * 1.45) / counts.side).toFixed(2)}s`;
          parts.push(makeBubble(xLeft, y, r, dxLeft, dy, col, fill, beginL));
          parts.push(makeBubble(240 - xLeft, y, r, -dxLeft, dy, col, fill, beginR));
        }

        for (let i = 0; i < counts.grille; i++) {
          const t = counts.grille === 1 ? 0.5 : i / (counts.grille - 1);
          const x = Math.round(46 + t * 148);
          const arc = Math.sin(t * Math.PI);
          const y = Math.round(409 + arc * 11);
          const r = Number((1.9 + arc * 0.8).toFixed(1));
          const col = grilleColors[i % grilleColors.length];
          const fill = "rgba(147,197,253,0.16)";
          const begin = `${(((i * 3) % counts.grille) * (0.95 / counts.grille)).toFixed(2)}s`;
          parts.push(makeBubble(x, y, r, 0, -145, col, fill, begin));
        }

        for (let i = 0; i < counts.exhaust; i++) {
          const t = counts.exhaust === 1 ? 0.5 : i / (counts.exhaust - 1);
          const x = Math.round(50 + t * 140);
          const arc = Math.sin(t * Math.PI);
          const y = Math.round(22 - arc * 3);
          const dx = Math.round(-27 + t * 54);
          const dy = Math.round(-16 - arc * 5);
          const r = Number((2.2 + arc * 1.1).toFixed(1));
          const col = exhaustColors[i % exhaustColors.length];
          const fill = "rgba(110,231,183,0.2)";
          const begin = `${((i * 1.25) / counts.exhaust).toFixed(2)}s`;
          parts.push(makeBubble(x, y, r, dx, dy, col, fill, begin));
        }
      }

      parts.push("</g>");
      return parts.join("");
    };

    const airflowSvg = buildAirflowSvg(density, airflowStyle);

    const ringEl = this.shadowRoot.getElementById("oled-ring");
    if (ringEl) {
      ringEl.setAttribute("stroke", barColor);
      ringEl.setAttribute("filter", isOn && !lightOff ? "url(#ringBloom)" : "none");
      ringEl.style.opacity = ringOp;
      ringEl.style.filter = ringGlow;
    }

    const screenEl = this.shadowRoot.getElementById("oled-screen");
    if (screenEl) {
      screenEl.style.opacity = scrOp;
    }

    const pmEl = this.shadowRoot.getElementById("oled-pm");
    if (pmEl) {
      pmEl.textContent = pmText;
    }

    const tempEl = this.shadowRoot.getElementById("oled-temp");
    if (tempEl) {
      tempEl.textContent = tempText;
    }

    const humEl = this.shadowRoot.getElementById("oled-hum");
    if (humEl) {
      humEl.textContent = humText;
    }

    const modeIconEl = this.shadowRoot.getElementById("oled-mode-icon");
    if (modeIconEl) {
      modeIconEl.innerHTML = modeIcon;
    }

    const buttonsEl = this.shadowRoot.getElementById("oled-buttons");
    if (buttonsEl) {
      buttonsEl.style.opacity = btnOp;
    }

    const airflowKey = `${isOn ? "1" : "0"}:${airSpeed}:${density}:${airflowStyle}`;
    if (this._lastAirflowKey !== airflowKey) {
      this._lastAirflowKey = airflowKey;
      const airflowLayer = this.shadowRoot.getElementById("airflow-layer");
      if (airflowLayer) {
        airflowLayer.innerHTML = airflowSvg;
      }
    }
  }
}

customElements.define("zhimi-purifier-oled-card", ZhimiPurifierOledCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "zhimi-purifier-oled-card",
  name: "Zhimi Purifier OLED Card",
  description: "Uniwersalna karta oczyszczacza Zhimi / Xiaomi z tarczą OLED, pierścieniem PM2.5, skalowaniem i animacją przepływu powietrza.",
  preview: true
});
