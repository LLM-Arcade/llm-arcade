// Disposable, same-origin guest arcade. Never connect a dev server to hosted D1.
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { createServer, preview } from "vite";
import { allSchemas, schemaStatements } from "./schema-statements.mjs";

const mode = process.argv[2];
if (mode && !["--verify-preview", "--verify-dev"].includes(mode)) throw new Error("Unknown local server mode.");
const host = mode ? "127.0.0.1" : "localhost";
const port = mode === "--verify-preview" ? 4420 : mode === "--verify-dev" ? 4431 : 8080;
const browserOrigin = `http://${host}:${port}`;
const workerOrigin = `https://${host}:${port}`;
const worker = new Miniflare(convertV4MiniflareOptions({
  modules: [{ type: "ESModule", path: "cloudflare-backend/dist/worker.mjs" }],
  compatibilityDate: "2026-07-30",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: ["ARCADE_DB"],
  bindings: { APP_ORIGIN: workerOrigin },
}));
try {
  const db = await worker.getD1Database("ARCADE_DB");
  const schema = await schemaStatements([...allSchemas, "rail-loadouts.sql", "originals.sql"]);
  await db.batch(schema.map(({ sql }) => db.prepare(sql)));
  await db.prepare("UPDATE site_settings SET launched = 1 WHERE id = 1").run();
  const options = {
    host, port, strictPort: true,
    proxy: {
      "/api": {
        target: (await worker.ready).origin,
        configure(proxy) {
          // Only translate the exact loopback origin. Foreign and missing
          // Origin headers still reach the Worker's standard rejection path.
          proxy.on("proxyReq", (upstream, request) => {
            if (request.headers.origin === browserOrigin) upstream.setHeader("Origin", workerOrigin);
          });
        },
      },
    },
  };
  // preview() serves the exact dist from CI and starts listening itself.
  const server = mode === "--verify-preview" ? await preview({ preview: options })
    : await createServer({ server: options, define: { "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify("") } });
  server.httpServer.once("close", () => worker.dispose());
  if (mode !== "--verify-preview") await server.listen();
  server.printUrls();
} catch (error) {
  await worker.dispose();
  throw error;
}
