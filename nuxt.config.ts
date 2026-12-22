// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ["@nuxt/image", "@nuxt/ui", "@pinia/nuxt", "@nuxthub/core"],
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  imports: {
    dirs: ["~/utils/typing-engine", "~~/server/utils"],
  },

  spaLoadingTemplate: "spa-loading-template.html",

  css: ["~/assets/css/main.css"],

  hub: {
    db: {
      dialect: "postgresql",
      driver: "node-postgres",
      connection: {
        url: process.env.DATABASE_URL,
      },
    },
  },
});
