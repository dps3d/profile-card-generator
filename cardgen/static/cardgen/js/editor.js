const STORAGE_KEY = "profile_card_generator_v1";

const COLOR_LABELS = [
    ["bg", "Card background"],
    ["border", "Card border"],
    ["ascii", "ASCII art"],
    ["divider", "Column divider"],
    ["header_user", "Header user"],
    ["header_at", "Header separator"],
    ["header_host", "Header host"],
    ["header_rule", "Header rule"],
    ["key", "Field key"],
    ["colon", "Key suffix"],
    ["dots", "Dot leaders"],
    ["value", "Field value"],
    ["text", "Plain text row"],
];

const THEME_LABELS = {
    github_dark: "GitHub Dark",
    dracula: "Dracula",
    catppuccin_mocha: "Catppuccin",
    nord: "Nord",
    gruvbox_dark: "Gruvbox",
    tokyo_night: "Tokyo Night",
    github_light: "GitHub Light",
};

const FONT_LABELS = {
    system: "System Monospace",
    jetbrains: "JetBrains Mono",
    fira: "Fira Code",
    dejavu: "DejaVu Sans Mono",
    consolas: "Consolas",
};

const MIN_ZOOM = 0.5;
const ZOOM_STEP = 0.1;
const MAX_CANVAS_FILL = 0.82;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?$/;
const FULL_HEX_RE = /^#[0-9a-fA-F]{6}$/;

const createEl = (tag, props = {}, children = []) => {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key === "dataset" && value && typeof value === "object") {
            Object.assign(el.dataset, value);
        } else if (key === "style" && value && typeof value === "object") {
            Object.assign(el.style, value);
        } else if (value !== undefined) {
            el[key] = value;
        }
    }
    if (children.length > 0) {
        el.append(...children);
    }
    return el;
};

const { defaultsUrl, presetsUrl, asciiUrl, svgUrl, pngUrl } = document.body.dataset;

