from __future__ import annotations

import importlib.util
import io
import math
from collections import deque
from dataclasses import dataclass

from PIL import Image, ImageEnhance, ImageOps, UnidentifiedImageError

CHARSET_PRESETS: dict[str, str] = {
    "classic": "@%#*+=-:. ",
    "dense": "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
    "blocks": "█▓▒░ ",
    "simple": "@#%*+=-. ",
    "minimal": "@#+:. ",
}

MAX_IMAGE_BYTES = 10 * 1024 * 1024
_SMART_BG_MAX_SIDE = 512


def _clamp_int(value: int, low: int, high: int) -> int:
    return max(low, min(high, int(value)))


def _clamp_float(value: float, low: float, high: float) -> float:
    return max(low, min(high, float(value)))


@dataclass
class AsciiOptions:
    """Configuration options for converting an image into ASCII art."""

    width: int = 48
    aspect_ratio: float = 0.48
    charset: str = CHARSET_PRESETS["classic"]
    brightness: float = 1.0
    contrast: float = 1.0
    invert: bool = False
    remove_bg: bool = False
    bg_method: str = "auto"
    bg_tolerance: int = 38
    bg_threshold: int = 0
    bg_cutoff_mode: str = "dark"
    trim_empty: bool = True

    def __post_init__(self) -> None:
        self.width = _clamp_int(self.width, 16, 120)
        self.aspect_ratio = _clamp_float(self.aspect_ratio, 0.3, 1.0)
        if not self.charset or len(self.charset) < 2:
            self.charset = CHARSET_PRESETS["classic"]
        self.brightness = _clamp_float(self.brightness, 0.2, 2.5)
        self.contrast = _clamp_float(self.contrast, 0.2, 3.0)
        self.invert = bool(self.invert)
        self.remove_bg = bool(self.remove_bg)
        if self.bg_method not in ("auto", "ai", "smart"):
            self.bg_method = "auto"
        self.bg_tolerance = _clamp_int(self.bg_tolerance, 5, 120)
        self.bg_threshold = _clamp_int(self.bg_threshold, 0, 255)
        if self.bg_cutoff_mode not in ("dark", "light"):
            self.bg_cutoff_mode = "dark"
        self.trim_empty = bool(self.trim_empty)


def is_ai_bg_removal_available() -> bool:
    """Return True if the optional rembg package is installed."""
    return importlib.util.find_spec("rembg") is not None


def _color_distance(c1: tuple[int, int, int], c2: tuple[int, int, int]) -> float:
    dr = c1[0] - c2[0]
    dg = c1[1] - c2[1]
    db = c1[2] - c2[2]
    return math.sqrt(dr * dr + dg * dg + db * db)


def remove_background_smart(image: Image.Image, tolerance: int = 38) -> Image.Image:
    """Remove flat or softly graded edge-connected backgrounds using border BFS."""
    rgba = image.convert("RGBA")
    if max(rgba.size) > _SMART_BG_MAX_SIDE:
        scale = _SMART_BG_MAX_SIDE / max(rgba.size)
        new_size = (
            max(1, round(rgba.width * scale)),
            max(1, round(rgba.height * scale)),
        )
        rgba = rgba.resize(new_size, Image.Resampling.LANCZOS)

    w, h = rgba.size
    if w == 0 or h == 0:
        return rgba

    tol = float(_clamp_int(tolerance, 5, 120))
    neighbor_tol = max(12.0, tol * 0.65)
    raw = bytearray(rgba.tobytes())

    def get_rgb(idx: int) -> tuple[int, int, int]:
        base = idx * 4
        return raw[base], raw[base + 1], raw[base + 2]

    visited = bytearray(w * h)
    queue: deque[tuple[int, tuple[int, int, int]]] = deque()

    def seed_border(x: int, y: int) -> None:
        idx = y * w + x
        if visited[idx]:
            return
        visited[idx] = 1
        queue.append((idx, get_rgb(idx)))

    for x in range(w):
        seed_border(x, 0)
        if h > 1:
            seed_border(x, h - 1)
    for y in range(1, h - 1):
        seed_border(0, y)
        if w > 1:
            seed_border(w - 1, y)

    while queue:
        idx, seed_rgb = queue.popleft()
        raw[idx * 4 + 3] = 0
        curr_rgb = get_rgb(idx)
        x = idx % w
        y = idx // w

        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                n_idx = ny * w + nx
                if not visited[n_idx]:
                    n_rgb = get_rgb(n_idx)
                    if (
                        _color_distance(n_rgb, seed_rgb) <= tol
                        and _color_distance(n_rgb, curr_rgb) <= neighbor_tol
                    ):
                        visited[n_idx] = 1
                        queue.append((n_idx, seed_rgb))

    return Image.frombytes("RGBA", (w, h), bytes(raw))


