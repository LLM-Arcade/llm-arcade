// Zig 0.14.1 supplies Clang and wasm-ld on all supported developer platforms.
// No Emscripten runtime, SDK sysroot or generated JavaScript needed.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readdirSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const zig = process.env.ZIG || "zig";
const dir = mkdtempSync(join(tmpdir(), "arcade-games-"));
try {
  for (const name of readdirSync("src/games")) {
    const base = `src/games/${name}/engine`;
    if (!existsSync(`${base}.cpp`)) continue;
    const object = join(dir, `${name}.o`);
    execFileSync(zig, ["clang", "-cc1", "-triple", "wasm32-unknown-unknown", "-x", "c++",
      "-std=c++20", "-target-feature", "+bulk-memory", "-ffreestanding", "-Oz", "-Wall", "-Werror", "-emit-obj",
      `${base}.cpp`, "-o", object], { stdio: "inherit" });
    execFileSync(zig, ["wasm-ld", "--no-entry", "--export-dynamic", "--strip-all",
      object, "-o", `${base}.wasm`], { stdio: "inherit" });
    // wasm-ld sets executable bits on Unix, but these are browser assets.
    chmodSync(`${base}.wasm`, 0o644);
    console.log(`Built ${base}.wasm`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
