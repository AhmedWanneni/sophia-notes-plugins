const DATABOOK_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    B: "#2563eb",
    W: "#ffffff",
    G: "#22c55e",
    A: "#f59e0b",
  },
  frames: [
    [
      "................",
      "..BBBBBBBBBBBB..",
      ".BBBBBBBBBBBBBB.",
      ".BBWWWWWWWWWWBB.",
      ".BBWWWWWWWWWWBB.",
      ".BBBBBBBBBBBBBB.",
      ".BBWWWBBGGGGGGB.",
      ".BBWWWBBGGGGGG..",
      ".BBBBBBBBBBBBBB.",
      ".BBWWWBBAAAAAAB.",
      ".BBWWWBBAAAAAA..",
      ".BBBBBBBBBBBBBB.",
      ".BBWWWBBWWWWWBB.",
      "..BBBBBBBBBBBB..",
      "................",
      "................",
    ],
  ],
};

const DEFAULT_FOLDER = "Databooks";
const VALID_STARTERS = ["finance", "workout", "blank"];

function createDefaultDatabookJson(title, starter) {
  const safeTitle =
    String(title || "Finance plan").trim() || "Finance plan";
  const kind = VALID_STARTERS.includes(starter) ? starter : "finance";

  if (kind === "workout") {
    return `${JSON.stringify(
      {
        version: 1,
        title: safeTitle,
        icon: "🏋️",
        description:
          "Weekly training split with interactive warm-up & exercise cards.",
        titlePropertyName: "Session",
        activeViewId: "view-gallery",
        properties: [
          {
            id: "focus",
            name: "Focus",
            type: "select",
            options: [
              { id: "push", label: "Push", color: "emerald" },
              { id: "pull", label: "Pull", color: "ocean" },
              { id: "legs", label: "Legs", color: "amber" },
              { id: "nutrition", label: "Nutrition", color: "accent" },
            ],
          },
          { id: "minutes", name: "Minutes", type: "number", aggregate: "avg" },
          {
            id: "done",
            name: "Completed",
            type: "checkbox",
            aggregate: "checked",
          },
        ],
        views: [
          {
            id: "view-gallery",
            name: "Gallery view",
            type: "gallery",
            galleryPreview: "body",
            listPropertyIds: ["focus"],
          },
          { id: "view-table", name: "Table", type: "table" },
          {
            id: "view-board",
            name: "Board",
            type: "board",
            groupByPropertyId: "focus",
          },
          { id: "view-dashboard", name: "Dashboard", type: "dashboard" },
          {
            id: "view-list",
            name: "List",
            type: "list",
            listPropertyIds: ["focus"],
          },
        ],
        rows: [
          {
            id: "w-1",
            title: "Monday : Chest, shoulders, triceps",
            properties: { focus: "Push", minutes: 60, done: false },
            body: "- [ ] Warm up :\n- 5 circle\n- shoulder warm up (with a band)\n- [ ] Chest\n- bench press\n- incline bench press (warm up with dumbbell)",
            createdAt: "2026-01-01T09:00:00.000Z",
          },
          {
            id: "w-2",
            title: "Wednesday : Back & biceps",
            properties: { focus: "Pull", minutes: 55, done: false },
            body: "- [ ] Warm up\n- warm up back 20 with band\n- shoulder dislocation 20 reps with band\n- [ ] Back & traps",
            createdAt: "2026-01-02T09:00:00.000Z",
          },
        ],
        templates: [
          {
            id: "tpl-workout-day",
            name: "Training Session",
            defaultTitle: "New training session",
            properties: { focus: "Push", minutes: 45, done: false },
            body: "- [ ] Warm up :\n- dynamic mobility (5 min)\n- [ ] Main lifts\n- exercise 1",
          },
        ],
      },
      null,
      2,
    )}\n`;
  }

  if (kind === "blank") {
    return `${JSON.stringify(
      {
        version: 1,
        title: safeTitle,
        icon: "🗂️",
        description: "",
        titlePropertyName: "Name",
        activeViewId: "view-table",
        properties: [
          {
            id: "status",
            name: "Status",
            type: "select",
            options: [
              { id: "todo", label: "To do", color: "amber" },
              { id: "doing", label: "In progress", color: "ocean" },
              { id: "done", label: "Done", color: "emerald" },
            ],
          },
          { id: "done", name: "Done", type: "checkbox", aggregate: "checked" },
        ],
        views: [
          { id: "view-table", name: "Table", type: "table" },
          {
            id: "view-board",
            name: "Board",
            type: "board",
            groupByPropertyId: "status",
          },
          {
            id: "view-gallery",
            name: "Gallery",
            type: "gallery",
            galleryPreview: "body",
          },
          { id: "view-dashboard", name: "Dashboard", type: "dashboard" },
          {
            id: "view-list",
            name: "List",
            type: "list",
            listPropertyIds: ["status"],
          },
        ],
        rows: [],
        templates: [],
      },
      null,
      2,
    )}\n`;
  }

  return `${JSON.stringify(
    {
      version: 1,
      title: safeTitle,
      icon: "💵",
      description: "",
      titlePropertyName: "Expenses",
      activeViewId: "view-table",
      properties: [
        { id: "price", name: "Price", type: "number", aggregate: "sum" },
        {
          id: "urgency",
          name: "Urgency",
          type: "select",
          options: [
            { id: "urgent", label: "Urgent", color: "emerald" },
            { id: "not-urgent", label: "Not urgent", color: "amber" },
          ],
        },
        {
          id: "importance",
          name: "Importance",
          type: "select",
          options: [
            { id: "important", label: "Important", color: "emerald" },
            { id: "normal", label: "Normal", color: "ocean" },
          ],
        },
        { id: "done", name: "DONE", type: "checkbox", aggregate: "checked" },
      ],
      views: [
        { id: "view-table", name: "Table", type: "table" },
        {
          id: "view-board",
          name: "Board",
          type: "board",
          groupByPropertyId: "urgency",
        },
        {
          id: "view-gallery",
          name: "Gallery",
          type: "gallery",
          galleryPreview: "body",
          listPropertyIds: ["urgency", "price"],
        },
        { id: "view-dashboard", name: "Dashboard", type: "dashboard" },
        {
          id: "view-list",
          name: "List",
          type: "list",
          listPropertyIds: ["urgency"],
        },
      ],
      rows: [
        {
          id: "row-1",
          title: "Monthly groceries",
          properties: {
            price: 120,
            urgency: "Urgent",
            importance: "Important",
            done: false,
          },
          body: "- [ ] Fresh produce\n- [ ] Pantry staples",
          createdAt: "2026-01-01T09:00:00.000Z",
        },
        {
          id: "row-2",
          title: "Gym 3 months",
          properties: {
            price: 120,
            urgency: "Urgent",
            importance: "Important",
            done: true,
          },
          body: "- Quarterly membership renewal",
          createdAt: "2026-01-02T09:00:00.000Z",
        },
        {
          id: "row-3",
          title: "27-inch monitor",
          properties: {
            price: 485,
            urgency: "Not urgent",
            importance: "Important",
            done: true,
          },
          body: "- [x] Compare IPS panels",
          createdAt: "2026-01-03T09:00:00.000Z",
        },
      ],
      templates: [
        {
          id: "tpl-urgent-expense",
          name: "Urgent Expense",
          defaultTitle: "New urgent expense",
          properties: {
            price: 0,
            urgency: "Urgent",
            importance: "Important",
            done: false,
          },
          body: "- [ ] Confirm price\n- [ ] Save receipt",
        },
      ],
    },
    null,
    2,
  )}\n`;
}

