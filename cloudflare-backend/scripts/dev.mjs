// Disposable, same-origin guest arcade. Never connect a dev server to hosted D1.
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { createServer } from "vite";
import { allSchemas, schemaStatements } from "./schema-statements.mjs";

const port = 8080;
const browserOrigin = `http://localhost:${port}`;
const workerOrigin = `https://localhost:${port}`;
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
  const server = await createServer({
    server: {
      host: "localhost", port, strictPort: true,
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
    },
    define: { "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify("") },
  });
  server.httpServer.once("close", () => worker.dispose());
  await server.listen();
  server.printUrls();
} catch (error) {
  await worker.dispose();
  throw error;
}
