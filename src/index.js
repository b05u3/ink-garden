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
        weekStart: 1,
        weekGoal: 2500,
        monthGoal: 10000,
        activity: {},
        folderTargets: {},
        lang: "en",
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
    const ids = Object.keys(titles());
    const order = Array.isArray(this.data.order) ? this.data.order : [];
    this.data.order = [...new Set([...order, ...ids])].filter((id) => ids.includes(id));
    if (!Array.isArray(this.data.hidden)) this.data.hidden = [];
    this.pending = Promise.resolve();
    this.dirty = new Set();
    this.changes = null;
    this.stopped = false;
    this.registerView(TYPE, (leaf) => new Dashboard(leaf, this));
    this.registerView(SIDE, (leaf) => new Dashboard(leaf, this, true));
    this.addRibbonIcon("sprout", "Ink Garden", () => this.show());
    for (const [id, name, callback] of [
      ["open", t("Writing calendar", "Calendrier"), () => this.show()],
      [
        "explore",
        t("Explore notes", "Explorer les notes"),
        () =>
          require("./explore").explore(
            this,
            this.app.workspace.getActiveFile(),
          ),
      ],
      ["sidebar", t("Sidebar widget", "Widget latéral"), () => this.show(true)],
      ["garden-replay", t("Garden Replay", "Replay du verger"), () => require("./replay").replay(this)],
      ["github-health", t("Backup Health", "État des sauvegardes"), () => require("./health").backupHealth(this)],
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
    const { embed } = require("./garden");
    const { tick, retreat, toggle } = require("./focus");
    this.addCommand({
      id: "toggle-focus",
      name: t("Start or pause focus timer", "Démarrer ou suspendre le minuteur"),
      callback: () => toggle(this),
    });
    this.addCommand({
      id: "continue-writing",
      name: t("Continue recent writing", "Reprendre une note récente"),
      callback: () => require("./today").resume(this).catch(
        (e) => new Notice("Ink Garden · " + e.message),
      ),
    });
    this.addCommand({
      id: "secret-garden",
      name: t("Secret garden", "Jardin secret"),
      callback: () => retreat(this),
    });
    this.registerMarkdownCodeBlockProcessor("ink-garden", (s, el) =>
      embed(this, s, el),
    );
    this.registerInterval(window.setInterval(() => tick(this), 1000));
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
        if (n) {
          logEdit(this.data, file.path, n);
          this.lastWrittenPath = file.path;
        }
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
      if (this.stopped) return;
      if (this.data.home) this.show();
      const measure = () => {
        if (!this.stopped) {
          require("./insights").snapshots(this);
          this.save();
          this.refresh();
        }
      };
      measure();
      this.registerInterval(
        window.setInterval(() => {
          if (!this.data.sizes?.[day(new Date())]) measure();
        }, 60000),
      );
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
    if (!this.status) return;
    const f = this.data.focus;
    const { formatTime, remaining } = require("./focus");
    const clock = f?.end || f?.left
      ? " · " + (f.end ? (f.phase ? t("Break", "Pause") : t("Focus", "Concentration")) : t("Paused", "Suspendu")) +
        " " + formatTime(remaining(f))
      : "";
    this.status.setText(
      "🌱 " +
        fmt(this.data.days[day(new Date())] || 0) +
        clock + (this.data.repo ? " · " + this.statusText() : ""),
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
    const write = this.pending.then(() => this.saveData(this.data));
    this.pending = write
      .then(() => true)
      .catch(
        () =>
          new Notice(
            t(
              "Ink Garden could not save writing data. Check vault permissions.",
              "Échec de l’enregistrement Ink Garden. Vérifie les droits du coffre.",
            ),
          ),
      );
    return this.pending.then((result) => result === true);
  }
};
