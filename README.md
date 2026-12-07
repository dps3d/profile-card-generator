# Profile Card Generator

**English** | [Українська](README.uk.md)

A 100% local, privacy-first Django web app for creating Neofetch-style developer profile cards with custom ASCII portraits, automatic dot-leader alignment, full per-element styling, and crisp **SVG** / **PNG** export.

![Profile Card Generator Web Editor](docs/screenshots/editor-overview.png)

> **Privacy by design:** Uploaded images are processed strictly in memory and are never saved to disk or sent anywhere over the network. There is no database, no user tracking, and no external CDN — your editor settings stay in your browser's `localStorage`.

---

## Features

- **In-memory Image-to-ASCII Converter**
  - Drag & drop or browse any image (up to 10 MB, EXIF orientation aware).
  - **Background removal:** built-in fast local edge-aware removal (`smart local`) plus optional AI removal via `rembg` if installed, along with dark/light luminance cutoff thresholds.
  - **Real-time tuning:** adjust width (`16–90` chars), font aspect ratio (`0.30–0.85`), brightness, contrast, inversion, margin trimming, character presets (`classic`, `dense`, `blocks`, `simple`, `minimal`), or a custom character ramp.
  - **Manual ASCII editor:** fine-tune or paste ASCII art directly.
- **Full Per-Element Customization**
  - **Header:** toggle header and bottom spacer, customize `username`, separator (`@`), `host`, and rule character (`-`).
  - **Dynamic Rows:** add, edit, reorder (`↑` / `↓`), or delete `Key : Value`, `Spacer`, and plain `Text` rows with automatic dot-leader alignment.
  - **Colors & Themes:** 7 built-in themes (`GitHub Dark`, `Dracula`, `Catppuccin`, `Nord`, `Gruvbox`, `Tokyo Night`, `GitHub Light`) plus individual color pickers and hex inputs for all 13 card elements (background, border, ASCII art, divider, header parts, keys, suffixes, dot leaders, values, text).
  - **Typography & Layout:** choose monospace font stack, font size, line height, right column width, column gap, vertical alignment (`center` / `top`), divider character, horizontal/vertical padding, border radius, and border width.
  - **Instant Feedback:** sliders update the live SVG preview continuously while dragging; **Reset all** restores every setting to initial defaults.
- **Flexible Export & Config Portability**
  - Download crisp vector **SVG** (ideal for GitHub Profile READMEs) or high-DPI **PNG** (`1x`, `2x`, `3x`).
  - **Copy SVG** directly to clipboard.
  - **Export / Import JSON** to back up or share card configurations.

---

## Generated Card Examples

| GitHub Dark (default) | Catppuccin Mocha (custom border & divider) |
| :---: | :---: |
| ![GitHub Dark theme card](docs/screenshots/card-github-dark.png) | ![Catppuccin theme card](docs/screenshots/card-catppuccin.png) |

| GitHub Light (with border) |
| :---: |
| ![GitHub Light theme card](docs/screenshots/card-github-light.png) |

---

## Installation & Quick Start

### Prerequisites

- **Python 3.10+** installed on your computer.
  - Windows users: download from [python.org/downloads](https://www.python.org/downloads/) and make sure to check **"Add Python to PATH"** during installation.

### Option 1: One-Click Startup (Recommended for Beginners)

No terminal knowledge required — the startup scripts automatically create a local `.venv`, install dependencies, start the server, and open your browser at `http://127.0.0.1:8000`.

- **Windows:** double-click [`run.bat`](run.bat) in the project folder.
- **Linux / macOS:** open a terminal in the project folder and run:
  ```bash
  ./run.sh
  ```

> **Optional environment variables:** set `PORT=8080` to use a different port, or `NO_BROWSER=1` to prevent auto-opening the browser.

### Option 2: Manual Terminal Setup

```bash
# 1. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the local server (no database migrations needed)
python manage.py runserver 127.0.0.1:8000
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

#### Optional: Enable AI Background Removal

If you want neural-network background removal in addition to the built-in `smart local` algorithm, install `rembg` inside your `.venv`:

```bash
pip install rembg
```

The editor automatically detects `rembg` and displays `ai + smart` in the Background Removal badge.

---

## Getting Started (Step by Step)

1. **Upload & convert your photo (`ASCII` tab):**
   - Drop an image into the upload box (or click **browse**). **Tip:** square (**1:1**) images fit the card best without cropping or distortion.
   - Toggle **Remove background** and adjust **BG tolerance** or **BG threshold** to isolate your silhouette.
   - Tune **Width**, **Aspect ratio**, **Brightness**, **Contrast**, and **Charset preset** until the portrait looks sharp.
2. **Edit profile details (`Content` tab):**
   - Customize your `user@host` header and rule character.
   - Add or edit `Key : Value`, `Spacer`, and `Text` rows — dot leaders align automatically.
3. **Pick a theme & tweak colors (`Colors` tab):**
   - Select one of the 7 themes, then fine-tune any of the 13 color slots individually.
4. **Adjust spacing & typography (`Layout` tab):**
   - Set font family, size, line height, column width, padding, corner radius, and border width.
5. **Export your card:**
   - Click **Download SVG** for GitHub READMEs or **Download PNG** (`1x` / `2x` / `3x`) for socials.
   - To embed the SVG in a GitHub Profile README, commit `profile-card.svg` to your profile repository and reference it in markdown:
     ```markdown
     ![Profile Card](./profile-card.svg)
     ```

---

## Running Tests

```bash
.venv/bin/python manage.py test
```

---

## Project Structure

```text
profile-card-generator/
├── config/                     # Django project settings & root URLs
├── cardgen/
│   ├── services/
│   │   ├── ascii_converter.py  # In-memory image -> ASCII & background removal
│   │   └── card_renderer.py    # Layout engine, themes, SVG & PNG exporters
│   ├── static/cardgen/
│   │   ├── css/styles.css      # Editor stylesheet
│   │   └── js/editor.js        # Interactive ES module frontend
│   ├── templates/cardgen/
│   │   └── index.html          # Main editor template
│   ├── tests.py                # Unit & API tests
│   ├── urls.py                 # App routes
│   └── views.py                # Page & API endpoints
├── docs/screenshots/           # README screenshots & theme previews
├── requirements.txt            # Python dependencies (Django, Pillow)
├── run.sh                      # One-click launcher for Linux/macOS
└── run.bat                     # One-click launcher for Windows
```
