const assert = require("node:assert/strict");
const { Window } = require("happy-dom");
const win = new Window(),
  doc = win.document;
const proto = win.HTMLElement.prototype;
proto.createEl = function (tag, opts = {}) {
  const el = doc.createElement(tag);
  this.append(el);
  if (opts.cls) el.className = opts.cls;
  if (opts.text) el.textContent = opts.text;
  for (const name of ["type", "value"]) if (opts[name]) el[name] = opts[name];
  return el;
};
proto.createDiv = function (cls) {
  return this.createEl("div", typeof cls === "string" ? { cls } : cls);
};
proto.createSpan = function (cls) {
  return this.createEl("span", typeof cls === "string" ? { cls } : cls);
};
proto.addClass = function (s) {
  this.classList.add(s);
};
proto.empty = function () {
  this.replaceChildren();
};
proto.setText = function (s) {
  this.textContent = s;
};
const mock = {
  Notice: class {},
  Plugin: class {},
  ItemView: class {},
  Modal: class {
    constructor() {
      this.contentEl = doc.createDiv
        ? doc.createDiv()
        : doc.createElement("div");
    }
    setTitle() {}
    open() {
      mock.dialog = this;
      doc.body.append(this.contentEl);
      this.onOpen();
    }
    close() {
      this.closed = true;
    }
  },
  PluginSettingTab: class {},
  Platform: { isDesktopApp: false },
  setIcon() {},
};
const plugin = {};
const cm = { EditorView: { updateListener: { of: (f) => f } } };
new Function(
  "require",
  "module",
  require("fs").readFileSync("main.js", "utf8"),
)((k) => {
  if (k === "obsidian") return mock;
  if (k === "@codemirror/view") return cm;
  throw Error(k);
}, plugin);
async function run() {
  const p = new plugin.exports();
  global.window = win;
  const leaf = {},
    views = {};
  p.app = {
    workspace: {
      getLeavesOfType: () => [],
      onLayoutReady(fn) {
        fn();
      },
    },
    vault: {
      getFileByPath(path) { return this.getMarkdownFiles().find((file) => file.path === path); },
      on() {
        return {};
      },
      getMarkdownFiles: () => [
        {
          path: "Fiction/a.md",
          parent: { path: "Fiction" },
          stat: { size: 100 },
        },
        { path: "Fiction/b.md", parent: { path: "Fiction" }, stat: { size: 100 } },
        { path: "Fiction/Drafts/c.md", parent: { path: "Fiction/Drafts" }, stat: { size: 100 } },
        { path: "Welcome.md", parent: { path: "/" }, stat: { size: 100 } },
      ],
      adapter: {
        exists() {
          throw Error("unexpected lookup");
        },
        read() {
          throw Error("unexpected read");
        },
      },
    },
  };
  Object.assign(p, {
    loadData: async () => ({
      repo: "user/test",
      days: { "2025-01-01": 123 },
      order: ["calendar", "calendar", "retired-panel"],
      hidden: null,
    }),
    registerView: (k, f) => (views[k] = f),
    registerInterval: (id) => win.clearInterval(id),
    registerEditorExtension() {},
    registerEvent() {},
    addStatusBarItem() {
      return doc.createElement("span");
    },
    registerMarkdownCodeBlockProcessor(id, render) {
      this.embed = render;
    },
    addRibbonIcon() {},
    addCommand() {},
    addSettingTab(tab) {
      this.tab = tab;
    },
    saveData: async () => {},
  });
  await p.onload();
  assert.equal(p.data.lang, "en");
  const embedded = doc.createElement("div");
  p.embed("month", embedded);
  assert(embedded.querySelector(".ig-cell"));
  assert.equal(p.data.seeded, undefined);
  assert.equal(Object.values(p.data.sizes)[0].bytes, 400);
  for (const key of Object.keys(views)) {
    const view = views[key](leaf),
      root = (view.contentEl = doc.createElement("div"));
    await view.onOpen();
    assert(root.querySelector(".ig-session"));
    if (view.mini) {
      assert(root.querySelector(".ig-cell"));
      assert(!root.querySelector(".ig-scene"));
      continue;
    }
    assert.equal(view.mode, "today");
    assert.equal(root.querySelectorAll(".ig-week-strip button").length, 7);
    assert.equal(root.querySelectorAll('[aria-current="date"]').length, 1);
    assert.equal(root.querySelector("progress").max, 500);
    assert(!root.querySelector(".ig-github"));
    assert(root.querySelector(".ig-scene canvas"));
    assert.equal(p.data.order.length, 10);
    assert.deepEqual(p.data.hidden, []);
    p.data.hideRecent = true;
    p.data.hidden = ["garden", "timer", "goals", "calendar"];
    view.draw();
    assert(!root.querySelector(".ig-scene, .ig-session, .ig-progress, .ig-week-strip, .ig-recent"));
    p.data.hidden = [];
    p.data.hideRecent = false;
    view.draw();
    root.querySelector(".ig-switch button:nth-child(2)").click();
    assert.equal(view.mode, "dashboard");
    assert(root.querySelector(".ig-cell"));
    assert(root.querySelector(".ig-chart .ig-bars button").ariaLabel.includes("words"));
    assert(root.querySelector(".ig-session") === null);
    assert.doesNotMatch(root.textContent, /Pro preview · €15|Aperçu Pro · 15 €/i);
    assert.equal(root.querySelectorAll(".ig-pro button").length, 2);
    assert(root.querySelector(".ig-scene canvas"));
    const replay = [...root.querySelectorAll("button")].find((b) => b.textContent === "Garden Replay");
    assert(replay);
    replay.click();
    await new Promise((resolve) => setImmediate(resolve));
    assert(mock.dialog.contentEl.querySelector(".ig-replay-art svg"));
    const slider = mock.dialog.contentEl.querySelector('input[type="range"]');
    assert.equal(slider.max, "6");
    slider.value = "0";
    slider.dispatchEvent(new win.Event("input"));
    assert.equal(slider.value, "0");
    const folderButtons = [...root.querySelectorAll(".ig-trees button")];
    assert.equal(folderButtons.length, 3, "one tree per Markdown folder including root");
    assert(folderButtons.some((b) => b.textContent.startsWith("Fiction · 2 notes")));
    assert(folderButtons.some((b) => b.textContent.startsWith("Fiction/Drafts · 1 note")));
    p.data.activity["2025-01-01"] = { files: { "Fiction/a.md": 800, "Fiction/b.md": 200, "Fiction/Drafts/c.md": 20 } };
    view.draw();
    const currentFolders = [...root.querySelectorAll(".ig-trees button")];
    const fiction = currentFolders.find((b) => b.textContent.startsWith("Fiction ·"));
    assert.match(fiction.textContent, /1,000 words added/);
    fiction.click();
    assert.deepEqual([...root.querySelectorAll(".ig-folder-notes button")].map((b) => b.textContent).filter((label) => label !== "Save goal"), ["a.md", "b.md"]);
    assert.equal(root.querySelector(".ig-folder-notes input").type, "number");
    assert(!root.querySelector(".ig-butterfly"));
    assert.equal(
      root.querySelectorAll(".ig-panels>.ig-panel").length,
      Object.keys(p.data.order).length,
    );
    for (const period of [
      "week",
      "today",
      "3",
      "6",
      "rolling",
      "custom",
      "2025",
    ]) {
      const sel = root.querySelector("select");
      sel.value = period;
      sel.dispatchEvent(new win.Event("change"));
      assert.equal(view.period, period);
      if (period === "week")
        assert.equal(root.querySelectorAll(".ig-month .ig-cell").length, 7);
      if (period === "2025")
        assert.equal(root.querySelector(".ig-stats strong").textContent, "123");
    }
  }
  p.data.startView = "dashboard";
  assert.equal(views["ink-garden-calendar"](leaf).mode, "dashboard");
  const el = (p.tab.containerEl = doc.createElement("div"));
  let reads = 0,
    installed = false;
  p.app.vault.adapter = {
    stat: async (path) =>
      installed && path.includes("keep-the-rhythm")
        ? { type: "file", size: 500 }
        : null,
    exists: async () => true,
    read: async () => {
      reads++;
      return JSON.stringify({
        settings: { dailyWritingGoal: 720, preferredUnit: "WORD" },
      });
    },
  };
  const wait = () => new Promise((resolve) => setImmediate(resolve));
  const source = () =>
    [...el.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Keep the Rhythm"),
    );
  p.tab.display();
  await wait();
  assert(!source());
  installed = true;
  p.tab.display();
  await wait();
  assert(source());
  assert.equal(reads, 0);
  source().click();
  await wait();
  assert.equal(reads, 1);
  assert.equal(p.data.goal, 500);
  const preview = mock.dialog.contentEl;
  const accept = preview.querySelector(".mod-cta");
  assert(accept.disabled);
  preview.querySelector("input").click();
  assert(!accept.disabled);
  accept.click();
  await wait();
  assert.equal(p.data.goal, 720);
  assert.equal(reads, 1);
  p.onunload();
  mock.Platform.isDesktopApp = true;
  await p.onload();
  assert(p.status.textContent.includes("🌱"));
  assert.equal(reads, 1);
  p.onunload();
  win.close();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
