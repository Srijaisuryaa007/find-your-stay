import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const rootModules = path.resolve("../../node_modules");
const dstModules = path.resolve(".amplify/compute/default/node_modules");

const SEEDS = [
  "next",
  "react",
  "react-dom",
  "scheduler",
  "styled-jsx",
  "client-only",
  "server-only",
  "@next/env",
  "@swc/helpers",
];

mkdirSync(dstModules, { recursive: true });

const visited = new Set();
const queue = [...SEEDS];

while (queue.length > 0) {
  const pkg = queue.shift();
  if (!pkg || visited.has(pkg)) continue;
  visited.add(pkg);

  const src = path.join(rootModules, pkg);
  const dst = path.join(dstModules, pkg);
  if (!existsSync(src)) continue;

  if (!existsSync(dst)) {
    mkdirSync(path.dirname(dst), { recursive: true });
    cpSync(src, dst, { recursive: true, dereference: true });
    console.log(`Copied: ${pkg}`);
  }

  const pkgJsonPath = path.join(src, "package.json");
  if (!existsSync(pkgJsonPath)) continue;

  try {
    const meta = JSON.parse(readFileSync(pkgJsonPath, "utf8"));
    for (const depMap of [meta.dependencies, meta.optionalDependencies]) {
      if (!depMap || typeof depMap !== "object") continue;
      for (const dep of Object.keys(depMap)) {
        if (!visited.has(dep) && existsSync(path.join(rootModules, dep))) {
          queue.push(dep);
        }
      }
    }
  } catch {
    // ignore malformed package.json
  }
}

console.log(`Done! Verified ${visited.size} runtime package(s).`);
