import { ClassicLevel } from "classic-level";
import {
  I18N_LAYER,
  NEW_UI_GATE,
  PERMISSION_MODE_GATE,
  cacheKey,
  cacheSuffix,
  decodeStorageValue,
  findDb,
  parseStoredString,
} from "./core.mjs";

const dbPath = findDb(process.argv[2]);
if (!dbPath) {
  console.error("找不到 Codex Local Storage leveldb。可用 CODEX_LOCAL_STORAGE_DB 指定。");
  process.exit(2);
}

const db = new ClassicLevel(dbPath);
let stableId = null;
const suffixes = new Set();
const rows = [];
try {
  await db.open();
  for await (const [k, v] of db.iterator()) {
    const key = k.toString();
    if (key.startsWith("_app://-\u0000\u0001statsig.stable_id.")) {
      stableId = parseStoredString(v);
    }
    if (key.startsWith("_app://-\u0000\u0001statsig.cached.evaluations.")) {
      const suffix = key.split(".").pop();
      suffixes.add(suffix);
      rows.push({ suffix, chars: v.length });
    }
  }
  await db.close();
  console.log(JSON.stringify({ dbPath, stableId, suffixes: [...suffixes], rows }, null, 2));

  const chosen = stableId ? cacheSuffix(stableId) : [...suffixes][0];
  if (chosen && suffixes.has(chosen)) {
    const db2 = new ClassicLevel(dbPath, { readOnly: true });
    await db2.open();
    const value = await db2.get(cacheKey(chosen));
    const outer = JSON.parse(decodeStorageValue(value).replace(/^\u0001/, ""));
    const data = JSON.parse(outer.data);
    console.log(JSON.stringify({
      selectedSuffix: chosen,
      source: outer.source,
      gates: Object.keys(data.feature_gates ?? {}).length,
      dynamicConfigs: Object.keys(data.dynamic_configs ?? {}).length,
      layers: Object.keys(data.layer_configs ?? {}).length,
      newUiGate: data.feature_gates?.[NEW_UI_GATE]?.value ?? null,
      permissionModeGate: data.feature_gates?.[PERMISSION_MODE_GATE]?.value ?? null,
      i18nLayer: data.layer_configs?.[I18N_LAYER]?.value ?? null,
    }, null, 2));
    await db2.close();
  }
} catch (error) {
  try { await db.close(); } catch {}
  console.error(String(error));
  process.exit(1);
}
