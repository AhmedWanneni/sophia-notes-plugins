const PIXEL_CAT_SPRITE = {
  width: 16,
  height: 16,
  intervalMs: 180,
  palette: {
    ".": "transparent",
    O: "#1f2430",
    C: "#f59e0b",
    L: "#fde68a",
    P: "#f472b6",
    E: "#111827",
  },
  frames: [
    [
      "................",
      "...OO......OO...",
      "..OPCO....OCPO..",
      "..OCCOOOOOOCCO..",
      ".OCCCCCCCCCCCCO.",
      ".OCCEOCCCCEOCCO.",
      ".OCPCCLPPCLCPCO.",
      "..OCCCCCCCCCCO..",
      "...OOCLLLLCOO...",
      ".OO.OCLLLLCO....",
      "OCO.OCLLLLCO.OO.",
      ".OO.OCCCCCCOOO..",
      "....OCCCCCCCO...",
      "....OCCOOOCCO...",
      "....OO....OO....",
      "................",
    ],
    [
      "...OO......OO...",
      "..OPCO....OCPO..",
      "..OCCOOOOOOCCO..",
      ".OCCCCCCCCCCCCO.",
      ".OCCEOCCCCEOCCO.",
      ".OCPCCLPPCLCPCO.",
      "..OCCCCCCCCCCO..",
      "...OOCLLLLCOO...",
      "..OOOCLLLLCOOO..",
      ".OCO.OCLLCO.OCO.",
      "..OO.OCCCCCOCO..",
      "....OCCCCCCCO...",
      "....OCCOOOCCO.OO",
      "....OO....OO.OCO",
      "..............OO",
      "................",
    ],
    [
      "................",
      "...OO......OO...",
      "..OPCO....OCPO..",
      "..OCCOOOOOOCCO..",
      ".OCCCCCCCCCCCCO.",
      ".OCEOOCCCCOOECO.",
      ".OCPCCLPPCLCPCO.",
      "..OCCCCCCCCCCO..",
      "...OOCLLLLCOO...",
      "....OCLLLLCO.OO.",
      ".OO.OCLLLLCO.OCO",
      "..OOOCLCCCCO.OO.",
      "....OCCCCCCCO...",
      "....OCCOOOCCO...",
      "....OO....OO....",
      "................",
    ],
    [
      "...OO......OO...",
      "..OPCO....OCPO..",
      "..OCCOOOOOOCCO..",
      ".OCCCCCCCCCCCCO.",
      ".OCCEOCCCCEOCCO.",
      ".OCPCCLPPCLCPCO.",
      "..OCCCCCCCCCCO..",
      "...OOCLLLLCOO...",
      "..OOOCLLLLCOOO..",
      ".OCO.OCLLCO.OCO.",
      "..OO.OCCCCCOCO..",
      "....OCCCCCCCO...",
      ".OO.OCCOOOCCO...",
      "OCO..OO....OO...",
      ".OO.............",
      "................",
    ],
  ],
};

class PixelCatPlugin extends DavinciPlugin {
  constructor(manifest, context) {
    super(manifest, context);
    this.unregisterStatusBar = null;
    this.dancing = true;
    this.speedMs = 180;
    this.statusText = "";
  }

  async onload() {
    const data = await this.loadData();
    if (typeof data?.dancing === "boolean") this.dancing = data.dancing;
    if (typeof data?.speedMs === "number" && data.speedMs >= 80) {
      this.speedMs = data.speedMs;
    }
    if (typeof data?.statusText === "string") {
      this.statusText = data.statusText;
    }

    this.settings.addTab({
      id: "pixel-cat-settings",
      title: "Pixel Cat",
      fields: [
        {
          key: "dancing",
          type: "boolean",
          label: "Show dancing cat in bottom bar",
          defaultValue: true,
        },
        {
          key: "speedMs",
          type: "number",
          label: "Animation frame interval (ms)",
          defaultValue: 180,
        },
        {
          key: "statusText",
          type: "text",
          label: "Optional status text",
          defaultValue: "",
        },
      ],
    });

    this.commands.register({
      id: "pixel-cat:toggle",
      title: "Toggle Pixel Cat",
      callback: async () => {
        this.dancing = !this.dancing;
        await this.saveData({
          dancing: this.dancing,
          speedMs: this.speedMs,
          statusText: this.statusText,
        });
        this.syncStatusBar();
      },
    });

    this.workspace.registerRailIcon({
      id: "pixel-cat-rail",
      label: "Pixel Cat",
      tooltip: "Toggle Pixel Cat",
      icon: "cat",
      commandId: "pixel-cat:toggle",
    });

    this.syncStatusBar();
  }

  syncStatusBar() {
    if (this.unregisterStatusBar) {
      this.unregisterStatusBar();
      this.unregisterStatusBar = null;
    }
    if (!this.dancing) return;
    this.unregisterStatusBar = this.workspace.registerStatusBarItem({
      id: "dancing-cat",
      tooltip: "Pixel Cat is dancing!",
      ...(this.statusText.trim() ? { text: this.statusText.trim() } : {}),
      sprite: {
        ...PIXEL_CAT_SPRITE,
        intervalMs: this.speedMs,
      },
    });
  }

  async onunload() {
    if (this.unregisterStatusBar) {
      this.unregisterStatusBar();
      this.unregisterStatusBar = null;
    }
  }
}

module.exports = PixelCatPlugin;
