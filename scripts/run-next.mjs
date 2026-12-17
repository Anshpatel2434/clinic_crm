// Runs `next <command>` with its own build folder.
//
// A production build and a running dev server cannot share .next — the build
// overwrites the manifests the dev server is serving from, and every page then
// loads as blank HTML with no JavaScript attached. So `build` and `start` get
// .next-build, and `dev` keeps .next to itself.
//
// Written as a script rather than an inline env var because `VAR=x cmd` is not
// valid on Windows cmd.exe, which is what npm uses there.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");

const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, NEXT_DIST_DIR: ".next-build" },
});

child.on("exit", (code) => process.exit(code ?? 0));
