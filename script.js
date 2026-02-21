(() => {
  "use strict";

  const constants = {
    storageKey: "statusReportMakerStateV1",
    minKeyWidth: 10,
    copyStatusDurationMs: 1200,
    borderChar: "─",
    headerFormatPrefix: "",
    headerFormatSuffix: "",
    defaultReportPrefix: "Diagnostic Report ",
    defaultSectionTitle: "New Section",
    defaultFieldKey: "New_Key",
    defaultFieldValue: "VALUE",
    defaultReportFieldKey: "Key",
    defaultReportFieldValue: "VALUE",
    defaultDownloadFileName: "system_status_report.txt"
  };

  const dom = {
    sysNameInput: document.getElementById("sysNameInput"),
    sysTitleInput: document.getElementById("sysTitleInput"),
    introLineInput: document.getElementById("introLineInput"),
    footerLeftInput: document.getElementById("footerLeftInput"),
    footerDateInput: document.getElementById("footerDateInput"),

    itemsRoot: document.getElementById("itemsRoot"),
    outputPre: document.getElementById("outputPre"),

    addReportButton: document.getElementById("addReportButton"),
    addSectionButton: document.getElementById("addSectionButton"),
    copyButton: document.getElementById("copyButton"),
    downloadButton: document.getElementById("downloadButton"),
    resetButton: document.getElementById("resetButton"),
    copyStatus: document.getElementById("copyStatus")
  };

  function createExampleState() {
    return {
      sysName: "nameHere",
      sysTitle: "SYSTEM STATUS REPORT",
      introLine: "Initiating Low-Power Emotional Maintenance Mode...",
      footerLeft: "© name OS : name Edition",
      footerDate: "(date)",
      items: [
        {
          type: "report",
          title: "Diagnostic Report 1",
          fields: [
            { key: "Mood", value: "LOW" },
            { key: "Energy", value: "10%" },
            { key: "Social Energy", value: "15%" }
          ]
        },
        {
          type: "report",
          title: "Diagnostic Report 2",
          fields: [
            { key: "State", value: "EXHAUSTED" },
            { key: "Brain Process", value: "SLOW" }
          ]
        },
        {
          type: "section",
          title: "Environmental Scan",
          fields: [{ key: "Stress Detected", value: "YES" }],
          note: ""
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(constants.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(constants.storageKey, JSON.stringify(state));
    } catch {}
  }

  function repeatChar(char, count) {
    return char.repeat(Math.max(0, count));
  }

  function padRight(text, width) {
    const safeText = String(text ?? "");
    if (safeText.length >= width) return safeText;
    return safeText + repeatChar(" ", width - safeText.length);
  }

  function getMaxKeyWidth(items) {
    let maxWidth = 0;
    for (const item of items) {
      
      const fields = Array.isArray(item.fields) ? item.fields : [];
      
      for (const field of fields) {
        maxWidth = Math.max(maxWidth, String(field.key ?? "").length);
      }
    }
    return Math.max(maxWidth, constants.minKeyWidth);
  }

  function buildOutputLines(state) {
    const items = Array.isArray(state.items) ? state.items : [];
    const keyWidth = getMaxKeyWidth(items);

    const headerLine = `${state.sysName ?? ""}: ${state.sysTitle ?? ""} `;
    const footerLine = `${state.footerLeft ?? ""} ${state.footerDate ?? ""}`.trim();

    const lines = [];
    lines.push(headerLine);
    lines.push(state.introLine ?? "");
    lines.push("");

    for (const item of items) {
      const title = item.title ?? (item.type === "report" ? "Diagnostic Report" : "Section");
      lines.push(`[ ${title} ]`);

      const fields = Array.isArray(item.fields) ? item.fields : [];
      
      for (const field of fields) {
        const keyText = padRight(field.key, keyWidth);
        const valueText = String(field.value ?? "");
        lines.push(`${keyText}  ${valueText}`);
      }

      if (item.type === "section" && item.note) {
        lines.push("");
        
        const noteLines = String(item.note).split("\n");
        for (const noteLine of noteLines) lines.push(noteLine);
      }

      lines.push("");
    }

    lines.push(footerLine);
    return lines;
  }

  function computeBorderLength(lines) {
    let maxLen = 0;
    
    for (const line of lines) {
      maxLen = Math.max(maxLen, String(line ?? "").length);
    }
    return maxLen;
  }

  function buildOutput(state) {
    const contentLines = buildOutputLines(state);

    const borderLength = computeBorderLength(contentLines);
    const borderLine = repeatChar(constants.borderChar, borderLength);

    const headerLine = contentLines[0] ?? "";
    const introAndBody = contentLines.slice(1, -1);
    const footerLine = contentLines[contentLines.length - 1] ?? "";

    const finalLines = [];
    finalLines.push(borderLine);
    finalLines.push(headerLine);
    finalLines.push(borderLine);
    finalLines.push(...introAndBody);
    finalLines.push(borderLine);
    finalLines.push(footerLine);
    finalLines.push(borderLine);

    return finalLines.join("\n");
  }

  function setCopyStatus(text) {
    dom.copyStatus.textContent = text;
    if (!text) return;
    window.setTimeout(() => {dom.copyStatus.textContent = ""}, constants.copyStatusDurationMs);
  }

  function downloadTextFile(fileName, text) {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function createButton(label, className, title, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (className) button.className = className;
    if (title) button.title = title;
    button.addEventListener("click", onClick);
    return button;
  }

  function sync(state, options = {}) {
    const shouldRenderItems = options.shouldRenderItems ?? false;

    state.sysName    = dom.sysNameInput.value;
    state.sysTitle   = dom.sysTitleInput.value;
    state.introLine  = dom.introLineInput.value;
    state.footerLeft = dom.footerLeftInput.value;
    state.footerDate = dom.footerDateInput.value;

    dom.outputPre.textContent = buildOutput(state);

    if (shouldRenderItems) {
      renderItems(state);
    }

    saveState(state);
  }

  function renderItems(state) {
    dom.itemsRoot.innerHTML = "";

    state.items.forEach((item, itemIndex) => {
      const itemCard = document.createElement("div");
      itemCard.className = "itemCard";

      const itemHeader = document.createElement("div");
      itemHeader.className = "itemHeader";

      const left = document.createElement("div");
      left.style.flex = "1";

      const pill = document.createElement("span");
      pill.className = "pill";
      pill.textContent = item.type === "report" ? "Diagnostic Report" : "Section";
      left.appendChild(pill);

      const titleLabel = document.createElement("label");
      titleLabel.textContent = "Title";
      left.appendChild(titleLabel);

      const titleInput = document.createElement("input");
      titleInput.value = item.title ?? "";
      titleInput.addEventListener("input", () => {
        item.title = titleInput.value;
        sync(state);
      });
      left.appendChild(titleInput);

      itemHeader.appendChild(left);

      const controls = document.createElement("div");
      controls.style.display = "flex";
      controls.style.gap = "8px";
      controls.style.alignItems = "center";

      const moveUpButton = createButton("↑", "secondary iconButton", "Move up", () => {
        if (itemIndex === 0) return;
        
        const temp = state.items[itemIndex - 1];
        state.items[itemIndex - 1] = state.items[itemIndex];
        state.items[itemIndex] = temp;

        sync(state, { shouldRenderItems: true });
      });
      moveUpButton.disabled = itemIndex === 0;

      const moveDownButton = createButton("↓", "secondary iconButton", "Move down", () => {
        if (itemIndex === state.items.length - 1) return;
        
        const temp = state.items[itemIndex + 1];
        state.items[itemIndex + 1] = state.items[itemIndex];
        state.items[itemIndex] = temp;
        sync(state, { shouldRenderItems: true });
      });
      moveDownButton.disabled = itemIndex === state.items.length - 1;

      const deleteButton = createButton("✕", "danger iconButton", "Delete item", () => {
        state.items.splice(itemIndex, 1);
        sync(state, { shouldRenderItems: true });
      });

      controls.appendChild(moveUpButton);
      controls.appendChild(moveDownButton);
      controls.appendChild(deleteButton);
      itemHeader.appendChild(controls);

      itemCard.appendChild(itemHeader);

      const fields = Array.isArray(item.fields) ? item.fields : (item.fields = []);

      fields.forEach((field, fieldIndex) => {
        const row = document.createElement("div");
        row.className = "fieldRow";

        const keyInput = document.createElement("input");
        keyInput.placeholder = "Key (e.g. Mood)";
        keyInput.value = field.key ?? "";
        keyInput.addEventListener("input", () => {
          field.key = keyInput.value;
          sync(state);
        });

        const valueInput = document.createElement("input");
        valueInput.placeholder = "Value (e.g. LOW)";
        valueInput.value = field.value ?? "";
        valueInput.addEventListener("input", () => {
          field.value = valueInput.value;
          sync(state);
        });

        const removeFieldButton = createButton("-", "secondary iconButton", "Remove field", () => {
          fields.splice(fieldIndex, 1);
          sync(state, { shouldRenderItems: true });
        });

        row.appendChild(keyInput);
        row.appendChild(valueInput);
        row.appendChild(removeFieldButton);
        itemCard.appendChild(row);
      });

      const addFieldRow = document.createElement("div");
      addFieldRow.className = "btns";
      addFieldRow.style.marginTop = "10px";

      const addFieldButton = createButton("+ Add field", "secondary", "", () => {
        fields.push({ key: constants.defaultFieldKey, value: constants.defaultFieldValue });
        sync(state, { shouldRenderItems: true });
      });

      addFieldRow.appendChild(addFieldButton);
      itemCard.appendChild(addFieldRow);

      if (item.type === "section") {
        const noteLabel = document.createElement("label");
        noteLabel.textContent = "Note lines (optional)";
        itemCard.appendChild(noteLabel);

        const noteTextarea = document.createElement("textarea");
        noteTextarea.placeholder = "Extra lines shown under this section..";
        noteTextarea.value = item.note ?? "";
        noteTextarea.addEventListener("input", () => {
          item.note = noteTextarea.value;
          sync(state);
        });

        itemCard.appendChild(noteTextarea);
      }

      dom.itemsRoot.appendChild(itemCard);
    });
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
     
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
        return true;
      } catch {
        return false;
      }
    }
  }

  function countReports(state) {
    return state.items.filter((item) => item.type === "report").length;
  }

  function wireEvents(state) {
    const inputs = [
      dom.sysNameInput,
      dom.sysTitleInput,
      dom.introLineInput,
      dom.footerLeftInput,
      dom.footerDateInput
    ];

    for (const input of inputs) {
      input.addEventListener("input", () => {
        sync(state);
      });
    }

    dom.addReportButton.addEventListener("click", () => {
      const nextNumber = countReports(state) + 1;
      state.items.push({
        type: "report",
        title: `${constants.defaultReportPrefix}${nextNumber}`,
        fields: [{ key: constants.defaultReportFieldKey, value: constants.defaultReportFieldValue }]
      });

      sync(state, { shouldRenderItems: true });
    });

    dom.addSectionButton.addEventListener("click", () => {
      state.items.push({
        type: "section",
        title: constants.defaultSectionTitle,
        fields: [{ key: constants.defaultReportFieldKey, value: constants.defaultReportFieldValue }],
        note: ""
      });

      sync(state, { shouldRenderItems: true });
    });

    dom.copyButton.addEventListener("click", async () => {
      const text = buildOutput(state);
      const ok = await copyToClipboard(text);
      setCopyStatus(ok ? "Copied!" : "Copy failed (browser blocked clipboard).");
    });

    dom.downloadButton.addEventListener("click", () => {
      downloadTextFile(constants.defaultDownloadFileName, buildOutput(state));
    });

    dom.resetButton.addEventListener("click", () => {
      const fresh = createExampleState();
      hydrateInputs(fresh);

      state.sysName = fresh.sysName;
      state.sysTitle = fresh.sysTitle;
      state.introLine = fresh.introLine;
      state.footerLeft = fresh.footerLeft;
      state.footerDate = fresh.footerDate;
      state.items = fresh.items;

      sync(state, { shouldRenderItems: true });
    });
  }

  function hydrateInputs(state) {
    dom.sysNameInput.value = state.sysName ?? "";
    dom.sysTitleInput.value = state.sysTitle ?? "";
    dom.introLineInput.value = state.introLine ?? "";
    dom.footerLeftInput.value = state.footerLeft ?? "";
    dom.footerDateInput.value = state.footerDate ?? "";
  }

  function init() {
    const loadedState = loadState();
    const state = loadedState ?? createExampleState();

    hydrateInputs(state);
    dom.outputPre.textContent = buildOutput(state);
    renderItems(state);
    wireEvents(state);
    saveState(state);
  }

  init();
})();