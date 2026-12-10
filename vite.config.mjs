import { defineConfig } from "vite";
import { bugReportMiddleware, feedbackMiddleware } from "./server/bug-reports.mjs";
import { h3TranscriptMiddleware } from "./server/h3-transcripts.mjs";
import { opponentMiddleware } from "./server/opponent.mjs";

export default defineConfig({
  server: {
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem,key,p12,pfx,cer,der}", ".npmrc", ".yarnrc.yml", "**/.git/**", "**/.ragebait-runtime/**"],
    },
  },
  plugins: [{
    name: "ragebait-local-opponent",
    configureServer(server) {
      server.middlewares.use(opponentMiddleware());
      server.middlewares.use(bugReportMiddleware());
      server.middlewares.use(feedbackMiddleware());
      server.middlewares.use(h3TranscriptMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(opponentMiddleware());
      server.middlewares.use(bugReportMiddleware());
      server.middlewares.use(feedbackMiddleware());
      server.middlewares.use(h3TranscriptMiddleware());
    },
  }],
});
