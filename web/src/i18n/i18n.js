import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { initializeI18n, resources } from "@quizword/shared/i18n";

export const siteLanguageKey = "quizword-site-language";

const savedLanguage = localStorage.getItem(siteLanguageKey);
const initialLanguage = Object.hasOwn(resources, savedLanguage) ? savedLanguage : "en";

const i18n = createInstance();
i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
});

export default initializeI18n(i18n, initReactI18next, initialLanguage);
