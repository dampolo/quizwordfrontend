import de from "./de.json";
import en from "./en.json";
import pl from "./pl.json";

export const languageNames = {
  de: "Deutsch",
  en: "English",
  pl: "Polski",
};

export const resources = {
  de: { translation: de },
  en: { translation: en },
  pl: { translation: pl },
};

export function initializeI18n(i18n, reactPlugin, language = "en") {
  i18n.use(reactPlugin).init({
    resources,
    lng: language,
    fallbackLng: "en",
    supportedLngs: Object.keys(resources),
    interpolation: { escapeValue: false },
  });
  return i18n;
}