function isDatabookFilePath(filePath) {
  return /\.databook$/i.test(String(filePath || ""));
}

function deriveTitleFromPath(filePath) {
  const base = String(filePath || "Finance plan")
    .split("/")
    .pop()
    .replace(/\.databook$/i, "")
    .trim();
  return base || "Untitled Databook";
}

function sanitizeVaultDatabookPath(rawPath, defaultFolder) {
  const cleaned = String(rawPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\.\.+/g, "");
  if (!cleaned) {
    const folder = String(defaultFolder || DEFAULT_FOLDER)
      .trim()
      .replace(/^\/+|\/+$/g, "");
    return folder ? `${folder}/Finance plan.databook` : "Finance plan.databook";
  }
  return isDatabookFilePath(cleaned) ? cleaned : `${cleaned}.databook`;
}

function toMarkdownExportPath(databookPath) {
  return databookPath.replace(/\.databook$/i, ".md");
}

function summarizeDatabookJson(raw) {
  try {
    const parsed = JSON.parse(raw);
    const rows = Array.isArray(parsed?.rows) ? parsed.rows.length : 0;
    const views = Array.isArray(parsed?.views) ? parsed.views.length : 0;
    return `${rows} page${rows === 1 ? "" : "s"}, ${views} view${views === 1 ? "" : "s"}`;
  } catch {
    return "";
  }
}

class DatabookPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.defaultFolder = DEFAULT_FOLDER;
    this.defaultStarter = "finance";
    this.autoSave = true;
    this.vaultFiles = [];
    this.customTemplates = [];
    this.currentPath = `${DEFAULT_FOLDER}/Finance plan.databook`;
    this.draftPath = this.currentPath;
    this.docContent = createDefaultDatabookJson("Finance plan", "finance");
    this.isDirty = false;
    this.showFilePicker = false;
    this.statusMessage =
      "Databook ready · switch between Table, Board, Gallery, Dashboard & List views";
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "databook-settings",
      title: "Databook",
      fields: [
        {
          key: "defaultFolder",
          type: "text",
          label: "Default vault folder for Databooks",
          defaultValue: DEFAULT_FOLDER,
        },
        {
          key: "defaultStarter",
          type: "text",
          label: "Default starter for new databooks (finance, workout, or blank)",
          defaultValue: "finance",
        },
        {
          key: "autoSave",
          type: "boolean",
          label: "Auto-save changes to vault while editing",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "databook",
      name: "Databook",
      render: () => this.renderView(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "databook:open",
      title: "Open Databook",
      callback: async () => {
        await this.refreshVaultFileList();
        this.workspace.openLeaf("databook");
      },
    });

    this.commands.register({
      id: "databook:new",
      title: "Databook: Create New Data Page",
      callback: async () => {
        await this.createNewDatabookInVault();
        this.workspace.openLeaf("databook");
      },
    });

    this.workspace.registerRailIcon({
      id: "databook-rail",
      label: "Databook",
      tooltip: "Databook (Structured Pages, Views & Templates)",
      icon: "grid",
      sprite: DATABOOK_ICON_SPRITE,
      viewId: "databook",
      commandId: "databook:open",
    });
  }

  async persistPreferences(extra) {
    const existing = await this.loadData();
    await this.saveData({
      ...(existing && typeof existing === "object" ? existing : {}),
      defaultFolder: this.defaultFolder,
      defaultStarter: this.defaultStarter,
      autoSave: this.autoSave,
      lastActivePath: this.currentPath,
      customTemplates: this.customTemplates,
      ...(extra || {}),
    });
  }

  async refreshVaultFileList() {
    try {
      const all = await this.vault.list();
      this.vaultFiles = Array.isArray(all)
        ? all.filter(isDatabookFilePath).sort()
        : [];
    } catch {
      this.vaultFiles = [];
    }
  }

  pickNextUniquePath(baseName) {
    const folder = this.defaultFolder
      ? this.defaultFolder.replace(/^\/+|\/+$/g, "")
      : "";
    const prefix = folder ? `${folder}/` : "";
    const cleanBase = String(baseName || "Databook")
      .trim()
      .replace(/[\\/]+/g, "-");
    const first = `${prefix}${cleanBase}.databook`;
    if (!this.vaultFiles.includes(first)) return first;
    let counter = 2;
    while (this.vaultFiles.includes(`${prefix}${cleanBase} ${counter}.databook`)) {
      counter += 1;
    }
    return `${prefix}${cleanBase} ${counter}.databook`;
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.defaultFolder =
      typeof data?.defaultFolder === "string" && data.defaultFolder.trim()
        ? data.defaultFolder.trim()
        : DEFAULT_FOLDER;
    if (
      typeof data?.defaultStarter === "string" &&
      VALID_STARTERS.includes(data.defaultStarter.trim().toLowerCase())
    ) {
      this.defaultStarter = data.defaultStarter.trim().toLowerCase();
    }
    if (typeof data?.autoSave === "boolean") {
      this.autoSave = data.autoSave;
    }
    if (Array.isArray(data?.customTemplates)) {
      this.customTemplates = data.customTemplates;
    }

    await this.refreshVaultFileList();

    const preferred =
      typeof data?.lastActivePath === "string" &&
      this.vaultFiles.includes(data.lastActivePath)
        ? data.lastActivePath
        : this.vaultFiles[0] || null;

    if (preferred) {
      await this.openDatabookFromVault(preferred);
    } else {
      this.currentPath = this.pickNextUniquePath("Finance plan");
      this.draftPath = this.currentPath;
      this.docContent = createDefaultDatabookJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultStarter,
      );
      this.isDirty = false;
      this.statusMessage = `New databook (${this.currentPath}) · edit or click Save to store in vault`;
    }
  }

  async openDatabookFromVault(targetPath) {
    const normalized = sanitizeVaultDatabookPath(
      targetPath,
      this.defaultFolder,
    );
    try {
      const raw = await this.vault.read(normalized);
      this.docContent =
        raw && raw.trim()
          ? raw
          : createDefaultDatabookJson(
              deriveTitleFromPath(normalized),
              this.defaultStarter,
            );
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.isDirty = false;
      if (!this.vaultFiles.includes(normalized)) {
        await this.refreshVaultFileList();
      }
      const summary = summarizeDatabookJson(this.docContent);
      this.statusMessage = `Opened ${normalized}${summary ? ` (${summary})` : ""}`;
      await this.persistPreferences();
    } catch {
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.docContent = createDefaultDatabookJson(
        deriveTitleFromPath(normalized),
        this.defaultStarter,
      );
      this.isDirty = false;
      this.statusMessage = `Ready to create ${normalized}`;
    }
  }

  async saveCurrentToVault() {
    const targetPath = sanitizeVaultDatabookPath(
      this.draftPath,
      this.defaultFolder,
    );
    const payload =
      this.docContent ||
      createDefaultDatabookJson(
        deriveTitleFromPath(targetPath),
        this.defaultStarter,
      );
    await this.vault.write(targetPath, payload);
    this.currentPath = targetPath;
    this.draftPath = targetPath;
    this.isDirty = false;
    await this.refreshVaultFileList();
    await this.persistPreferences();
    this.statusMessage = `Saved ${targetPath}`;
  }

  async createNewDatabookInVault(customTitle, customJson) {
    await this.refreshVaultFileList();
    const freshPath = this.pickNextUniquePath(customTitle || "Databook");
    this.currentPath = freshPath;
    this.draftPath = freshPath;
    this.docContent =
      customJson && customJson.trim()
        ? customJson
        : createDefaultDatabookJson(
            deriveTitleFromPath(freshPath),
            this.defaultStarter,
          );
    this.showFilePicker = false;
    await this.saveCurrentToVault();
    this.statusMessage = `Created ${freshPath} in vault`;
  }

  async saveCustomTemplate(name, serializedDoc) {
    const cleanName = String(name || "").trim();
    if (!cleanName || !serializedDoc) return;
    try {
      const parsed = JSON.parse(serializedDoc);
      const entry = {
        id: `custom-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: cleanName,
        icon: parsed.icon || "🗂️",
        description: parsed.description || "Saved custom template",
        document: parsed,
      };
      const filtered = this.customTemplates.filter(
        (t) => t.name.toLowerCase() !== cleanName.toLowerCase(),
      );
      this.customTemplates = [entry, ...filtered];
      await this.persistPreferences();
      this.statusMessage = `Saved custom Databook template "${cleanName}"`;
    } catch {
      this.statusMessage = "Could not save template (invalid document data)";
    }
  }

  async deleteCustomTemplate(name) {
    const cleanName = String(name || "").trim().toLowerCase();
    this.customTemplates = this.customTemplates.filter(
      (t) => String(t.name || "").toLowerCase() !== cleanName,
    );
    await this.persistPreferences();
    this.statusMessage = `Removed template "${name}"`;
  }

  async exportMarkdownToVault(serialized, markdown) {
    if (serialized) this.docContent = serialized;
    await this.saveCurrentToVault();
    const mdPath = toMarkdownExportPath(this.currentPath);
    const content =
      markdown && markdown.trim()
        ? markdown
        : `# ${deriveTitleFromPath(this.currentPath)}\n`;
    await this.vault.write(mdPath, content);
    this.statusMessage = `Exported Markdown table to ${mdPath}`;
  }

  async embedTableInActiveNote(serialized, markdown) {
    if (serialized) this.docContent = serialized;
    await this.saveCurrentToVault();
    const snippet =
      markdown && markdown.trim()
        ? markdown
        : `# ${deriveTitleFromPath(this.currentPath)}\n`;
    try {
      await this.editor.insertText(snippet);
      this.statusMessage = `Embedded Databook table into active note`;
    } catch {
      const mdPath = toMarkdownExportPath(this.currentPath);
      await this.vault.write(mdPath, snippet);
      this.statusMessage = `Saved ${mdPath} — open a Markdown note to embed directly`;
    }
  }

  async deleteCurrentFromVault() {
    if (!this.vaultFiles.includes(this.currentPath)) {
      this.docContent = createDefaultDatabookJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultStarter,
      );
      this.isDirty = false;
      this.statusMessage = "Reset unsaved databook";
      return;
    }
    const deletedPath = this.currentPath;
    await this.vault.delete(deletedPath);
    await this.refreshVaultFileList();
    if (this.vaultFiles.length > 0) {
      await this.openDatabookFromVault(this.vaultFiles[0]);
      this.statusMessage = `Deleted ${deletedPath} · opened ${this.currentPath}`;
    } else {
      this.currentPath = this.pickNextUniquePath("Finance plan");
      this.draftPath = this.currentPath;
      this.docContent = createDefaultDatabookJson(
        deriveTitleFromPath(this.currentPath),
        this.defaultStarter,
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
            placeholder: "Databooks/Finance plan.databook",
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
            label: `Vault Databooks (${this.vaultFiles.length})`,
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
                  text: "No .databook files in vault yet — click Save or + New to create one.",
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
        type: "databook",
        id: "databook",
        document: this.docContent,
        fileName: this.currentPath,
        customTemplates: JSON.stringify(this.customTemplates),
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
        await this.openDatabookFromVault(event.value);
        return this.renderView();
      }
    }

    if (event.type === "databook" && event.targetId === "databook") {
      if (event.action === "export-markdown") {
        await this.exportMarkdownToVault(event.value, event.markdown || "");
        return this.renderView();
      }
      if (event.action === "embed-note") {
        await this.embedTableInActiveNote(event.value, event.markdown || "");
        return this.renderView();
      }
      if (event.action === "save-databook-template") {
        await this.saveCustomTemplate(
          event.templateName,
          event.templateJson || event.value,
        );
        return this.renderView();
      }
      if (event.action === "delete-databook-template") {
        await this.deleteCustomTemplate(event.templateName);
        return this.renderView();
      }
      if (event.action === "apply-databook-template") {
        await this.createNewDatabookInVault(
          event.templateName,
          event.templateJson || event.value,
        );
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
        await this.createNewDatabookInVault();
      } else if (event.targetId === "toggle-files") {
        await this.refreshVaultFileList();
        this.showFilePicker = !this.showFilePicker;
      } else if (event.targetId === "reload-vault") {
        await this.syncSettingsAndVault();
      } else if (event.targetId === "delete-file") {
        await this.deleteCurrentFromVault();
      } else if (event.targetId.startsWith("open:")) {
        const target = event.targetId.slice("open:".length);
        this.showFilePicker = false;
        await this.openDatabookFromVault(target);
      }
    }

    return this.renderView();
  }
}

module.exports = DatabookPlugin;
