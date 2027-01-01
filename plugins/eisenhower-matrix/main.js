const MATRIX_ICON_SPRITE = {
  width: 16,
  height: 16,
  palette: {
    ".": "transparent",
    R: "#ef4444",
    B: "#3b82f6",
    A: "#f59e0b",
    G: "#6b7280",
  },
  frames: [
    [
      "................",
      ".RRRRRR..BBBBBB.",
      ".RRRRRR..BBBBBB.",
      ".RRRRRR..BBBBBB.",
      ".RRRRRR..BBBBBB.",
      ".RRRRRR..BBBBBB.",
      ".RRRRRR..BBBBBB.",
      "................",
      "................",
      ".AAAAAA..GGGGGG.",
      ".AAAAAA..GGGGGG.",
      ".AAAAAA..GGGGGG.",
      ".AAAAAA..GGGGGG.",
      ".AAAAAA..GGGGGG.",
      ".AAAAAA..GGGGGG.",
      "................",
    ],
  ],
};

const QUADRANTS = [
  { key: "do", title: "Do Now (Urgent & Important)", addLabel: "+ Do Now" },
  { key: "schedule", title: "Schedule (Not Urgent & Important)", addLabel: "+ Schedule" },
  { key: "delegate", title: "Delegate (Urgent & Not Important)", addLabel: "+ Delegate" },
  { key: "eliminate", title: "Eliminate (Not Urgent & Not Important)", addLabel: "+ Eliminate" },
];

const DEFAULT_NOTE_PATH = "Eisenhower Matrix.md";