const els = {
    tabs: [...document.querySelectorAll(".tab-btn")],
    panels: [...document.querySelectorAll(".tab-panel")],
    importJsonInput: document.querySelector("#importJsonInput"),
    importJsonBtn: document.querySelector("#importJsonBtn"),
    exportJsonBtn: document.querySelector("#exportJsonBtn"),
    resetBtn: document.querySelector("#resetBtn"),
    pngScaleSelect: document.querySelector("#pngScaleSelect"),
    downloadSvgBtn: document.querySelector("#downloadSvgBtn"),
    downloadPngBtn: document.querySelector("#downloadPngBtn"),
    copySvgBtn: document.querySelector("#copySvgBtn"),

    // ASCII tab
    showAsciiInput: document.querySelector("#showAsciiInput"),
    dropzone: document.querySelector("#dropzone"),
    imageFileInput: document.querySelector("#imageFileInput"),
    fileMeta: document.querySelector("#fileMeta"),
    fileActionsRow: document.querySelector("#fileActionsRow"),
    reconvertBtn: document.querySelector("#reconvertBtn"),
    clearImageBtn: document.querySelector("#clearImageBtn"),
    aspectWarning: document.querySelector("#aspectWarning"),
    asciiStatus: document.querySelector("#asciiStatus"),
    bgMethodBadge: document.querySelector("#bgMethodBadge"),
    removeBgInput: document.querySelector("#removeBgInput"),
    bgToleranceInput: document.querySelector("#bgToleranceInput"),
    bgToleranceVal: document.querySelector("#bgToleranceVal"),
    bgCutoffModeInput: document.querySelector("#bgCutoffModeInput"),
    bgThresholdInput: document.querySelector("#bgThresholdInput"),
    bgThresholdVal: document.querySelector("#bgThresholdVal"),
    asciiWidthInput: document.querySelector("#asciiWidthInput"),
    asciiWidthVal: document.querySelector("#asciiWidthVal"),
    aspectRatioInput: document.querySelector("#aspectRatioInput"),
    aspectRatioVal: document.querySelector("#aspectRatioVal"),
    charsetPresetSelect: document.querySelector("#charsetPresetSelect"),
    customCharsetInput: document.querySelector("#customCharsetInput"),
    brightnessInput: document.querySelector("#brightnessInput"),
    brightnessVal: document.querySelector("#brightnessVal"),
    contrastInput: document.querySelector("#contrastInput"),
    contrastVal: document.querySelector("#contrastVal"),
    invertInput: document.querySelector("#invertInput"),
    trimEmptyInput: document.querySelector("#trimEmptyInput"),
    asciiArtInput: document.querySelector("#asciiArtInput"),

    // Content tab
    showHeaderInput: document.querySelector("#showHeaderInput"),
    headerSpacerInput: document.querySelector("#headerSpacerInput"),
    headerUserInput: document.querySelector("#headerUserInput"),
    headerHostInput: document.querySelector("#headerHostInput"),
    headerAtInput: document.querySelector("#headerAtInput"),
    headerRuleCharInput: document.querySelector("#headerRuleCharInput"),
    rowsList: document.querySelector("#rowsList"),
    addItemRowBtn: document.querySelector("#addItemRowBtn"),
    addSpacerRowBtn: document.querySelector("#addSpacerRowBtn"),
    addTextRowBtn: document.querySelector("#addTextRowBtn"),
    keySuffixInput: document.querySelector("#keySuffixInput"),
    dotCharInput: document.querySelector("#dotCharInput"),
    minDotsInput: document.querySelector("#minDotsInput"),

    // Colors tab
    themesGrid: document.querySelector("#themesGrid"),
    colorsList: document.querySelector("#colorsList"),

    // Layout tab
    fontFamilySelect: document.querySelector("#fontFamilySelect"),
    fontSizeInput: document.querySelector("#fontSizeInput"),
    fontSizeVal: document.querySelector("#fontSizeVal"),
    lineHeightInput: document.querySelector("#lineHeightInput"),
    lineHeightVal: document.querySelector("#lineHeightVal"),
    rightWidthInput: document.querySelector("#rightWidthInput"),
    rightWidthVal: document.querySelector("#rightWidthVal"),
    columnGapInput: document.querySelector("#columnGapInput"),
    columnGapVal: document.querySelector("#columnGapVal"),
    verticalAlignSelect: document.querySelector("#verticalAlignSelect"),
    dividerCharInput: document.querySelector("#dividerCharInput"),
    showDividerInput: document.querySelector("#showDividerInput"),
    paddingXInput: document.querySelector("#paddingXInput"),
    paddingXVal: document.querySelector("#paddingXVal"),
    paddingYInput: document.querySelector("#paddingYInput"),
    paddingYVal: document.querySelector("#paddingYVal"),
    borderRadiusInput: document.querySelector("#borderRadiusInput"),
    borderRadiusVal: document.querySelector("#borderRadiusVal"),
    borderWidthInput: document.querySelector("#borderWidthInput"),
    borderWidthVal: document.querySelector("#borderWidthVal"),

    // Preview
    canvasScroll: document.querySelector(".canvas-scroll"),
    previewMount: document.querySelector("#previewMount"),
    previewDims: document.querySelector("#previewDims"),
    previewStatus: document.querySelector("#previewStatus"),
    zoomOutBtn: document.querySelector("#zoomOutBtn"),
    zoomResetBtn: document.querySelector("#zoomResetBtn"),
    zoomInBtn: document.querySelector("#zoomInBtn"),
};

let defaultsConfig = null;
let themes = {};
let fontFamilies = {};
let charsetPresets = {};
let state = null;
let currentImageFile = null;
let lastSvgText = "";
let previewZoom = 1.0;
let activeHighlightRole = null;
let previewInFlight = false;
let previewQueued = false;
let asciiInFlight = false;
let asciiQueued = false;

const getCsrfToken = () => {
    const cookieMatch = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    if (cookieMatch) {
        return decodeURIComponent(cookieMatch[1]);
    }
    return document.querySelector('meta[name="csrf-token"]')?.content ?? "";
};

const setStatus = (el, message, isError = false) => {
    el.textContent = message;
    el.classList.toggle("is-error", isError);
};

const mergeWithDefaults = (base, saved) => {
    const merged = structuredClone(base);
    if (!saved || typeof saved !== "object") {
        return merged;
    }
    for (const [key, defaultVal] of Object.entries(merged)) {
        if (key === "colors" && saved.colors && typeof saved.colors === "object") {
            merged.colors = { ...defaultVal, ...saved.colors };
        } else if (key === "rows" && Array.isArray(saved.rows)) {
            merged.rows = structuredClone(saved.rows);
        } else if (saved[key] !== undefined && typeof saved[key] === typeof defaultVal) {
            merged[key] = saved[key];
        }
    }
    return merged;
};

