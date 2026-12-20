const { Plugin, Notice, Platform, editorInfoField } = require("obsidian");
const { EditorView } = require("@codemirror/view");
const { day, fmt, added, logEdit } = require("./core");
const { client } = require("./api");
const Dashboard = require("./dashboard");
const { account, Settings, titles } = require("./settings");
const { auto, review, history } = require("./sync");
const { language, t } = require("./ui");
const TYPE = "ink-garden-calendar",
  SIDE = "ink-garden-sidebar";
module.exports = class Garden extends Plugin {
  async onload() {
    this.data = Object.assign(
      {
        days: {},
        user: "",
        repo: "",
        goal: 500,
        weekGoal: 2500,
        monthGoal: 10000,
        activity: {},
        lang: "auto",
        color: "#25b76e",
        levels: [25, 50, 100],
        order: Object.keys(titles()),
        hidden: [],
        bases: {},
        interval: 0,
        branch: "",
        auth: Platform.isDesktopApp ? "cli" : "token",
        exclude: "",
        attach: false,
      },
      await this.loadData(),
    );
    language(this.data.lang);
    this.pending = Promise.resolve();
    this.dirty = new Set();
    this.changes = null;
    this.stopped = false;
    this.registerView(TYPE, (leaf) => new Dashboard(leaf, this));
    this.registerView(SIDE, (leaf) => new Dashboard(leaf, this, true));
    this.addRibbonIcon("sprout", "Ink Garden", () => this.show());
    for (const [id, name, callback] of [
      ["open", t("Writing calendar", "Calendrier"), () => this.show()],
      ["sidebar", t("Sidebar widget", "Widget latéral"), () => this.show(true)],
      ["github", t("Manage GitHub", "Gérer GitHub"), () => account(this)],
      [
        "push",
        t("Review and push", "Vérifier et envoyer"),
        () => this.review(),
      ],
      [
        "pull",
        t("Pull from GitHub", "Récupérer depuis GitHub"),
        () => this.review(null, true),
      ],
    ])
      this.addCommand({ id, name, callback });
    this.addCommand({
      id: "push-note",
      name: t("Push current note", "Envoyer la note"),
      editorCallback: (_, view) => this.review(view.file),
    });
    this.addCommand({
      id: "history",
      name: t("Note history", "Historique de la note"),
      editorCallback: (_, view) => this.history(view.file.path),
    });
    this.addSettingTab(new Settings(this.app, this));
    if (Platform.isDesktopApp) {
      this.status = this.addStatusBarItem();
      this.status.addClass("mod-clickable");
      this.status.onclick = () => this.show();
    }
    this.refresh();
    this.registerInterval(
      window.setInterval(() => {
        if (this.today !== day(new Date())) this.refresh();
        const d = this.data;
        if (!this.busy && d.interval && d.repo && Date.now() >= (d.next || 0)) {
          d.next = Date.now() + d.interval * 60000;
          this.save();
          this.lock(() => auto(this)).catch(
            (e) => new Notice("Ink Garden · " + e.message),
          );
        }
      }, 30000),
    );
    this.registerEditorExtension(
      EditorView.updateListener.of((u) => {
        const file = u.state.field(editorInfoField, false)?.file;
        if (!u.docChanged || file?.extension !== "md") return;
        const n = u.transactions.reduce((a, tr) => a + added(tr), 0);
        if (n) logEdit(this.data, file.path, n);
        this.dirty.add(file.path);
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
      for (const event of ["create", "modify", "rename", "delete"])
        this.registerEvent(
          this.app.vault.on(event, (f) => {
            if (f.extension) {
              this.dirty.add(f.path);
              this.updateStatus();
            }
          }),
        );
    });
    if (!this.data.seeded || this.data.history === undefined) await this.seed();
  }
  onunload() {
    this.stopped = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.save();
    }
  }
  api() {
    return client(this.app, this.data.auth);
  }
  async lock(fn) {
    if (this.busy)
      throw Error(t("Operation in progress", "Opération en cours"));
    this.busy = true;
    try {
      return await fn();
    } finally {
      this.busy = false;
    }
  }
  statusText() {
    const pending = this.dirty.size
      ? this.dirty.size + t(" changed", " modifiés")
      : this.changes === null
        ? t("Check status", "Vérifier")
        : this.changes + t(" unpushed", " à envoyer");
    return (
      pending +
      " · " +
      (this.data.interval ? this.data.interval + " min" : t("Manual", "Manuel"))
    );
  }
  updateStatus() {
    this.status?.setText(
      "🌱 " +
        fmt(this.data.days[day(new Date())] || 0) +
        (this.data.repo ? " · " + this.statusText() : ""),
    );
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
  review(file, pull) {
    return this.data.repo ? review(this, file, pull) : account(this);
  }
  history(path) {
    return this.data.repo ? history(this, { path }) : account(this);
  }
  save() {
    this.pending = this.pending
      .then(() => this.saveData(this.data))
      .catch(
        () =>
          new Notice(
            "Ink Garden could not save writing data. Check vault permissions.",
          ),
      );
    return this.pending;
  }
  async seed() {
    const v = this.app.vault,
      path = v.configDir + "/plugins/keep-the-rhythm/data.json";
    try {
      if (await v.adapter.exists(path)) {
        const records = JSON.parse(await v.adapter.read(path)).stats
          .dailyActivity;
        const history = {};
        for (const { date, changes } of records) {
          if (!/^\d{4}-\d\d-\d\d$/.test(date) || date > day(new Date()))
            continue;
          const n = changes.reduce(
            (sum, c) => sum + (Number.isInteger(c.w) ? Math.max(0, c.w) : 0),
            0,
          );
          if (n) history[date] = (history[date] || 0) + n;
        }
        this.data.history = Object.keys(history).length;
        this.data.days = { ...history, ...this.data.days };
      }
      this.data.history ??= 0;
      this.data.seeded = true;
      await this.save();
      this.refresh();
    } catch {
      new Notice(
        "Ink Garden could not load past writing. Tracking new edits only.",
      );
    }
  }
};