function parseMatrixMarkdown(markdown) {
  const tasks = [];
  let currentQuadrant = "do";
  let nextId = 1;
  for (const rawLine of String(markdown || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^#\s+Do Now/i.test(line)) currentQuadrant = "do";
    else if (/^#\s+Schedule/i.test(line)) currentQuadrant = "schedule";
    else if (/^#\s+Delegate/i.test(line)) currentQuadrant = "delegate";
    else if (/^#\s+Eliminate/i.test(line)) currentQuadrant = "eliminate";
    else {
      const match = line.match(/^-\s+\[([ xX])\]\s+(.+)$/);
      if (match) {
        tasks.push({
          id: `t${nextId++}`,
          quadrant: currentQuadrant,
          done: match[1].toLowerCase() === "x",
          text: match[2].trim(),
        });
      }
    }
  }
  return tasks;
}

function serializeMatrixMarkdown(tasks) {
  const sections = QUADRANTS.map((q) => {
    const lines = tasks
      .filter((t) => t.quadrant === q.key)
      .map((t) => `- [${t.done ? "x" : " "}] ${t.text}`);
    return `# ${q.title}\n${lines.join("\n")}`;
  });
  return `${sections.join("\n\n")}\n`;
}

class EisenhowerMatrixPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.tasks = [];
    this.draftText = "";
    this.notePath = DEFAULT_NOTE_PATH;
    this.showDone = true;
    this.nextSeq = 1000;
  }

  async onload() {
    await this.syncSettingsAndVault();

    this.settings.addTab({
      id: "eisenhower-settings",
      title: "Eisenhower Matrix",
      fields: [
        {
          key: "notePath",
          type: "text",
          label: "Vault Markdown file",
          defaultValue: DEFAULT_NOTE_PATH,
        },
        {
          key: "showDone",
          type: "boolean",
          label: "Show completed tasks",
          defaultValue: true,
        },
      ],
    });

    this.workspace.registerView({
      id: "eisenhower-matrix",
      name: "Eisenhower Matrix",
      render: () => this.renderMatrix(),
      onEvent: (event) => this.handleEvent(event),
    });

    this.commands.register({
      id: "eisenhower-matrix:open",
      title: "Open Eisenhower Matrix",
      callback: () => {
        this.workspace.openLeaf("eisenhower-matrix");
      },
    });

    this.workspace.registerRailIcon({
      id: "eisenhower-matrix-rail",
      label: "Eisenhower Matrix",
      tooltip: "Eisenhower Matrix",
      icon: "grid",
      sprite: MATRIX_ICON_SPRITE,
      viewId: "eisenhower-matrix",
    });
  }

  async syncSettingsAndVault() {
    const data = await this.loadData();
    this.notePath =
      typeof data?.notePath === "string" && data.notePath.trim()
        ? data.notePath.trim()
        : DEFAULT_NOTE_PATH;
    if (typeof data?.showDone === "boolean") {
      this.showDone = data.showDone;
    }
    await this.loadFromVault();
  }

  async loadFromVault() {
    try {
      const content = await this.vault.read(this.notePath);
      this.tasks = parseMatrixMarkdown(content);
    } catch {
      this.tasks = [];
    }
  }

  async persistToVault() {
    const markdown = serializeMatrixMarkdown(this.tasks);
    await this.vault.write(this.notePath, markdown);
  }

  renderMatrix() {
    const visibleTasks = this.showDone
      ? this.tasks
      : this.tasks.filter((t) => !t.done);

    return {
      type: "stack",
      layout: "vertical",
      children: [
        {
          type: "stack",
          layout: "horizontal",
          children: [
            {
              type: "input",
              id: "draft-input",
              value: this.draftText,
              placeholder: "Add a task, then choose a quadrant...",
            },
            ...QUADRANTS.map((q) => ({
              type: "button",
              id: `add:${q.key}`,
              label: q.addLabel,
              variant: q.key === "do" ? "primary" : "ghost",
              disabled: !this.draftText.trim(),
            })),
            {
              type: "button",
              id: "toggle-done",
              label: this.showDone ? "Hide Done" : "Show Done",
              variant: "ghost",
            },
            {
              type: "button",
              id: "clear-done",
              label: "Clear Done",
              variant: "ghost",
              disabled: !this.tasks.some((t) => t.done),
            },
            {
              type: "button",
              id: "reload-vault",
              label: "Reload",
              variant: "ghost",
            },
          ],
        },
        {
          type: "stack",
          layout: "grid",
          children: QUADRANTS.map((q) => {
            const qTasks = visibleTasks.filter((t) => t.quadrant === q.key);
            return {
              type: "stack",
              layout: "vertical",
              title: `${q.title} (${qTasks.length})`,
              children:
                qTasks.length === 0
                  ? [{ type: "text", variant: "muted", text: "No tasks" }]
                  : qTasks.map((task) => ({
                      type: "stack",
                      layout: "horizontal",
                      children: [
                        {
                          type: "checkbox",
                          id: `toggle:${task.id}`,
                          label: task.text,
                          checked: task.done,
                        },
                        {
                          type: "button",
                          id: `move:${task.id}`,
                          label: "→",
                          variant: "ghost",
                        },
                        {
                          type: "button",
                          id: `delete:${task.id}`,
                          label: "×",
                          variant: "danger",
                        },
                      ],
                    })),
            };
          }),
        },
      ],
    };
  }

  async handleEvent(event) {
    if (event.type === "input" && event.targetId === "draft-input") {
      this.draftText = event.value;
      return this.renderMatrix();
    }

    if (event.type === "toggle" && event.targetId.startsWith("toggle:")) {
      const id = event.targetId.slice("toggle:".length);
      const task = this.tasks.find((t) => t.id === id);
      if (task) {
        task.done = event.checked;
        await this.persistToVault();
      }
      return this.renderMatrix();
    }

    if (event.type === "click") {
      if (event.targetId.startsWith("add:")) {
        const quadrant = event.targetId.slice("add:".length);
        const text = this.draftText.trim();
        if (text) {
          this.tasks.push({
            id: `t${++this.nextSeq}`,
            quadrant,
            done: false,
            text,
          });
          this.draftText = "";
          await this.persistToVault();
        }
        return this.renderMatrix();
      }

      if (event.targetId === "toggle-done") {
        this.showDone = !this.showDone;
        await this.saveData({
          notePath: this.notePath,
          showDone: this.showDone,
        });
        return this.renderMatrix();
      }

      if (event.targetId === "reload-vault") {
        await this.syncSettingsAndVault();
        return this.renderMatrix();
      }

      if (event.targetId === "clear-done") {
        this.tasks = this.tasks.filter((t) => !t.done);
        await this.persistToVault();
        return this.renderMatrix();
      }

      if (event.targetId.startsWith("move:")) {
        const id = event.targetId.slice("move:".length);
        const task = this.tasks.find((t) => t.id === id);
        if (task) {
          const idx = QUADRANTS.findIndex((q) => q.key === task.quadrant);
          task.quadrant = QUADRANTS[(idx + 1) % QUADRANTS.length].key;
          await this.persistToVault();
        }
        return this.renderMatrix();
      }

      if (event.targetId.startsWith("delete:")) {
        const id = event.targetId.slice("delete:".length);
        this.tasks = this.tasks.filter((t) => t.id !== id);
        await this.persistToVault();
        return this.renderMatrix();
      }
    }

    return this.renderMatrix();
  }
}

module.exports = EisenhowerMatrixPlugin;
