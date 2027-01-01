const EXCEL_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    G: "#16a34a",
    D: "#15803d",
    L: "#86efac",
    W: "#ffffff",
  },
  frames: [
    [
      "................",
      ".GGGGGGGGGGGGGG.",
      ".GDDDDDDDDDDDDG.",
      ".GDWW..WW..LLDG.",
      ".GD.WW.W...LLDG.",
      ".GD..WWW...LLDG.",
      ".GD...WW...LLDG.",
      ".GD..W.WW..LLDG.",
      ".GD.WW..WW.LLDG.",
      ".GDDDDDDDDDDDDG.",
      ".GDLL.LLL.LLLDG.",
      ".GDDDDDDDDDDDDG.",
      ".GDLL.LLL.LLLDG.",
      ".GGGGGGGGGGGGGG.",
      "................",
      "................",
    ],
  ],
};

const DEFAULT_FOLDER = "Spreadsheets";
const SPREADSHEET_EXT_RE = /\.(xlsx|xlsm|ods|csv|tsv)$/i;

function isSpreadsheetFilePath(filePath) {
  return SPREADSHEET_EXT_RE.test(String(filePath || ""));
}

function detectFormatFromPath(filePath) {
  const lower = String(filePath || "").toLowerCase();
  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".tsv")) return "tsv";
  if (lower.endsWith(".ods")) return "ods";
  return "xlsx";
}

function sanitizeSheetPath(rawPath, defaultFolder, defaultFormat) {
  const ext = defaultFormat === "csv" ? ".csv" : ".xlsx";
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
  if (isSpreadsheetFilePath(cleaned)) {
    return cleaned;
  }
  return `${cleaned}${ext}`;
}

function toCsvExportPath(sheetPath) {
  return String(sheetPath || "Spreadsheet").replace(SPREADSHEET_EXT_RE, "") + ".csv";
}

function createStarterCsv() {
  return "Item,Category,Quantity,Unit Price,Total\nNotebook,Stationery,4,12.5,=C2*D2\nPen Pack,Stationery,6,3.5,=C3*D3\nTotal,,=SUM(C2:C3),,=SUM(E2:E3)\n";
}

function createStarterWorkbookJson() {
  return JSON.stringify({
    version: 1,
    activeSheetIndex: 0,
    sheets: [
      {
        name: "Sheet1",
        frozenRows: 1,
        rowCount: 60,
        colCount: 16,
        colWidths: { 0: 160, 1: 120, 2: 100, 3: 110, 4: 110 },
        merges: [],
        cells: {
          A1: { raw: "Item", bold: true, fill: "muted" },
          B1: { raw: "Category", bold: true, fill: "muted" },
          C1: { raw: "Quantity", bold: true, align: "right", fill: "muted" },
          D1: { raw: "Unit Price", bold: true, align: "right", fill: "muted" },
          E1: { raw: "Total", bold: true, align: "right", fill: "muted" },
          A2: { raw: "Notebook" },
          B2: { raw: "Stationery" },
          C2: { raw: "4" },
          D2: { raw: "12.5", numFmt: "currency" },
          E2: { raw: "=C2*D2", numFmt: "currency" },
          A3: { raw: "Pen Pack" },
          B3: { raw: "Stationery" },
          C3: { raw: "6" },
          D3: { raw: "3.5", numFmt: "currency" },
          E3: { raw: "=C3*D3", numFmt: "currency" },
          A4: { raw: "Total", bold: true, fill: "accent" },
          C4: { raw: "=SUM(C2:C3)", bold: true, fill: "accent" },
          E4: { raw: "=SUM(E2:E3)", bold: true, numFmt: "currency", fill: "accent" },
        },
      },
    ],
  });
}

class ExcelSheetPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.defaultFolder = DEFAULT_FOLDER;
    this.defaultFormat = "xlsx";
    this.autoSave = true;
    this.vaultFiles = [];
    this.currentPath = `${DEFAULT_FOLDER}/Untitled.xlsx`;
    this.draftPath = this.currentPath;
    this.currentFormat = "xlsx";
    this.payloadData = "";
    this.isDirty = false;
    this.showFilePicker = false;
    this.statusMessage = "Ready · open any .xlsx, .ods, .csv, or .tsv file from your vault";
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "excel-sheet-settings",
      title: "Excel & Spreadsheets",
      fields: [
        {
          key: "defaultFolder",
          type: "text",
          label: "Default vault folder for spreadsheets",
          defaultValue: DEFAULT_FOLDER,
        },
        {
          key: "defaultFormat",
          type: "text",
          label: "Default format for new files (xlsx or csv)",
          defaultValue: "xlsx",
        },
        {
          key: "autoSave",
          type: "boolean",
          label: "Auto-save edits back to vault",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "excel-sheet",
      name: "Excel & Spreadsheets",
      render: () => this.renderView(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "excel-sheet:open",
      title: "Open Excel & Spreadsheets",
      callback: async () => {
        await this.refreshVaultFileList();
        this.workspace.openLeaf("excel-sheet");
      },
    });

    this.commands.register({
      id: "excel-sheet:new-xlsx",
      title: "Excel: Create New Workbook (.xlsx)",
      callback: async () => {
        await this.createNewSheet("xlsx");
        this.workspace.openLeaf("excel-sheet");
      },
    });

    this.commands.register({
      id: "excel-sheet:new-csv",
      title: "Excel: Create New CSV Sheet (.csv)",
      callback: async () => {
        await this.createNewSheet("csv");
        this.workspace.openLeaf("excel-sheet");
      },
    });

    this.workspace.registerRailIcon({
      id: "excel-sheet-rail",
      label: "Excel",
      tooltip: "Excel & Spreadsheets",
      icon: "table",
      sprite: EXCEL_ICON_SPRITE,
      viewId: "excel-sheet",
      commandId: "excel-sheet:open",
    });
  }

  async persistPreferences() {
    const existing = await this.loadData();
    await this.saveData({
      ...(existing && typeof existing === "object" ? existing : {}),
      defaultFolder: this.defaultFolder,
      defaultFormat: this.defaultFormat,
      autoSave: this.autoSave,
      lastActivePath: this.currentPath,
    });
  }

  async refreshVaultFileList() {
    try {
      const all = await this.vault.list();
      this.vaultFiles = Array.isArray(all)
        ? all.filter(isSpreadsheetFilePath).sort()
        : [];
    } catch {
      this.vaultFiles = [];
    }
  }

  pickNextUniquePath(format) {
    const folder = this.defaultFolder
      ? this.defaultFolder.replace(/^\/+|\/+$/g, "")
      : "";
    const ext = format === "csv" ? ".csv" : ".xlsx";
    const prefix = folder ? `${folder}/` : "";
    const first = `${prefix}Untitled${ext}`;
    if (!this.vaultFiles.includes(first)) return first;
    let n = 1;
    while (this.vaultFiles.includes(`${prefix}Sheet ${n}${ext}`)) n += 1;
    return `${prefix}Sheet ${n}${ext}`;
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.defaultFolder =
      typeof data?.defaultFolder === "string" && data.defaultFolder.trim()
        ? data.defaultFolder.trim()
        : DEFAULT_FOLDER;
    if (typeof data?.defaultFormat === "string") {
      const fmt = data.defaultFormat.trim().toLowerCase();
      this.defaultFormat = fmt === "csv" ? "csv" : "xlsx";
    }
    if (typeof data?.autoSave === "boolean") {
      this.autoSave = data.autoSave;
    }

    await this.refreshVaultFileList();

    const preferred =
      typeof data?.lastActivePath === "string" &&
      this.vaultFiles.includes(data.lastActivePath)
        ? data.lastActivePath
        : this.vaultFiles[0] || null;

    if (preferred) {
      await this.openFileFromVault(preferred);
    } else {
      const freshPath = this.pickNextUniquePath(this.defaultFormat);
      this.currentPath = freshPath;
      this.draftPath = freshPath;
      this.currentFormat = detectFormatFromPath(freshPath);
      this.payloadData =
        this.currentFormat === "csv"
          ? createStarterCsv()
          : createStarterWorkbookJson();
      this.isDirty = false;
      this.statusMessage = `New workbook (${freshPath}) · edit cells or click Save to store in vault`;
    }
  }

  async openFileFromVault(targetPath) {
    const normalized = sanitizeSheetPath(
      targetPath,
      this.defaultFolder,
      this.defaultFormat,
    );
    const format = detectFormatFromPath(normalized);
    try {
      const content = await this.vault.read(normalized);
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.currentFormat = format;
      this.payloadData = content;
      this.isDirty = false;
      if (!this.vaultFiles.includes(normalized)) {
        await this.refreshVaultFileList();
      }
      this.statusMessage =
        format === "ods"
          ? `Opened ${normalized} (OpenDocument) · edits save as .xlsx if renamed`
          : `Opened ${normalized} (${format.toUpperCase()})`;
      await this.persistPreferences();
    } catch {
      this.currentPath = normalized;
      this.draftPath = normalized;
      this.currentFormat = format;
      this.payloadData =
        format === "csv" ? createStarterCsv() : createStarterWorkbookJson();
      this.isDirty = false;
      this.statusMessage = `Ready to create ${normalized}`;
    }
  }

  async saveCurrentToVault(overridePayload) {
    let targetPath = sanitizeSheetPath(
      this.draftPath,
      this.defaultFolder,
      this.defaultFormat,
    );
    if (targetPath.toLowerCase().endsWith(".ods")) {
      targetPath = targetPath.replace(/\.ods$/i, ".xlsx");
    }
    const payload =
      typeof overridePayload === "string" ? overridePayload : this.payloadData;
    await this.vault.write(targetPath, payload);
    this.currentPath = targetPath;
    this.draftPath = targetPath;
    this.currentFormat = detectFormatFromPath(targetPath);
    this.payloadData = payload;
    this.isDirty = false;
    await this.refreshVaultFileList();
    await this.persistPreferences();
    this.statusMessage = `Saved ${targetPath} in vault`;
  }

  async createNewSheet(format) {
    await this.refreshVaultFileList();
    const freshPath = this.pickNextUniquePath(format);
    this.currentPath = freshPath;
    this.draftPath = freshPath;
    this.currentFormat = format;
    this.payloadData =
      format === "csv" ? createStarterCsv() : createStarterWorkbookJson();
    this.isDirty = true;
    this.showFilePicker = false;
    if (format === "csv") {
      await this.saveCurrentToVault(this.payloadData);
      this.statusMessage = `Created ${freshPath} in vault`;
    } else {
      this.statusMessage = `New ${freshPath} ready · edit any cell or click Save to write .xlsx to vault`;
    }
  }

  async deleteCurrentFromVault() {
    if (!this.vaultFiles.includes(this.currentPath)) {
      this.payloadData = "";
      this.isDirty = false;
      this.statusMessage = "Cleared unsaved workbook";
      return;
    }
    const removed = this.currentPath;
    await this.vault.delete(removed);
    await this.refreshVaultFileList();
    if (this.vaultFiles.length > 0) {
      await this.openFileFromVault(this.vaultFiles[0]);
      this.statusMessage = `Deleted ${removed} · opened ${this.currentPath}`;
    } else {
      const next = this.pickNextUniquePath(this.defaultFormat);
      this.currentPath = next;
      this.draftPath = next;
      this.currentFormat = detectFormatFromPath(next);
      this.payloadData = "";
      this.isDirty = false;
      this.statusMessage = `Deleted ${removed}`;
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
            placeholder: "Spreadsheets/Budget.xlsx",
          },
          {
            type: "button",
            id: "save-file",
            label: this.isDirty ? "Save *" : "Save",
            variant: "primary",
          },
          {
            type: "button",
            id: "new-xlsx",
            label: "+ New .xlsx",
            variant: "ghost",
          },
          {
            type: "button",
            id: "new-csv",
            label: "+ New .csv",
            variant: "ghost",
          },
          {
            type: "button",
            id: "toggle-files",
            label: `Vault Sheets (${this.vaultFiles.length})`,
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
                  text: "No .xlsx, .ods, .csv, or .tsv files found in vault yet.",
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
        type: "spreadsheet",
        id: "sheet",
        data: this.payloadData,
        format: this.currentFormat,
        fileName: this.currentPath,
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
        await this.openFileFromVault(event.value);
        return this.renderView();
      }
    }

    if (event.type === "spreadsheet" && event.targetId === "sheet") {
      if (event.action === "embed-markdown") {
        try {
          await this.editor.insertText(`\n${event.value}\n`);
          this.statusMessage = `Inserted Markdown table from ${this.currentPath} into active note`;
        } catch {
          this.statusMessage = "Open a Markdown note first to embed the table";
        }
        return this.renderView();
      }
      if (event.action === "export-csv") {
        const csvPath = toCsvExportPath(this.currentPath);
        await this.vault.write(csvPath, event.value);
        await this.refreshVaultFileList();
        this.statusMessage = `Exported ${csvPath} in vault`;
        return this.renderView();
      }
      this.payloadData = event.value;
      if (this.autoSave) {
        await this.saveCurrentToVault(event.value);
      } else {
        this.isDirty = true;
        this.statusMessage = `Unsaved changes in ${this.draftPath} · click Save to write to vault`;
      }
      return this.renderView();
    }

    if (event.type === "click") {
      if (event.targetId === "save-file") {
        await this.saveCurrentToVault();
      } else if (event.targetId === "new-xlsx") {
        await this.createNewSheet("xlsx");
      } else if (event.targetId === "new-csv") {
        await this.createNewSheet("csv");
      } else if (event.targetId === "toggle-files") {
        await this.refreshVaultFileList();
        this.showFilePicker = !this.showFilePicker;
      } else if (event.targetId === "reload-vault") {
        await this.syncSettingsAndVault();
      } else if (event.targetId === "delete-file") {
        await this.deleteCurrentFromVault();
      } else if (event.targetId.startsWith("open:")) {
        const filePath = event.targetId.slice("open:".length);
        this.showFilePicker = false;
        await this.openFileFromVault(filePath);
      }
    }

    return this.renderView();
  }
}

module.exports = ExcelSheetPlugin;
