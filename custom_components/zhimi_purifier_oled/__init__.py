"""The Zhimi Purifier OLED Ring integration."""
from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, FRONTEND_SCRIPT_URL

PLATFORMS: list[Platform] = [Platform.SENSOR]


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Register static path and Lovelace JS card once."""
    if hass.data.get(f"{DOMAIN}_frontend_registered"):
        return

    card_path = Path(__file__).parent / "frontend" / "zhimi-purifier-oled-card.js"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(FRONTEND_SCRIPT_URL, str(card_path), cache_headers=False)]
    )
    add_extra_js_url(hass, FRONTEND_SCRIPT_URL)
    hass.data[f"{DOMAIN}_frontend_registered"] = True


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up Zhimi Purifier OLED Ring from YAML or frontend."""
    await _async_register_frontend(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Zhimi Purifier OLED Ring from a config entry."""
    await _async_register_frontend(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload config entry when options change."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
