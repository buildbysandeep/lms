/**
 * Copies packages/assets/public → each panel’s public/ so URLs like /brand/*.svg and /fonts/* work.
 * Add files under packages/assets/public/ (e.g. fonts/*.woff2, images/*), then run: pnpm sync-assets
 * (also runs on root postinstall and before each panel dev/build).
 */
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "packages", "assets", "public");

const targets = [
  join(root, "apps", "student-panel", "public"),
  join(root, "apps", "teacher-panel", "public"),
  join(root, "apps", "admin-panel", "public"),
];

for (const dest of targets) {
  mkdirSync(dest, { recursive: true });
  cpSync(source, dest, { recursive: true });
}

console.log("sync-assets: copied packages/assets/public → apps/*/public");
