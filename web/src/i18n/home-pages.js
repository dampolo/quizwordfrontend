import { resources } from "../../../shared/src/i18n/i18n.js";

const siteOrigin = "https://quiz-word.com";
const previewImage = `${siteOrigin}/assets/og-image.png`;

export const homePages = {
  de: {
    path: "/",
    locale: "de_DE",
  },
  pl: {
    path: "/pl.html",
    locale: "pl_PL",
  },
  en: {
    path: "/en.html",
    locale: "en_US",
  },
};

export function getHomeLanguage(pathname) {
  return Object.keys(homePages).find((language) => homePages[language].path === pathname);
}

export function getHomeMetadata(language) {
  const { path, locale } = homePages[language];
  const {
    TITLE: title,
    DESCRIPTION: description,
    PREVIEW_DESCRIPTION: preview,
    IMAGE_ALT: imageAlt,
  } = resources[language].translation.WEBSITE.METADATA;
  const url = siteOrigin + path;

  return {
    title,
    url,
    names: {
      description,
      "twitter:title": title,
      "twitter:description": preview,
      "twitter:image:alt": imageAlt,
    },
    properties: {
      "og:locale": locale,
      "og:title": title,
      "og:description": preview,
      "og:url": url,
      "og:image:alt": imageAlt,
    },
  };
}

export function homePageTags(language) {
  const { title, url, names, properties } = getHomeMetadata(language);
  const alternates = Object.entries(homePages).map(([hreflang, { path }]) => ({
    tag: "link",
    attrs: { rel: "alternate", hreflang, href: siteOrigin + path },
  }));
  alternates.push({
    tag: "link",
    attrs: { rel: "alternate", hreflang: "x-default", href: siteOrigin + homePages.en.path },
  });

  return [
    { tag: "title", children: title },
    {
      tag: "noscript",
      children: resources[language].translation.WEBSITE.NOSCRIPT,
      injectTo: "body-prepend",
    },
    { tag: "link", attrs: { rel: "canonical", href: url } },
    ...alternates,
    ...Object.entries({
      ...names,
      author: "Quiz Word",
      robots: "index, follow",
      google: "notranslate",
      "twitter:card": "summary_large_image",
      "twitter:image": previewImage,
    }).map(([name, content]) => ({ tag: "meta", attrs: { name, content } })),
    ...Object.entries({
      ...properties,
      "og:type": "website",
      "og:site_name": "Quiz Word",
      "og:image": previewImage,
    }).map(([property, content]) => ({ tag: "meta", attrs: { property, content } })),
  ];
}
