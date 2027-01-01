const EXCALIDRAW_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    B: "#6366f1",
    A: "#10b981",
    P: "#f59e0b",
    T: "#ef4444",
  },
  frames: [
    [
      "................",
      ".BBBBBBBBBB.....",
      ".B........B..PP.",
      ".B..AAAA..B.PPP.",
      ".B..A..A..BPPP..",
      ".B..AAAA..PPP...",
      ".B.......PPP....",
      ".B......PPP.....",
      ".B.....PPP.B....",
      ".B....TT...B....",
      ".B...TT....B....",
      ".B.........B....",
      ".BBBBBBBBBBB....",
      "................",
      "................",
      "................",
    ],
  ],
};

const DEFAULT_FOLDER = "Drawings";
const EXCALIDRAW_SOURCE = "https://sophia-notes.pages.dev";

const SEMANTIC_TO_HEX = {
  ink: "#1e1e1e",
  crimson: "#e03131",
  tangerine: "#f08c00",
  amber: "#fab005",
  emerald: "#2f9e44",
  ocean: "#1971c2",
  accent: "#6741d9",
};

const SEMANTIC_TO_TINT = {
  ink: "#e9ecef",
  crimson: "#ffe3e3",
  tangerine: "#ffe8cc",
  amber: "#fff3bf",
  emerald: "#d3f9d8",
  ocean: "#d0ebff",
  accent: "#e5dbff",
};

function createEmptySceneJson() {
  return JSON.stringify(
    {
      type: "excalidraw",
      version: 2,
      source: EXCALIDRAW_SOURCE,
      elements: [],
      appState: {
        viewBackgroundColor: "#ffffff",
        gridSize: 20,
      },
      files: {},
    },
    null,
    2,
  );
}

function isExcalidrawFilePath(filePath) {
  const lower = String(filePath || "").toLowerCase();
  return lower.endsWith(".excalidraw") || lower.endsWith(".excalidraw.md");
}

function sanitizeVaultDrawingPath(rawPath, defaultFolder, useMarkdownWrapper) {
  const ext = useMarkdownWrapper ? ".excalidraw.md" : ".excalidraw";
  const cleaned = String(rawPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\.\.+/g, "");
  if (!cleaned) {
    const folder = String(defaultFolder || DEFAULT_FOLDER)
      .trim()
      .replace(/^\/+|\/+$/g, "");
    return folder ? `${folder}/Untitled${ext}` : `Untitled${ext}`;
  }
  const lower = cleaned.toLowerCase();
  if (lower.endsWith(".excalidraw") || lower.endsWith(".excalidraw.md")) {
    return cleaned;
  }
  if (lower.endsWith(".md")) {
    return `${cleaned.slice(0, -3)}.excalidraw.md`;
  }
  return `${cleaned}${ext}`;
}

function toSvgVaultPath(drawingPath) {
  if (/\.excalidraw\.md$/i.test(drawingPath)) {
    return drawingPath.replace(/\.excalidraw\.md$/i, ".svg");
  }
  if (/\.excalidraw$/i.test(drawingPath)) {
    return drawingPath.replace(/\.excalidraw$/i, ".svg");
  }
  return `${drawingPath}.svg`;
}

function resolveHexStroke(color) {
  if (!color || color === "transparent") return "transparent";
  const key = String(color).trim().toLowerCase();
  return SEMANTIC_TO_HEX[key] || color;
}

function resolveHexFill(bgColor) {
  if (!bgColor || bgColor === "transparent" || bgColor === "none") {
    return "transparent";
  }
  const clean = String(bgColor).trim().toLowerCase();
  if (clean.startsWith("tint:")) {
    const key = clean.slice("tint:".length);
    return SEMANTIC_TO_TINT[key] || "transparent";
  }
  return SEMANTIC_TO_TINT[clean] || bgColor;
}

