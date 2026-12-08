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
      card_scale: 1
    };
  }

  static getConfigForm() {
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
        { name: "card_scale", selector: { number: { min: 0.4, max: 1.6, step: 0.05, mode: "slider" } } }
      ]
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

    // For Xiaomi / Zhimi purifiers with "Mode" (manual speed levels 1 -> 2 -> 3)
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
        @keyframes airIntake {
          0% { stroke-dashoffset: 54; opacity: 0.15; }
          15% { opacity: 0.95; }
          85% { opacity: 0.95; }
          100% { stroke-dashoffset: 0; opacity: 0.15; }
        }
        @keyframes airInternal {
          0% { stroke-dashoffset: 80; opacity: 0.15; }
          25% { opacity: 0.65; }
          75% { opacity: 0.65; }
          100% { stroke-dashoffset: 0; opacity: 0.15; }
        }
        @keyframes airExhaust {
          0% { transform: translate3d(0px, 4px, 0); opacity: 0.15; }
          20% { opacity: 0.95; }
          85% { opacity: 0.85; }
          100% { transform: translate3d(0px, -20px, 0); opacity: 0; }
        }
        @keyframes dustLeft {
          0% { transform: translate3d(0px, 0px, 0) scale(0.65); opacity: 0.2; }
          25% { opacity: 0.95; }
          100% { transform: translate3d(34px, 14px, 0) scale(1); opacity: 0; }
        }
        @keyframes dustRight {
          0% { transform: translate3d(0px, 0px, 0) scale(0.65); opacity: 0.2; }
          25% { opacity: 0.95; }
          100% { transform: translate3d(-34px, 14px, 0) scale(1); opacity: 0; }
        }
        .air-in {
          stroke-dasharray: 18 36;
          stroke-dashoffset: 54;
          transform-box: fill-box;
          transform-origin: center;
          animation: airIntake var(--air-speed, 2.0s) linear infinite;
          will-change: stroke-dashoffset, opacity;
        }
        .air-up {
          stroke-dasharray: 24 56;
          stroke-dashoffset: 80;
          transform-box: fill-box;
          transform-origin: center;
          animation: airInternal var(--air-speed, 2.0s) linear infinite;
          will-change: stroke-dashoffset, opacity;
        }
        .air-out {
          transform-box: fill-box;
          transform-origin: center;
          animation: airExhaust var(--air-speed, 2.0s) ease-out infinite;
          will-change: transform, opacity;
        }
        .dust-l {
          transform-box: fill-box;
          transform-origin: center;
          animation: dustLeft var(--air-speed, 2.0s) ease-in infinite;
          will-change: transform, opacity;
        }
        .dust-r {
          transform-box: fill-box;
          transform-origin: center;
          animation: dustRight var(--air-speed, 2.0s) ease-in infinite;
          will-change: transform, opacity;
        }
      </style>
      <div class="wrapper">
        <div id="purifier"></div>
        <button id="btn_brightness" class="overlay-btn" title="Jasność ekranu">
          <ha-icon icon="mdi:brightness-5"></ha-icon>
        </button>
        <button id="btn_mode" class="overlay-btn" title="Tryb / Bieg">
          <ha-icon icon="mdi:circle-outline"></ha-icon>
        </button>
        <button id="btn_lock" class="overlay-btn" title="Blokada przycisków">
          <ha-icon id="icon_lock" icon="mdi:lock-open-variant-outline"></ha-icon>
        </button>
        <button id="btn_sound" class="overlay-btn" title="Dźwięk">
          <ha-icon id="icon_sound" icon="mdi:volume-high"></ha-icon>
        </button>
        <button id="btn_power" class="overlay-btn" title="Zasilanie">
          <ha-icon icon="mdi:power"></ha-icon>
        </button>
        <div id="btn_level">Bieg 1</div>
      </div>
    `;

    this.shadowRoot.getElementById("purifier").addEventListener("click", () => {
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
        ? `drop-shadow(0 0 5px ${barColor}) drop-shadow(0 0 11px ${barColor})`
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

    const btnLevel = this.shadowRoot.getElementById("btn_level");
    if (btnLevel) {
      btnLevel.textContent = `Bieg ${level}`;
      btnLevel.style.display = isOn && preset === "mode" ? "flex" : "none";
    }

    const airflowSvg = !isOn
      ? ""
      : `<g style="--air-speed:${airSpeed}">
        <path class="air-in" style="animation-delay:0.0s" d="M -8 218 Q 14 224 38 240" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.22s" d="M -12 246 Q 14 252 38 268" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.44s" d="M -8 274 Q 14 280 38 296" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.66s" d="M -12 302 Q 14 308 38 324" fill="none" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.88s" d="M -8 330 Q 14 336 38 352" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.1s" d="M -12 358 Q 14 364 38 380" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.32s" d="M -8 386 Q 14 392 38 408" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.54s" d="M -10 412 Q 14 418 38 432" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>

        <path class="air-in" style="animation-delay:0.11s" d="M 248 218 Q 226 224 202 240" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.33s" d="M 252 246 Q 226 252 202 268" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.55s" d="M 248 274 Q 226 280 202 296" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.77s" d="M 252 302 Q 226 308 202 324" fill="none" stroke="#60a5fa" stroke-width="2.2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:0.99s" d="M 248 330 Q 226 336 202 352" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.21s" d="M 252 358 Q 226 364 202 380" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.43s" d="M 248 386 Q 226 392 202 408" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-in" style="animation-delay:1.65s" d="M 250 412 Q 226 418 202 432" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>

        <path class="air-up" style="animation-delay:0.0s" d="M 52 424 Q 44 330 62 222" fill="none" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>
        <path class="air-up" style="animation-delay:0.3s" d="M 86 426 Q 78 330 92 220" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
        <path class="air-up" style="animation-delay:0.6s" d="M 120 428 Q 130 330 120 218" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        <path class="air-up" style="animation-delay:0.9s" d="M 154 426 Q 162 330 148 220" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
        <path class="air-up" style="animation-delay:1.2s" d="M 188 424 Q 196 330 178 222" fill="none" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>

        <circle class="dust-l" style="animation-delay:0.1s" cx="-2" cy="232" r="2" fill="#93c5fd"/>
        <circle class="dust-l" style="animation-delay:0.5s" cx="-5" cy="285" r="2.2" fill="#60a5fa"/>
        <circle class="dust-l" style="animation-delay:0.95s" cx="-3" cy="340" r="1.9" fill="#bae6fd"/>
        <circle class="dust-l" style="animation-delay:1.4s" cx="-1" cy="395" r="1.8" fill="#93c5fd"/>

        <circle class="dust-r" style="animation-delay:0.25s" cx="242" cy="242" r="2" fill="#93c5fd"/>
        <circle class="dust-r" style="animation-delay:0.7s" cx="245" cy="295" r="2.2" fill="#60a5fa"/>
        <circle class="dust-r" style="animation-delay:1.15s" cx="243" cy="350" r="1.9" fill="#bae6fd"/>
        <circle class="dust-r" style="animation-delay:1.6s" cx="241" cy="402" r="1.8" fill="#93c5fd"/>

        <path class="air-out" style="animation-delay:0.0s" d="M 44 18 Q 38 7 44 -4" fill="none" stroke="#10b981" stroke-width="1.9" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:0.2s" d="M 69 18 Q 75 7 69 -4" fill="none" stroke="#34d399" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:0.4s" d="M 94 18 Q 88 7 94 -4" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:0.6s" d="M 120 18 Q 114 6 120 -6" fill="none" stroke="#34d399" stroke-width="2.4" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:0.8s" d="M 146 18 Q 152 7 146 -4" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:1.0s" d="M 171 18 Q 165 7 171 -4" fill="none" stroke="#34d399" stroke-width="2.1" stroke-linecap="round"/>
        <path class="air-out" style="animation-delay:1.2s" d="M 196 18 Q 202 7 196 -4" fill="none" stroke="#10b981" stroke-width="1.9" stroke-linecap="round"/>
      </g>`;

    const purifierEl = this.shadowRoot.getElementById("purifier");
    if (purifierEl) {
      purifierEl.innerHTML = `<svg viewBox="-16 -28 272 512" style="width:100%;height:auto;display:block;overflow:visible"><defs><linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f2f3f5"/><stop offset="50%" stop-color="#fff"/><stop offset="100%" stop-color="#e5e7eb"/></linearGradient><linearGradient id="topGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#d1d5db"/><stop offset="100%" stop-color="#f3f4f6"/></linearGradient><pattern id="perf" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#9ca3af" opacity="0.65"/><circle cx="8" cy="8" r="1.4" fill="#9ca3af" opacity="0.65"/></pattern><filter id="ringBloom" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="3.2" result="blur1"/><feGaussianBlur stdDeviation="7" result="blur2"/><feMerge><feMergeNode in="blur2"/><feMergeNode in="blur1"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="34" y="458" width="24" height="10" rx="4" fill="#4b5563"/><rect x="182" y="458" width="24" height="10" rx="4" fill="#4b5563"/><rect x="20" y="20" width="200" height="440" rx="22" fill="url(#bodyGrad)" stroke="#d1d5db" stroke-width="2"/><path d="M 38 20 L 202 20 C 212 20 218 25 218 32 L 22 32 C 22 25 28 20 38 20 Z" fill="url(#topGrad)"/><line x1="45" y1="25" x2="195" y2="25" stroke="#9ca3af" stroke-width="2" stroke-linecap="round"/><g id="oled-dial"><circle cx="120" cy="115" r="50" fill="none" stroke="${barColor}" stroke-width="3.6" filter="${isOn && !lightOff ? "url(#ringBloom)" : "none"}" style="opacity:${ringOp};filter:${ringGlow};transition:stroke .35s, opacity .3s, filter .35s"/><circle cx="120" cy="115" r="46" fill="#1f2428" stroke="#e5e7eb" stroke-width="3"/><g style="opacity:${scrOp};transition:opacity .3s"><text x="120" y="115" font-family="sans-serif" font-size="22" font-weight="300" fill="#fff" text-anchor="middle" letter-spacing="1">${pmText}</text><g font-family="sans-serif" font-size="7.5" fill="#d1d5db"><text x="113" y="135" text-anchor="end">${tempText}</text><text x="130" y="135" text-anchor="end">${humText}</text><g transform="translate(132,129)" stroke="#d1d5db" stroke-width="0.9" fill="none" stroke-linecap="round"><path d="M 0 2 Q 3.5 -1 7 2"/><path d="M 1.5 3.8 Q 3.5 2 5.5 3.8"/><circle cx="3.5" cy="5.5" r="0.6" fill="#d1d5db" stroke="none"/></g><g transform="translate(142,128.5)">${modeIcon}</g></g></g><g style="opacity:${btnOp};transition:opacity .3s"><circle cx="88" cy="118" r="8" fill="none" stroke="#9ca3af" stroke-width="0.8"/><circle cx="88" cy="118" r="3" fill="none" stroke="#d1d5db" stroke-width="1"/><line x1="88" y1="112" x2="88" y2="113.5" stroke="#d1d5db" stroke-width="0.9"/><line x1="88" y1="122.5" x2="88" y2="124" stroke="#d1d5db" stroke-width="0.9"/><line x1="82" y1="118" x2="83.5" y2="118" stroke="#d1d5db" stroke-width="0.9"/><line x1="92.5" y1="118" x2="94" y2="118" stroke="#d1d5db" stroke-width="0.9"/><circle cx="152" cy="118" r="8" fill="none" stroke="#9ca3af" stroke-width="0.8"/><circle cx="152" cy="118" r="4.5" fill="none" stroke="#d1d5db" stroke-width="0.9"/></g></g><g transform="translate(113,172)" fill="#9ca3af"><path d="M 0 0 H 8 V 7 H 6 V 2 H 4.5 V 7 H 2.5 V 2 H 2 V 7 H 0 Z"/><rect x="10" y="0" width="2" height="7"/></g><rect x="34" y="215" width="172" height="220" rx="8" fill="url(#perf)"/>${airflowSvg}</svg>`;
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
