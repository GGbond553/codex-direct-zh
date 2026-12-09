import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const DEFAULT_SDK_KEY = "client-sYWqzCYMRkUg4DqqiZcR5DGTNl2iD7zNJY0HoeDLzxR";
export const I18N_LAYER = "72216192";
export const NEW_UI_GATE = "3085093835";
export const PERMISSION_MODE_GATE = "4226282475";

export function expandHome(p) {
  if (!p) return p;
  if (p === "~") return os.homedir();
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

export function candidateDbs() {
  const out = [];
  if (process.env.CODEX_LOCAL_STORAGE_DB) out.push(process.env.CODEX_LOCAL_STORAGE_DB);

  if (process.platform === "darwin") {
    out.push(path.join(os.homedir(), "Library/Application Support/Codex/Default/Local Storage/leveldb"));
    out.push(path.join(os.homedir(), "Library/Application Support/ChatGPT/Default/Local Storage/leveldb"));
  } else if (process.platform === "win32") {
    const appData = process.env.APPDATA;
    const localAppData = process.env.LOCALAPPDATA;
    if (appData) {
      out.push(path.join(appData, "Codex/Default/Local Storage/leveldb"));
      out.push(path.join(appData, "ChatGPT/Default/Local Storage/leveldb"));
    }
    if (localAppData) {
      out.push(path.join(localAppData, "Codex/Default/Local Storage/leveldb"));
      const packagesDir = path.join(localAppData, "Packages");
      try {
        for (const name of fs.readdirSync(packagesDir)) {
          if (!/^OpenAI\.Codex/i.test(name)) continue;
          out.push(
            path.join(
              packagesDir,
              name,
              "LocalCache/Roaming/Codex/web/Codex/Default/Local Storage/leveldb",
            ),
          );
          out.push(
            path.join(
              packagesDir,
              name,
              "LocalCache/Roaming/ChatGPT/web/ChatGPT/Default/Local Storage/leveldb",
            ),
          );
        }
      } catch {}
    }
  } else {
    out.push(path.join(os.homedir(), ".config/Codex/Default/Local Storage/leveldb"));
    out.push(path.join(os.homedir(), ".config/Codex/Default/Local Storage/leveldb"));
  }
  return [...new Set(out.map((p) => path.resolve(expandHome(p))))];
}

export function findDb(explicit) {
  const candidates = explicit ? [path.resolve(expandHome(explicit))] : candidateDbs();
  for (const p of candidates) {
    if (fs.existsSync(p) && fs.existsSync(path.join(p, "CURRENT"))) return p;
  }
  return null;
}

export function isCodexRunning() {
  try {
    if (process.platform === "darwin") {
      const out = execFileSync("ps", ["-ax", "-o", "comm="], { encoding: "utf8" });
      return out.split(/\r?\n/).some((line) => {
        const v = line.trim();
        return v === "/Applications/ChatGPT.app/Contents/MacOS/ChatGPT" ||
          v === "/Applications/Codex.app/Contents/MacOS/Codex";
      });
    }
    if (process.platform === "win32") {
      const out = execFileSync("tasklist", ["/FO", "CSV", "/NH"], { encoding: "utf8" });
      return /"(ChatGPT|Codex)\.exe"/i.test(out);
    }
    const out = execFileSync("ps", ["-eo", "comm="], { encoding: "utf8" });
    return out.split(/\r?\n/).some((line) => /(^|\/)(codex|chatgpt)$/i.test(line.trim()));
  } catch {
    return false;
  }
}

export function decodeStorageValue(value) {
  if (typeof value === "string") {
    return value.charCodeAt(0) === 0x01 || value.charCodeAt(0) === 0x00
      ? value.slice(1)
      : value;
  }
  if (!value || value.length === 0) return "";
  if (value[0] === 0x01) return value.subarray(1).toString("utf8");
  if (value[0] === 0x00) return value.subarray(1).toString("utf16le");
  return value.toString("utf8");
}

export function parseStoredString(value) {
  const raw = decodeStorageValue(value);
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "string" ? parsed : raw;
  } catch {
    return raw;
  }
}

export function encodeStorageValue(text) {
  if (process.platform === "win32") {
    return Buffer.concat([Buffer.from([0x00]), Buffer.from(text, "utf16le")]);
  }
  return Buffer.concat([Buffer.from([0x01]), Buffer.from(text, "utf8")]);
}

export function djb2(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash &= hash;
  }
  return String(hash >>> 0);
}

export function cacheSuffix(stableId, sdkKey = DEFAULT_SDK_KEY) {
  return djb2(
    `uid:ua-${stableId}|cids:source_surface_stable_id-${stableId},stableID-${stableId}|k:${sdkKey}`,
  );
}

export function cacheKey(suffix) {
  return `_app://-\u0000\u0001statsig.cached.evaluations.${suffix}`;
}

export const ledgerKey = "_app://-\u0000\u0001statsig.last_modified_time.evaluations";

export function readVariant(variant) {
  const file =
    variant.endsWith(".json") || variant.includes("/")
      ? path.resolve(expandHome(variant))
      : path.resolve(
          path.dirname(fileURLToPath(import.meta.url)),
          `../variants/${variant}.json`,
        );
  return { file, data: JSON.parse(fs.readFileSync(file, "utf8")) };
}
