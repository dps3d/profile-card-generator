(() => {
    "use strict";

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

    const body = document.body;
    const urls = {
        defaults: body.dataset.defaultsUrl,
        presets: body.dataset.presetsUrl,
        ascii: body.dataset.asciiUrl,
        svg: body.dataset.svgUrl,
        png: body.dataset.pngUrl,
    };

    const els = {
        tabs: document.querySelectorAll(".tab-btn"),
        panels: document.querySelectorAll(".tab-panel"),
        importJsonInput: document.getElementById("importJsonInput"),
        importJsonBtn: document.getElementById("importJsonBtn"),
        exportJsonBtn: document.getElementById("exportJsonBtn"),
        resetBtn: document.getElementById("resetBtn"),
        pngScaleSelect: document.getElementById("pngScaleSelect"),
        downloadSvgBtn: document.getElementById("downloadSvgBtn"),
        downloadPngBtn: document.getElementById("downloadPngBtn"),
        copySvgBtn: document.getElementById("copySvgBtn"),

        // ASCII tab
        showAsciiInput: document.getElementById("showAsciiInput"),
        dropzone: document.getElementById("dropzone"),
        imageFileInput: document.getElementById("imageFileInput"),
        fileMeta: document.getElementById("fileMeta"),
        fileActionsRow: document.getElementById("fileActionsRow"),
        reconvertBtn: document.getElementById("reconvertBtn"),
        clearImageBtn: document.getElementById("clearImageBtn"),
        asciiStatus: document.getElementById("asciiStatus"),
        bgMethodBadge: document.getElementById("bgMethodBadge"),
        removeBgInput: document.getElementById("removeBgInput"),
        bgToleranceInput: document.getElementById("bgToleranceInput"),
        bgToleranceVal: document.getElementById("bgToleranceVal"),
        bgCutoffModeInput: document.getElementById("bgCutoffModeInput"),
        bgThresholdInput: document.getElementById("bgThresholdInput"),
        bgThresholdVal: document.getElementById("bgThresholdVal"),
        asciiWidthInput: document.getElementById("asciiWidthInput"),
        asciiWidthVal: document.getElementById("asciiWidthVal"),
        aspectRatioInput: document.getElementById("aspectRatioInput"),
        aspectRatioVal: document.getElementById("aspectRatioVal"),
        charsetPresetSelect: document.getElementById("charsetPresetSelect"),
        customCharsetInput: document.getElementById("customCharsetInput"),
        brightnessInput: document.getElementById("brightnessInput"),
        brightnessVal: document.getElementById("brightnessVal"),
        contrastInput: document.getElementById("contrastInput"),
        contrastVal: document.getElementById("contrastVal"),
        invertInput: document.getElementById("invertInput"),
        trimEmptyInput: document.getElementById("trimEmptyInput"),
        asciiArtInput: document.getElementById("asciiArtInput"),

        // Content tab
        showHeaderInput: document.getElementById("showHeaderInput"),
        headerSpacerInput: document.getElementById("headerSpacerInput"),
        headerUserInput: document.getElementById("headerUserInput"),
        headerHostInput: document.getElementById("headerHostInput"),
        headerAtInput: document.getElementById("headerAtInput"),
        headerRuleCharInput: document.getElementById("headerRuleCharInput"),
        rowsList: document.getElementById("rowsList"),
        addItemRowBtn: document.getElementById("addItemRowBtn"),
        addSpacerRowBtn: document.getElementById("addSpacerRowBtn"),
        addTextRowBtn: document.getElementById("addTextRowBtn"),
        keySuffixInput: document.getElementById("keySuffixInput"),
        dotCharInput: document.getElementById("dotCharInput"),
        minDotsInput: document.getElementById("minDotsInput"),

        // Colors tab
        themesGrid: document.getElementById("themesGrid"),
        colorsList: document.getElementById("colorsList"),

        // Layout tab
        fontFamilySelect: document.getElementById("fontFamilySelect"),
        fontSizeInput: document.getElementById("fontSizeInput"),
        fontSizeVal: document.getElementById("fontSizeVal"),
        lineHeightInput: document.getElementById("lineHeightInput"),
        lineHeightVal: document.getElementById("lineHeightVal"),
        rightWidthInput: document.getElementById("rightWidthInput"),
        rightWidthVal: document.getElementById("rightWidthVal"),
        columnGapInput: document.getElementById("columnGapInput"),
        columnGapVal: document.getElementById("columnGapVal"),
        verticalAlignSelect: document.getElementById("verticalAlignSelect"),
        dividerCharInput: document.getElementById("dividerCharInput"),
        showDividerInput: document.getElementById("showDividerInput"),
        paddingXInput: document.getElementById("paddingXInput"),
        paddingXVal: document.getElementById("paddingXVal"),
        paddingYInput: document.getElementById("paddingYInput"),
        paddingYVal: document.getElementById("paddingYVal"),
        borderRadiusInput: document.getElementById("borderRadiusInput"),
        borderRadiusVal: document.getElementById("borderRadiusVal"),
        borderWidthInput: document.getElementById("borderWidthInput"),
        borderWidthVal: document.getElementById("borderWidthVal"),

        // Preview
        previewMount: document.getElementById("previewMount"),
        previewDims: document.getElementById("previewDims"),
        previewStatus: document.getElementById("previewStatus"),
    };

    let defaultsConfig = null;
    let themes = {};
    let fontFamilies = {};
    let charsetPresets = {};
    let aiBgAvailable = false;
    let state = null;
    let currentImageFile = null;
    let lastSvgText = "";
    let previewInFlight = false;
    let previewQueued = false;
    let asciiInFlight = false;
    let asciiQueued = false;

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function getCsrfToken() {
        const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
        if (match) {
            return decodeURIComponent(match[1]);
        }
        const meta = document.querySelector('meta[name="csrf-token"]');
        return meta ? meta.getAttribute("content") || "" : "";
    }

    function setAsciiStatus(message, isError = false) {
        els.asciiStatus.textContent = message;
        els.asciiStatus.classList.toggle("is-error", isError);
    }

    function setPreviewStatus(message, isError = false) {
        els.previewStatus.textContent = message;
        els.previewStatus.classList.toggle("is-error", isError);
    }

    function mergeWithDefaults(base, saved) {
        const merged = clone(base);
        if (!saved || typeof saved !== "object") {
            return merged;
        }
        for (const key of Object.keys(merged)) {
            if (key === "colors" && saved.colors && typeof saved.colors === "object") {
                merged.colors = { ...merged.colors, ...saved.colors };
            } else if (key === "rows" && Array.isArray(saved.rows)) {
                merged.rows = clone(saved.rows);
            } else if (saved[key] !== undefined && typeof saved[key] === typeof merged[key]) {
                merged[key] = saved[key];
            }
        }
        return merged;
    }

    function saveState() {
        if (!state) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Ignore storage quota errors
        }
    }

    function requestLivePreview() {
        saveState();
        if (previewInFlight) {
            previewQueued = true;
            return;
        }
        renderLivePreview();
    }

    async function renderLivePreview(statusOverride = null) {
        if (!state) return;
        previewInFlight = true;
        previewQueued = false;

        try {
            const response = await fetch(urls.svg, {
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
                const w = svgEl.getAttribute("width") || "?";
                const h = svgEl.getAttribute("height") || "?";
                els.previewDims.textContent = `${w} × ${h} px`;
            }
            setPreviewStatus(statusOverride || "100% local · auto-saved in browser");
        } catch (err) {
            setPreviewStatus((err && err.message) || "Preview error", true);
        } finally {
            previewInFlight = false;
            if (previewQueued) {
                previewQueued = false;
                renderLivePreview();
            }
        }
    }

    function requestAsciiConversion() {
        if (!currentImageFile) return;
        if (asciiInFlight) {
            asciiQueued = true;
            return;
        }
        convertCurrentImage();
    }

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

        setAsciiStatus("Converting image in memory...");
        try {
            const response = await fetch(urls.ascii, {
                method: "POST",
                headers: {
                    "X-CSRFToken": getCsrfToken(),
                },
                body: formData,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || `Conversion failed (${response.status})`);
            }
            if (currentImageFile !== targetFile) {
                return;
            }
            state.ascii_art = data.ascii;
            state.show_ascii = true;
            els.showAsciiInput.checked = true;
            els.asciiArtInput.value = data.ascii;
            const bgNote =
                data.bg_removal_used === "none"
                    ? "bg: kept"
                    : `bg: ${data.bg_removal_used}`;
            setAsciiStatus(`ASCII ${data.width}×${data.height} chars (${bgNote})`);
            requestLivePreview();
        } catch (err) {
            if (currentImageFile === targetFile) {
                setAsciiStatus((err && err.message) || "Image conversion failed", true);
            }
        } finally {
            asciiInFlight = false;
            if (asciiQueued && currentImageFile) {
                asciiQueued = false;
                convertCurrentImage();
            }
        }
    }

    function setSelectedFile(file) {
        if (!file) return;
        currentImageFile = file;
        const sizeKb = Math.max(1, Math.round(file.size / 1024));
        els.fileMeta.textContent = `${file.name} (${sizeKb} KB)`;
        els.fileActionsRow.hidden = false;
        convertCurrentImage();
    }

    function clearSelectedFile() {
        currentImageFile = null;
        asciiQueued = false;
        els.imageFileInput.value = "";
        els.fileMeta.textContent = "Processed in memory only (max 10 MB)";
        els.fileActionsRow.hidden = true;
        setAsciiStatus("");
    }

    function resetAllToDefaults() {
        if (!defaultsConfig) return;
        localStorage.removeItem(STORAGE_KEY);
        clearSelectedFile();

        els.asciiWidthInput.value = "44";
        els.asciiWidthVal.textContent = "44";
        els.aspectRatioInput.value = "0.50";
        els.aspectRatioVal.textContent = "0.50";
        els.charsetPresetSelect.value = "classic";
        els.customCharsetInput.value = "";
        els.brightnessInput.value = "1.00";
        els.brightnessVal.textContent = "1.00";
        els.contrastInput.value = "1.00";
        els.contrastVal.textContent = "1.00";
        els.invertInput.checked = false;
        els.removeBgInput.checked = false;
        els.bgToleranceInput.value = "38";
        els.bgToleranceVal.textContent = "38";
        els.bgThresholdInput.value = "0";
        els.bgThresholdVal.textContent = "0";
        els.bgCutoffModeInput.value = "dark";
        els.trimEmptyInput.checked = true;
        els.pngScaleSelect.value = "2";

        state = clone(defaultsConfig);
        syncControlsFromState();
        saveState();
        if (previewInFlight) {
            previewQueued = true;
        } else {
            renderLivePreview("Reset to initial defaults");
        }
    }

    function renderRowsEditor() {
        const container = els.rowsList;
        container.innerHTML = "";

        state.rows.forEach((row, index) => {
            const wrapper = document.createElement("div");
            wrapper.className = "row-item";

            const head = document.createElement("div");
            head.className = "row-item-head";

            const typeLabel = document.createElement("span");
            typeLabel.className = "row-item-type";
            typeLabel.textContent =
                row.type === "spacer"
                    ? "Spacer"
                    : row.type === "text"
                      ? "Text row"
                      : "Key : Value";

            const controls = document.createElement("div");
            controls.className = "inline-actions";

            const upBtn = document.createElement("button");
            upBtn.type = "button";
            upBtn.className = "btn btn-icon";
            upBtn.textContent = "↑";
            upBtn.title = "Move up";
            upBtn.disabled = index === 0;
            upBtn.addEventListener("click", () => {
                if (index === 0) return;
                const copy = state.rows[index - 1];
                state.rows[index - 1] = state.rows[index];
                state.rows[index] = copy;
                renderRowsEditor();
                requestLivePreview();
            });

            const downBtn = document.createElement("button");
            downBtn.type = "button";
            downBtn.className = "btn btn-icon";
            downBtn.textContent = "↓";
            downBtn.title = "Move down";
            downBtn.disabled = index === state.rows.length - 1;
            downBtn.addEventListener("click", () => {
                if (index >= state.rows.length - 1) return;
                const copy = state.rows[index + 1];
                state.rows[index + 1] = state.rows[index];
                state.rows[index] = copy;
                renderRowsEditor();
                requestLivePreview();
            });

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn btn-icon btn-danger";
            delBtn.textContent = "×";
            delBtn.title = "Remove row";
            delBtn.addEventListener("click", () => {
                state.rows.splice(index, 1);
                renderRowsEditor();
                requestLivePreview();
            });

            controls.append(upBtn, downBtn, delBtn);
            head.append(typeLabel, controls);
            wrapper.appendChild(head);

            if (row.type === "text") {
                const textInput = document.createElement("input");
                textInput.type = "text";
                textInput.placeholder = "Plain text line";
                textInput.value = row.text || "";
                textInput.addEventListener("input", () => {
                    row.text = textInput.value;
                    requestLivePreview();
                });
                wrapper.appendChild(textInput);
            } else if (row.type !== "spacer") {
                const grid = document.createElement("div");
                grid.className = "row-item-fields";

                const keyInput = document.createElement("input");
                keyInput.type = "text";
                keyInput.placeholder = "Key";
                keyInput.value = row.key || "";
                keyInput.addEventListener("input", () => {
                    row.key = keyInput.value;
                    requestLivePreview();
                });

                const valInput = document.createElement("input");
                valInput.type = "text";
                valInput.placeholder = "Value";
                valInput.value = row.value || "";
                valInput.addEventListener("input", () => {
                    row.value = valInput.value;
                    requestLivePreview();
                });

                grid.append(keyInput, valInput);
                wrapper.appendChild(grid);
            }

            container.appendChild(wrapper);
        });
    }

    function renderThemesGrid() {
        els.themesGrid.innerHTML = "";
        Object.entries(themes).forEach(([key, palette]) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "theme-btn" + (state.theme === key ? " is-active" : "");
            btn.dataset.themeKey = key;

            const nameSpan = document.createElement("span");
            nameSpan.textContent = THEME_LABELS[key] || key;

            const swatches = document.createElement("span");
            swatches.className = "theme-swatches";
            ["bg", "key", "value"].forEach((colorKey) => {
                const sw = document.createElement("span");
                sw.className = "theme-swatch";
                sw.style.backgroundColor = palette[colorKey] || "#000";
                swatches.appendChild(sw);
            });

            btn.append(nameSpan, swatches);
            btn.addEventListener("click", () => {
                state.theme = key;
                state.colors = { ...palette };
                syncThemeButtons();
                renderColorsList();
                requestLivePreview();
            });
            els.themesGrid.appendChild(btn);
        });
    }

    function syncThemeButtons() {
        els.themesGrid.querySelectorAll(".theme-btn").forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.themeKey === state.theme);
        });
    }

    function renderColorsList() {
        els.colorsList.innerHTML = "";
        COLOR_LABELS.forEach(([key, labelText]) => {
            const row = document.createElement("div");
            row.className = "color-row";

            const label = document.createElement("label");
            label.textContent = labelText;

            const current = state.colors[key] || "#ffffff";
            const picker = document.createElement("input");
            picker.type = "color";
            picker.value = current.length === 7 ? current : "#ffffff";

            const hexInput = document.createElement("input");
            hexInput.type = "text";
            hexInput.value = current;
            hexInput.maxLength = 9;

            picker.addEventListener("input", () => {
                state.colors[key] = picker.value;
                hexInput.value = picker.value;
                requestLivePreview();
            });

            hexInput.addEventListener("input", () => {
                const val = hexInput.value.trim();
                if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                    state.colors[key] = val;
                    picker.value = val;
                    requestLivePreview();
                } else if (/^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?$/.test(val)) {
                    state.colors[key] = val;
                    requestLivePreview();
                }
            });

            row.append(label, picker, hexInput);
            els.colorsList.appendChild(row);
        });
    }

    function syncControlsFromState() {
        els.showAsciiInput.checked = Boolean(state.show_ascii);
        els.asciiArtInput.value = state.ascii_art || "";

        els.showHeaderInput.checked = Boolean(state.show_header);
        els.headerSpacerInput.checked = Boolean(state.header_spacer);
        els.headerUserInput.value = state.header_user || "";
        els.headerHostInput.value = state.header_host || "";
        els.headerAtInput.value = state.header_at || "";
        els.headerRuleCharInput.value = state.header_rule_char || "";

        els.keySuffixInput.value = state.key_suffix || "";
        els.dotCharInput.value = state.dot_char || ".";
        els.minDotsInput.value = String(state.min_dots ?? 2);

        els.fontFamilySelect.value = state.font_family || "system";
        els.fontSizeInput.value = String(state.font_size ?? 14);
        els.fontSizeVal.textContent = String(state.font_size ?? 14);

        const lh = Number(state.line_height ?? 1.45);
        els.lineHeightInput.value = lh.toFixed(2);
        els.lineHeightVal.textContent = lh.toFixed(2);

        els.rightWidthInput.value = String(state.right_width ?? 48);
        els.rightWidthVal.textContent = String(state.right_width ?? 48);

        els.columnGapInput.value = String(state.column_gap ?? 3);
        els.columnGapVal.textContent = String(state.column_gap ?? 3);

        els.verticalAlignSelect.value = state.vertical_align || "center";
        els.dividerCharInput.value = state.divider_char || ".";
        els.showDividerInput.checked = Boolean(state.show_divider);

        els.paddingXInput.value = String(state.padding_x ?? 28);
        els.paddingXVal.textContent = String(state.padding_x ?? 28);

        els.paddingYInput.value = String(state.padding_y ?? 24);
        els.paddingYVal.textContent = String(state.padding_y ?? 24);

        els.borderRadiusInput.value = String(state.border_radius ?? 16);
        els.borderRadiusVal.textContent = String(state.border_radius ?? 16);

        els.borderWidthInput.value = String(state.border_width ?? 0);
        els.borderWidthVal.textContent = String(state.border_width ?? 0);

        renderRowsEditor();
        renderThemesGrid();
        renderColorsList();
    }

    function bindRangeWithLabel(inputEl, labelEl, formatter, onValue) {
        inputEl.addEventListener("input", () => {
            const val = formatter(inputEl.value);
            labelEl.textContent = val;
            onValue(inputEl.value);
        });
    }

    function bindEvents() {
        // Tabs
        els.tabs.forEach((btn) => {
            btn.addEventListener("click", () => {
                const target = btn.dataset.tab;
                els.tabs.forEach((tab) => {
                    const active = tab === btn;
                    tab.classList.toggle("is-active", active);
                    tab.setAttribute("aria-selected", String(active));
                });
                els.panels.forEach((panel) => {
                    panel.classList.toggle("is-active", panel.dataset.panel === target);
                });
            });
        });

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
            const file = e.dataTransfer && e.dataTransfer.files[0];
            if (file) setSelectedFile(file);
        });
        els.imageFileInput.addEventListener("change", () => {
            const file = els.imageFileInput.files && els.imageFileInput.files[0];
            if (file) setSelectedFile(file);
        });
        els.reconvertBtn.addEventListener("click", () => convertCurrentImage());
        els.clearImageBtn.addEventListener("click", () => clearSelectedFile());

        // ASCII conversion controls
        els.showAsciiInput.addEventListener("change", () => {
            state.show_ascii = els.showAsciiInput.checked;
            requestLivePreview();
        });
        els.asciiArtInput.addEventListener("input", () => {
            state.ascii_art = els.asciiArtInput.value;
            requestLivePreview();
        });

        bindRangeWithLabel(els.asciiWidthInput, els.asciiWidthVal, String, () =>
            requestAsciiConversion()
        );
        bindRangeWithLabel(
            els.aspectRatioInput,
            els.aspectRatioVal,
            (v) => Number(v).toFixed(2),
            () => requestAsciiConversion()
        );
        bindRangeWithLabel(
            els.brightnessInput,
            els.brightnessVal,
            (v) => Number(v).toFixed(2),
            () => requestAsciiConversion()
        );
        bindRangeWithLabel(
            els.contrastInput,
            els.contrastVal,
            (v) => Number(v).toFixed(2),
            () => requestAsciiConversion()
        );
        bindRangeWithLabel(els.bgToleranceInput, els.bgToleranceVal, String, () =>
            requestAsciiConversion()
        );
        bindRangeWithLabel(els.bgThresholdInput, els.bgThresholdVal, String, () =>
            requestAsciiConversion()
        );

        [
            els.charsetPresetSelect,
            els.bgCutoffModeInput,
            els.invertInput,
            els.removeBgInput,
            els.trimEmptyInput,
        ].forEach((el) => {
            el.addEventListener("change", () => requestAsciiConversion());
        });
        els.customCharsetInput.addEventListener("input", () =>
            requestAsciiConversion()
        );

        // Content controls
        els.showHeaderInput.addEventListener("change", () => {
            state.show_header = els.showHeaderInput.checked;
            requestLivePreview();
        });
        els.headerSpacerInput.addEventListener("change", () => {
            state.header_spacer = els.headerSpacerInput.checked;
            requestLivePreview();
        });
        els.headerUserInput.addEventListener("input", () => {
            state.header_user = els.headerUserInput.value;
            requestLivePreview();
        });
        els.headerHostInput.addEventListener("input", () => {
            state.header_host = els.headerHostInput.value;
            requestLivePreview();
        });
        els.headerAtInput.addEventListener("input", () => {
            state.header_at = els.headerAtInput.value;
            requestLivePreview();
        });
        els.headerRuleCharInput.addEventListener("input", () => {
            state.header_rule_char = els.headerRuleCharInput.value;
            requestLivePreview();
        });

        els.addItemRowBtn.addEventListener("click", () => {
            state.rows.push({ type: "item", key: "Field", value: "Value" });
            renderRowsEditor();
            requestLivePreview();
        });
        els.addSpacerRowBtn.addEventListener("click", () => {
            state.rows.push({ type: "spacer" });
            renderRowsEditor();
            requestLivePreview();
        });
        els.addTextRowBtn.addEventListener("click", () => {
            state.rows.push({ type: "text", text: "Custom note" });
            renderRowsEditor();
            requestLivePreview();
        });

        els.keySuffixInput.addEventListener("input", () => {
            state.key_suffix = els.keySuffixInput.value;
            requestLivePreview();
        });
        els.dotCharInput.addEventListener("input", () => {
            if (els.dotCharInput.value) {
                state.dot_char = els.dotCharInput.value[0];
                requestLivePreview();
            }
        });
        els.minDotsInput.addEventListener("input", () => {
            state.min_dots = Number(els.minDotsInput.value) || 2;
            requestLivePreview();
        });

        // Layout controls
        els.fontFamilySelect.addEventListener("change", () => {
            state.font_family = els.fontFamilySelect.value;
            requestLivePreview();
        });
        bindRangeWithLabel(els.fontSizeInput, els.fontSizeVal, String, (v) => {
            state.font_size = Number(v);
            requestLivePreview();
        });
        bindRangeWithLabel(
            els.lineHeightInput,
            els.lineHeightVal,
            (v) => Number(v).toFixed(2),
            (v) => {
                state.line_height = Number(v);
                requestLivePreview();
            }
        );
        bindRangeWithLabel(els.rightWidthInput, els.rightWidthVal, String, (v) => {
            state.right_width = Number(v);
            requestLivePreview();
        });
        bindRangeWithLabel(els.columnGapInput, els.columnGapVal, String, (v) => {
            state.column_gap = Number(v);
            requestLivePreview();
        });
        els.verticalAlignSelect.addEventListener("change", () => {
            state.vertical_align = els.verticalAlignSelect.value;
            requestLivePreview();
        });
        els.dividerCharInput.addEventListener("input", () => {
            state.divider_char = els.dividerCharInput.value;
            requestLivePreview();
        });
        els.showDividerInput.addEventListener("change", () => {
            state.show_divider = els.showDividerInput.checked;
            requestLivePreview();
        });
        bindRangeWithLabel(els.paddingXInput, els.paddingXVal, String, (v) => {
            state.padding_x = Number(v);
            requestLivePreview();
        });
        bindRangeWithLabel(els.paddingYInput, els.paddingYVal, String, (v) => {
            state.padding_y = Number(v);
            requestLivePreview();
        });
        bindRangeWithLabel(els.borderRadiusInput, els.borderRadiusVal, String, (v) => {
            state.border_radius = Number(v);
            requestLivePreview();
        });
        bindRangeWithLabel(els.borderWidthInput, els.borderWidthVal, String, (v) => {
            state.border_width = Number(v);
            requestLivePreview();
        });

        // Top actions
        els.downloadSvgBtn.addEventListener("click", () =>
            downloadCard(`${urls.svg}?download=1`, "profile-card.svg")
        );
        els.downloadPngBtn.addEventListener("click", () => {
            const scale = els.pngScaleSelect.value || "2";
            downloadCard(`${urls.png}?download=1&scale=${encodeURIComponent(scale)}`, "profile-card.png");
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
                setPreviewStatus("Clipboard copy blocked by browser", true);
            }
        });

        els.exportJsonBtn.addEventListener("click", () => {
            if (!state) return;
            const blob = new Blob([JSON.stringify(state, null, 2)], {
                type: "application/json",
            });
            triggerDownload(blob, "profile-card-config.json");
        });

        els.importJsonBtn.addEventListener("click", () =>
            els.importJsonInput.click()
        );
        els.importJsonInput.addEventListener("change", async () => {
            const file = els.importJsonInput.files && els.importJsonInput.files[0];
            if (!file) return;
            try {
                const text = await file.text();
                const parsed = JSON.parse(text);
                state = mergeWithDefaults(defaultsConfig, parsed);
                syncControlsFromState();
                requestLivePreview();
                setPreviewStatus("Config imported locally");
            } catch {
                setPreviewStatus("Invalid JSON config file", true);
            } finally {
                els.importJsonInput.value = "";
            }
        });

        els.resetBtn.addEventListener("click", resetAllToDefaults);
    }

    function triggerDownload(blob, filename) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }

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
            const blob = await response.blob();
            triggerDownload(blob, filename);
        } catch (err) {
            setPreviewStatus(err.message || "Export failed", true);
        }
    }

    async function init() {
        try {
            const [defaultsResp, presetsResp] = await Promise.all([
                fetch(urls.defaults),
                fetch(urls.presets),
            ]);
            if (!defaultsResp.ok || !presetsResp.ok) {
                throw new Error("Failed to load editor configuration.");
            }
            const defaultsData = await defaultsResp.json();
            const presetsData = await presetsResp.json();

            defaultsConfig = defaultsData.config;
            themes = defaultsData.themes || {};
            fontFamilies = defaultsData.font_families || {};
            charsetPresets = presetsData.presets || {};
            aiBgAvailable = Boolean(presetsData.ai_bg_available);

            els.bgMethodBadge.textContent = aiBgAvailable ? "ai + smart" : "smart local";

            els.charsetPresetSelect.innerHTML = "";
            Object.keys(charsetPresets).forEach((key) => {
                const opt = document.createElement("option");
                opt.value = key;
                opt.textContent = key;
                els.charsetPresetSelect.appendChild(opt);
            });

            els.fontFamilySelect.innerHTML = "";
            Object.keys(fontFamilies).forEach((key) => {
                const opt = document.createElement("option");
                opt.value = key;
                opt.textContent = FONT_LABELS[key] || key;
                els.fontFamilySelect.appendChild(opt);
            });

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
            renderLivePreview();
        } catch (err) {
            els.previewMount.innerHTML = `<p class="canvas-note">${
                err.message || "Initialization failed"
            }</p>`;
        }
    }

    init();
})();
