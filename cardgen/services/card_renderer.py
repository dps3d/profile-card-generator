from __future__ import annotations

import io
import math
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from PIL import Image, ImageColor, ImageDraw, ImageFont

HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?$")

THEMES: dict[str, dict[str, str]] = {
    "github_dark": {
        "bg": "#0d1117",
        "border": "#30363d",
        "ascii": "#c9d1d9",
        "divider": "#484f58",
        "header_user": "#e6edf3",
        "header_at": "#8b949e",
        "header_host": "#e6edf3",
        "header_rule": "#484f58",
        "key": "#f0883e",
        "colon": "#c9d1d9",
        "dots": "#484f58",
        "value": "#79c0ff",
        "text": "#c9d1d9",
    },
    "dracula": {
        "bg": "#282a36",
        "border": "#44475a",
        "ascii": "#f8f8f2",
        "divider": "#6272a4",
        "header_user": "#ff79c6",
        "header_at": "#6272a4",
        "header_host": "#bd93f9",
        "header_rule": "#44475a",
        "key": "#50fa7b",
        "colon": "#f8f8f2",
        "dots": "#6272a4",
        "value": "#8be9fd",
        "text": "#f8f8f2",
    },
    "catppuccin_mocha": {
        "bg": "#1e1e2e",
        "border": "#45475a",
        "ascii": "#cdd6f4",
        "divider": "#585b70",
        "header_user": "#cba6f7",
        "header_at": "#9399b2",
        "header_host": "#89b4fa",
        "header_rule": "#45475a",
        "key": "#fab387",
        "colon": "#cdd6f4",
        "dots": "#585b70",
        "value": "#89dceb",
        "text": "#cdd6f4",
    },
    "nord": {
        "bg": "#2e3440",
        "border": "#4c566a",
        "ascii": "#eceff4",
        "divider": "#4c566a",
        "header_user": "#88c0d0",
        "header_at": "#81a1c1",
        "header_host": "#eceff4",
        "header_rule": "#4c566a",
        "key": "#ebcb8b",
        "colon": "#d8dee9",
        "dots": "#4c566a",
        "value": "#88c0d0",
        "text": "#d8dee9",
    },
    "gruvbox_dark": {
        "bg": "#1d2021",
        "border": "#504945",
        "ascii": "#ebdbb2",
        "divider": "#665c54",
        "header_user": "#fabd2f",
        "header_at": "#a89984",
        "header_host": "#b8bb26",
        "header_rule": "#504945",
        "key": "#fe8019",
        "colon": "#ebdbb2",
        "dots": "#665c54",
        "value": "#83a598",
        "text": "#ebdbb2",
    },
    "tokyo_night": {
        "bg": "#1a1b26",
        "border": "#292e42",
        "ascii": "#c0caf5",
        "divider": "#414868",
        "header_user": "#7aa2f7",
        "header_at": "#565f89",
        "header_host": "#bb9af7",
        "header_rule": "#292e42",
        "key": "#ff9e64",
        "colon": "#c0caf5",
        "dots": "#414868",
        "value": "#7dcfff",
        "text": "#c0caf5",
    },
    "github_light": {
        "bg": "#ffffff",
        "border": "#d0d7de",
        "ascii": "#24292f",
        "divider": "#8c959f",
        "header_user": "#0969da",
        "header_at": "#57606a",
        "header_host": "#24292f",
        "header_rule": "#d0d7de",
        "key": "#cf222e",
        "colon": "#24292f",
        "dots": "#afb8c1",
        "value": "#0550ae",
        "text": "#24292f",
    },
}

FONT_FAMILIES: dict[str, str] = {
    "system": "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
    "jetbrains": "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "fira": "'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "dejavu": "'DejaVu Sans Mono', 'Liberation Mono', ui-monospace, monospace",
    "consolas": "Consolas, 'Liberation Mono', Menlo, monospace",
}

