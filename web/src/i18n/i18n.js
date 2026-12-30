import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { initializeI18n, resources } from "@quizword/shared/i18n";
import { getHomeLanguage, homePages } from "./home-pages";

export const siteLanguageKey = "quizword-site-language";

const { pathname } = window.location;
const savedLanguage = localStorage.getItem(siteLanguageKey);
const preferredLanguage = Object.hasOwn(resources, savedLanguage) ? savedLanguage : undefined;
const browserLanguage = navigator.language.toLowerCase().split("-")[0];
const browserHomeLanguage = Object.hasOwn(homePages, browserLanguage) ? browserLanguage : undefined;
const initialLanguage = pathname === "/"
  ? preferredLanguage ?? browserHomeLanguage ?? "de"
  : getHomeLanguage(pathname) ?? preferredLanguage ?? "en";

const i18n = createInstance();
i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
});

export default initializeI18n(i18n, initReactI18next, initialLanguage);
