import { mailHandler } from "./server/mail.mjs";
const attachMail = (server) => {
  server.middlewares.use(mailHandler());
};
import { defineConfig } from "astro/config";
export default defineConfig({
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
    optimizeDeps: { include: ["three", "gsap"] },
  },
});