_FONT_CANDIDATES: dict[str, list[str]] = {
    "system": [
        "/usr/share/fonts/TTF/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/liberation/LiberationMono-Regular.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "C:/Windows/Fonts/consola.ttf",
    ],
    "jetbrains": [
        "/usr/share/fonts/TTF/JetBrainsMono-Regular.ttf",
        "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
        "/usr/share/fonts/TTF/DejaVuSansMono.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "C:/Windows/Fonts/consola.ttf",
    ],
    "fira": [
        "/usr/share/fonts/TTF/FiraCode-Regular.ttf",
        "/usr/share/fonts/truetype/fira-code/FiraCode-Regular.ttf",
        "/usr/share/fonts/TTF/DejaVuSansMono.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "C:/Windows/Fonts/consola.ttf",
    ],
    "dejavu": [
        "/usr/share/fonts/TTF/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/liberation/LiberationMono-Regular.ttf",
        "C:/Windows/Fonts/consola.ttf",
    ],
    "consolas": [
        "C:/Windows/Fonts/consola.ttf",
        "/usr/share/fonts/liberation/LiberationMono-Regular.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        "/usr/share/fonts/TTF/DejaVuSansMono.ttf",
    ],
}

SAMPLE_ASCII_ART = "\n".join(
    [
        "            @@@@@@",
        "         @@@@@@%#%@@@@@@",
        "       %%%%%%%#==+#%@@@@@@@",
        "      @%%####%#*+++++++*%@@",
        "     #%%#%#%%@@%**++=:::+@@@",
        "    %#*#####%#%##+*###**###%@@",
        "    #***#+=*#*++=*++++=-=+%%%%",
        "    %#*****#+====+==:.+==-=:#%@@",
        "    #+**#%@@@@@%*+-..:....-*%@",
        "    %*+=+ %###%#%#####==:.....-=*#%%",
        "    %%***#    ##****++=+=*=-:.=****##%",
        "      +****#*++=***+%       %##*=-=****+***#",
        "  ++*%#%%**++=-=- - - - *=#+-+%%      @@@@%**++*",
        " *++*==++**--:::::.::--##=*+#        @",
        "   %%%-*#-:.-.::=%@@@@@%+=+#     @@",
        "    @%%@%@%=.+@@@@@@@@@@@#+% @@++=",
        "    @@@@@@@@+*@@@@@@@@@@@@@%%@@%",
        "    @@@@@@@@@-=%%%%%%#%%@@#",
        "    @@@@@@@@@+..:-%@@@%%%#-+%",
        "    @@@@@@@@@-....-*@@@@@*..-",
        "    @@@%@@@@++....:=:%*%@@=:.:+",
        "    @#**++++#+---==*=: +@*-..:+",
        "    @*---==--+--=*+:.-+*@@#--::=",
        "    #+=----++*#*+**+##*%*%=:.-",
        "     ++++=+*%%%%%%@%*=*+==-::",
        "      ++++%@@@@@@@@@+:-==-: -",
        "       =-=*@@@@@@@@@@%+-==:",
        "        =#@@@@@@@@@@@@@#=-",
        "         +*%@@@@@@@@@@#***+",
    ]
)

DEFAULT_CARD_CONFIG: dict[str, Any] = {
    "ascii_art": SAMPLE_ASCII_ART,
    "show_ascii": True,
    "show_divider": True,
    "divider_char": ".",
    "show_header": True,
    "header_user": "qwekva",
    "header_at": "@",
    "header_host": "dps3d",
    "header_rule_char": "-",
    "header_spacer": True,
    "rows": [
        {"type": "item", "key": "OS", "value": "Linux / Windows"},
        {"type": "item", "key": "Role", "value": "Full-Stack · Embedded · QA"},
        {"type": "item", "key": "IDE", "value": "VS Code · Arduino IDE"},
        {"type": "spacer"},
        {"type": "item", "key": "Languages.Programming", "value": "Python, TypeScript, JS, C++"},
        {"type": "item", "key": "Languages.Markup", "value": "HTML, CSS, SQL, Markdown"},
        {"type": "spacer"},
        {"type": "item", "key": "Stack.Backend", "value": "Django, Node.js, Payload CMS"},
        {"type": "item", "key": "Stack.Database", "value": "PostgreSQL (Neon), MariaDB, MySQL"},
        {"type": "item", "key": "Stack.Embedded", "value": "ESP32, RaspberryPi, SPI/UART/I2C"},
        {"type": "item", "key": "Stack.Testing", "value": "Selenium, Pytest, Django TestCase"},
    ],
    "right_width": 48,
    "min_dots": 2,
    "dot_char": ".",
    "key_suffix": ":",
    "column_gap": 3,
    "font_family": "system",
    "font_size": 14,
    "line_height": 1.25,
    "padding_x": 28,
    "padding_y": 24,
    "border_radius": 16,
    "border_width": 0,
    "vertical_align": "center",
    "theme": "github_dark",
    "colors": dict(THEMES["github_dark"]),
}


def _clamp_int(value: Any, default: int, low: int, high: int) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, parsed))


