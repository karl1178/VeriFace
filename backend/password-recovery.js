const express = require("express");
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");

function resetEmail(code) {
  return {
    subject: "Kode pemulihan kata sandi VeriFace",
    text: `Kode pemulihan VeriFace Anda adalah ${code}. Kode berlaku selama 10 menit. Rahasiakan kode ini. Jika Anda tidak meminta perubahan kata sandi, abaikan email ini.`,
    html: `<div lang="id" style="background:#edf3ef;padding:32px 12px;font:16px/1.6 Arial,sans-serif;color:#202c26">
      <div style="max-width:460px;margin:auto;background:white;border:1px solid #dce9df;border-radius:16px;overflow:hidden">
        <div style="background:#28583f;padding:18px 28px;color:white;font-size:22px;font-weight:bold">VeriFace</div>
        <div style="padding:24px 28px"><h1 style="margin:0;font-size:24px">Pulihkan kata sandi Anda</h1>
        <p>Masukkan empat angka berikut di halaman pemulihan VeriFace.</p>
        <div style="text-align:center;padding:16px;background:#edf4ef;border-radius:10px;color:#28583f;font:bold 36px monospace;letter-spacing:8px">${code}</div>
        <p style="font-size:14px">Kode berlaku selama <strong>10 menit</strong>. Rahasiakan kode ini.</p>
        <p style="margin:24px 0 0;border-top:1px solid #dce9df;padding-top:16px;color:#55665b;font-size:13px">Jika Anda tidak meminta perubahan kata sandi, abaikan email ini.</p></div>
      </div></div>`,
  };
}

module.exports = function recoveryRouter(pool, secret) {
  const router = express.Router();
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  const digest = (email, code) => crypto.createHmac("sha256", secret)
    .update(`password-recovery\0${email}\0${code}`).digest("hex");

  router.get("/status", async (req, res) => {
    const recovery = req.session.passwordRecovery;
    let verified = false;
    if (recovery?.adminId) {
      const result = await pool.query(`
        SELECT 1 FROM password_recovery
        WHERE admin_id = $1 AND sent_at = $2 AND expires_at > now()
      `, [recovery.adminId, recovery.issuance]);
      verified = result.rowCount > 0;
    }
    res.json({ email: recovery?.email ?? "", resendAt: recovery?.resendAt ?? 0, verified });
  });

  router.post("/request", async (req, res) => {
    const email = req.body?.email;
    if (typeof email !== "string" || email.length > 254 || !/^[^\s@,;<>:"\\()]+@[^\s@,;<>:"\\()]+\.[^\s@,;<>:"\\()]+$/.test(email.trim())) {
      return res.status(400).json({ error: "Masukkan alamat email yang valid." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!process.env.RESEND_API_KEY?.trim() || !process.env.RESEND_FROM?.trim()) {
      return res.status(503).json({ error: "Pemulihan melalui email belum tersedia. Hubungi administrator." });
    }
    const code = String(crypto.randomInt(10000)).padStart(4, "0");
    const hash = digest(normalizedEmail, code);
    const { rows } = await pool.query(`
      INSERT INTO password_recovery AS r (admin_id, code_hash, expires_at, sent_at, window_start, sends)
      SELECT id, $2, now() + interval '10 minutes', now(), now(), 1 FROM admin WHERE email = $1
      ON CONFLICT (admin_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
        sent_at = now(), attempts = 0,
        window_start = CASE WHEN r.window_start <= now() - interval '1 hour' THEN now() ELSE r.window_start END,
        sends = CASE WHEN r.window_start <= now() - interval '1 hour' THEN 1 ELSE r.sends + 1 END
      WHERE r.sent_at <= now() - interval '60 seconds' AND (r.sends < 3 OR r.window_start <= now() - interval '1 hour')
      RETURNING admin_id, sent_at::text AS issuance`, [normalizedEmail, hash]);
    const resendAt = Date.now() + 60_000;
    req.session.passwordRecovery = { email: normalizedEmail, resendAt };
    res.json({ ok: true, resendAt });
    if (!rows.length) return;
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.RESEND_FROM.trim(), to: [normalizedEmail], ...resetEmail(code) }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error(`Resend HTTP ${response.status}`);
    } catch (error) {
      console.error("Recovery email delivery failed:", error.message);
      await pool.query("UPDATE password_recovery SET expires_at = now() WHERE admin_id = $1 AND sent_at = $2", [rows[0].admin_id, rows[0].issuance]);
    }
  });

  router.post("/verify", async (req, res) => {
    const recovery = req.session.passwordRecovery;
    const code = req.body?.code;
    const invalidCode = "Kode salah atau sudah tidak berlaku. Periksa email terbaru atau minta kode baru.";
    if (!recovery || typeof code !== "string" || !/^\d{4}$/.test(code)) {
      return res.status(400).json({ error: invalidCode });
    }
    const { rows } = await pool.query(`
      UPDATE password_recovery r SET attempts = attempts + 1 FROM admin a
      WHERE r.admin_id = a.id AND a.email = $1 AND r.expires_at > now() AND r.attempts < 5
      RETURNING r.admin_id, r.code_hash, r.sent_at::text AS issuance
    `, [recovery.email]);
    const record = rows[0];
    if (!record || !crypto.timingSafeEqual(Buffer.from(record.code_hash), Buffer.from(digest(recovery.email, code)))) {
      return res.status(400).json({ error: invalidCode });
    }
    req.session.passwordRecovery = { ...recovery, adminId: record.admin_id, issuance: record.issuance };
    res.json({ ok: true });
  });

  router.post("/reset", async (req, res) => {
    const recovery = req.session.passwordRecovery;
    const expired = "Sesi pemulihan sudah tidak berlaku. Verifikasi kode pemulihan lagi.";
    if (!recovery?.adminId) {
      return res.status(403).json({ error: expired });
    }
    const password = req.body?.password;
    if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: "Gunakan kata sandi minimal 8 karakter, maksimal 72 byte." });
    }
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const id = recovery.adminId;
      const result = await client.query(`
        UPDATE password_recovery SET expires_at = now()
        WHERE admin_id = $1 AND sent_at = $2 AND expires_at > now()
      `, [id, recovery.issuance]);
      if (!result.rowCount) {
        await client.query("ROLLBACK");
        return res.status(403).json({ error: expired });
      }
      await client.query(
        `UPDATE admin
         SET password_hash = $1, mfa_secret = NULL, mfa_enabled = FALSE, mfa_recovery_codes = '{}'
         WHERE id = $2`,
        [await bcrypt.hash(password, 12), id],
      );
      await client.query("DELETE FROM user_session WHERE sess->>'adminId' = $1 OR sess->>'mfaPendingAdminId' = $1", [id]);
      await client.query("COMMIT");
      delete req.session.passwordRecovery;
      res.json({ ok: true });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  });
  router.use((error, _req, res, next) => {
    console.error("Password recovery failed:", error.code || error.name);
    if (res.headersSent) return next(error);
    res.status(503).json({ error: "Layanan pemulihan sedang bermasalah. Coba lagi nanti." });
  });
  return router;
};
