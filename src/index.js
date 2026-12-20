const { Plugin, Notice, Platform, editorInfoField } = require("obsidian");
const { EditorView } = require("@codemirror/view");
const { day, fmt, added, logEdit } = require("./core");
const Dashboard = require("./dashboard");
const { Settings, titles } = require("./settings");
const { language, t } = require("./ui");
const TYPE = "ink-garden-free-calendar",
  SIDE = "ink-garden-free-sidebar";
module.exports = class Garden extends Plugin {
  async onload() {
    this.data = Object.assign(
      {
        days: {},
        goal: 500,
        weekStart: 1,
        weekGoal: 2500,
        monthGoal: 10000,
        activity: {},
        lang: "auto",
        color: "#25b76e",
        levels: [25, 50, 100],
        order: Object.keys(titles()),
        hidden: [],
      },
      await this.loadData(),
    );
    language(this.data.lang);
    const panels = Object.keys(titles());
    const savedOrder = Array.isArray(this.data.order) ? this.data.order : [];
    this.data.order = [...new Set([...savedOrder, ...panels])].filter((id) => panels.includes(id));
    this.data.hidden = (Array.isArray(this.data.hidden) ? this.data.hidden : []).filter((id) => panels.includes(id));
    this.pending = Promise.resolve();
    this.stopped = false;
    this.registerView(TYPE, (leaf) => new Dashboard(leaf, this));
    this.registerView(SIDE, (leaf) => new Dashboard(leaf, this, true));
    this.addRibbonIcon("sprout", "Ink Garden Free", () => this.show());
    for (const [id, name, callback] of [
      ["open", t("Writing calendar", "Calendrier"), () => this.show()],
      ["sidebar", t("Sidebar widget", "Widget latéral"), () => this.show(true)],
    ])
      this.addCommand({ id, name, callback });
    this.addSettingTab(new Settings(this.app, this));
    const { embed } = require("./garden");
    this.registerMarkdownCodeBlockProcessor("ink-garden-free", (s, el) =>
      embed(this, s, el),
    );
    if (Platform.isDesktopApp) {
      this.status = this.addStatusBarItem();
      this.status.addClass("mod-clickable");
      this.status.onclick = () => this.show();
    }
    this.refresh();
    this.registerInterval(
      window.setInterval(() => {
        if (this.today !== day(new Date())) this.refresh();
      }, 30000),
    );
    this.registerEditorExtension(
      EditorView.updateListener.of((u) => {
        const file = u.state.field(editorInfoField, false)?.file;
        if (!u.docChanged || file?.extension !== "md") return;
        const n = u.transactions.reduce((a, tr) => a + added(tr), 0);
        if (!n) return;
        logEdit(this.data, file.path, n);
        this.updateStatus();
        if (!this.timer)
          this.timer = setTimeout(() => {
            this.timer = null;
            this.save();
            this.refresh();
          }, 1200);
      }),
    );
    this.app.workspace.onLayoutReady(() => {
      if (this.stopped) return;
      if (this.data.home) this.show();
      // Invalidate the orchard after note creation, renaming or deletion.
      for (const event of ["create", "rename", "delete"])
        this.registerEvent(this.app.vault.on(event, () => this.refresh()));
    });
  }
  onunload() {
    this.stopped = true;
    for (const leaf of this.app.workspace.getLeavesOfType(TYPE))
      leaf.view.clearOrchard?.();
    if (this.timer) {
      clearTimeout(this.timer);
      this.save();
    }
  }
  updateStatus() {
    this.status?.setText("🌱 " + fmt(this.data.days[day(new Date())] || 0));
  }
  refresh() {
    this.today = day(new Date());
    this.updateStatus();
    for (const type of [TYPE, SIDE])
      this.app.workspace.getLeavesOfType(type).forEach((l) => l.view.draw?.());
  }
  async show(side = false) {
    const w = this.app.workspace,
      type = side ? SIDE : TYPE;
    let leaf = w.getLeavesOfType(type)[0];
    if (!leaf) {
      leaf = (side && w.getRightLeaf(false)) || w.getLeaf("tab");
      await leaf.setViewState({ type, active: true });
    }
    await w.revealLeaf(leaf);
  }
  save() {
    const write = this.pending.then(() => this.saveData(this.data));
    this.pending = write
      .then(() => true)
      .catch(
        () =>
          new Notice(
            "Ink Garden could not save writing data. Check vault permissions.",
          ),
      );
    return this.pending.then((result) => result === true);
  }
};
