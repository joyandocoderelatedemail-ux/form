// Vercel serverless function: validates the submission again on the server,
// then forwards it to a Google Sheet (via Apps Script webhook) if configured.
const crypto = require("crypto");
const db = require("./_db");
const GMAIL_RE = /^[a-z0-9](?:[a-z0-9.]{4,28}[a-z0-9])@gmail\.com$/i;
const NAME_RE = /^[\p{L}][\p{L} .'-]{0,49}$/u;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const { firstName = "", lastName = "", email = "", answers = [], correct, iq } = body || {};
  const mail = String(email).trim().toLowerCase();
  const local = mail.split("@")[0] || "";

  if (!NAME_RE.test(String(firstName).trim())) return res.status(400).json({ error: "Invalid name." });
  if (!NAME_RE.test(String(lastName).trim())) return res.status(400).json({ error: "Invalid last name." });
  if (!GMAIL_RE.test(mail) || local.includes("..") || local.replace(/\./g, "").length < 6)
    return res.status(400).json({ error: "Invalid Gmail address." });

  const record = {
    timestamp: new Date().toISOString(),
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    email: mail,
    correct: Number(correct) || 0,
    iq: Number(iq) || 0,
    answers: Array.isArray(answers) ? answers.join(",") : "",
  };

  record.id = crypto.randomUUID();
  console.log("SURVEY_RESPONSE", JSON.stringify(record)); // visible in Vercel → Logs

  if (db.configured()) {
    try { await db.addResponse(record); }
    catch (e) {
      console.error("DB save failed:", e);
      return res.status(502).json({ error: "Storage unavailable, please try again." });
    }
  }

  const hook = process.env.SHEET_WEBHOOK_URL;
  if (hook) {
    try {
      const r = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
        redirect: "follow",
      });
      if (!r.ok) throw new Error("Sheet returned " + r.status);
    } catch (e) {
      console.error("Sheet save failed:", e);
      return res.status(502).json({ error: "Storage unavailable, please try again." });
    }
  }
  return res.status(200).json({ ok: true });
};
