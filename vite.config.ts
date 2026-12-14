import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { checkedBuildSettings } from "./scripts/vercel-environment.mjs";

export default defineConfig(({ command, mode }) => {
  const settings = command === "build"
    ? checkedBuildSettings(process.env, loadEnv(mode, process.cwd(), "VITE_"))
    : null;
  return {
    server: {
      host: "localhost",
      port: 8080,
    },
    plugins: [react()],
    define: settings ? {
      "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(settings.publishableKey),
    } : undefined,
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
