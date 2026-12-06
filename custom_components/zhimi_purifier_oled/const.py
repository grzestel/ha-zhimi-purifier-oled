"""Constants for Zhimi Purifier OLED Ring."""

DOMAIN = "zhimi_purifier_oled"
FRONTEND_SCRIPT_URL = "/zhimi_purifier_oled/zhimi-purifier-oled-card.js"

CONF_FAN_ENTITY = "fan_entity"
CONF_PM25_ENTITY = "pm25_entity"
CONF_TEMP_ENTITY = "temp_entity"
CONF_HUM_ENTITY = "hum_entity"
CONF_LIGHT_ENTITY = "light_entity"
CONF_LOCK_ENTITY = "lock_entity"
CONF_SOUND_ENTITY = "sound_entity"

CONF_PM25_WARN = "pm25_warn"
CONF_PM25_DANGER = "pm25_danger"

DEFAULT_PM25_WARN = 75
DEFAULT_PM25_DANGER = 150

COLOR_OFF = "#6b7280"
COLOR_GOOD = "#22c55e"
COLOR_WARN = "#f59e0b"
COLOR_DANGER = "#ef4444"
