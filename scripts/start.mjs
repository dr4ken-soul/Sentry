import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Locates the built React Router server entry.
 *
 * The Vercel preset writes the server bundle to a hashed directory
 * (`build/server/<preset>_<hash>/index.js`), while a plain React Router build
 * writes `build/server/index.js`. Both layouts are supported.
 */
export function resolveBuildEntry(root = process.cwd()) {
  const serverDir = join(root, "build", "server");
  const flat = join(serverDir, "index.js");
  if (existsSync(flat)) return flat;
  if (existsSync(serverDir)) {
    const nested = readdirSync(serverDir)
      .map(name => join(serverDir, name, "index.js"))
      .find(candidate => existsSync(candidate));
    if (nested) return nested;
  }
  throw new Error("No server build found. Run `npm run build` before `npm start`.");
}

/**
 * Loads KEY=VALUE pairs from a dotenv-style file into the target environment.
 * Real environment variables always win, and secret values are never printed.
 */
export function loadEnvFile(path, target = process.env) {
  if (!existsSync(path)) return target;
  for (const rawLine of readFileSync(path, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    if (!key || key in target) continue;
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    target[key] = value;
  }
  return target;
}
