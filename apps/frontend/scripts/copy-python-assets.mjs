// Python for the coding round, served from our own site so nothing is loaded from a CDN.
import { cpSync, mkdirSync } from "node:fs";

const out = "public/python";
mkdirSync(out, { recursive: true });
for (const file of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  cpSync(`node_modules/pyodide/${file}`, `${out}/${file}`);
}
console.log("Python assets copied to", out);