def _clamp_float(value: Any, default: float, low: float, high: float) -> float:
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return default
    if math.isnan(parsed) or math.isinf(parsed):
        return default
    return max(low, min(high, parsed))


def _sanitize_color(value: Any, fallback: str) -> str:
    if isinstance(value, str):
        candidate = value.strip()
        if HEX_COLOR_RE.match(candidate):
            return candidate
    return fallback


def _sanitize_single_char(value: Any, fallback: str, allow_empty: bool = False) -> str:
    if not isinstance(value, str):
        return fallback
    if allow_empty and value == "":
        return ""
    if not value:
        return fallback
    return value[0]


def _sanitize_str(value: Any, default: str, max_len: int = 200) -> str:
    if not isinstance(value, str):
        return default
    return value[:max_len]


def _sanitize_rows(raw_rows: Any) -> list[dict[str, str]]:
    if not isinstance(raw_rows, list):
        return [dict(r) for r in DEFAULT_CARD_CONFIG["rows"]]

    sanitized: list[dict[str, str]] = []
    for entry in raw_rows[:60]:
        if not isinstance(entry, dict):
            continue
        row_type = entry.get("type", "item")
        if row_type == "spacer":
            sanitized.append({"type": "spacer"})
        elif row_type == "text":
            row: dict[str, str] = {
                "type": "text",
                "text": _sanitize_str(entry.get("text"), "", max_len=160),
            }
            if "color" in entry and isinstance(entry.get("color"), str):
                if HEX_COLOR_RE.match(entry["color"].strip()):
                    row["color"] = entry["color"].strip()
            sanitized.append(row)
        else:
            row = {
                "type": "item",
                "key": _sanitize_str(entry.get("key"), "", max_len=80),
                "value": _sanitize_str(entry.get("value"), "", max_len=160),
            }
            for color_field in ("key_color", "value_color"):
                val = entry.get(color_field)
                if isinstance(val, str) and HEX_COLOR_RE.match(val.strip()):
                    row[color_field] = val.strip()
            sanitized.append(row)
    return sanitized


@dataclass
class CardConfig:
    """Sanitized configuration for rendering a profile card."""

    ascii_art: str = SAMPLE_ASCII_ART
    show_ascii: bool = True
    show_divider: bool = True
    divider_char: str = "."
    show_header: bool = True
    header_user: str = "qwekva"
    header_at: str = "@"
    header_host: str = "dps3d"
    header_rule_char: str = "-"
    header_spacer: bool = True
    rows: list[dict[str, str]] = field(
        default_factory=lambda: [dict(r) for r in DEFAULT_CARD_CONFIG["rows"]]
    )
    right_width: int = 48
    min_dots: int = 2
    dot_char: str = "."
    key_suffix: str = ":"
    column_gap: int = 3
    font_family: str = "system"
    font_size: int = 14
    line_height: float = 1.25
    padding_x: int = 28
    padding_y: int = 24
    border_radius: int = 16
    border_width: int = 0
    vertical_align: str = "center"
    theme: str = "github_dark"
    colors: dict[str, str] = field(
        default_factory=lambda: dict(THEMES["github_dark"])
    )

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> "CardConfig":
        if not isinstance(data, dict):
            return cls()

        theme_name = data.get("theme", "github_dark")
        if theme_name not in THEMES:
            theme_name = "github_dark"
        base_colors = THEMES[theme_name]

        raw_colors = data.get("colors")
        colors: dict[str, str] = {}
        for key, fallback in base_colors.items():
            raw_val = raw_colors.get(key) if isinstance(raw_colors, dict) else None
            colors[key] = _sanitize_color(raw_val, fallback)

        font_family = data.get("font_family", "system")
        if font_family not in FONT_FAMILIES:
            font_family = "system"

        vertical_align = data.get("vertical_align", "center")
        if vertical_align not in ("center", "top"):
            vertical_align = "center"

        ascii_raw = data.get("ascii_art", SAMPLE_ASCII_ART)
        ascii_art = (
            ascii_raw[:25000] if isinstance(ascii_raw, str) else SAMPLE_ASCII_ART
        )

        return cls(
            ascii_art=ascii_art,
            show_ascii=bool(data.get("show_ascii", True)),
            show_divider=bool(data.get("show_divider", True)),
            divider_char=_sanitize_single_char(
                data.get("divider_char"), ".", allow_empty=True
            ),
            show_header=bool(data.get("show_header", True)),
            header_user=_sanitize_str(data.get("header_user"), "qwekva", max_len=60),
            header_at=_sanitize_str(data.get("header_at"), "@", max_len=8),
            header_host=_sanitize_str(data.get("header_host"), "dps3d", max_len=60),
            header_rule_char=_sanitize_single_char(
                data.get("header_rule_char"), "-", allow_empty=True
            ),
            header_spacer=bool(data.get("header_spacer", True)),
            rows=_sanitize_rows(data.get("rows"))
            if "rows" in data
            else [dict(r) for r in DEFAULT_CARD_CONFIG["rows"]],
            right_width=_clamp_int(data.get("right_width"), 48, 24, 96),
            min_dots=_clamp_int(data.get("min_dots"), 2, 1, 16),
            dot_char=_sanitize_single_char(data.get("dot_char"), ".", allow_empty=False),
            key_suffix=_sanitize_str(data.get("key_suffix"), ":", max_len=4),
            column_gap=_clamp_int(data.get("column_gap"), 3, 1, 10),
            font_family=font_family,
            font_size=_clamp_int(data.get("font_size"), 14, 10, 24),
            line_height=_clamp_float(data.get("line_height"), 1.25, 1.1, 2.2),
            padding_x=_clamp_int(data.get("padding_x"), 28, 8, 80),
            padding_y=_clamp_int(data.get("padding_y"), 24, 8, 80),
            border_radius=_clamp_int(data.get("border_radius"), 16, 0, 40),
            border_width=_clamp_int(data.get("border_width"), 0, 0, 6),
            vertical_align=vertical_align,
            theme=theme_name,
            colors=colors,
        )


