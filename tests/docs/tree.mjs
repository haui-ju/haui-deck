import fs from "node:fs";
import path from "node:path";

const IGNORED = new Set(["node_modules", ".git", "dist", "test-results", "playwright-report", "pnpm-lock.yaml"]);

export function renderTree(dir) {
  const root = path.basename(path.resolve(dir));
  const lines = [`${root}/`];
  const walk = (current, prefix) => {
    const entries = fs
      .readdirSync(current, { withFileTypes: true })
      .filter((entry) => !IGNORED.has(entry.name))
      .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
    entries.forEach((entry, index) => {
      const last = index === entries.length - 1;
      lines.push(`${prefix}${last ? "└── " : "├── "}${entry.name}${entry.isDirectory() ? "/" : ""}`);
      if (entry.isDirectory()) walk(path.join(current, entry.name), `${prefix}${last ? "    " : "│   "}`);
    });
  };
  walk(dir, "");
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  console.log(renderTree(process.argv[2]));
}
