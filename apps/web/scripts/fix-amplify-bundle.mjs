import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const rootModules = path.resolve("../../node_modules");
const dstModules = path.resolve(".amplify/compute/default/node_modules");

const RUNTIME_PKGS = [
  "next",
  "react",
  "react-dom",
  "scheduler",
  "styled-jsx",
  "@next",
  "@swc",
  "caniuse-lite",
  "nanoid",
  "picocolors",
  "postcss",
  "source-map-js",
  "tslib",
];

mkdirSync(dstModules, { recursive: true });

for (const pkg of RUNTIME_PKGS) {
  const src = path.join(rootModules, pkg);
  const dst = path.join(dstModules, pkg);
  if (existsSync(src) && !existsSync(dst)) {
    cpSync(src, dst, { recursive: true, dereference: true });
    console.log(`Copied runtime package: ${pkg}`);
  }
}
