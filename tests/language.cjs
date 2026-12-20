const test = require("node:test");
const assert = require("node:assert/strict");
const { language, t, locale } = require("../src/locale");
const { fmt } = require("../src/core");

test("English is the default, with French labels and number formatting available", () => {
  assert.equal(t("Writing", "Écriture"), "Writing");
  assert.equal(locale(), "en-GB");
  assert.equal(fmt(1000), "1,000");
  language("fr");
  assert.equal(t("Writing", "Écriture"), "Écriture");
  assert.equal(locale(), "fr-FR");
  assert.equal(fmt(1000), new Intl.NumberFormat("fr-FR").format(1000));
  language("en");
  assert.equal(fmt(1000), "1,000");
});
