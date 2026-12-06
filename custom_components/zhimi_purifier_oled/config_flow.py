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


def _build_schema(defaults: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(
                CONF_FAN_ENTITY, default=defaults.get(CONF_FAN_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="fan")
            ),
            vol.Required(
                CONF_PM25_ENTITY, default=defaults.get(CONF_PM25_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="sensor")
            ),
            vol.Optional(
                CONF_TEMP_ENTITY, default=defaults.get(CONF_TEMP_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="sensor")
            ),
            vol.Optional(
                CONF_HUM_ENTITY, default=defaults.get(CONF_HUM_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="sensor")
            ),
            vol.Optional(
                CONF_LIGHT_ENTITY, default=defaults.get(CONF_LIGHT_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="light")
            ),
            vol.Optional(
                CONF_LOCK_ENTITY, default=defaults.get(CONF_LOCK_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="switch")
            ),
            vol.Optional(
                CONF_SOUND_ENTITY, default=defaults.get(CONF_SOUND_ENTITY, "")
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="switch")
            ),
            vol.Required(
                CONF_PM25_WARN,
                default=defaults.get(CONF_PM25_WARN, DEFAULT_PM25_WARN),
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=1, max=999, step=1, mode=selector.NumberSelectorMode.BOX
                )
            ),
            vol.Required(
                CONF_PM25_DANGER,
                default=defaults.get(CONF_PM25_DANGER, DEFAULT_PM25_DANGER),
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=2, max=1500, step=1, mode=selector.NumberSelectorMode.BOX
                )
            ),
        }
    )


class ZhimiPurifierOledConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Zhimi Purifier OLED Ring."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        errors: dict[str, str] = {}
        defaults: dict[str, Any] = {}

        if user_input is not None:
            warn = int(user_input[CONF_PM25_WARN])
            danger = int(user_input[CONF_PM25_DANGER])
            if warn >= danger:
                errors["base"] = "invalid_thresholds"
                defaults = user_input
            else:
                return self.async_create_entry(
                    title="Purifier OLED Ring",
                    data=user_input,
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
            warn = int(user_input[CONF_PM25_WARN])
            danger = int(user_input[CONF_PM25_DANGER])
            if warn >= danger:
                errors["base"] = "invalid_thresholds"
                current = {**current, **user_input}
            else:
                return self.async_create_entry(title="", data=user_input)

        return self.async_show_form(
            step_id="init",
            data_schema=_build_schema(current),
            errors=errors,
        )