const saveState = () => {
    if (!state) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Ignore storage quota errors
    }
};

const getZoomBounds = (svgW, svgH) => {
    const availW = Math.max(200, els.canvasScroll.clientWidth || 800);
    const availH = Math.max(200, els.canvasScroll.clientHeight || 600);
    const fitScale = Math.min(
        (availW * MAX_CANVAS_FILL) / Math.max(1, svgW),
        (availH * MAX_CANVAS_FILL) / Math.max(1, svgH)
    );
    const maxZoom = Math.max(0.5, Math.min(2.5, fitScale));
    const minZoom = Math.min(MIN_ZOOM, maxZoom);
    return { minZoom, maxZoom };
};

const applyPreviewZoom = () => {
    const svgEl = els.previewMount.querySelector("svg");
    if (!svgEl) return;

    const svgW = Number(svgEl.getAttribute("width")) || 0;
    const svgH = Number(svgEl.getAttribute("height")) || 0;
    if (!svgW || !svgH) return;

    const { minZoom, maxZoom } = getZoomBounds(svgW, svgH);
    previewZoom = Math.min(maxZoom, Math.max(minZoom, previewZoom));

    svgEl.style.width = `${(svgW * previewZoom).toFixed(1)}px`;
    svgEl.style.height = `${(svgH * previewZoom).toFixed(1)}px`;

    els.zoomResetBtn.textContent = `${Math.round(previewZoom * 100)}%`;
    els.zoomOutBtn.disabled = previewZoom <= minZoom + 0.005;
    els.zoomInBtn.disabled = previewZoom >= maxZoom - 0.005;
};

const applyPreviewHighlight = () => {
    const svgEl = els.previewMount.querySelector("svg");
    if (!svgEl) return;
    if (activeHighlightRole) {
        svgEl.dataset.highlight = activeHighlightRole;
    } else {
        delete svgEl.dataset.highlight;
    }
};

const requestLivePreview = () => {
    saveState();
    if (previewInFlight) {
        previewQueued = true;
        return;
    }
    void renderLivePreview();
};

async function renderLivePreview(statusOverride = null) {
    if (!state) return;
    previewInFlight = true;
    previewQueued = false;

    try {
        const response = await fetch(svgUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCsrfToken(),
            },
            body: JSON.stringify(state),
        });
        if (!response.ok) {
            throw new Error(`Render failed (${response.status})`);
        }
        const svgText = await response.text();
        lastSvgText = svgText;
        els.previewMount.innerHTML = svgText;

        const svgEl = els.previewMount.querySelector("svg");
        if (svgEl) {
            const w = svgEl.getAttribute("width") ?? "?";
            const h = svgEl.getAttribute("height") ?? "?";
            els.previewDims.textContent = `${w} × ${h} px`;
            applyPreviewZoom();
            applyPreviewHighlight();
        }
        setStatus(els.previewStatus, statusOverride ?? "100% local · auto-saved in browser");
    } catch (err) {
        setStatus(els.previewStatus, err?.message ?? "Preview error", true);
    } finally {
        previewInFlight = false;
        if (previewQueued) {
            previewQueued = false;
            void renderLivePreview();
        }
    }
}

const requestAsciiConversion = () => {
    if (!currentImageFile) return;
    if (asciiInFlight) {
        asciiQueued = true;
        return;
    }
    void convertCurrentImage();
};

