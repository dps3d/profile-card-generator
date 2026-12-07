from __future__ import annotations

import json

from django.http import HttpRequest, HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .services import (
    CHARSET_PRESETS,
    DEFAULT_CARD_CONFIG,
    FONT_FAMILIES,
    THEMES,
    AsciiOptions,
    CardConfig,
    image_bytes_to_ascii,
    is_ai_bg_removal_available,
    render_png,
    render_svg,
)


def _parse_bool(raw: str | None, default: bool) -> bool:
    if raw is None or raw == "":
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _parse_int(raw: str | None, default: int, field: str) -> int:
    if raw is None or raw == "":
        return default
    try:
        return int(raw)
    except ValueError as exc:
        raise ValueError(f"Invalid integer for '{field}'.") from exc


def _parse_float(raw: str | None, default: float, field: str) -> float:
    if raw is None or raw == "":
        return default
    try:
        return float(raw)
    except ValueError as exc:
        raise ValueError(f"Invalid number for '{field}'.") from exc


def _parse_json_dict(request: HttpRequest) -> dict[str, object]:
    if not request.body:
        return {}
    try:
        payload = json.loads(request.body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError("Invalid JSON payload.") from exc
    if not isinstance(payload, dict):
        raise ValueError("JSON payload must be an object.")
    return payload


@ensure_csrf_cookie
def index(request: HttpRequest) -> HttpResponse:
    """Render the main Profile Card Generator page."""
    return render(request, "cardgen/index.html")


@require_GET
def api_ascii_presets(request: HttpRequest) -> JsonResponse:
    """Return available ASCII charset presets and AI background removal availability."""
    return JsonResponse(
        {
            "presets": CHARSET_PRESETS,
            "ai_bg_available": is_ai_bg_removal_available(),
        }
    )


@require_POST
def api_ascii(request: HttpRequest) -> JsonResponse:
    """Convert an uploaded image to ASCII art entirely in memory."""
    uploaded = request.FILES.get("image")
    if uploaded is None:
        return JsonResponse({"error": "No image file provided."}, status=400)

    data = request.POST
    try:
        custom_charset = data.get("charset", "")
        preset_key = data.get("charset_preset", "classic")
        charset = (
            custom_charset
            if len(custom_charset) >= 2
            else CHARSET_PRESETS.get(preset_key, CHARSET_PRESETS["classic"])
        )

        options = AsciiOptions(
            width=_parse_int(data.get("width"), 48, "width"),
            aspect_ratio=_parse_float(data.get("aspect_ratio"), 0.48, "aspect_ratio"),
            charset=charset,
            brightness=_parse_float(data.get("brightness"), 1.0, "brightness"),
            contrast=_parse_float(data.get("contrast"), 1.0, "contrast"),
            invert=_parse_bool(data.get("invert"), False),
            remove_bg=_parse_bool(data.get("remove_bg"), False),
            bg_method=data.get("bg_method") or "auto",
            bg_tolerance=_parse_int(data.get("bg_tolerance"), 38, "bg_tolerance"),
            bg_threshold=_parse_int(data.get("bg_threshold"), 0, "bg_threshold"),
            bg_cutoff_mode=data.get("bg_cutoff_mode") or "dark",
            trim_empty=_parse_bool(data.get("trim_empty"), True),
        )
        result = image_bytes_to_ascii(uploaded.read(), options)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=400)

    return JsonResponse(result, status=200)


@require_GET
def api_card_defaults(request: HttpRequest) -> JsonResponse:
    """Return default card configuration, built-in themes, and allowed font stacks."""
    return JsonResponse(
        {
            "config": DEFAULT_CARD_CONFIG,
            "themes": THEMES,
            "font_families": FONT_FAMILIES,
        }
    )


@require_POST
def api_render_svg(request: HttpRequest) -> HttpResponse:
    """Render a profile card configuration into an SVG response."""
    try:
        payload = _parse_json_dict(request)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=400)

    config = CardConfig.from_dict(payload)
    svg = render_svg(config)
    response = HttpResponse(svg, content_type="image/svg+xml; charset=utf-8")
    if request.GET.get("download") == "1":
        response["Content-Disposition"] = 'attachment; filename="profile-card.svg"'
    return response


@require_POST
def api_render_png(request: HttpRequest) -> HttpResponse:
    """Render a profile card configuration into a PNG response."""
    try:
        payload = _parse_json_dict(request)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=400)

    config = CardConfig.from_dict(payload)
    raw_scale = request.GET.get("scale", payload.get("scale", 2))
    try:
        scale = int(raw_scale)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        scale = 2

    png_bytes = render_png(config, scale=scale)
    response = HttpResponse(png_bytes, content_type="image/png")
    if request.GET.get("download") == "1":
        response["Content-Disposition"] = 'attachment; filename="profile-card.png"'
    return response
