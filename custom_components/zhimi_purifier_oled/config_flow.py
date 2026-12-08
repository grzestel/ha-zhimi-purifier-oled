"""Config flow for Zhimi Purifier OLED Ring."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.helpers import selector

from .const import (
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
    DOMAIN,
)

OPTIONAL_ENTITY_KEYS = (
    CONF_TEMP_ENTITY,
    CONF_HUM_ENTITY,
    CONF_LIGHT_ENTITY,
    CONF_LOCK_ENTITY,
    CONF_SOUND_ENTITY,
)


def _optional_entity_field(
    key: str, domain: str, defaults: dict[str, Any]
) -> tuple[vol.Optional, selector.EntitySelector]:
    """Build an optional entity field without default='' so clearing/leaving empty passes validation."""
    suggested = defaults.get(key)
    opt = (
        vol.Optional(key, description={"suggested_value": suggested})
        if suggested
        else vol.Optional(key)
    )
    return opt, selector.EntitySelector(selector.EntitySelectorConfig(domain=domain))


def _build_schema(defaults: dict[str, Any]) -> vol.Schema:
    fields: dict[Any, Any] = {}

    fan_default = defaults.get(CONF_FAN_ENTITY)
    fields[
        vol.Required(
            CONF_FAN_ENTITY,
            **({"default": fan_default} if fan_default else {}),
        )
    ] = selector.EntitySelector(selector.EntitySelectorConfig(domain="fan"))

    pm25_default = defaults.get(CONF_PM25_ENTITY)
    fields[
        vol.Required(
            CONF_PM25_ENTITY,
            **({"default": pm25_default} if pm25_default else {}),
        )
    ] = selector.EntitySelector(selector.EntitySelectorConfig(domain="sensor"))

    for key, domain in (
        (CONF_TEMP_ENTITY, "sensor"),
        (CONF_HUM_ENTITY, "sensor"),
        (CONF_LIGHT_ENTITY, "light"),
        (CONF_LOCK_ENTITY, "switch"),
        (CONF_SOUND_ENTITY, "switch"),
    ):
        opt, sel = _optional_entity_field(key, domain, defaults)
        fields[opt] = sel

    fields[
        vol.Required(
            CONF_PM25_WARN,
            default=defaults.get(CONF_PM25_WARN, DEFAULT_PM25_WARN),
        )
    ] = selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=1, max=999, step=1, mode=selector.NumberSelectorMode.BOX
        )
    )

    fields[
        vol.Required(
            CONF_PM25_DANGER,
            default=defaults.get(CONF_PM25_DANGER, DEFAULT_PM25_DANGER),
        )
    ] = selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=2, max=1500, step=1, mode=selector.NumberSelectorMode.BOX
        )
    )

    return vol.Schema(fields)


def _normalize_input(user_input: dict[str, Any]) -> dict[str, Any]:
    """Ensure cleared optional entities are saved as None so options flow doesn't retain stale values."""
    cleaned = dict(user_input)
    for key in OPTIONAL_ENTITY_KEYS:
        if not cleaned.get(key):
            cleaned[key] = None
    return cleaned


class ZhimiPurifierOledConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Zhimi Purifier OLED Ring."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        errors: dict[str, str] = {}
        defaults: dict[str, Any] = {}

        if user_input is not None:
            cleaned = _normalize_input(user_input)
            warn = int(cleaned[CONF_PM25_WARN])
            danger = int(cleaned[CONF_PM25_DANGER])
            if warn >= danger:
                errors["base"] = "invalid_thresholds"
                defaults = cleaned
            else:
                return self.async_create_entry(
                    title="Purifier OLED Ring",
                    data=cleaned,
                )

        return self.async_show_form(
            step_id="user",
            data_schema=_build_schema(defaults),
            errors=errors,
        )

    @staticmethod
    @config_entries.callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> ZhimiPurifierOledOptionsFlow:
        return ZhimiPurifierOledOptionsFlow(config_entry)


class ZhimiPurifierOledOptionsFlow(config_entries.OptionsFlow):
    """Allow changing PM2.5 thresholds and entities later."""

    def __init__(self, config_entry: config_entries.ConfigEntry) -> None:
        self._entry = config_entry

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        errors: dict[str, str] = {}
        current = {**self._entry.data, **self._entry.options}

        if user_input is not None:
            cleaned = _normalize_input(user_input)
            warn = int(cleaned[CONF_PM25_WARN])
            danger = int(cleaned[CONF_PM25_DANGER])
            if warn >= danger:
                errors["base"] = "invalid_thresholds"
                current = {**current, **cleaned}
            else:
                return self.async_create_entry(title="", data=cleaned)

        return self.async_show_form(
            step_id="init",
            data_schema=_build_schema(current),
            errors=errors,
        )
