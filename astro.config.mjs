import { mailHandler } from "./server/mail.mjs";
const attachMail = (server) => {
  server.middlewares.use(mailHandler());
};
import { defineConfig } from "astro/config";
export default defineConfig({
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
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
