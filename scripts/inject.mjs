import { ClassicLevel } from "classic-level";
import fs from "node:fs";
import {
  DEFAULT_SDK_KEY,
  cacheKey,
  cacheSuffix,
  encodeStorageValue,
  findDb,
  isCodexRunning,
  ledgerKey,
  parseStoredString,
  readVariant,
} from "./core.mjs";

function argValue(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback;
}

const variantName = argValue("--variant", "old-ui");
const explicitDb = argValue("--db");
const sdkKey = argValue("--sdk-key", DEFAULT_SDK_KEY);
const forcedSuffix = argValue("--key-suffix");
const dryRun = process.argv.includes("--dry-run");
const forceRunning = process.argv.includes("--force-running");
const dbPath = findDb(explicitDb);

if (!dbPath) {
  console.error("找不到 Codex Local Storage leveldb。请用 --db 指定路径。");
  process.exit(2);
}
if (isCodexRunning() && !dryRun && !forceRunning) {
  console.error("Codex 正在运行。请先完全退出 Codex（macOS: Command+Q；Windows: 彻底结束 ChatGPT/Codex 进程）。");
  process.exit(3);
}

const { file: variantFile, data: variantData } = readVariant(variantName);
const gates = variantData.feature_gates ?? {};
const layers = variantData.layer_configs ?? {};
if (!gates["72216192"] && !layers["72216192"]) {
  console.error(`变体 ${variantName} 不包含语言层 72216192。`);
  process.exit(4);
}

const db = new ClassicLevel(dbPath);
let stableId = null;
const existingSuffixes = new Set();
try {
  await db.open();
  for await (const [k, v] of db.iterator()) {
    const key = k.toString();
    if (key.startsWith("_app://-\u0000\u0001statsig.stable_id.")) {
      stableId = parseStoredString(v);
    }
    if (key.startsWith("_app://-\u0000\u0001statsig.cached.evaluations.")) {
      existingSuffixes.add(key.split(".").pop());
    }
  }
  await db.close();
} catch (error) {
  try { await db.close(); } catch {}
  console.error(`无法读取 leveldb（Codex 是否未完全退出？）: ${String(error)}`);
  process.exit(5);
}

const suffix = forcedSuffix || (stableId ? cacheSuffix(stableId, sdkKey) : [...existingSuffixes][0]);
if (!suffix) {
  console.error("无法确定 Statsig 缓存 key：数据库里没有 stable_id，也没有已有 cache key。");
  process.exit(6);
}

const now = Date.now();
const wrapper = {
  source: "Network",
  data: JSON.stringify(variantData),
  receivedAt: now,
  stableID: null,
  fullUserHash: "",
};
const wrapperText = JSON.stringify(wrapper);
const cacheValue = encodeStorageValue(wrapperText);
const ledgerValue = encodeStorageValue(
  JSON.stringify({ [`statsig.cached.evaluations.${suffix}`]: now }),
);

if (wrapperText.length > 5_242_880) {
  console.error(`缓存过大：${wrapperText.length} 字符，超过 Chromium 10 MiB localStorage 配额。`);
  process.exit(7);
}

const key = cacheKey(suffix);
console.log(`variant: ${variantName}`);
console.log(`db: ${dbPath}`);
console.log(`stableID: ${stableId ?? "(unknown)"}`);
console.log(`cache suffix: ${suffix}`);
console.log(`cache chars: ${wrapperText.length}`);
console.log(`gates: ${Object.keys(gates).length}, dynamic: ${Object.keys(variantData.dynamic_configs ?? {}).length}, layers: ${Object.keys(layers).length}`);

if (dryRun) {
  console.log("dry-run: 未写入、未备份。");
  process.exit(0);
}

const backup = `${dbPath}.bak-codex-direct-zh-${new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14)}`;
fs.cpSync(dbPath, backup, { recursive: true });
console.log(`backup: ${backup}`);

const writeDb = new ClassicLevel(dbPath);
try {
  await writeDb.open();
  await writeDb.put(key, cacheValue);
  await writeDb.put(ledgerKey, ledgerValue);
  const verified = await writeDb.get(key);
  await writeDb.close();
  console.log(`written: ${verified.length} bytes`);
  console.log("现在重新打开 Codex。");
} catch (error) {
  try { await writeDb.close(); } catch {}
  console.error(`写入失败: ${String(error)}`);
  process.exit(8);
}
