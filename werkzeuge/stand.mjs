// Kurzer Commit-Name des Arbeitsstands, damit die Seite zeigt, woraus sie stammt.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const git = (...worte) => execFileSync("git", worte, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

export function stand() {
  try {
    return git("rev-parse", "--short=7", "HEAD") + (git("status", "--porcelain") ? " mit Änderungen" : "");
  } catch {
    return "ohne Git"; // z. B. aus einem entpackten Quelltext-Archiv
  }
}

export const versionsdatei = (text) => `export const VERSION = ${JSON.stringify(text)};\n`;