@dataclass(frozen=True)
class TextSpan:
    """A colored segment of monospace text on a single row."""

    text: str
    color: str
    role: str = ""


@dataclass(frozen=True)
class CardLayout:
    """Computed character-grid layout for both columns and divider."""

    ascii_lines: list[str]
    right_rows: list[list[TextSpan]]
    total_rows: int
    left_offset: int
    right_offset: int
    ascii_cols: int
    right_cols: int
    show_divider: bool
    divider_col: int | None
    right_col: int
    total_cols: int


def compute_layout(config: CardConfig) -> CardLayout:
    """Compute aligned left/right character-grid rows and column coordinates."""
    colors = config.colors
    ascii_lines: list[str] = []
    if config.show_ascii and config.ascii_art:
        ascii_lines = [line.rstrip() for line in config.ascii_art.splitlines()]
        while ascii_lines and not ascii_lines[0]:
            ascii_lines.pop(0)
        while ascii_lines and not ascii_lines[-1]:
            ascii_lines.pop()

    ascii_cols = max((len(line) for line in ascii_lines), default=0)

    min_needed = 1
    if config.show_header:
        header_len = (
            len(config.header_user) + len(config.header_at) + len(config.header_host)
        )
        if config.header_rule_char:
            header_len += 2
        min_needed = max(min_needed, header_len)

    for row in config.rows:
        row_type = row.get("type", "item")
        if row_type == "text":
            min_needed = max(min_needed, len(row.get("text", "")))
        elif row_type == "item":
            key_len = len(row.get("key", "")) + len(config.key_suffix)
            val_len = len(row.get("value", ""))
            min_needed = max(min_needed, key_len + 2 + config.min_dots + val_len)

    effective_right_cols = max(config.right_width, min_needed)

    right_rows: list[list[TextSpan]] = []
    if config.show_header:
        header_spans: list[TextSpan] = []
        if config.header_user:
            header_spans.append(
                TextSpan(config.header_user, colors["header_user"], "header_user")
            )
        if config.header_at:
            header_spans.append(
                TextSpan(config.header_at, colors["header_at"], "header_at")
            )
        if config.header_host:
            header_spans.append(
                TextSpan(config.header_host, colors["header_host"], "header_host")
            )

        prefix_len = (
            len(config.header_user) + len(config.header_at) + len(config.header_host)
        )
        if config.header_rule_char and effective_right_cols - prefix_len >= 2:
            rule_len = effective_right_cols - prefix_len - 1
            header_spans.append(
                TextSpan(
                    f" {config.header_rule_char * rule_len}",
                    colors["header_rule"],
                    "header_rule",
                )
            )
        right_rows.append(header_spans)
        if config.header_spacer:
            right_rows.append([])

    for row in config.rows:
        row_type = row.get("type", "item")
        if row_type == "spacer":
            right_rows.append([])
        elif row_type == "text":
            text_val = row.get("text", "")
            text_color = row.get("color", colors["text"])
            right_rows.append(
                [TextSpan(text_val, text_color, "text")] if text_val else []
            )
        else:
            key = row.get("key", "")
            value = row.get("value", "")
            key_color = row.get("key_color", colors["key"])
            value_color = row.get("value_color", colors["value"])

            key_len = len(key) + len(config.key_suffix)
            dots_count = max(
                config.min_dots,
                effective_right_cols - key_len - len(value) - 2,
            )
            spans: list[TextSpan] = []
            if key:
                spans.append(TextSpan(key, key_color, "key"))
            if config.key_suffix:
                spans.append(TextSpan(config.key_suffix, colors["colon"], "colon"))
            spans.append(
                TextSpan(f" {config.dot_char * dots_count} ", colors["dots"], "dots")
            )
            if value:
                spans.append(TextSpan(value, value_color, "value"))
            right_rows.append(spans)

    has_ascii = len(ascii_lines) > 0
    has_right = len(right_rows) > 0
    total_rows = max(len(ascii_lines), len(right_rows), 1)

    if config.vertical_align == "center":
        left_offset = (total_rows - len(ascii_lines)) // 2
        right_offset = (total_rows - len(right_rows)) // 2
    else:
        left_offset = 0
        right_offset = 0

    show_divider = (
        config.show_divider
        and bool(config.divider_char)
        and has_ascii
        and has_right
    )

    if has_ascii:
        if show_divider:
            divider_col: int | None = ascii_cols + config.column_gap
            right_col = divider_col + 1 + config.column_gap
        else:
            divider_col = None
            right_col = ascii_cols + config.column_gap
    else:
        divider_col = None
        right_col = 0

    if has_right:
        total_cols = right_col + effective_right_cols
    else:
        total_cols = max(ascii_cols, 1)

    return CardLayout(
        ascii_lines=ascii_lines,
        right_rows=right_rows,
        total_rows=total_rows,
        left_offset=left_offset,
        right_offset=right_offset,
        ascii_cols=ascii_cols,
        right_cols=effective_right_cols if has_right else 0,
        show_divider=show_divider,
        divider_col=divider_col,
        right_col=right_col,
        total_cols=max(total_cols, 1),
    )