def remove_background(
    image: Image.Image, method: str = "auto", tolerance: int = 38
) -> tuple[Image.Image, str]:
    """Remove image background in memory using AI (rembg) or smart border flood-fill."""
    if method in ("auto", "ai") and is_ai_bg_removal_available():
        import rembg  # type: ignore[import-not-found]

        result = rembg.remove(image)
        if not isinstance(result, Image.Image):
            result = Image.open(io.BytesIO(result))
        return result.convert("RGBA"), "ai"

    return remove_background_smart(image, tolerance=tolerance), "smart"


def _trim_ascii_lines(lines: list[str]) -> list[str]:
    """Strip blank top/bottom rows and common left indentation."""
    start = 0
    while start < len(lines) and not lines[start].strip():
        start += 1
    end = len(lines)
    while end > start and not lines[end - 1].strip():
        end -= 1

    trimmed = lines[start:end]
    if not trimmed:
        return []

    non_empty = [line for line in trimmed if line.strip()]
    min_leading = min(len(line) - len(line.lstrip(" ")) for line in non_empty)
    return [line[min_leading:].rstrip() for line in trimmed]


def image_bytes_to_ascii(
    raw_bytes: bytes, options: AsciiOptions | None = None
) -> dict[str, object]:
    """Convert raw image bytes to ASCII art strictly in memory."""
    if not raw_bytes:
        raise ValueError("Empty image file.")
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image file is too large (max 10 MB).")

    opts = options or AsciiOptions()

    try:
        with Image.open(io.BytesIO(raw_bytes)) as opened:
            img = ImageOps.exif_transpose(opened).convert("RGBA")
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Invalid or unsupported image file.") from exc

    source_w, source_h = img.size
    bg_removal_used = "none"
    if opts.remove_bg:
        img, bg_removal_used = remove_background(
            img, method=opts.bg_method, tolerance=opts.bg_tolerance
        )

    target_w = opts.width
    target_h = max(1, round((img.height / img.width) * target_w * opts.aspect_ratio))
    resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)

    r, g, b, alpha_band = resized.split()
    rgb = Image.merge("RGB", (r, g, b))
    if opts.brightness != 1.0:
        rgb = ImageEnhance.Brightness(rgb).enhance(opts.brightness)
    if opts.contrast != 1.0:
        rgb = ImageEnhance.Contrast(rgb).enhance(opts.contrast)

    gray_bytes = rgb.convert("L").tobytes()
    alpha_bytes = alpha_band.tobytes()

    charset = opts.charset
    max_idx = len(charset) - 1
    lines: list[str] = []

    for row in range(target_h):
        row_chars: list[str] = []
        offset = row * target_w
        for col in range(target_w):
            pos = offset + col
            if alpha_bytes[pos] < 128:
                row_chars.append(" ")
                continue

            lum = gray_bytes[pos]
            if opts.bg_threshold > 0:
                if opts.bg_cutoff_mode == "dark" and lum < opts.bg_threshold:
                    row_chars.append(" ")
                    continue
                if opts.bg_cutoff_mode == "light" and lum > (255 - opts.bg_threshold):
                    row_chars.append(" ")
                    continue

            norm = lum / 255.0 if opts.invert else (255 - lum) / 255.0
            char_idx = round(norm * max_idx)
            row_chars.append(charset[char_idx])
        lines.append("".join(row_chars))

    if opts.trim_empty:
        lines = _trim_ascii_lines(lines)

    max_width = max((len(line) for line in lines), default=0)
    return {
        "ascii": "\n".join(lines),
        "lines": lines,
        "width": max_width,
        "height": len(lines),
        "source_width": source_w,
        "source_height": source_h,
        "bg_removal_used": bg_removal_used,
        "ai_bg_available": is_ai_bg_removal_available(),
    }