function normalizeSceneForVault(rawSceneJson) {
  let parsed;
  try {
    parsed = JSON.parse(rawSceneJson || "");
  } catch {
    parsed = null;
  }
  const elements = Array.isArray(parsed?.elements)
    ? parsed.elements
        .filter((el) => el && typeof el === "object" && !el.isDeleted)
        .map((el) => ({
          ...el,
          strokeColor: resolveHexStroke(el.strokeColor || "ink"),
          backgroundColor: resolveHexFill(el.backgroundColor || "transparent"),
        }))
    : [];
  const normalized = {
    type: "excalidraw",
    version: 2,
    source:
      typeof parsed?.source === "string" ? parsed.source : EXCALIDRAW_SOURCE,
    elements,
    appState: {
      viewBackgroundColor: "#ffffff",
      gridSize: 20,
      ...(parsed?.appState && typeof parsed.appState === "object"
        ? parsed.appState
        : {}),
    },
    files:
      parsed?.files && typeof parsed.files === "object" ? parsed.files : {},
  };
  return {
    json: `${JSON.stringify(normalized, null, 2)}\n`,
    scene: normalized,
    elementCount: elements.length,
  };
}

function extractSceneJsonFromFile(rawContent, filePath) {
  const text = String(rawContent || "").trim();
  if (!text) return createEmptySceneJson();
  if (String(filePath || "").toLowerCase().endsWith(".excalidraw.md")) {
    const fenced = text.match(/```(?:json|excalidraw)\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return fenced[1].trim();
    }
  }
  return text;
}

function wrapSceneAsMarkdown(drawingPath, normalizedJson, scene) {
  const fileName = drawingPath.split("/").pop() || "Drawing";
  const title = fileName.replace(/\.excalidraw(\.md)?$/i, "");
  const textElements = (scene.elements || [])
    .filter((el) => el.type === "text" && typeof el.text === "string" && el.text.trim())
    .map((el) => `- ${el.text.trim().replace(/\r?\n/g, " ")}`);
  const textSection =
    textElements.length > 0
      ? `\n## Text Elements\n${textElements.join("\n")}\n`
      : "";
  return [
    "---",
    "excalidraw-plugin: parsed",
    "tags: [excalidraw]",
    "---",
    `# ${title}`,
    textSection,
    "## Drawing",
    "```json",
    normalizedJson.trim(),
    "```",
    "",
  ].join("\n");
}

function escapeXml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

function getBounds(el) {
  if (
    (el.type === "freedraw" || el.type === "line" || el.type === "arrow") &&
    Array.isArray(el.points) &&
    el.points.length > 0
  ) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of el.points) {
      const gx = (el.x || 0) + (pt[0] || 0);
      const gy = (el.y || 0) + (pt[1] || 0);
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      if (gx > maxX) maxX = gx;
      if (gy > maxY) maxY = gy;
    }
    return { minX, minY, maxX, maxY };
  }
  if (el.type === "text") {
    const size = el.fontSize || 20;
    const lines = String(el.text || "").split("\n");
    const longest = Math.max(1, ...lines.map((l) => l.length));
    const w = el.width > 4 ? el.width : longest * size * 0.6;
    const h = el.height > 4 ? el.height : lines.length * size * 1.3;
    return { minX: el.x || 0, minY: el.y || 0, maxX: (el.x || 0) + w, maxY: (el.y || 0) + h };
  }
  const x = el.x || 0;
  const y = el.y || 0;
  const w = el.width || 0;
  const h = el.height || 0;
  const minX = w >= 0 ? x : x + w;
  const minY = h >= 0 ? y : y + h;
  return { minX, minY, maxX: minX + Math.abs(w), maxY: minY + Math.abs(h) };
}

