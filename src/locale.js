let selected = "en";

function language(preference) {
  if (preference === "auto") {
    selected = globalThis.navigator?.language?.toLowerCase().startsWith("fr")
      ? "fr"
      : "en";
  } else {
    selected = preference === "fr" ? "fr" : "en";
  }
}

const t = (en, fr) => (selected === "fr" ? fr : en);
const locale = () => t("en-GB", "fr-FR");

module.exports = { language, t, locale };