async function convertCurrentImage() {
    if (!currentImageFile || !state) return;
    asciiInFlight = true;
    asciiQueued = false;
    const targetFile = currentImageFile;

    const formData = new FormData();
    formData.append("image", targetFile);
    formData.append("width", els.asciiWidthInput.value);
    formData.append("aspect_ratio", els.aspectRatioInput.value);
    formData.append("charset_preset", els.charsetPresetSelect.value);
    formData.append("charset", els.customCharsetInput.value);
    formData.append("brightness", els.brightnessInput.value);
    formData.append("contrast", els.contrastInput.value);
    formData.append("invert", String(els.invertInput.checked));
    formData.append("remove_bg", String(els.removeBgInput.checked));
    formData.append("bg_method", "auto");
    formData.append("bg_tolerance", els.bgToleranceInput.value);
    formData.append("bg_threshold", els.bgThresholdInput.value);
    formData.append("bg_cutoff_mode", els.bgCutoffModeInput.value);
    formData.append("trim_empty", String(els.trimEmptyInput.checked));

    setStatus(els.asciiStatus, "Converting image in memory...");
    try {
        const response = await fetch(asciiUrl, {
            method: "POST",
            headers: { "X-CSRFToken": getCsrfToken() },
            body: formData,
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data?.error ?? `Conversion failed (${response.status})`);
        }
        if (currentImageFile !== targetFile) return;

        state.ascii_art = data.ascii;
        state.show_ascii = true;
        els.showAsciiInput.checked = true;
        els.asciiArtInput.value = data.ascii;

        const bgNote =
            data.bg_removal_used === "none" ? "bg: kept" : `bg: ${data.bg_removal_used}`;
        setStatus(els.asciiStatus, `ASCII ${data.width}×${data.height} chars (${bgNote})`);

        const srcW = Number(data.source_width || 0);
        const srcH = Number(data.source_height || 0);
        if (srcW > 0 && srcH > 0 && Math.abs(srcW / srcH - 1) > 0.15) {
            els.aspectWarning.textContent = `Non-square image (${srcW}×${srcH}) — square (1:1) images fit best.`;
            els.aspectWarning.hidden = false;
        } else {
            els.aspectWarning.textContent = "";
            els.aspectWarning.hidden = true;
        }

        requestLivePreview();
    } catch (err) {
        if (currentImageFile === targetFile) {
            setStatus(els.asciiStatus, err?.message ?? "Image conversion failed", true);
        }
    } finally {
        asciiInFlight = false;
        if (asciiQueued && currentImageFile) {
            asciiQueued = false;
            void convertCurrentImage();
        }
    }
}

const setSelectedFile = (file) => {
    if (!file) return;
    currentImageFile = file;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    els.fileMeta.textContent = `${file.name} (${sizeKb} KB)`;
    els.fileActionsRow.hidden = false;
    void convertCurrentImage();
};

const clearSelectedFile = () => {
    currentImageFile = null;
    asciiQueued = false;
    els.imageFileInput.value = "";
    els.fileMeta.textContent = "Processed in memory only (max 10 MB)";
    els.fileActionsRow.hidden = true;
    els.aspectWarning.textContent = "";
    els.aspectWarning.hidden = true;
    setStatus(els.asciiStatus, "");
};

const resetAllToDefaults = () => {
    if (!defaultsConfig) return;
    localStorage.removeItem(STORAGE_KEY);
    clearSelectedFile();

    const asciiDefaults = [
        [els.asciiWidthInput, els.asciiWidthVal, "48"],
        [els.aspectRatioInput, els.aspectRatioVal, "0.48"],
        [els.brightnessInput, els.brightnessVal, "1.00"],
        [els.contrastInput, els.contrastVal, "1.00"],
        [els.bgToleranceInput, els.bgToleranceVal, "38"],
        [els.bgThresholdInput, els.bgThresholdVal, "0"],
    ];
    for (const [input, label, value] of asciiDefaults) {
        input.value = value;
        label.textContent = value;
    }

    els.charsetPresetSelect.value = "classic";
    els.customCharsetInput.value = "";
    els.invertInput.checked = false;
    els.removeBgInput.checked = false;
    els.bgCutoffModeInput.value = "dark";
    els.trimEmptyInput.checked = true;
    els.pngScaleSelect.value = "2";
    previewZoom = 1.0;

    state = structuredClone(defaultsConfig);
    syncControlsFromState();
    saveState();

    if (previewInFlight) {
        previewQueued = true;
    } else {
        void renderLivePreview("Reset to initial defaults");
    }
};

