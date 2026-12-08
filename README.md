# Zhimi Purifier OLED Ring

Universal integration and ready-to-use Lovelace card (`custom:zhimi-purifier-oled-card`) for Xiaomi / Zhimi air purifiers in Home Assistant (Marketplace / HACS) — **no custom scripts or helpers required**.

![Animated preview of Zhimi Purifier OLED Card](https://raw.githubusercontent.com/grzestel/ha-zhimi-purifier-oled/main/assets/animated-card.gif)

![Configuration and preview of Zhimi Purifier OLED Card](https://raw.githubusercontent.com/grzestel/ha-zhimi-purifier-oled/main/assets/preview.png)

## Features
- **100% Plug & Play (zero custom scripts):** all controls on the zoomed-in OLED dial (power, display brightness, mode & speed levels 1–3, child lock, buzzer sound) work directly with standard purifier entities (`fan`, `light`, `switch`).
- **Ready-to-use Lovelace Card (`Zhimi Purifier OLED Card`)** available directly in the Home Assistant card picker with automatic entity detection.
- **Visual UI Editor** with entity selectors, PM2.5 thresholds (`pm25_warn`, `pm25_danger`), **Card scale** slider (`0.4` – `1.6`), airflow density slider (`0` – `3`), and airflow style selector.
- **Air Quality Ring (PM2.5)** around the OLED display with bloom/glow effect and configurable thresholds.
- **Bilingual UI (PL / EN):** automatically adapts editor labels, dropdown options, tooltips, and speed indicator to the active Home Assistant language.

## Installation (Marketplace / HACS)
1. Add repository `https://github.com/grzestel/ha-zhimi-purifier-oled` in **Settings → Marketplace** (or HACS) as an **Integration**.
2. Download **Zhimi Purifier OLED Ring** and restart Home Assistant.
3. Add the integration in **Settings → Devices & Services → Add Integration** → **Zhimi Purifier OLED Ring**.
4. Open your dashboard, click **Add Card**, and select **Custom: Zhimi Purifier OLED Card**.

## Release Notes (v1.4.7)

### English
- **Three selectable airflow animation styles (`airflow_style`):**
  1. **Bubbles (`bubbles`):** animated air bubbles across all trajectories (side intake arcs, lower grille upward flow, top exhaust).
  2. **Dots (`dots`):** classic animated airflow particles across all trajectories.
  3. **Ribbons (`ribbons`):** flowing wavy ribbons covering side intake arcs, vertical streams inside the perforated grille, and the top exhaust fan.
- **Airflow density slider (`airflow_density`):** adjustable animation intensity from `0` (off) to `3` (high).
- **Automatic Polish / English localization:** all editor labels, dropdown options (`1. Bubbles` / `1. Bąbelki`, `2. Dots` / `2. Kropki`, `3. Ribbons` / `3. Wstążki`), button tooltips, and speed badge (`Speed 1–3` / `Bieg 1–3`) follow the Home Assistant interface language.

### Polski
- **Trzy style animacji przepływu powietrza (`airflow_style`):**
  1. **Bąbelki (`bubbles`):** bąbelki na wszystkich trajektoriach (boczne zasysanie, dolna kratka, górny wylot).
  2. **Kropki (`dots`):** animowane punkty przepływu powietrza na wszystkich trajektoriach.
  3. **Wstążki (`ribbons`):** falujące wstążki obejmujące boczne łuki zasysania, pionowe smugi w dolnej kratce oraz wachlarz nad górnym wylotem.
- **Suwak gęstości (`airflow_density`):** regulacja intensywności animacji w zakresie `0`–`3`.
- **Automatyczne tłumaczenie PL / EN:** etykiety edytora, opcje listy (`1. Bąbelki`, `2. Kropki`, `3. Wstążki`), podpowiedzi przycisków oraz wskaźnik biegu (`Bieg 1–3` / `Speed 1–3`) dopasowują się automatycznie do języka Home Assistant.
