import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";
import CodeInput from "./CodeInput.jsx";

const field = "mt-2 block h-12 w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 text-sm font-normal outline-none focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]";
const primary = "h-12 w-full rounded-lg bg-[var(--color-brand)] text-sm font-semibold text-white hover:bg-[var(--color-brand-hover)] disabled:opacity-60";
const link = "text-xs font-semibold text-[var(--color-brand)] hover:underline disabled:opacity-60";
const titles = {
  email: "Lupa kata sandi?",
  code: "Periksa email Anda",
  password: "Buat kata sandi baru",
  done: "Kata sandi diperbarui",
};
const submitLabels = {
  email: "Kirim kode pemulihan",
  code: "Verifikasi kode",
  password: "Simpan kata sandi baru",
};

function post(action, data) {
  return apiRequest(`/api/auth/recovery/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

function remainingSeconds(resendAt) {
  return Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
}

export default function PasswordRecovery({ initialStep = "email", initialEmail, initialResendAt, onBack }) {
  const [step, setStep] = useState(initialStep);
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expired, setExpired] = useState(false);
  const [resendAt, setResendAt] = useState(initialResendAt ?? 0);
  const [seconds, setSeconds] = useState(() => remainingSeconds(resendAt));

  useEffect(() => {
    if (step !== "code" || !seconds) return;
    const timer = setTimeout(() => setSeconds(remainingSeconds(resendAt)), 1000);
    return () => clearTimeout(timer);
  }, [step, seconds, resendAt]);

  async function send() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await post("request", { email });
      if (step === "email") {
        window.location.assign("/reset-password/code");
        return;
      }
      setNotice("Periksa email terbaru Anda. Kode dapat dikirim hingga 3 kali per jam.");
      setCode("");
      setResendAt(result.resendAt);
      setSeconds(remainingSeconds(result.resendAt));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (step === "email") return send();
    if (step === "password" && confirm !== password) return setError("Kedua kata sandi harus sama.");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (step === "code") {
        await post("verify", { code });
        window.location.replace("/reset-password/new");
        return;
      }
      await post("reset", { password });
      setPassword("");
      setConfirm("");
      setStep("done");
    } catch (err) {
      setError(err.message);
      setExpired(err.status === 403);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.04em]">
        {titles[step]}
      </h1>
      <p className="mt-3 mb-7 text-sm leading-6 text-[var(--color-ink-secondary)]">
        {step === "email" && "Masukkan email akun VeriFace Anda untuk menerima kode pemulihan. Jika Anda kehilangan aplikasi autentikator, proses ini juga akan mereset MFA."}
        {step === "code" && (
          <>
            Jika <strong className="break-all">{email}</strong> terdaftar, kode 4 angka akan dikirim
            ke alamat tersebut. Kode berlaku 10 menit.
          </>
        )}
        {step === "password" && "Masukkan kata sandi baru. Proses ini juga mereset MFA, sehingga Anda dapat menautkan ulang aplikasi autentikator saat masuk."}
        {step === "done" && "Kata sandi diperbarui dan MFA direset. Saat masuk berikutnya, tautkan kembali aplikasi autentikator Anda."}
      </p>

      {step === "done" ? (
        <button className={primary} onClick={onBack} autoFocus>
          Masuk ke VeriFace
        </button>
      ) : (
        <>
          <form className="space-y-4 text-xs" onSubmit={submit}>
            {step === "email" && (
              <label className="block font-semibold">
                Email akun
                <input
                  className={field}
                  autoFocus
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@perusahaan.com"
                />
              </label>
            )}
            {step === "code" && (
              <>
                <div>
                  <label htmlFor="recovery-code" className="mb-2 block font-semibold">
                    Kode pemulihan
                  </label>
                  <CodeInput
                    id="recovery-code"
                    digits={4}
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                  />
                </div>
                <div className="flex justify-between gap-3">
                  <button
                    type="button"
                    className={link}
                    disabled={busy || seconds > 0}
                    onClick={send}
                  >
                    {seconds ? `Kirim ulang dalam ${seconds} dtk` : "Kirim ulang kode"}
                  </button>
                  <a className={link} href="/reset-password">
                    Ubah email
                  </a>
                </div>
              </>
            )}
            {step === "password" && (
              <>
                <label className="block font-semibold">
                  Kata sandi baru
                  <input
                    className={field}
                    autoFocus
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Minimal 8 karakter"
                  />
                </label>
                <label className="block font-semibold">
                  Konfirmasi kata sandi
                  <input
                    className={field}
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                </label>
              </>
            )}
            {notice && <p role="status">{notice}</p>}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-[var(--color-danger-surface)] p-3 font-semibold text-[var(--color-danger)]"
              >
                {error}
              </p>
            )}
            {expired ? (
              <a className={link} href="/reset-password/code">
                Kembali ke verifikasi kode
              </a>
            ) : (
              <button className={primary} disabled={busy}>
                {busy ? "Memproses…" : submitLabels[step]}
              </button>
            )}
          </form>
          <button className={`${link} mt-6 w-full`} disabled={busy} onClick={onBack}>
            Kembali ke login
          </button>
        </>
      )}
    </div>
  );
}
