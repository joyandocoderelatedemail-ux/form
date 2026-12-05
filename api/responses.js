// Admin API: list or delete survey responses (no password).
const db = require("./_db");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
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
