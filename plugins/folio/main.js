const FOLIO_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    I: "#5b6ef5",
    W: "#ffffff",
    A: "#a5b4fc",
    Y: "#fbbf24",
  },
  frames: [
    [
      "................",
      "..IIIIIIIIIIII..",
      ".IIIIIIIIIIIIII.",
      ".IIWWWWWWIIYYII.",
      ".IIWAAAAWIIYYII.",
      ".IIWWWWWWIIIIII.",
      ".IIWAAAAWIIAAII.",
      ".IIWWWWWWIA..AI.",
      ".IIWAAAAWIA..AI.",
      ".IIWWWWWWIIAAII.",
      ".IIWAAAAWIIIIII.",
      ".IIWWWWWWIIWWII.",
      ".IIIIIIIIIIIIII.",
      "..IIIIIIIIIIII..",
      "................",
      "................",
    ],
  ],
};

const DEFAULT_FOLDER = "Folio";
const VALID_MODES = ["edgeless", "page"];

function createDefaultFolioJson(title, mode) {
  const safeTitle = String(title || "Untitled Folio").trim() || "Untitled Folio";
  const safeMode = VALID_MODES.includes(mode) ? mode : "edgeless";
  return `${JSON.stringify(
    {
      version: 1,
      title: safeTitle,
      subtitle: "Write in Page mode, think spatially in Edgeless mode.",
      mode: safeMode,
      noteFrame: { x: 80, y: 90, width: 340 },
      blocks: [
        { id: "blk-1", type: "heading2", text: "Overview" },
        {
          id: "blk-2",
          type: "paragraph",
          text: "Switch between Page and Edgeless anytime — your document stays live on the infinite board.",
        },
        {
          id: "blk-3",
          type: "todo",
          text: "Capture ideas with sticky notes & mindmaps",
          checked: false,
        },
        {
          id: "blk-4",
          type: "todo",
          text: "Group slides inside Frames and click Present",
          checked: false,
        },
      ],
      elements: [
        {
          id: "frm-1",
          kind: "frame",
          x: 40,
          y: 44,
          width: 820,
          height: 460,
          title: "Frame 1 — Overview",
          color: "accent",
        },
        {
          id: "stk-1",
          kind: "sticky",
          x: 470,
          y: 96,
          width: 210,
          height: 148,
          text: "Double-click any sticky, shape, or mindmap node to edit inline.",
          color: "amber",
        },
        {
          id: "map-1",
          kind: "mindmap",
          x: 470,
          y: 288,
          color: "ocean",
          root: {
            id: "mm-root",
            text: safeTitle,
            children: [
              { id: "mm-a", text: "Research", children: [] },
              { id: "mm-b", text: "Design", children: [] },
              { id: "mm-c", text: "Launch", children: [] },
            ],
          },
        },
      ],
      connectors: [
        {
          id: "con-1",
          fromId: "__folio_note__",
          toId: "stk-1",
          color: "accent",
        },
      ],
      viewport: { x: 30, y: 24, zoom: 1 },
    },
    null,
    2,
  )}\n`;
}

function isFolioFilePath(filePath) {
  return /\.folio$/i.test(String(filePath || ""));
}

function deriveTitleFromPath(filePath) {
  const base = String(filePath || "Untitled")
    .split("/")
    .pop()
    .replace(/\.folio$/i, "")
    .trim();
  return base || "Untitled Folio";
}

function sanitizeVaultFolioPath(rawPath, defaultFolder) {
  const cleaned = String(rawPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\.\.+/g, "");
  if (!cleaned) {
    const folder = String(defaultFolder || DEFAULT_FOLDER)
      .trim()
      .replace(/^\/+|\/+$/g, "");
    return folder ? `${folder}/Untitled.folio` : "Untitled.folio";
  }
  return isFolioFilePath(cleaned) ? cleaned : `${cleaned}.folio`;
}

function toMarkdownExportPath(folioPath) {
  return folioPath.replace(/\.folio$/i, ".md");
}

function toSvgExportPath(folioPath) {
  return folioPath.replace(/\.folio$/i, ".folio.svg");
}

function summarizeFolioJson(raw) {
  try {
    const parsed = JSON.parse(raw);
    const blocks = Array.isArray(parsed?.blocks) ? parsed.blocks.length : 0;
    const elements = Array.isArray(parsed?.elements)
      ? parsed.elements.length
      : 0;
    return `${blocks} block${blocks === 1 ? "" : "s"}, ${elements} object${elements === 1 ? "" : "s"}`;
  } catch {
    return "";
  }
}

class FolioPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.defaultFolder = DEFAULT_FOLDER;
    this.defaultMode = "edgeless";
    this.autoSave = true;
    this.showGrid = true;
    this.vaultFiles = [];
    this.currentPath = `${DEFAULT_FOLDER}/Untitled.folio`;
    this.draftPath = this.currentPath;
    this.docContent = createDefaultFolioJson("Untitled", "edgeless");
    this.isDirty = false;
    this.showFilePicker = false;
    this.statusMessage =
      "Folio Workspace ready · switch seamlessly between Page and Edgeless";
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "folio-settings",
      title: "Folio Workspace",
      fields: [
        {
          key: "defaultFolder",
          type: "text",
          label: "Default vault folder for Folio boards",
          defaultValue: DEFAULT_FOLDER,
        },
        {
          key: "defaultMode",
          type: "text",
          label: "Default mode for new boards (edgeless or page)",
          defaultValue: "edgeless",
        },
        {
          key: "autoSave",
          type: "boolean",
          label: "Auto-save changes to vault while editing",
          defaultValue: true,
        },
        {
          key: "showGrid",
          type: "boolean",
          label: "Show dot grid in Edgeless mode",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "folio",
      name: "Folio Workspace",
      render: () => this.renderView(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "folio:open",
      title: "Open Folio Workspace",
      callback: async () => {
        await this.refreshVaultFileList();
        this.workspace.openLeaf("folio");
      },
    });

    this.commands.register({
      id: "folio:new",
      title: "Folio: Create New Page + Edgeless Workspace",
      callback: async () => {
        await this.createNewFolioInVault();
        this.workspace.openLeaf("folio");
      },
    });

    this.workspace.registerRailIcon({
      id: "folio-rail",
      label: "Folio",
      tooltip: "Folio Workspace (Page + Edgeless)",
      icon: "grid",
      sprite: FOLIO_ICON_SPRITE,
      viewId: "folio",
      commandId: "folio:open",
    });
  }

  async persistPreferences(extra) {
    const existing = await this.loadData();
    await this.saveData({
      ...(existing && typeof existing === "object" ? existing : {}),
      defaultFolder: this.defaultFolder,
      defaultMode: this.defaultMode,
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
        ? all.filter(isFolioFilePath).sort()
        : [];
    } catch {
      this.vaultFiles = [];
    }
  }

  pickNextUniquePath() {
    const folder = this.defaultFolder
      ? this.defaultFolder.replace(/^\/+|\/+$/g, "")
      : "";
    const prefix = folder ? `${folder}/` : "";
    const first = `${prefix}Untitled.folio`;
    if (!this.vaultFiles.includes(first)) return first;
    let counter = 1;
    while (this.vaultFiles.includes(`${prefix}Folio ${counter}.folio`)) {
      counter += 1;
    }
    return `${prefix}Folio ${counter}.folio`;
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.defaultFolder =
      typeof data?.defaultFolder === "string" && data.defaultFolder.trim()
        ? data.defaultFolder.trim()
        : DEFAULT_FOLDER;
    if (
      typeof data?.defaultMode === "string" &&
      VALID_MODES.includes(data.defaultMode.trim().toLowerCase())
    ) {
      this.defaultMode = data.defaultMode.trim().toLowerCase();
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
      await this.openFolioFromVault(preferred);
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.docContent = createDefaultFolioJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultMode,
      );
      this.isDirty = false;
      this.statusMessage = `New workspace (${this.currentPath}) · edit or click Save to store in vault`;
    }
  }

  async openFolioFromVault(targetPath) {
    const normalized = sanitizeVaultFolioPath(targetPath, this.defaultFolder);
    try {
      const raw = await this.vault.read(normalized);
      this.docContent =
        raw && raw.trim()
          ? raw
          : createDefaultFolioJson(
              deriveTitleFromPath(normalized),
              this.defaultMode,
            );
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.isDirty = false;
      if (!this.vaultFiles.includes(normalized)) {
        await this.refreshVaultFileList();
      }
      const summary = summarizeFolioJson(this.docContent);
      this.statusMessage = `Opened ${normalized}${summary ? ` (${summary})` : ""}`;
      await this.persistPreferences();
    } catch {
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.docContent = createDefaultFolioJson(
        deriveTitleFromPath(normalized),
        this.defaultMode,
      );
      this.isDirty = false;
      this.statusMessage = `Ready to create ${normalized}`;
    }
  }

  async saveCurrentToVault() {
    const targetPath = sanitizeVaultFolioPath(
      this.draftPath,
      this.defaultFolder,
    );
    const payload =
      this.docContent ||
      createDefaultFolioJson(
        deriveTitleFromPath(targetPath),
        this.defaultMode,
      );
    await this.vault.write(targetPath, payload);
    this.currentPath = targetPath;
    this.draftPath = targetPath;
    this.isDirty = false;
    await this.refreshVaultFileList();
    await this.persistPreferences();
    this.statusMessage = `Saved ${targetPath}`;
  }

  async createNewFolioInVault() {
    await this.refreshVaultFileList();
    const freshPath = this.pickNextUniquePath();
    this.currentPath = freshPath;
    this.draftPath = freshPath;
    this.docContent = createDefaultFolioJson(
      deriveTitleFromPath(freshPath),
      this.defaultMode,
    );
    this.showFilePicker = false;
    await this.saveCurrentToVault();
    this.statusMessage = `Created ${freshPath} in vault`;
  }

  async exportMarkdownToVault(serialized, markdown) {
    if (serialized) this.docContent = serialized;
    await this.saveCurrentToVault();
    const mdPath = toMarkdownExportPath(this.currentPath);
    const content = markdown && markdown.trim() ? markdown : `# ${deriveTitleFromPath(this.currentPath)}\n`;
    await this.vault.write(mdPath, content);
    this.statusMessage = `Exported Markdown note to ${mdPath}`;
  }

  async embedBoardInActiveNote(serialized, svg) {
    if (serialized) this.docContent = serialized;
    await this.saveCurrentToVault();
    const svgPath = toSvgExportPath(this.currentPath);
    const payload =
      svg && svg.trim()
        ? svg
        : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"></svg>\n';
    await this.vault.write(svgPath, payload);
    try {
      await this.editor.insertText(`![[${svgPath}]]`);
      this.statusMessage = `Exported ${svgPath} and inserted ![[${svgPath}]] in active note`;
    } catch {
      this.statusMessage = `Exported ${svgPath} — open a Markdown note to embed ![[${svgPath}]]`;
    }
  }

  async deleteCurrentFromVault() {
    if (!this.vaultFiles.includes(this.currentPath)) {
      this.docContent = createDefaultFolioJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultMode,
      );
      this.isDirty = false;
      this.statusMessage = "Reset unsaved workspace";
      return;
    }
    const deletedPath = this.currentPath;
    await this.vault.delete(deletedPath);
    await this.refreshVaultFileList();
    if (this.vaultFiles.length > 0) {
      await this.openFolioFromVault(this.vaultFiles[0]);
      this.statusMessage = `Deleted ${deletedPath} · opened ${this.currentPath}`;
    } else {
      this.currentPath = this.pickNextUniquePath();
      this.draftPath = this.currentPath;
      this.docContent = createDefaultFolioJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultMode,
      );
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
            placeholder: "Folio/Strategy.folio",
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
            label: `Vault Folios (${this.vaultFiles.length})`,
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
                  text: "No .folio workspaces in vault yet — click Save or + New to create one.",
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
        type: "folio",
        id: "workspace",
        document: this.docContent,
        fileName: this.currentPath,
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
        await this.openFolioFromVault(event.value);
        return this.renderView();
      }
    }

    if (event.type === "folio" && event.targetId === "workspace") {
      if (event.action === "export-markdown") {
        await this.exportMarkdownToVault(event.value, event.markdown || "");
        return this.renderView();
      }
      if (event.action === "embed-note") {
        await this.embedBoardInActiveNote(event.value, event.svg || "");
        return this.renderView();
      }
      this.docContent = event.value;
      if (event.action === "save" || this.autoSave) {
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
        await this.createNewFolioInVault();
      } else if (event.targetId === "toggle-files") {
        await this.refreshVaultFileList();
        this.showFilePicker = !this.showFilePicker;
      } else if (event.targetId === "toggle-grid") {
        this.showGrid = !this.showGrid;
        await this.persistPreferences();
      } else if (event.targetId === "reload-vault") {
        await this.syncSettingsAndVault();
      } else if (event.targetId === "delete-file") {
        await this.deleteCurrentFromVault();
      } else if (event.targetId.startsWith("open:")) {
        const target = event.targetId.slice("open:".length);
        this.showFilePicker = false;
        await this.openFolioFromVault(target);
      }
    }

    return this.renderView();
  }
}

module.exports = FolioPlugin;
