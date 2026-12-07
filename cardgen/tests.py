from __future__ import annotations

import io

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from django.urls import reverse
from PIL import Image, ImageDraw

from .services import CHARSET_PRESETS, AsciiOptions, image_bytes_to_ascii


def _make_png_bytes(
    size: tuple[int, int] = (80, 80),
    bg: tuple[int, int, int, int] = (0, 0, 0, 255),
    circle_color: tuple[int, int, int, int] | None = (255, 255, 255, 255),
) -> bytes:
    img = Image.new("RGBA", size, bg)
    if circle_color is not None:
        draw = ImageDraw.Draw(img)
        margin_x = size[0] // 4
        margin_y = size[1] // 4
        draw.ellipse(
            [margin_x, margin_y, size[0] - margin_x, size[1] - margin_y],
            fill=circle_color,
        )
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class IndexViewTests(SimpleTestCase):
    def test_index_returns_ok_and_title(self) -> None:
        response = self.client.get(reverse("cardgen:index"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Profile Card Generator")


class AsciiConverterTests(SimpleTestCase):
    def test_converts_bright_circle_on_dark_background(self) -> None:
        png = _make_png_bytes(
            size=(100, 100),
            bg=(0, 0, 0, 255),
            circle_color=(255, 255, 255, 255),
        )
        result = image_bytes_to_ascii(
            png, AsciiOptions(width=32, trim_empty=False)
        )
        self.assertEqual(result["width"], 32)
        self.assertGreater(result["height"], 0)
        self.assertIn("@", result["ascii"])
        self.assertEqual(result["bg_removal_used"], "none")

    def test_transparent_pixels_become_spaces_regardless_of_invert(self) -> None:
        png = _make_png_bytes(
            size=(60, 60),
            bg=(0, 0, 0, 0),
            circle_color=None,
        )
        for invert in (False, True):
            result = image_bytes_to_ascii(
                png, AsciiOptions(width=20, invert=invert, trim_empty=False)
            )
            self.assertEqual(result["ascii"].strip(), "")

    def test_smart_bg_removal_clears_solid_white_border_keeping_subject(self) -> None:
        png = _make_png_bytes(
            size=(100, 100),
            bg=(255, 255, 255, 255),
            circle_color=(30, 30, 30, 255),
        )
        result = image_bytes_to_ascii(
            png,
            AsciiOptions(
                width=30,
                remove_bg=True,
                bg_method="smart",
                bg_tolerance=30,
                invert=True,
                trim_empty=False,
            ),
        )
        self.assertEqual(result["bg_removal_used"], "smart")
        lines = result["lines"]
        # Top-left corner was white background and should be transparent -> space
        self.assertEqual(lines[0][0], " ")
        # Center was dark circle and with invert=True should render densely
        mid_row = lines[len(lines) // 2]
        self.assertTrue(any(ch != " " for ch in mid_row))

    def test_bg_threshold_dark_and_light_modes(self) -> None:
        dark_bg = _make_png_bytes(
            size=(80, 80), bg=(20, 20, 20, 255), circle_color=(240, 240, 240, 255)
        )
        res_dark = image_bytes_to_ascii(
            dark_bg,
            AsciiOptions(
                width=24,
                bg_threshold=40,
                bg_cutoff_mode="dark",
                invert=True,
                trim_empty=False,
            ),
        )
        self.assertEqual(res_dark["lines"][0][0], " ")
        self.assertTrue(any(ch != " " for ch in res_dark["ascii"]))

        light_bg = _make_png_bytes(
            size=(80, 80), bg=(240, 240, 240, 255), circle_color=(20, 20, 20, 255)
        )
        res_light = image_bytes_to_ascii(
            light_bg,
            AsciiOptions(
                width=24,
                bg_threshold=40,
                bg_cutoff_mode="light",
                invert=False,
                trim_empty=False,
            ),
        )
        self.assertEqual(res_light["lines"][0][0], " ")
        self.assertTrue(any(ch != " " for ch in res_light["ascii"]))

    def test_invert_flips_character_density(self) -> None:
        solid_bright = _make_png_bytes(
            size=(40, 40), bg=(255, 255, 255, 255), circle_color=None
        )
        normal = image_bytes_to_ascii(
            solid_bright, AsciiOptions(width=16, invert=False, trim_empty=False)
        )
        inverted = image_bytes_to_ascii(
            solid_bright, AsciiOptions(width=16, invert=True, trim_empty=False)
        )
        self.assertIn("@", normal["ascii"])
        self.assertEqual(inverted["ascii"].strip(), "")

    def test_invalid_bytes_raise_value_error(self) -> None:
        with self.assertRaises(ValueError):
            image_bytes_to_ascii(b"not-an-image")


class AsciiApiTests(SimpleTestCase):
    def test_presets_endpoint(self) -> None:
        response = self.client.get(reverse("cardgen:api_ascii_presets"))
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["presets"], CHARSET_PRESETS)
        self.assertIsInstance(payload["ai_bg_available"], bool)

    def test_ascii_endpoint_valid_upload(self) -> None:
        png = _make_png_bytes()
        upload = SimpleUploadedFile("avatar.png", png, content_type="image/png")
        response = self.client.post(
            reverse("cardgen:api_ascii"),
            {"image": upload, "width": "30", "remove_bg": "true"},
        )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        for key in ("ascii", "lines", "width", "height", "bg_removal_used", "ai_bg_available"):
            self.assertIn(key, payload)
        self.assertGreater(payload["height"], 0)

    def test_ascii_endpoint_missing_image(self) -> None:
        response = self.client.post(reverse("cardgen:api_ascii"), {})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())

    def test_ascii_endpoint_corrupt_image(self) -> None:
        upload = SimpleUploadedFile("bad.png", b"corrupt-data", content_type="image/png")
        response = self.client.post(
            reverse("cardgen:api_ascii"), {"image": upload}
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())
