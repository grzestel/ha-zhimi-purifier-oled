# Zhimi Purifier OLED Ring

Integracja oraz gotowa karta Lovelace (`custom:zhimi-purifier-oled-card`) dla Home Assistant (Marketplace / HACS).

![Animowany podgląd karty Zhimi Purifier OLED](https://raw.githubusercontent.com/grzestel/ha-zhimi-purifier-oled/main/assets/animated-card.gif)

## Funkcje
- **Gotowa karta Lovelace (`Zhimi Purifier OLED Card`)** widoczna od razu na liście kart przy dodawaniu na pulpit (bez potrzeby instalowania `button-card` ani wklejania YAML-a).
- **Wygodny edytor wizualny (UI)** z wyborem encji oczyszczacza, blokady przycisków (`lock_entity`), dźwięku (`sound_entity`), skryptów jasności i trybu (`brightness_script`, `mode_script`), progów PM2.5 (`pm25_warn`, `pm25_danger`) oraz płynnym suwakiem **Card scale** (`0.4` – `1.6`).
- **Pierścień jakości powietrza (PM2.5)** wokół tarczy OLED z efektem poświaty (`glow`) i konfigurowalnymi progami (`pm25_warn`, `pm25_danger`).
- **Powiększenie po kliknięciu (`zoom`)** z aktywnymi przyciskami jasności, trybu/biegu, blokady rodzicielskiej, dźwięku i zasilania.
- **Animacja przepływu powietrza** zależna od trybu i prędkości wentylatora.

## Instalacja (Marketplace / HACS)
1. Dodaj repozytorium `https://github.com/grzestel/ha-zhimi-purifier-oled` w **Ustawienia → Marketplace** (lub HACS) jako **Integration**.
2. Pobierz **Zhimi Purifier OLED Ring** i uruchom ponownie Home Assistant.
3. Dodaj integrację w **Ustawienia → Urządzenia oraz usługi → Dodaj integrację** → **Zhimi Purifier OLED Ring** (tam ustawisz encje oraz progi PM2.5).
4. Na pulpicie kliknij **Dodaj kartę** i wybierz **Niestandardowe: Zhimi Purifier OLED Card** z listy kart.
