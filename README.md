# Zhimi Purifier OLED Ring

Integracja oraz gotowa karta Lovelace (`custom:zhimi-purifier-oled-card`) dla Home Assistant (Marketplace / HACS).

## Funkcje
- **Gotowa karta Lovelace (`Zhimi Purifier OLED Card`)** widoczna od razu na liście kart przy dodawaniu na pulpit (bez potrzeby instalowania `button-card` ani wklejania YAML-a).
- **Skalowanie karty (`card_scale`)** — suwak w edytorze karty (`0.4` – `1.6`), proporcjonalnie skalujący oczyszczacz, przyciski oraz powiększenie po kliknięciu.
- **Pierścień jakości powietrza (PM2.5)** wokół tarczy OLED z efektem poświaty (`glow`) i konfigurowalnymi progami (`pm25_warn`, `pm25_danger`).
- **Powiększenie po kliknięciu** z aktywnymi przyciskami jasności, trybu/biegu, blokady rodzicielskiej, dźwięku i zasilania.
- **Animacja przepływu powietrza** zależna od trybu i prędkości wentylatora.

## Instalacja (Marketplace / HACS)
1. Dodaj repozytorium `https://github.com/grzestel/ha-zhimi-purifier-oled` w **Ustawienia → Marketplace** (lub HACS) jako **Integration**.
2. Pobierz **Zhimi Purifier OLED Ring** i uruchom ponownie Home Assistant.
3. Dodaj integrację w **Ustawienia → Urządzenia oraz usługi → Dodaj integrację** → **Zhimi Purifier OLED Ring** (tam ustawisz encje oraz progi PM2.5).
4. Na pulpicie kliknij **Dodaj kartę** i wybierz **Niestandardowe: Zhimi Purifier OLED Card** z listy kart.