function serializeSceneToSvg(scene) {
  const elements = Array.isArray(scene?.elements)
    ? scene.elements.filter((el) => el && !el.isDeleted)
    : [];
  if (elements.length === 0) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240"></svg>\n';
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    const b = getBounds(el);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  const pad = 24;
  const vx = fmt(minX - pad);
  const vy = fmt(minY - pad);
  const vw = fmt(Math.max(64, maxX - minX + pad * 2));
  const vh = fmt(Math.max(64, maxY - minY + pad * 2));

  const body = elements
    .map((el) => {
      const stroke = resolveHexStroke(el.strokeColor || "ink");
      const fill = resolveHexFill(el.backgroundColor || "transparent");
      const fillAttr = fill === "transparent" ? "none" : fill;
      const sw = fmt(el.strokeWidth || 2);
      const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="7 5"' : "";
      const b = getBounds(el);
      const w = fmt(b.maxX - b.minX);
      const h = fmt(b.maxY - b.minY);

      if (el.type === "rectangle") {
        return `  <rect x="${fmt(b.minX)}" y="${fmt(b.minY)}" width="${w}" height="${h}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash} />`;
      }
      if (el.type === "ellipse") {
        const cx = fmt((b.minX + b.maxX) / 2);
        const cy = fmt((b.minY + b.maxY) / 2);
        return `  <ellipse cx="${cx}" cy="${cy}" rx="${fmt((b.maxX - b.minX) / 2)}" ry="${fmt((b.maxY - b.minY) / 2)}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${sw}"${dash} />`;
      }
      if (el.type === "diamond") {
        const cx = fmt((b.minX + b.maxX) / 2);
        const cy = fmt((b.minY + b.maxY) / 2);
        return `  <polygon points="${cx},${fmt(b.minY)} ${fmt(b.maxX)},${cy} ${cx},${fmt(b.maxY)} ${fmt(b.minX)},${cy}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash} />`;
      }
      if (el.type === "line" || el.type === "arrow" || el.type === "freedraw") {
        const pts =
          Array.isArray(el.points) && el.points.length >= 2
            ? el.points
            : [
                [0, 0],
                [el.width || 0, el.height || 0],
              ];
        const d = pts
          .map(
            (pt, i) =>
              `${i === 0 ? "M" : "L"} ${fmt((el.x || 0) + pt[0])} ${fmt((el.y || 0) + pt[1])}`,
          )
          .join(" ");
        let arrowExtra = "";
        if (el.type === "arrow" && el.endArrowhead !== null && pts.length >= 2) {
          const p1 = pts[pts.length - 2];
          const p2 = pts[pts.length - 1];
          const x1 = (el.x || 0) + p1[0];
          const y1 = (el.y || 0) + p1[1];
          const x2 = (el.x || 0) + p2[0];
          const y2 = (el.y || 0) + p2[1];
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const len = Math.min(18, Math.max(10, Math.hypot(x2 - x1, y2 - y1) * 0.25));
          const lx = fmt(x2 - len * Math.cos(ang - 0.48));
          const ly = fmt(y2 - len * Math.sin(ang - 0.48));
          const rx = fmt(x2 - len * Math.cos(ang + 0.48));
          const ry = fmt(y2 - len * Math.sin(ang + 0.48));
          arrowExtra = `\n  <path d="M ${lx} ${ly} L ${fmt(x2)} ${fmt(y2)} L ${rx} ${ry}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" />`;
        }
        return `  <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash} />${arrowExtra}`;
      }
      if (el.type === "text") {
        const size = el.fontSize || 20;
        const lines = String(el.text || "").split("\n");
        const tspans = lines
          .map(
            (line, i) =>
              `<tspan x="${fmt(el.x || 0)}" dy="${i === 0 ? 0 : fmt(size * 1.28)}">${escapeXml(line)}</tspan>`,
          )
          .join("");
        return `  <text x="${fmt(el.x || 0)}" y="${fmt((el.y || 0) + size)}" fill="${stroke}" font-size="${fmt(size)}" font-family="system-ui, -apple-system, sans-serif">${tspans}</text>`;
      }
      return "";
    })
    .filter(Boolean)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">\n${body}\n</svg>\n`;
}

class ExcalidrawPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.defaultFolder = DEFAULT_FOLDER;
    this.useMarkdownWrapper = false;
    this.autoSave = true;
    this.autoExportSvg = false;
    this.showGrid = true;
    this.vaultFiles = [];
    this.currentPath = `${DEFAULT_FOLDER}/Untitled.excalidraw`;
    this.draftPath = this.currentPath;
    this.sceneJson = createEmptySceneJson();
    this.isDirty = false;
    this.showFilePicker = false;
    this.statusMessage = "Ready to sketch · files save directly in your vault";
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "excalidraw-settings",
      title: "Excalidraw",
      fields: [
        {
          key: "defaultFolder",
          type: "text",
          label: "Default vault folder for drawings",
          defaultValue: DEFAULT_FOLDER,
        },
        {
          key: "useMarkdownWrapper",
          type: "boolean",
          label: "Save new drawings as .excalidraw.md notes",
          defaultValue: false,
        },
        {
          key: "autoSave",
          type: "boolean",
          label: "Auto-save changes to vault while drawing",
          defaultValue: true,
        },
        {
          key: "autoExportSvg",
          type: "boolean",
          label: "Auto-export companion .svg file on save",
          defaultValue: false,
        },
        {
          key: "showGrid",
          type: "boolean",
          label: "Show canvas dot grid",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "excalidraw",
      name: "Excalidraw",
      render: () => this.renderView(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "excalidraw:open",
      title: "Open Excalidraw",
      callback: async () => {
        await this.refreshVaultFileList();
        this.workspace.openLeaf("excalidraw");
      },
    });

    this.commands.register({
      id: "excalidraw:new",
      title: "Excalidraw: Create New Drawing in Vault",
      callback: async () => {
        await this.createNewDrawingInVault();
        this.workspace.openLeaf("excalidraw");
      },
    });

    this.commands.register({
      id: "excalidraw:export-svg",
      title: "Excalidraw: Export Current Drawing as SVG in Vault",
      callback: async () => {
        await this.exportCurrentSvgToVault();
      },
    });

    this.workspace.registerRailIcon({
      id: "excalidraw-rail",
      label: "Excalidraw",
      tooltip: "Excalidraw Whiteboard",
      icon: "edit",
      sprite: EXCALIDRAW_ICON_SPRITE,
      viewId: "excalidraw",
      commandId: "excalidraw:open",
    });
  }

  async persistPluginPreferences(extra) {
    const existing = await this.loadData();
    await this.saveData({
      ...(existing && typeof existing === "object" ? existing : {}),
      defaultFolder: this.defaultFolder,
      useMarkdownWrapper: this.useMarkdownWrapper,
      autoSave: this.autoSave,
      autoExportSvg: this.autoExportSvg,
      showGrid: this.showGrid,
      lastActivePath: this.currentPath,
      ...(extra || {}),
    });
  }

  async refreshVaultFileList() {
    try {
      const all = await this.vault.list();
      this.vaultFiles = Array.isArray(all)
        ? all.filter(isExcalidrawFilePath).sort()
        : [];
    } catch {
      this.vaultFiles = [];
    }
  }

  pickNextUniquePath() {
    const folder = this.defaultFolder
      ? this.defaultFolder.replace(/^\/+|\/+$/g, "")
      : "";
    const ext = this.useMarkdownWrapper ? ".excalidraw.md" : ".excalidraw";
    const prefix = folder ? `${folder}/` : "";
    const baseCandidate = `${prefix}Untitled${ext}`;
    if (!this.vaultFiles.includes(baseCandidate)) {
      return baseCandidate;
    }
    let counter = 1;
    while (this.vaultFiles.includes(`${prefix}Drawing ${counter}${ext}`)) {
      counter += 1;
    }
    return `${prefix}Drawing ${counter}${ext}`;
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.defaultFolder =
      typeof data?.defaultFolder === "string" && data.defaultFolder.trim()
        ? data.defaultFolder.trim()
        : DEFAULT_FOLDER;
    if (typeof data?.useMarkdownWrapper === "boolean") {
      this.useMarkdownWrapper = data.useMarkdownWrapper;
    }
    if (typeof data?.autoSave === "boolean") {
      this.autoSave = data.autoSave;
    }
    if (typeof data?.autoExportSvg === "boolean") {
      this.autoExportSvg = data.autoExportSvg;
    }
    if (typeof data?.showGrid === "boolean") {
      this.showGrid = data.showGrid;
    }

    await this.refreshVaultFileList();

    const preferred =
      typeof data?.lastActivePath === "string" &&
      this.vaultFiles.includes(data.lastActivePath)
        ? data.lastActivePath
        : this.vaultFiles[0] || null;

    if (preferred) {
      await this.openDrawingFromVault(preferred);
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.sceneJson = createEmptySceneJson();
      this.isDirty = false;
      this.statusMessage = `New canvas (${this.currentPath}) · draw or click Save to store in vault`;
    }
  }

  async openDrawingFromVault(targetPath) {
    const normalized = sanitizeVaultDrawingPath(
      targetPath,
      this.defaultFolder,
      this.useMarkdownWrapper,
    );
    try {
      const raw = await this.vault.read(normalized);
      this.sceneJson = extractSceneJsonFromFile(raw, normalized);
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.isDirty = false;
      if (!this.vaultFiles.includes(normalized)) {
        await this.refreshVaultFileList();
      }
      const { elementCount } = normalizeSceneForVault(this.sceneJson);
      this.statusMessage = `Opened ${normalized} (${elementCount} element${elementCount === 1 ? "" : "s"})`;
      await this.persistPluginPreferences();
    } catch {
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.sceneJson = createEmptySceneJson();
      this.isDirty = false;
      this.statusMessage = `Ready to create ${normalized}`;
    }
  }

  async saveCurrentToVault() {
    const targetPath = sanitizeVaultDrawingPath(
      this.draftPath,
      this.defaultFolder,
      this.useMarkdownWrapper,
    );
    const { json, scene, elementCount } = normalizeSceneForVault(this.sceneJson);
    const content = targetPath.toLowerCase().endsWith(".excalidraw.md")
      ? wrapSceneAsMarkdown(targetPath, json, scene)
      : json;

    await this.vault.write(targetPath, content);
    this.currentPath = targetPath;
    this.draftPath = targetPath;
    this.isDirty = false;

    if (this.autoExportSvg) {
      const svgPath = toSvgVaultPath(targetPath);
      await this.vault.write(svgPath, serializeSceneToSvg(scene));
    }

    await this.refreshVaultFileList();
    await this.persistPluginPreferences();
    this.statusMessage = `Saved ${targetPath} (${elementCount} element${elementCount === 1 ? "" : "s"})`;
  }

  async createNewDrawingInVault() {
    await this.refreshVaultFileList();
    const freshPath = this.pickNextUniquePath();
    this.currentPath = freshPath;
    this.draftPath = freshPath;
    this.sceneJson = createEmptySceneJson();
    this.showFilePicker = false;
    await this.saveCurrentToVault();
    this.statusMessage = `Created ${freshPath} in vault`;
  }

  async exportCurrentSvgToVault() {
    await this.saveCurrentToVault();
    const { scene } = normalizeSceneForVault(this.sceneJson);
    const svgPath = toSvgVaultPath(this.currentPath);
    await this.vault.write(svgPath, serializeSceneToSvg(scene));
    this.statusMessage = `Exported ${svgPath} in vault`;
    return svgPath;
  }

  async embedInActiveNote() {
    const svgPath = await this.exportCurrentSvgToVault();
    try {
      await this.editor.insertText(`![[${svgPath}]]`);
      this.statusMessage = `Exported ${svgPath} and inserted ![[${svgPath}]] in active note`;
    } catch {
      this.statusMessage = `Exported ${svgPath} — open a Markdown note to embed ![[${svgPath}]]`;
    }
  }

  async deleteCurrentFromVault() {
    if (!this.vaultFiles.includes(this.currentPath)) {
      this.sceneJson = createEmptySceneJson();
      this.isDirty = false;
      this.statusMessage = "Cleared unsaved canvas";
      return;
    }
    const deletedPath = this.currentPath;
    await this.vault.delete(deletedPath);
    await this.refreshVaultFileList();
    if (this.vaultFiles.length > 0) {
      await this.openDrawingFromVault(this.vaultFiles[0]);
      this.statusMessage = `Deleted ${deletedPath} · opened ${this.currentPath}`;
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.sceneJson = createEmptySceneJson();
      this.isDirty = false;
      this.statusMessage = `Deleted ${deletedPath}`;
    }
  }

  renderView() {
    const existsInVault = this.vaultFiles.includes(this.currentPath);
    const children = [
      {
        type: "stack",
        layout: "horizontal",
        children: [
          {
            type: "input",
            id: "file-path",
            value: this.draftPath,
            placeholder: "Drawings/Untitled.excalidraw",
          },
          {
            type: "button",
            id: "save-file",
            label: this.isDirty ? "Save *" : "Save",
            variant: "primary",
          },
          {
            type: "button",
            id: "new-file",
            label: "+ New",
            variant: "ghost",
          },
          {
            type: "button",
            id: "toggle-files",
            label: `Vault Files (${this.vaultFiles.length})`,
            variant: "ghost",
          },
          {
            type: "button",
            id: "export-svg",
            label: "Export SVG",
            variant: "ghost",
          },
          {
            type: "button",
            id: "embed-note",
            label: "Embed in Note",
            variant: "ghost",
          },
          {
            type: "button",
            id: "toggle-grid",
            label: this.showGrid ? "Grid: On" : "Grid: Off",
            variant: "ghost",
          },
          {
            type: "button",
            id: "reload-vault",
            label: "Reload",
            variant: "ghost",
          },
          {
            type: "button",
            id: "delete-file",
            label: "Delete",
            variant: "danger",
            disabled: !existsInVault && !this.isDirty,
          },
        ],
      },
    ];

    if (this.showFilePicker) {
      children.push({
        type: "stack",
        layout: "horizontal",
        children:
          this.vaultFiles.length === 0
            ? [
                {
                  type: "text",
                  variant: "muted",
                  text: "No .excalidraw files saved in vault yet — click Save or + New to create one.",
                },
              ]
            : this.vaultFiles.map((filePath) => ({
                type: "button",
                id: `open:${filePath}`,
                label: filePath,
                variant: filePath === this.currentPath ? "primary" : "ghost",
              })),
      });
    }

    children.push(
      {
        type: "text",
        variant: "muted",
        text: this.statusMessage,
      },
      {
        type: "excalidraw",
        id: "canvas",
        scene: this.sceneJson,
        grid: this.showGrid,
      },
    );

    return {
      type: "stack",
      layout: "vertical",
      children,
    };
  }

  async handleEvent(event) {
    if (event.type === "input") {
      if (event.targetId === "file-path") {
        this.draftPath = event.value;
        this.isDirty = this.draftPath.trim() !== this.currentPath || this.isDirty;
        return this.renderView();
      }
      if (event.targetId === "open-vault-file" && event.value) {
        await this.openDrawingFromVault(event.value);
        return this.renderView();
      }
    }

    if (event.type === "scene" && event.targetId === "canvas") {
      this.sceneJson = event.value;
      if (this.autoSave) {
        await this.saveCurrentToVault();
      } else {
        this.isDirty = true;
        this.statusMessage = `Unsaved changes in ${this.draftPath} · click Save to write to vault`;
      }
      return this.renderView();
    }

    if (event.type === "click") {
      if (event.targetId === "save-file") {
        await this.saveCurrentToVault();
      } else if (event.targetId === "new-file") {
        await this.createNewDrawingInVault();
      } else if (event.targetId === "toggle-files") {
        await this.refreshVaultFileList();
        this.showFilePicker = !this.showFilePicker;
      } else if (event.targetId === "export-svg") {
        await this.exportCurrentSvgToVault();
      } else if (event.targetId === "embed-note") {
        await this.embedInActiveNote();
      } else if (event.targetId === "toggle-grid") {
        this.showGrid = !this.showGrid;
        await this.persistPluginPreferences();
      } else if (event.targetId === "reload-vault") {
        await this.syncSettingsAndVault();
      } else if (event.targetId === "delete-file") {
        await this.deleteCurrentFromVault();
      } else if (event.targetId.startsWith("open:")) {
        const path = event.targetId.slice("open:".length);
        this.showFilePicker = false;
        await this.openDrawingFromVault(path);
      }
    }

    return this.renderView();
  }
}

module.exports = ExcalidrawPlugin;
