// Tiny Redis (Upstash REST) helper — no npm packages needed.
// Vercel → Storage → "Upstash for Redis" injects these env vars automatically.
// Accepts any prefix Vercel adds (KV_, STORAGE_, UPSTASH_REDIS_, …).
const findEnv = (suffixes) => {
  for (const s of suffixes) {
    const k = Object.keys(process.env).find((key) => key.endsWith(s) && !key.includes("READ_ONLY") && process.env[key]);
    if (k) return process.env[k];
  }
  return "";
};
const URL_ = findEnv(["KV_REST_API_URL", "REDIS_REST_URL", "REST_API_URL"]);
const TOKEN = findEnv(["KV_REST_API_TOKEN", "REDIS_REST_TOKEN", "REST_API_TOKEN"]);
const KEY = "iq_survey:responses";

const configured = () => Boolean(URL_ && TOKEN);

async function cmd(args) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(data.error || `Redis HTTP ${r.status}`);
  return data.result;
}

async function addResponse(record) {
  return cmd(["LPUSH", KEY, JSON.stringify(record)]);
}

async function listResponses() {
  const rows = (await cmd(["LRANGE", KEY, "0", "-1"])) || [];
  return rows.map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
}

async function deleteResponse(id) {
  const rows = (await cmd(["LRANGE", KEY, "0", "-1"])) || [];
  const raw = rows.find((s) => { try { return JSON.parse(s).id === id; } catch { return false; } });
  if (!raw) return 0;
  return cmd(["LREM", KEY, "1", raw]);
}

module.exports = { configured, addResponse, listResponses, deleteResponse };