function renderRowsEditor() {
    const items = state.rows.map((row, index) => {
        const typeText =
            row.type === "spacer"
                ? "Spacer"
                : row.type === "text"
                  ? "Text row"
                  : "Key : Value";

        const moveRow = (delta) => {
            const target = index + delta;
            if (target < 0 || target >= state.rows.length) return;
            [state.rows[index], state.rows[target]] = [state.rows[target], state.rows[index]];
            renderRowsEditor();
            requestLivePreview();
        };

        const upBtn = createEl("button", {
            type: "button",
            className: "btn btn-icon",
            textContent: "↑",
            title: "Move up",
            disabled: index === 0,
        });
        upBtn.addEventListener("click", () => moveRow(-1));

        const downBtn = createEl("button", {
            type: "button",
            className: "btn btn-icon",
            textContent: "↓",
            title: "Move down",
            disabled: index === state.rows.length - 1,
        });
        downBtn.addEventListener("click", () => moveRow(1));

        const delBtn = createEl("button", {
            type: "button",
            className: "btn btn-icon btn-danger",
            textContent: "×",
            title: "Remove row",
        });
        delBtn.addEventListener("click", () => {
            state.rows.splice(index, 1);
            renderRowsEditor();
            requestLivePreview();
        });

        const head = createEl("div", { className: "row-item-head" }, [
            createEl("span", { className: "row-item-type", textContent: typeText }),
            createEl("div", { className: "inline-actions" }, [upBtn, downBtn, delBtn]),
        ]);

        const children = [head];
        if (row.type === "text") {
            const textInput = createEl("input", {
                type: "text",
                placeholder: "Plain text line",
                value: row.text ?? "",
            });
            textInput.addEventListener("input", () => {
                row.text = textInput.value;
                requestLivePreview();
            });
            children.push(textInput);
        } else if (row.type !== "spacer") {
            const keyInput = createEl("input", {
                type: "text",
                placeholder: "Key",
                value: row.key ?? "",
            });
            keyInput.addEventListener("input", () => {
                row.key = keyInput.value;
                requestLivePreview();
            });

            const valInput = createEl("input", {
                type: "text",
                placeholder: "Value",
                value: row.value ?? "",
            });
            valInput.addEventListener("input", () => {
                row.value = valInput.value;
                requestLivePreview();
            });

            children.push(
                createEl("div", { className: "row-item-fields" }, [keyInput, valInput])
            );
        }

        return createEl("div", { className: "row-item" }, children);
    });

    els.rowsList.replaceChildren(...items);
}

function syncThemeButtons() {
    for (const btn of els.themesGrid.querySelectorAll(".theme-btn")) {
        btn.classList.toggle("is-active", btn.dataset.themeKey === state.theme);
    }
}

function renderThemesGrid() {
    const buttons = Object.entries(themes).map(([key, palette]) => {
        const swatches = ["bg", "key", "value"].map((colorKey) =>
            createEl("span", {
                className: "theme-swatch",
                style: { backgroundColor: palette[colorKey] ?? "#000" },
            })
        );

        const btn = createEl(
            "button",
            {
                type: "button",
                className: `theme-btn${state.theme === key ? " is-active" : ""}`,
                dataset: { themeKey: key },
            },
            [
                createEl("span", { textContent: THEME_LABELS[key] ?? key }),
                createEl("span", { className: "theme-swatches" }, swatches),
            ]
        );

        btn.addEventListener("click", () => {
            state.theme = key;
            state.colors = { ...palette };
            syncThemeButtons();
            renderColorsList();
            requestLivePreview();
        });
        return btn;
    });

    els.themesGrid.replaceChildren(...buttons);
}

function renderColorsList() {
    const rows = COLOR_LABELS.map(([key, labelText]) => {
        const current = state.colors[key] ?? "#ffffff";
        const picker = createEl("input", {
            type: "color",
            value: current.length === 7 ? current : "#ffffff",
        });
        const hexInput = createEl("input", {
            type: "text",
            value: current,
            maxLength: 9,
        });

        picker.addEventListener("input", () => {
            state.colors[key] = picker.value;
            hexInput.value = picker.value;
            requestLivePreview();
        });

        hexInput.addEventListener("input", () => {
            const val = hexInput.value.trim();
            if (FULL_HEX_RE.test(val)) {
                state.colors[key] = val;
                picker.value = val;
                requestLivePreview();
            } else if (HEX_COLOR_RE.test(val)) {
                state.colors[key] = val;
                requestLivePreview();
            }
        });

        const rowEl = createEl("div", { className: "color-row" }, [
            createEl("label", { textContent: labelText }),
            picker,
            hexInput,
        ]);
        rowEl.addEventListener("mouseenter", () => {
            activeHighlightRole = key;
            applyPreviewHighlight();
        });
        rowEl.addEventListener("mouseleave", () => {
            if (activeHighlightRole === key) {
                activeHighlightRole = null;
                applyPreviewHighlight();
            }
        });
        return rowEl;
    });

    els.colorsList.replaceChildren(...rows);
}

