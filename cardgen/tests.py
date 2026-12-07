from __future__ import annotations

import io
import json
import xml.etree.ElementTree as ET

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from django.urls import reverse
from PIL import Image, ImageDraw

from .services import (
    CHARSET_PRESETS,
    DEFAULT_CARD_CONFIG,
    FONT_FAMILIES,
    THEMES,
    AsciiOptions,
    CardConfig,
    compute_layout,
    image_bytes_to_ascii,
    render_png,
    render_svg,
)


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
        self.assertContains(response, "cardgen/css/styles.css")
        self.assertContains(response, "cardgen/js/editor.js")
        self.assertContains(response, "csrf-token")
        self.assertIn("csrftoken", response.cookies)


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
        for key in (
            "ascii",
            "lines",
            "width",
            "height",
            "source_width",
            "source_height",
            "bg_removal_used",
            "ai_bg_available",
        ):
            self.assertIn(key, payload)
        self.assertGreater(payload["height"], 0)
        self.assertEqual(payload["source_width"], 80)
        self.assertEqual(payload["source_height"], 80)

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


class CardRendererTests(SimpleTestCase):
    def test_compute_layout_aligns_dots_and_centers_vertically(self) -> None:
        cfg = CardConfig.from_dict(
            {
                "ascii_art": "\n".join(["@@@", "@@@", "@@@", "@@@", "@@@", "@@@", "@@@", "@@@"]),
                "show_header": False,
                "right_width": 30,
                "vertical_align": "center",
                "rows": [
                    {"type": "item", "key": "OS", "value": "Linux"},
                    {"type": "item", "key": "Stack.Backend", "value": "Django"},
                ],
            }
        )
        layout = compute_layout(cfg)
        self.assertEqual(layout.total_rows, 8)
        self.assertEqual(layout.left_offset, 0)
        self.assertEqual(layout.right_offset, 3)
        self.assertTrue(layout.show_divider)

        row_lengths = [sum(len(span.text) for span in row) for row in layout.right_rows]
        self.assertEqual(row_lengths[0], 30)
        self.assertEqual(row_lengths[1], 30)

    def test_compute_layout_omits_ascii_and_divider_when_disabled(self) -> None:
        cfg = CardConfig.from_dict({"show_ascii": False, "show_divider": False})
        layout = compute_layout(cfg)
        self.assertEqual(layout.ascii_lines, [])
        self.assertFalse(layout.show_divider)
        self.assertIsNone(layout.divider_col)
        self.assertEqual(layout.right_col, 0)

    def test_render_svg_valid_xml_escaping_and_color_fallback(self) -> None:
        cfg = CardConfig.from_dict(
            {
                "header_user": "dev<user>&\"",
                "border_radius": 20,
                "border_width": 2,
                "colors": {
                    "bg": "#112233",
                    "border": "javascript:alert(1)",
                },
                "rows": [
                    {"type": "item", "key": "A&B", "value": "<tag>"},
                ],
            }
        )
        self.assertEqual(cfg.colors["bg"], "#112233")
        self.assertEqual(cfg.colors["border"], THEMES["github_dark"]["border"])

        svg = render_svg(cfg)
        root = ET.fromstring(svg)
        self.assertTrue(root.tag.endswith("svg"))
        self.assertIn("#112233", svg)
        self.assertIn("&lt;tag&gt;", svg)
        self.assertNotIn("javascript:alert(1)", svg)
        for role in (
            "bg",
            "ascii",
            "divider",
            "header_user",
            "key",
            "colon",
            "dots",
            "value",
        ):
            self.assertIn(f'data-role="{role}"', svg)

    def test_render_png_valid_image_and_scale(self) -> None:
        cfg = CardConfig.from_dict(DEFAULT_CARD_CONFIG)
        png_1x = render_png(cfg, scale=1)
        png_2x = render_png(cfg, scale=2)

        with Image.open(io.BytesIO(png_1x)) as im1:
            self.assertEqual(im1.format, "PNG")
            w1, h1 = im1.size

        with Image.open(io.BytesIO(png_2x)) as im2:
            self.assertEqual(im2.format, "PNG")
            w2, h2 = im2.size

        self.assertGreater(w2, w1)
        self.assertGreater(h2, h1)


class CardApiTests(SimpleTestCase):
    def test_defaults_endpoint(self) -> None:
        response = self.client.get(reverse("cardgen:api_card_defaults"))
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["themes"], THEMES)
        self.assertEqual(payload["font_families"], FONT_FAMILIES)
        self.assertIn("rows", payload["config"])

    def test_render_svg_endpoint_and_download_header(self) -> None:
        url = reverse("cardgen:api_render_svg")
        resp = self.client.post(
            url,
            data=json.dumps({"header_user": "tester"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp["Content-Type"].startswith("image/svg+xml"))
        self.assertNotIn("Content-Disposition", resp)
        ET.fromstring(resp.content.decode("utf-8"))

        resp_dl = self.client.post(
            f"{url}?download=1",
            data=json.dumps({"header_user": "tester"}),
            content_type="application/json",
        )
        self.assertEqual(resp_dl.status_code, 200)
        self.assertEqual(
            resp_dl["Content-Disposition"],
            'attachment; filename="profile-card.svg"',
        )

    def test_render_png_endpoint_and_download_header(self) -> None:
        url = reverse("cardgen:api_render_png")
        resp = self.client.post(
            url,
            data=json.dumps({"header_user": "tester"}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp["Content-Type"], "image/png")
        self.assertTrue(resp.content.startswith(b"\x89PNG\r\n\x1a\n"))

        resp_dl = self.client.post(
            f"{url}?download=1&scale=2",
            data=json.dumps({"header_user": "tester"}),
            content_type="application/json",
        )
        self.assertEqual(resp_dl.status_code, 200)
        self.assertEqual(
            resp_dl["Content-Disposition"],
            'attachment; filename="profile-card.png"',
        )

    def test_render_endpoints_reject_invalid_json(self) -> None:
        for route_name in ("cardgen:api_render_svg", "cardgen:api_render_png"):
            resp = self.client.post(
                reverse(route_name),
                data="{not-json",
                content_type="application/json",
            )
            self.assertEqual(resp.status_code, 400)
            self.assertIn("error", resp.json())
