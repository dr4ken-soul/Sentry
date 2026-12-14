#!/usr/bin/env node
import { spawn } from "node:child_process";
import { join } from "node:path";
import { loadEnvFile, resolveBuildEntry } from "./start.mjs";

const root = process.cwd();
loadEnvFile(join(root, ".env"));
const entry = resolveBuildEntry(root);

const child = spawn(
  process.execPath,
  [join(root, "node_modules", "@react-router", "serve", "dist", "cli.js"), entry, ...process.argv.slice(2)],
  { stdio: "inherit", env: process.env },
);
child.on("exit", code => process.exit(code ?? 0));