function syncControlsFromState() {
    els.showAsciiInput.checked = Boolean(state.show_ascii);
    els.asciiArtInput.value = state.ascii_art ?? "";

    els.showHeaderInput.checked = Boolean(state.show_header);
    els.headerSpacerInput.checked = Boolean(state.header_spacer);
    els.headerUserInput.value = state.header_user ?? "";
    els.headerHostInput.value = state.header_host ?? "";
    els.headerAtInput.value = state.header_at ?? "";
    els.headerRuleCharInput.value = state.header_rule_char ?? "";

    els.keySuffixInput.value = state.key_suffix ?? "";
    els.dotCharInput.value = state.dot_char ?? ".";
    els.minDotsInput.value = String(state.min_dots ?? 2);

    els.fontFamilySelect.value = state.font_family ?? "system";
    els.verticalAlignSelect.value = state.vertical_align ?? "center";
    els.dividerCharInput.value = state.divider_char ?? ".";
    els.showDividerInput.checked = Boolean(state.show_divider);

    const lh = Number(state.line_height ?? 1.25).toFixed(2);
    const rangeFields = [
        [els.fontSizeInput, els.fontSizeVal, String(state.font_size ?? 14)],
        [els.lineHeightInput, els.lineHeightVal, lh],
        [els.rightWidthInput, els.rightWidthVal, String(state.right_width ?? 48)],
        [els.columnGapInput, els.columnGapVal, String(state.column_gap ?? 3)],
        [els.paddingXInput, els.paddingXVal, String(state.padding_x ?? 28)],
        [els.paddingYInput, els.paddingYVal, String(state.padding_y ?? 24)],
        [els.borderRadiusInput, els.borderRadiusVal, String(state.border_radius ?? 16)],
        [els.borderWidthInput, els.borderWidthVal, String(state.border_width ?? 0)],
    ];
    for (const [input, label, value] of rangeFields) {
        input.value = value;
        label.textContent = value;
    }

    renderRowsEditor();
    renderThemesGrid();
    renderColorsList();
}

const bindRange = (inputEl, labelEl, formatter, onValue) => {
    inputEl.addEventListener("input", () => {
        labelEl.textContent = formatter(inputEl.value);
        onValue(inputEl.value);
    });
};

const bindStateField = (el, key, { event = "input", transform = (v) => v } = {}) => {
    const prop = el.type === "checkbox" ? "checked" : "value";
    el.addEventListener(event, () => {
        state[key] = transform(el[prop]);
        requestLivePreview();
    });
};

const triggerDownload = (blob, filename) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = createEl("a", { href: objectUrl, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

async function downloadCard(endpoint, filename) {
    if (!state) return;
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCsrfToken(),
            },
            body: JSON.stringify(state),
        });
        if (!response.ok) {
            throw new Error(`Export failed (${response.status})`);
        }
        triggerDownload(await response.blob(), filename);
    } catch (err) {
        setStatus(els.previewStatus, err?.message ?? "Export failed", true);
    }
}

