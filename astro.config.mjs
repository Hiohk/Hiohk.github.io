import { mailHandler } from "./server/mail.mjs";
const attachMail = (server) => {
  server.middlewares.use(mailHandler());
};
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
export default defineConfig({
  outDir:
    process.env.SITE_RELEASE === "rehearsal" ? "./.astro/rehearsal" : "./dist",
  integrations: [mdx()],
  site: "https://hiohk.github.io",
  markdown: {
    shikiConfig: {
      themes: {
        light: "github-light-high-contrast",
        dark: "github-dark-high-contrast",
      },
      defaultColor: "light",
    },
  },
  devToolbar: { enabled: false },
  vite: {
    server: {
      fs: {
        deny: [
          "**/.dev.vars*",
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/.guestbook/**",
          "**/*.sqlite*",
        ],
      },
    },
    plugins: [
      {
        name: "postcards",
        configureServer: attachMail,
        configurePreviewServer: attachMail,
      },
    ],
    optimizeDeps: {
      include: ["three", "three/addons/renderers/SVGRenderer.js", "gsap"],
    },
  },
});
