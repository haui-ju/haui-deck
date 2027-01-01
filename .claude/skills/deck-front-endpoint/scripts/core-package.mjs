#!/usr/bin/env node
/**
 * Paquete del core en un Turborepo: `packages/core/package.json` (`@repo/core`, con `exports`) y la dependencia
 * `"@repo/core": "workspace:*"` en el `package.json` de la app que lo usa. Sin `--write` solo informa; editar un
 * `package.json` se muestra y se aprueba antes. En una app normal no hace nada (`applies: false`).
 *
 * Usage: node core-package.mjs [--app <nombre>] [--write]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requirePath, resolveApp } from "./haui-config.mjs";
import { CORE_PACKAGE, isTurbo, printError, resolveRoot } from "./scan.mjs";

const DEPENDENCY = "workspace:*";

export const corePackageJson = () => ({
  name: CORE_PACKAGE,
  version: "0.0.0",
  private: true,
  type: "module",
  exports: { "./*": "./src/*/index.ts" },
});

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const relative = (root, file) => path.relative(root, file).split(path.sep).join("/");

/**
 * Decide qué falta y, con `write`, lo escribe.
 * @returns {{ applies: boolean, core?: object, app?: object, written: string[] }}
 */
export function planCorePackage(root, { app, cwd = process.cwd(), write = false } = {}) {
  if (!isTurbo(root)) return { applies: false, written: [] };
  const target = resolveApp(root, { app, cwd });
  const coreRoot = requirePath(root, "core");
  const coreFile = path.join(coreRoot, "package.json");
  const appFile = path.join(target.root, "package.json");
  if (!fs.existsSync(appFile)) throw new Error(`La app "${target.name}" no tiene package.json: ${relative(root, appFile)}`);
  const appJson = readJson(appFile);
  const written = [];
  const core = { file: relative(root, coreFile), status: fs.existsSync(coreFile) ? "exists" : "missing" };
  const declared = Object.hasOwn(appJson.dependencies ?? {}, CORE_PACKAGE);
  const dependency = { file: relative(root, appFile), name: CORE_PACKAGE, version: DEPENDENCY, status: declared ? "declared" : "missing" };
  if (write && core.status === "missing") {
    fs.mkdirSync(coreRoot, { recursive: true });
    fs.writeFileSync(coreFile, `${JSON.stringify(corePackageJson(), null, 2)}\n`, "utf8");
    core.status = "created";
    written.push(core.file);
  }
  if (write && !declared) {
    appJson.dependencies = { ...appJson.dependencies, [CORE_PACKAGE]: DEPENDENCY };
    fs.writeFileSync(appFile, `${JSON.stringify(appJson, null, 2)}\n`, "utf8");
    dependency.status = "added";
    written.push(dependency.file);
  }
  return { applies: true, app: target.name, core, dependency, written };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const at = argv.indexOf("--app");
  try {
    const result = planCorePackage(resolveRoot(), { app: at === -1 ? undefined : argv[at + 1], write: argv.includes("--write") });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    printError(error);
    process.exit(1);
  }
}