function bindEvents() {
    // Tabs
    for (const btn of els.tabs) {
        btn.addEventListener("click", () => {
            const { tab: target } = btn.dataset;
            for (const tab of els.tabs) {
                const active = tab === btn;
                tab.classList.toggle("is-active", active);
                tab.setAttribute("aria-selected", String(active));
            }
            for (const panel of els.panels) {
                panel.classList.toggle("is-active", panel.dataset.panel === target);
            }
        });
    }

    // Dropzone & file input
    els.dropzone.addEventListener("click", () => els.imageFileInput.click());
    els.dropzone.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            els.imageFileInput.click();
        }
    });
    els.dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        els.dropzone.classList.add("is-dragover");
    });
    els.dropzone.addEventListener("dragleave", () => {
        els.dropzone.classList.remove("is-dragover");
    });
    els.dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        els.dropzone.classList.remove("is-dragover");
        const file = e.dataTransfer?.files?.[0];
        if (file) setSelectedFile(file);
    });
    els.imageFileInput.addEventListener("change", () => {
        const file = els.imageFileInput.files?.[0];
        if (file) setSelectedFile(file);
    });
    els.reconvertBtn.addEventListener("click", () => void convertCurrentImage());
    els.clearImageBtn.addEventListener("click", clearSelectedFile);

    // ASCII conversion controls
    bindStateField(els.showAsciiInput, "show_ascii", { event: "change", transform: Boolean });
    bindStateField(els.asciiArtInput, "ascii_art");

    const formatFixed2 = (v) => Number(v).toFixed(2);
    bindRange(els.asciiWidthInput, els.asciiWidthVal, String, requestAsciiConversion);
    bindRange(els.aspectRatioInput, els.aspectRatioVal, formatFixed2, requestAsciiConversion);
    bindRange(els.brightnessInput, els.brightnessVal, formatFixed2, requestAsciiConversion);
    bindRange(els.contrastInput, els.contrastVal, formatFixed2, requestAsciiConversion);
    bindRange(els.bgToleranceInput, els.bgToleranceVal, String, requestAsciiConversion);
    bindRange(els.bgThresholdInput, els.bgThresholdVal, String, requestAsciiConversion);

    for (const el of [
        els.charsetPresetSelect,
        els.bgCutoffModeInput,
        els.invertInput,
        els.removeBgInput,
        els.trimEmptyInput,
    ]) {
        el.addEventListener("change", requestAsciiConversion);
    }
    els.customCharsetInput.addEventListener("input", requestAsciiConversion);

    // Content controls
    bindStateField(els.showHeaderInput, "show_header", { event: "change", transform: Boolean });
    bindStateField(els.headerSpacerInput, "header_spacer", { event: "change", transform: Boolean });
    bindStateField(els.headerUserInput, "header_user");
    bindStateField(els.headerHostInput, "header_host");
    bindStateField(els.headerAtInput, "header_at");
    bindStateField(els.headerRuleCharInput, "header_rule_char");
    bindStateField(els.keySuffixInput, "key_suffix");
    bindStateField(els.minDotsInput, "min_dots", {
        transform: (v) => Number(v) || 2,
    });
    els.dotCharInput.addEventListener("input", () => {
        if (els.dotCharInput.value) {
            state.dot_char = els.dotCharInput.value[0];
            requestLivePreview();
        }
    });

    const addRow = (row) => {
        state.rows.push(row);
        renderRowsEditor();
        requestLivePreview();
    };
    els.addItemRowBtn.addEventListener("click", () =>
        addRow({ type: "item", key: "Field", value: "Value" })
    );
    els.addSpacerRowBtn.addEventListener("click", () => addRow({ type: "spacer" }));
    els.addTextRowBtn.addEventListener("click", () =>
        addRow({ type: "text", text: "Custom note" })
    );

    // Layout controls
    bindStateField(els.fontFamilySelect, "font_family", { event: "change" });
    bindStateField(els.verticalAlignSelect, "vertical_align", { event: "change" });
    bindStateField(els.dividerCharInput, "divider_char");
    bindStateField(els.showDividerInput, "show_divider", {
        event: "change",
        transform: Boolean,
    });

    bindRange(els.fontSizeInput, els.fontSizeVal, String, (v) => {
        state.font_size = Number(v);
        requestLivePreview();
    });
    bindRange(els.lineHeightInput, els.lineHeightVal, formatFixed2, (v) => {
        state.line_height = Number(v);
        requestLivePreview();
    });
    bindRange(els.rightWidthInput, els.rightWidthVal, String, (v) => {
        state.right_width = Number(v);
        requestLivePreview();
    });
    bindRange(els.columnGapInput, els.columnGapVal, String, (v) => {
        state.column_gap = Number(v);
        requestLivePreview();
    });
    bindRange(els.paddingXInput, els.paddingXVal, String, (v) => {
        state.padding_x = Number(v);
        requestLivePreview();
    });
    bindRange(els.paddingYInput, els.paddingYVal, String, (v) => {
        state.padding_y = Number(v);
        requestLivePreview();
    });
    bindRange(els.borderRadiusInput, els.borderRadiusVal, String, (v) => {
        state.border_radius = Number(v);
        requestLivePreview();
    });
    bindRange(els.borderWidthInput, els.borderWidthVal, String, (v) => {
        state.border_width = Number(v);
        requestLivePreview();
    });

    // Top bar actions
    els.downloadSvgBtn.addEventListener("click", () => {
        const params = new URLSearchParams({ download: "1" });
        void downloadCard(`${svgUrl}?${params}`, "profile-card.svg");
    });
    els.downloadPngBtn.addEventListener("click", () => {
        const params = new URLSearchParams({
            download: "1",
            scale: els.pngScaleSelect.value || "2",
        });
        void downloadCard(`${pngUrl}?${params}`, "profile-card.png");
    });

    els.copySvgBtn.addEventListener("click", async () => {
        if (!lastSvgText) return;
        try {
            await navigator.clipboard.writeText(lastSvgText);
            const prev = els.copySvgBtn.textContent;
            els.copySvgBtn.textContent = "Copied";
            setTimeout(() => {
                els.copySvgBtn.textContent = prev;
            }, 1400);
        } catch {
            setStatus(els.previewStatus, "Clipboard copy blocked by browser", true);
        }
    });

    els.exportJsonBtn.addEventListener("click", () => {
        if (!state) return;
        const blob = new Blob([JSON.stringify(state, null, 2)], {
            type: "application/json",
        });
        triggerDownload(blob, "profile-card-config.json");
    });

    els.importJsonBtn.addEventListener("click", () => els.importJsonInput.click());
    els.importJsonInput.addEventListener("change", async () => {
        const file = els.importJsonInput.files?.[0];
        if (!file) return;
        try {
            const parsed = JSON.parse(await file.text());
            state = mergeWithDefaults(defaultsConfig, parsed);
            syncControlsFromState();
            requestLivePreview();
            setStatus(els.previewStatus, "Config imported locally");
        } catch {
            setStatus(els.previewStatus, "Invalid JSON config file", true);
        } finally {
            els.importJsonInput.value = "";
        }
    });

    els.resetBtn.addEventListener("click", resetAllToDefaults);

    // Preview zoom
    els.zoomInBtn.addEventListener("click", () => {
        previewZoom += ZOOM_STEP;
        applyPreviewZoom();
    });
    els.zoomOutBtn.addEventListener("click", () => {
        previewZoom -= ZOOM_STEP;
        applyPreviewZoom();
    });
    els.zoomResetBtn.addEventListener("click", () => {
        previewZoom = 1.0;
        applyPreviewZoom();
    });
    els.canvasScroll.addEventListener(
        "wheel",
        (e) => {
            if (!els.previewMount.querySelector("svg")) return;
            e.preventDefault();
            previewZoom += e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
            applyPreviewZoom();
            applyPreviewHighlight();
        },
        { passive: false }
    );
    window.addEventListener("resize", applyPreviewZoom);
}

