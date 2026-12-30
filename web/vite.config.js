import { fileURLToPath } from "node:url";
import { defineConfig, normalizePath } from "vite";
import react from "@vitejs/plugin-react";
import { homePageTags, homePages } from "./src/i18n/home-pages.js";

const inputs = Object.fromEntries(
  Object.entries(homePages).map(([language, { path }]) => [
    language,
    fileURLToPath(new URL(path === "/" ? "./index.html" : `.${path}`, import.meta.url)),
  ]),
);

function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: "home-metadata",
      transformIndexHtml(_html, { filename }) {
        const language = Object.keys(inputs).find(
          (code) => normalizePath(inputs[code]) === normalizePath(filename),
        ) ?? "de";

        return homePageTags(language).map(({ children, ...tag }) => ({
          ...tag,
          children: children && escapeHtml(children),
        }));
      },
    },
  ],
  build: {
    rollupOptions: { input: inputs },
  },
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  test: {
    environment: "jsdom",
  },
});
