# Zhimi Purifier OLED Ring

Uniwersalna integracja oraz gotowa karta Lovelace (`custom:zhimi-purifier-oled-card`) dla oczyszczaczy powietrza Xiaomi / Zhimi w Home Assistant (Marketplace / HACS) — **bez konieczności tworzenia własnych skryptów ani pomocników**.

![Animowany podgląd karty Zhimi Purifier OLED](https://raw.githubusercontent.com/grzestel/ha-zhimi-purifier-oled/main/assets/animated-card.gif)

## Funkcje
- **100% Plug & Play (zero własnych skryptów):** wszystkie przyciski na powiększonej tarczy (zasilanie, jasność ekranu, tryb i biegi 1–3, blokada rodzicielska, dźwięk) działają bezpośrednio na standardowych encjach oczyszczacza (`fan`, `light`, `switch`).
- **Gotowa karta Lovelace (`Zhimi Purifier OLED Card`)** widoczna od razu na liście kart przy dodawaniu na pulpit, z automatycznym wykrywaniem encji oczyszczacza.
- **Wygodny edytor wizualny (UI)** z wyborem encji, progów PM2.5 (`pm25_warn`, `pm25_danger`) oraz płynnym suwakiem **Card scale** (`0.4` – `1.6`).
- **Pierścień jakości powietrza (PM2.5)** wokół tarczy OLED z efektem poświaty (`glow`) i konfigurowalnymi progami.
- **Animacja przepływu powietrza (kropki)** zależna od aktywnego trybu i biegu wentylatora.

## Instalacja (Marketplace / HACS)
1. Dodaj repozytorium `https://github.com/grzestel/ha-zhimi-purifier-oled` w **Ustawienia → Marketplace** (lub HACS) jako **Integration**.
2. Pobierz **Zhimi Purifier OLED Ring** i uruchom ponownie Home Assistant.
3. Dodaj integrację w **Ustawienia → Urządzenia oraz usługi → Dodaj integrację** → **Zhimi Purifier OLED Ring** (tam ustawisz encje oraz progi PM2.5).
4. Na pulpicie kliknij **Dodaj kartę** i wybierz **Niestandardowe: Zhimi Purifier OLED Card** z listy kart.
