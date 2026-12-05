// Admin API: list or delete survey responses. Protected by ADMIN_PASSWORD.
const crypto = require("crypto");
const db = require("./_db");

function authorized(req) {
  const pass = process.env.ADMIN_PASSWORD || "";
  const given = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!pass || !given) return false;
  const a = crypto.createHash("sha256").update(pass).digest();
  const b = crypto.createHash("sha256").update(given).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: "ADMIN_PASSWORD is not set in Vercel." });
  if (!authorized(req)) return res.status(401).json({ error: "Wrong password." });
  if (!db.configured()) return res.status(500).json({ error: "Database not connected. Add Upstash for Redis in Vercel → Storage." });

  try {
    if (req.method === "GET") return res.status(200).json({ responses: await db.listResponses() });
    if (req.method === "DELETE") {
      const id = (req.query && req.query.id) || "";
      if (!id) return res.status(400).json({ error: "Missing id." });
      const removed = await db.deleteResponse(String(id));
      return res.status(200).json({ ok: true, removed });
    }
    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Database error: " + e.message });
  }
};
