import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../variants");
const files = ["old-ui.json", "new-ui.json"];
const forbidden = [
  "evaluated_keys",
  "derived_fields",
  "full_checksum",
  "company_lcut",
  "target_app_used",
  "can_record_session",
  "session_recording_rate",
  "recording_blocked",
  "54.151.134.197",
  "4f86ed6c-2a3f-4f54-9b6d-c51331ae0a4b",
  "e683abc9-2d59-47f1-ba29-c85ff3e19e81",
  "Bearer ",
  "api_key=",
];
const keyPatterns = [/\bsk-[A-Za-z0-9_-]{20,}\b/];
let bad = 0;
for (const file of files) {
  const full = path.join(root, file);
  const text = fs.readFileSync(full, "utf8");
  const hits = forbidden.filter((needle) => text.includes(needle));
  if (keyPatterns.some((pattern) => pattern.test(text))) hits.push("sk-* API key pattern");
  console.log(`${file}: ${hits.length ? `FAIL (${hits.join(", ")})` : "PASS"}`);
  if (hits.length) bad += 1;
}
process.exit(bad ? 1 : 0);
