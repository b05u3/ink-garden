const { Modal, Notice } = require("obsidian");
let lang = "en";
function language(l) {
  lang =
    l === "auto"
      ? globalThis.navigator?.language?.startsWith("fr")
        ? "fr"
        : "en"
      : l;
}
const t = (en, fr) => (lang === "fr" ? fr : en);
const date = (d, options = { dateStyle: "medium" }) =>
  d.toLocaleDateString(t("en-GB", "fr-FR"), options);
function button(el, label, action, cta = false) {
  const b = el.createEl("button", { text: label, cls: cta ? "mod-cta" : "" });
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (e) {
      new Notice("Ink Garden · " + e.message, 9000);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
function picker(el, items, value, change) {
  const sel = el.createEl("select", { cls: "dropdown" });
  for (const [id, title] of items)
    sel.createEl("option", { text: title, value: String(id) });
  sel.value = String(value);
  sel.onchange = () => change(sel.value);
  return sel;
}
function field(el, label, value, type = "text") {
  const l = el.createEl("label", { cls: "ig-field", text: label });
  const input = l.createEl("input", { type });
  if (type === "checkbox") input.checked = !!value;
  else input.value = value;
  return input;
}
function dialog(p, title, render) {
  const m = new Modal(p.app);
  m.setTitle(title);
  m.contentEl.addClass("ig-modal");
  m.onOpen = () =>
    Promise.resolve()
      .then(() => render(m.contentEl, m))
      .catch((e) => m.contentEl.createEl("p", { text: e.message }));
  m.open();
  return m;
}
module.exports = { language, t, date, button, picker, field, dialog };
