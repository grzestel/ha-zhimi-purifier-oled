# Zhimi Purifier OLED Ring

Integracja pomocnicza dla Home Assistant (Marketplace / HACS) obliczająca kolor oraz stan pierścienia jakości powietrza dla karty OLED oczyszczacza Zhimi / Xiaomi wraz z konfigurowalnymi progami PM2.5.

## Funkcje
- Wybór encji oczyszczacza (`fan`), czujnika PM2.5 oraz opcjonalnych encji temperatury, wilgotności, podświetlenia, blokady i dźwięku.
- Konfigurowalne progi ostrzegawcze i alarmowe PM2.5 (`pm25_warn`, `pm25_danger`) w kreatorze oraz opcjach integracji.
- Encja `sensor` udostępniająca kolor pierścienia (`ring_color`), wartość PM2.5 oraz skonfigurowane progi.

## Instalacja (Marketplace / HACS)
1. Dodaj repozytorium `https://github.com/grzestel/ha-zhimi-purifier-oled` jako własne repozytorium w **Ustawienia → Marketplace** (lub HACS) z kategorią **Integration**.
2. Zainstaluj **Zhimi Purifier OLED Ring** i uruchom ponownie Home Assistant.
3. Przejdź do **Ustawienia → Urządzenia oraz usługi → Dodaj integrację** i wyszukaj **Zhimi Purifier OLED Ring**.
