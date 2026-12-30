import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { initializeI18n, resources } from "@quizword/shared/i18n";
import { getHomeLanguage } from "./home-pages";

export const siteLanguageKey = "quizword-site-language";

const savedLanguage = localStorage.getItem(siteLanguageKey);
const initialLanguage = getHomeLanguage(window.location.pathname)
  ?? (Object.hasOwn(resources, savedLanguage) ? savedLanguage : "en");

const i18n = createInstance();
i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
});

export default initializeI18n(i18n, initReactI18next, initialLanguage);
