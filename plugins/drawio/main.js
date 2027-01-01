const DRAWIO_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    O: "#f08705",
    W: "#ffffff",
    L: "#ffd28a",
  },
  frames: [
    [
      "................",
      "..OOOOOOOOOOOO..",
      ".OOOOOOOOOOOOOO.",
      ".OOOOOWWWWOOOOO.",
      ".OOOOOWWWWOOOOO.",
      ".OOOOOWWWWOOOOO.",
      ".OOOOOOLLOOOOOO.",
      ".OOOOOL..LOOOOO.",
      ".OOOOL....LOOOO.",
      ".OOOWWW..WWWOOO.",
      ".OOOWWW..WWWOOO.",
      ".OOOWWW..WWWOOO.",
      ".OOOOOOOOOOOOOO.",
      "..OOOOOOOOOOOO..",
      "................",
      "................",
    ],
  ],
};

const DEFAULT_FOLDER = "Diagrams";
const VALID_MODES = ["auto", "embed", "offline"];

function createEmptyDrawioXml(name) {
  const safeName = String(name || "Page-1").replace(/["<>]/g, "");
  return [
    '<mxfile host="Sophia" type="device">',
    `  <diagram id="page-1" name="${safeName}">`,
    '    <mxGraphModel dx="1000" dy="650" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="850" pageHeight="1100">',
    "      <root>",
    '        <mxCell id="0" />',
    '        <mxCell id="1" parent="0" />',
    "      </root>",
    "    </mxGraphModel>",
    "  </diagram>",
    "</mxfile>",
    "",
  ].join("\n");
}

function isDrawioFilePath(filePath) {
  return /\.(drawio(\.svg)?|dio)$/i.test(String(filePath || ""));
}

function normalizeDefaultExt(raw) {
  const clean = String(raw || "")
    .trim()
    .toLowerCase();
  if (clean === ".drawio.svg" || clean === "drawio.svg" || clean === "svg") {
    return ".drawio.svg";
  }
  return ".drawio";
}

function sanitizeVaultDiagramPath(rawPath, defaultFolder, defaultExt) {
  const ext = normalizeDefaultExt(defaultExt);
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
  if (isDrawioFilePath(cleaned)) {
    return cleaned;
  }
  if (/\.svg$/i.test(cleaned)) {
    return `${cleaned.slice(0, -4)}.drawio.svg`;
  }
  return `${cleaned}${ext}`;
}

function toEditableSvgPath(diagramPath) {
  if (/\.drawio\.svg$/i.test(diagramPath)) {
    return diagramPath;
  }
  if (/\.(drawio|dio)$/i.test(diagramPath)) {
    return diagramPath.replace(/\.(drawio|dio)$/i, ".drawio.svg");
  }
  return `${diagramPath}.drawio.svg`;
}

function escapeXmlAttr(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "&#10;");
}

function wrapXmlAsMinimalEditableSvg(xml) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280" content="${escapeXmlAttr(xml)}"></svg>\n`;
}

function countDiagramCells(xml) {
  const matches = String(xml || "").match(/<mxCell\b/g);
  if (!matches) return 0;
  return Math.max(0, matches.length - 2);
}

class DrawioPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.defaultFolder = DEFAULT_FOLDER;
    this.defaultExt = ".drawio";
    this.editorMode = "auto";
    this.autoSave = true;
    this.showGrid = true;
    this.vaultFiles = [];
    this.currentPath = `${DEFAULT_FOLDER}/Untitled.drawio`;
    this.draftPath = this.currentPath;
    this.xmlContent = createEmptyDrawioXml("Untitled");
    this.lastExportedSvg = "";
    this.isDirty = false;
    this.showFilePicker = false;
    this.statusMessage =
      "Ready to draw with Draw.io · diagrams save directly in your vault";
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "drawio-settings",
      title: "Draw.io Diagrams",
      fields: [
        {
          key: "defaultFolder",
          type: "text",
          label: "Default vault folder for diagrams",
          defaultValue: DEFAULT_FOLDER,
        },
        {
          key: "defaultFormat",
          type: "text",
          label: "Default file extension (.drawio or .drawio.svg)",
          defaultValue: ".drawio",
        },
        {
          key: "editorMode",
          type: "text",
          label: "Editor mode (auto, embed, or offline)",
          defaultValue: "auto",
        },
        {
          key: "autoSave",
          type: "boolean",
          label: "Auto-save changes to vault while drawing",
          defaultValue: true,
        },
        {
          key: "showGrid",
          type: "boolean",
          label: "Show diagram grid",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "drawio",
      name: "Draw.io Diagrams",
      render: () => this.renderView(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "drawio:open",
      title: "Open Draw.io Diagrams",
      callback: async () => {
        await this.refreshVaultFileList();
        this.workspace.openLeaf("drawio");
      },
    });

    this.commands.register({
      id: "drawio:new",
      title: "Draw.io: Create New Diagram in Vault",
      callback: async () => {
        await this.createNewDiagramInVault();
        this.workspace.openLeaf("drawio");
      },
    });

    this.workspace.registerRailIcon({
      id: "drawio-rail",
      label: "Draw.io",
      tooltip: "Draw.io Diagrams",
      icon: "edit",
      sprite: DRAWIO_ICON_SPRITE,
      viewId: "drawio",
      commandId: "drawio:open",
    });
  }

  async persistPluginPreferences(extra) {
    const existing = await this.loadData();
    await this.saveData({
      ...(existing && typeof existing === "object" ? existing : {}),
      defaultFolder: this.defaultFolder,
      defaultFormat: this.defaultExt,
      editorMode: this.editorMode,
      autoSave: this.autoSave,
      showGrid: this.showGrid,
      lastActivePath: this.currentPath,
      ...(extra || {}),
    });
  }

  async refreshVaultFileList() {
    try {
      const all = await this.vault.list();
      this.vaultFiles = Array.isArray(all)
        ? all.filter(isDrawioFilePath).sort()
        : [];
    } catch {
      this.vaultFiles = [];
    }
  }

  pickNextUniquePath() {
    const folder = this.defaultFolder
      ? this.defaultFolder.replace(/^\/+|\/+$/g, "")
      : "";
    const ext = normalizeDefaultExt(this.defaultExt);
    const prefix = folder ? `${folder}/` : "";
    const baseCandidate = `${prefix}Untitled${ext}`;
    if (!this.vaultFiles.includes(baseCandidate)) {
      return baseCandidate;
    }
    let counter = 1;
    while (this.vaultFiles.includes(`${prefix}Diagram ${counter}${ext}`)) {
      counter += 1;
    }
    return `${prefix}Diagram ${counter}${ext}`;
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.defaultFolder =
      typeof data?.defaultFolder === "string" && data.defaultFolder.trim()
        ? data.defaultFolder.trim()
        : DEFAULT_FOLDER;
    if (typeof data?.defaultFormat === "string" && data.defaultFormat.trim()) {
      this.defaultExt = normalizeDefaultExt(data.defaultFormat);
    }
    if (
      typeof data?.editorMode === "string" &&
      VALID_MODES.includes(data.editorMode.trim().toLowerCase())
    ) {
      this.editorMode = data.editorMode.trim().toLowerCase();
    }
    if (typeof data?.autoSave === "boolean") {
      this.autoSave = data.autoSave;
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
      await this.openDiagramFromVault(preferred);
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.xmlContent = createEmptyDrawioXml("Page-1");
      this.lastExportedSvg = "";
      this.isDirty = false;
      this.statusMessage = `New diagram (${this.currentPath}) · draw or click Save to store in vault`;
    }
  }

  async openDiagramFromVault(targetPath) {
    const normalized = sanitizeVaultDiagramPath(
      targetPath,
      this.defaultFolder,
      this.defaultExt,
    );
    try {
      const raw = await this.vault.read(normalized);
      this.xmlContent =
        raw && raw.trim() ? raw : createEmptyDrawioXml("Page-1");
      this.lastExportedSvg = /\.drawio\.svg$/i.test(normalized) ? raw : "";
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.isDirty = false;
      if (!this.vaultFiles.includes(normalized)) {
        await this.refreshVaultFileList();
      }
      const cells = countDiagramCells(this.xmlContent);
      this.statusMessage = `Opened ${normalized}${cells > 0 ? ` (${cells} cell${cells === 1 ? "" : "s"})` : ""}`;
      await this.persistPluginPreferences();
    } catch {
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.xmlContent = createEmptyDrawioXml("Page-1");
      this.lastExportedSvg = "";
      this.isDirty = false;
      this.statusMessage = `Ready to create ${normalized}`;
    }
  }

  async saveCurrentToVault(explicitSvg) {
    const targetPath = sanitizeVaultDiagramPath(
      this.draftPath,
      this.defaultFolder,
      this.defaultExt,
    );
    const isSvgTarget = /\.drawio\.svg$/i.test(targetPath);
    let payload = this.xmlContent || createEmptyDrawioXml("Page-1");

    if (isSvgTarget) {
      if (explicitSvg && explicitSvg.trim().startsWith("<svg")) {
        payload = explicitSvg;
      } else if (
        this.lastExportedSvg &&
        this.lastExportedSvg.trim().startsWith("<svg")
      ) {
        payload = this.lastExportedSvg;
      } else if (!payload.trim().startsWith("<svg")) {
        payload = wrapXmlAsMinimalEditableSvg(payload);
      }
    }

    await this.vault.write(targetPath, payload);
    this.currentPath = targetPath;
    this.draftPath = targetPath;
    this.isDirty = false;
    await this.refreshVaultFileList();
    await this.persistPluginPreferences();
    this.statusMessage = `Saved ${targetPath}`;
  }

  async createNewDiagramInVault() {
    await this.refreshVaultFileList();
    const freshPath = this.pickNextUniquePath();
    this.currentPath = freshPath;
    this.draftPath = freshPath;
    this.xmlContent = createEmptyDrawioXml("Page-1");
    this.lastExportedSvg = "";
    this.showFilePicker = false;
    await this.saveCurrentToVault();
    this.statusMessage = `Created ${freshPath} in vault`;
  }

  async exportSvgToVault(xml, svg) {
    if (xml) this.xmlContent = xml;
    if (svg) this.lastExportedSvg = svg;
    await this.saveCurrentToVault(svg);
    const svgPath = toEditableSvgPath(this.currentPath);
    const svgPayload =
      svg && svg.trim()
        ? svg
        : wrapXmlAsMinimalEditableSvg(this.xmlContent);
    if (svgPath !== this.currentPath) {
      await this.vault.write(svgPath, svgPayload);
      await this.refreshVaultFileList();
    }
    this.statusMessage = `Exported editable ${svgPath} in vault`;
    return svgPath;
  }

  async embedInActiveNote(xml, svg) {
    const svgPath = await this.exportSvgToVault(xml, svg);
    try {
      await this.editor.insertText(`![[${svgPath}]]`);
      this.statusMessage = `Exported ${svgPath} and inserted ![[${svgPath}]] in active note`;
    } catch {
      this.statusMessage = `Exported ${svgPath} — open a Markdown note to embed ![[${svgPath}]]`;
    }
  }

  async deleteCurrentFromVault() {
    if (!this.vaultFiles.includes(this.currentPath)) {
      this.xmlContent = createEmptyDrawioXml("Page-1");
      this.lastExportedSvg = "";
      this.isDirty = false;
      this.statusMessage = "Cleared unsaved diagram";
      return;
    }
    const deletedPath = this.currentPath;
    await this.vault.delete(deletedPath);
    await this.refreshVaultFileList();
    if (this.vaultFiles.length > 0) {
      await this.openDiagramFromVault(this.vaultFiles[0]);
      this.statusMessage = `Deleted ${deletedPath} · opened ${this.currentPath}`;
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.xmlContent = createEmptyDrawioXml("Page-1");
      this.lastExportedSvg = "";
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
            placeholder: "Diagrams/Architecture.drawio",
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
            label: `Vault Diagrams (${this.vaultFiles.length})`,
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
                  text: "No .drawio files saved in vault yet — click Save or + New to create one.",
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
        type: "drawio",
        id: "diagram",
        xml: this.xmlContent,
        fileName: this.currentPath,
        mode: this.editorMode,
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
        this.isDirty =
          this.draftPath.trim() !== this.currentPath || this.isDirty;
        return this.renderView();
      }
      if (event.targetId === "open-vault-file" && event.value) {
        await this.openDiagramFromVault(event.value);
        return this.renderView();
      }
    }

    if (event.type === "drawio" && event.targetId === "diagram") {
      if (event.action === "export-svg") {
        await this.exportSvgToVault(event.value, event.svg || "");
        return this.renderView();
      }
      if (event.action === "embed-note") {
        await this.embedInActiveNote(event.value, event.svg || "");
        return this.renderView();
      }
      this.xmlContent = event.value;
      if (event.svg) this.lastExportedSvg = event.svg;
      if (event.action === "save" || this.autoSave) {
        await this.saveCurrentToVault(event.svg);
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
        await this.createNewDiagramInVault();
      } else if (event.targetId === "toggle-files") {
        await this.refreshVaultFileList();
        this.showFilePicker = !this.showFilePicker;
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
        await this.openDiagramFromVault(path);
      }
    }

    return this.renderView();
  }
}

module.exports = DrawioPlugin;