def render_svg(config: CardConfig) -> str:
    """Render the profile card as a standalone crisp SVG document."""
    layout = compute_layout(config)
    colors = config.colors

    char_w = config.font_size * 0.602
    line_h = config.font_size * config.line_height
    width = round(config.padding_x * 2 + layout.total_cols * char_w, 2)
    height = round(config.padding_y * 2 + layout.total_rows * line_h, 2)
    font_stack = FONT_FAMILIES[config.font_family]

    parts: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" role="img" aria-label="Profile Card">',
        "<style>",
        (
            f".mono {{ font-family: {font_stack}; font-size: {config.font_size}px; "
            "white-space: pre; }"
        ),
        "</style>",
    ]

    if config.border_width > 0:
        half = config.border_width / 2
        rect_w = max(1.0, width - config.border_width)
        rect_h = max(1.0, height - config.border_width)
        radius = max(0.0, config.border_radius - half)
        parts.append(
            f'<rect data-role="bg" x="{half}" y="{half}" width="{rect_w:.2f}" height="{rect_h:.2f}" '
            f'rx="{radius:.2f}" ry="{radius:.2f}" fill="{colors["bg"]}" '
            f'stroke="{colors["border"]}" stroke-width="{config.border_width}"/>'
        )
    else:
        parts.append(
            f'<rect data-role="bg" x="0" y="0" width="{width}" height="{height}" '
            f'rx="{config.border_radius}" ry="{config.border_radius}" fill="{colors["bg"]}"/>'
        )

    baseline_adjust = config.font_size * 0.85 + (line_h - config.font_size) / 2
    left_x = config.padding_x
    divider_x = (
        round(config.padding_x + layout.divider_col * char_w, 2)
        if layout.divider_col is not None
        else 0.0
    )
    right_x = round(config.padding_x + layout.right_col * char_w, 2)

    for row_idx in range(layout.total_rows):
        y = round(config.padding_y + row_idx * line_h + baseline_adjust, 2)

        ascii_idx = row_idx - layout.left_offset
        if 0 <= ascii_idx < len(layout.ascii_lines):
            ascii_line = layout.ascii_lines[ascii_idx]
            if ascii_line:
                parts.append(
                    f'<text data-role="ascii" x="{left_x}" y="{y}" class="mono" xml:space="preserve" '
                    f'fill="{colors["ascii"]}">{xml_escape(ascii_line)}</text>'
                )

        if layout.show_divider:
            parts.append(
                f'<text data-role="divider" x="{divider_x}" y="{y}" class="mono" xml:space="preserve" '
                f'fill="{colors["divider"]}">{xml_escape(config.divider_char)}</text>'
            )

        right_idx = row_idx - layout.right_offset
        if 0 <= right_idx < len(layout.right_rows):
            spans = layout.right_rows[right_idx]
            if spans:
                tspan_str = "".join(
                    (
                        f'<tspan data-role="{span.role}" fill="{span.color}">{xml_escape(span.text)}</tspan>'
                        if span.role
                        else f'<tspan fill="{span.color}">{xml_escape(span.text)}</tspan>'
                    )
                    for span in spans
                )
                parts.append(
                    f'<text x="{right_x}" y="{y}" class="mono" xml:space="preserve">'
                    f"{tspan_str}</text>"
                )

    parts.append("</svg>")
    return "\n".join(parts)


