// Baut dist/astro/ und daraus dist/astro-VERSION.zip. Die Planetendateien gehören nicht dazu.
import { execFileSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { stand, versionsdatei } from "./stand.mjs";
import { versioniere } from "./versioniere.mjs";

const wurzel = new URL("../", import.meta.url);
const dist = new URL("dist/", wurzel);
const ziel = new URL("astro/", dist);
const { version } = JSON.parse(await readFile(new URL("package.json", wurzel), "utf8"));

await rm(dist, { recursive: true, force: true });
await mkdir(ziel, { recursive: true });
await cp(new URL("web/", wurzel), ziel, { recursive: true, filter: (p) => !p.endsWith(".DS_Store") });
for (const name of (await readdir(ziel, { recursive: true })).filter((n) => /\.(html|js)$/.test(n))) {
  const datei = new URL(name, ziel);
  await writeFile(datei, versioniere(await readFile(datei, "utf8"), version));
}
for (const teil of ["swe3wasm.mjs", "constants.mjs", "signatures.mjs", "LICENSE", "wasm/swe3.mjs", "wasm/swe3.wasm"])
  await cp(new URL("node_modules/swe3wasm/" + teil, wurzel), new URL("swe3wasm/" + teil, ziel));
await cp(new URL("LICENSE", wurzel), new URL("LICENSE", ziel));
await writeFile(new URL("js/version.js", ziel), versionsdatei(`Version ${version} (${stand()})`));
const zip = `astro-${version}.zip`;
execFileSync("zip", ["-qrX", zip, "astro"], { cwd: fileURLToPath(dist), stdio: "inherit" });
console.log("gebaut: dist/" + zip);