async function init() {
    try {
        const [defaultsResp, presetsResp] = await Promise.all([
            fetch(defaultsUrl),
            fetch(presetsUrl),
        ]);
        if (!defaultsResp.ok || !presetsResp.ok) {
            throw new Error("Failed to load editor configuration.");
        }

        const [defaultsData, presetsData] = await Promise.all([
            defaultsResp.json(),
            presetsResp.json(),
        ]);

        defaultsConfig = defaultsData.config;
        themes = defaultsData.themes ?? {};
        fontFamilies = defaultsData.font_families ?? {};
        charsetPresets = presetsData.presets ?? {};

        els.bgMethodBadge.textContent = presetsData.ai_bg_available
            ? "ai + smart"
            : "smart local";

        els.charsetPresetSelect.replaceChildren(
            ...Object.keys(charsetPresets).map((key) =>
                createEl("option", { value: key, textContent: key })
            )
        );

        els.fontFamilySelect.replaceChildren(
            ...Object.keys(fontFamilies).map((key) =>
                createEl("option", { value: key, textContent: FONT_LABELS[key] ?? key })
            )
        );

        let saved = null;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) saved = JSON.parse(raw);
        } catch {
            saved = null;
        }

        state = mergeWithDefaults(defaultsConfig, saved);
        bindEvents();
        syncControlsFromState();
        await renderLivePreview();
    } catch (err) {
        els.previewMount.replaceChildren(
            createEl("p", {
                className: "canvas-note",
                textContent: err?.message ?? "Initialization failed",
            })
        );
    }
}

void init();
