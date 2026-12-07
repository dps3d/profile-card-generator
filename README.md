<div align="center">

# Profile Card Generator

**English** · [Українська](README.uk.md)

A 100% local, privacy-first Django web app for creating Neofetch-style developer profile cards with custom ASCII art, automatic dot-leader alignment, full per-element styling, and crisp **SVG / PNG** export.

[Features](#features) · [Examples](#generated-card-examples) · [Quick Start](#quick-start) · [How to Use](#how-to-use) · [Tests](#running-tests)

<br>

![Profile Card Generator Web Editor](docs/screenshots/editor-overview.png)

</div>

> [!NOTE]
> **Privacy by design:** Uploaded images are processed strictly in memory and are never saved to disk or sent over the network. There is no database, no user tracking, and no external CDN — editor preferences are saved only locally in your browser's `localStorage`.

---

## Features

| Area | Capabilities |
| :--- | :--- |
| **Image → ASCII** | Drag & drop or browse images up to 10 MB (EXIF orientation aware), width (`16–90` chars), aspect ratio, brightness, contrast, inversion, margin trimming, 5 charset presets (`classic`, `dense`, `blocks`, `simple`, `minimal`) + custom character ramp, and a manual ASCII editor. |
| **Background Removal** | Built-in fast local edge-aware removal (`smart local`), optional AI removal via `rembg`, plus dark/light luminance cutoff thresholds. |
| **Content & Layout** | Customizable `user@host` header, dynamic `Key : Value` / `Spacer` / `Text` rows with automatic dot-leader alignment, monospace font stacks, font size, line height, column gap/width, alignment, padding, corner radius, and border width. |
| **Themes & Colors** | 7 built-in themes (`GitHub Dark`, `Dracula`, `Catppuccin`, `Nord`, `Gruvbox`, `Tokyo Night`, `GitHub Light`) + individual color pickers and hex inputs for all 13 card elements. |
| **Live UX** | Real-time preview updates while dragging sliders, bounded preview zoom (`−` / `%` / `+` and mouse wheel), live element hover-highlighting, browser `localStorage` auto-save, and **Reset all**. |
| **Export** | Crisp vector **SVG** (ideal for GitHub READMEs), high-DPI **PNG** (`1x`, `2x`, `3x`), **Copy SVG**, and **Export / Import JSON** config portability. |

### Interactive Element Highlighting

Hover over any item in **Element Colors** to spotlight that exact part of the card on the live preview before changing its color:

![Hover highlight in Element Colors](docs/screenshots/editor-colors-hover.png)

---

## Generated Card Examples

| GitHub Dark *(default)* | Catppuccin Mocha *(custom divider & border)* |
| :---: | :---: |
| ![GitHub Dark theme card](docs/screenshots/card-github-dark.png) | ![Catppuccin theme card](docs/screenshots/card-catppuccin.png) |

| GitHub Light *(with border)* |
| :---: |
| ![GitHub Light theme card](docs/screenshots/card-github-light.png) |

---

## Quick Start

### Prerequisite

- **Python 3.10+** installed on your machine.
  - **Windows:** download from [python.org/downloads](https://www.python.org/downloads/) and check **"Add Python to PATH"** during installation.

### One-Click Startup *(Recommended)*

No terminal experience needed — the startup scripts automatically create `.venv`, install dependencies, start the local server, and open `http://127.0.0.1:8000` in your browser.

- **Windows:** double-click [`run.bat`](run.bat) in the project folder.
- **Linux / macOS:** run in the project folder:
  ```bash
  ./run.sh
  ```

> [!IMPORTANT]
> **Windows SmartScreen notice:** When downloaded from GitHub as a ZIP, Windows may block `.bat` files with *"Windows protected your PC"*. To allow [`run.bat`](run.bat):
> - Click **More info → Run anyway**,
> - Right-click `run.bat` → **Properties** → check **Unblock** → **OK** *(needed only once)*, **or**
> - Right-click `run.bat` → **Run as administrator**.

> Set `PORT=8080` to change the port, or `NO_BROWSER=1` to skip auto-opening the browser.

<details>
<summary><strong>Manual terminal setup &amp; optional AI background removal (<code>rembg</code>)</strong></summary>

```bash
# 1. Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the local server (zero database migrations required)
python manage.py runserver 127.0.0.1:8000
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000).

**Optional AI background removal:** if you want neural-network background removal alongside the built-in `smart local` algorithm, install `rembg` inside `.venv`:

```bash
pip install rembg
```

The editor detects `rembg` automatically and shows `ai + smart` in the Background Removal badge.

</details>

---

## How to Use

1. **Upload & convert your image (`ASCII` tab):**
   - Drop an image into the upload box (or click **browse**).
   - Enable **Remove background** and tune **BG tolerance** or **BG threshold** to isolate your silhouette.
   - Adjust **Width**, **Aspect ratio**, **Brightness**, **Contrast**, and **Charset preset** in real time.

> [!TIP]
> **Best results with square (`1:1`) images:** square photos fit the card cleanly without awkward proportions or cropping. Non-square uploads automatically display a reminder below the upload area.

2. **Edit profile fields (`Content` tab):**
   - Set your `user@host` header and rule character, then add, edit, or reorder `Key : Value`, `Spacer`, and `Text` rows.
3. **Customize colors (`Colors` tab):**
   - Pick one of the 7 built-in themes or hover over any row in **Element Colors** to preview and customize individual elements.
4. **Fine-tune layout (`Layout` tab):**
   - Adjust font family, size, line height, right column width, padding, corner radius, and border width.
5. **Export:**
   - Click **Download SVG** (best for GitHub Profile READMEs) or **Download PNG** (`1x` / `2x` / `3x`).
   - To embed the SVG in your GitHub Profile README, place `profile-card.svg` in your profile repo and add:
     ```markdown
     ![Profile Card](./profile-card.svg)
     ```

---

## Running Tests

```bash
.venv/bin/python manage.py test
```

<details>
<summary><strong>Project Structure</strong></summary>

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

</details>
