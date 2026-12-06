"""Sensor platform exposing ring color, thresholds, and resolved entities."""
from __future__ import annotations

from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_state_change_event

from .const import (
    COLOR_DANGER,
    COLOR_GOOD,
    COLOR_OFF,
    COLOR_WARN,
    CONF_FAN_ENTITY,
    CONF_HUM_ENTITY,
    CONF_LIGHT_ENTITY,
    CONF_LOCK_ENTITY,
    CONF_PM25_DANGER,
    CONF_PM25_ENTITY,
    CONF_PM25_WARN,
    CONF_SOUND_ENTITY,
    CONF_TEMP_ENTITY,
    DEFAULT_PM25_DANGER,
    DEFAULT_PM25_WARN,
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up OLED ring state sensor."""
    async_add_entities([PurifierOledRingSensor(hass, entry)], True)


class PurifierOledRingSensor(SensorEntity):
    """Sensor representing active ring color and configured thresholds."""

    _attr_has_entity_name = True
    _attr_name = "OLED Ring Status"
    _attr_icon = "mdi:circle-slice-8"

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self._entry = entry
        self._attr_unique_id = f"{entry.entry_id}_oled_ring_status"
        self._ring_color = COLOR_OFF
        self._pm25_value: int | None = None

    def _cfg(self) -> dict:
        return {**self._entry.data, **self._entry.options}

    def _watched_entities(self) -> list[str]:
        cfg = self._cfg()
        return [
            ent
            for ent in [
                cfg.get(CONF_FAN_ENTITY),
                cfg.get(CONF_PM25_ENTITY),
            ]
            if ent
        ]

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self._recompute()

        @callback
        def _handle_change(_event) -> None:
            self._recompute()
            self.async_write_ha_state()

        watched = self._watched_entities()
        if watched:
            self.async_on_unload(
                async_track_state_change_event(self.hass, watched, _handle_change)
            )

    @callback
    def _recompute(self) -> None:
        cfg = self._cfg()
        fan_id = cfg.get(CONF_FAN_ENTITY)
        pm_id = cfg.get(CONF_PM25_ENTITY)
        warn = int(cfg.get(CONF_PM25_WARN, DEFAULT_PM25_WARN))
        danger = int(cfg.get(CONF_PM25_DANGER, DEFAULT_PM25_DANGER))

        fan_state = self.hass.states.get(fan_id) if fan_id else None
        is_on = fan_state is not None and fan_state.state == "on"

        pm_state = self.hass.states.get(pm_id) if pm_id else None
        pm_val: int | None = None
        if pm_state and pm_state.state not in ("unknown", "unavailable", "none", ""):
            try:
                pm_val = round(float(pm_state.state))
            except ValueError:
                pm_val = None

        self._pm25_value = pm_val

        if not is_on:
            self._ring_color = COLOR_OFF
            self._attr_native_value = "off"
        elif pm_val is None:
            self._ring_color = COLOR_OFF
            self._attr_native_value = "unknown"
        elif pm_val > danger:
            self._ring_color = COLOR_DANGER
            self._attr_native_value = "danger"
        elif pm_val > warn:
            self._ring_color = COLOR_WARN
            self._attr_native_value = "warning"
        else:
            self._ring_color = COLOR_GOOD
            self._attr_native_value = "good"

    @property
    def extra_state_attributes(self) -> dict:
        cfg = self._cfg()
        return {
            "ring_color": self._ring_color,
            "pm25_value": self._pm25_value,
            "pm25_warn": int(cfg.get(CONF_PM25_WARN, DEFAULT_PM25_WARN)),
            "pm25_danger": int(cfg.get(CONF_PM25_DANGER, DEFAULT_PM25_DANGER)),
            "fan_entity": cfg.get(CONF_FAN_ENTITY),
            "pm25_entity": cfg.get(CONF_PM25_ENTITY),
            "temp_entity": cfg.get(CONF_TEMP_ENTITY),
            "hum_entity": cfg.get(CONF_HUM_ENTITY),
            "light_entity": cfg.get(CONF_LIGHT_ENTITY),
            "lock_entity": cfg.get(CONF_LOCK_ENTITY),
            "sound_entity": cfg.get(CONF_SOUND_ENTITY),
        }