def _load_monospace_font(
    font_family: str, size: int
) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = _FONT_CANDIDATES.get(font_family, _FONT_CANDIDATES["system"])
    for path_str in candidates:
        if Path(path_str).exists():
            try:
                return ImageFont.truetype(path_str, size=size)
            except OSError:
                continue
    return ImageFont.load_default(size=size)


def _to_rgba(hex_color: str) -> tuple[int, int, int, int]:
    rgba = ImageColor.getcolor(hex_color, "RGBA")
    if len(rgba) == 3:
        return rgba[0], rgba[1], rgba[2], 255
    return rgba  # type: ignore[return-value]


def render_png(config: CardConfig, scale: int = 2) -> bytes:
    """Render the profile card as PNG bytes at the requested scale factor."""
    clamped_scale = _clamp_int(scale, 2, 1, 4)
    layout = compute_layout(config)
    colors = config.colors

    scaled_font_size = config.font_size * clamped_scale
    font = _load_monospace_font(config.font_family, scaled_font_size)
    char_w = max(float(font.getlength("M")), scaled_font_size * 0.5)
    line_h = scaled_font_size * config.line_height

    pad_x = config.padding_x * clamped_scale
    pad_y = config.padding_y * clamped_scale
    img_w = max(1, math.ceil(pad_x * 2 + layout.total_cols * char_w))
    img_h = max(1, math.ceil(pad_y * 2 + layout.total_rows * line_h))

    image = Image.new("RGBA", (img_w, img_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    radius = config.border_radius * clamped_scale
    border_w = config.border_width * clamped_scale
    bg_rgba = _to_rgba(colors["bg"])
    border_rgba = _to_rgba(colors["border"]) if border_w > 0 else None

    draw.rounded_rectangle(
        [0, 0, img_w - 1, img_h - 1],
        radius=radius,
        fill=bg_rgba,
        outline=border_rgba,
        width=border_w,
    )

    y_inner_offset = (line_h - scaled_font_size) / 2
    left_x = float(pad_x)
    divider_x = (
        pad_x + layout.divider_col * char_w if layout.divider_col is not None else 0.0
    )
    right_x = pad_x + layout.right_col * char_w

    ascii_rgba = _to_rgba(colors["ascii"])
    divider_rgba = _to_rgba(colors["divider"])

    for row_idx in range(layout.total_rows):
        y = pad_y + row_idx * line_h + y_inner_offset

        ascii_idx = row_idx - layout.left_offset
        if 0 <= ascii_idx < len(layout.ascii_lines):
            ascii_line = layout.ascii_lines[ascii_idx]
            if ascii_line:
                draw.text((left_x, y), ascii_line, font=font, fill=ascii_rgba)

        if layout.show_divider:
            draw.text(
                (divider_x, y),
                config.divider_char,
                font=font,
                fill=divider_rgba,
            )

        right_idx = row_idx - layout.right_offset
        if 0 <= right_idx < len(layout.right_rows):
            cursor_x = right_x
            for span in layout.right_rows[right_idx]:
                draw.text(
                    (cursor_x, y),
                    span.text,
                    font=font,
                    fill=_to_rgba(span.color),
                )
                cursor_x += font.getlength(span.text)

    out = io.BytesIO()
    image.save(out, format="PNG")
    return out.getvalue()
