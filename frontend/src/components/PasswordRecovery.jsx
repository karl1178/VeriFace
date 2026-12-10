import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

const field = "mt-2 block h-12 w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 text-sm font-normal outline-none focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]";
const primary = "h-12 w-full rounded-lg bg-[var(--color-brand)] text-sm font-semibold text-white hover:bg-[var(--color-brand-hover)] disabled:opacity-60";
const link = "text-xs font-semibold text-[var(--color-brand)] hover:underline disabled:opacity-60";

function post(action, data) {
  return apiRequest(`/api/auth/recovery/${action}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

export default function PasswordRecovery({ email, setEmail, onBack }) {
  const [step, setStep] = useState("email");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function send() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await post("request", { email });
      if (step === "code") setNotice("Periksa email terbaru Anda. Kode dapat dikirim hingga 3 kali per jam.");
      setCode("");
      setSeconds(60);
      setStep("code");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (step === "email") return send();
    if (confirm !== password) return setError("Kedua kata sandi harus sama.");
    setBusy(true);
    setError("");
    try {
      await post("reset", { email, code, password });
      setCode("");
      setPassword("");
      setConfirm("");
      setStep("done");
      setNotice("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-wash)] text-[var(--color-brand)]" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {step === "done" ? <path d="m5 12 4 4L19 6" /> : <><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m3.5 7 8.5 6 8.5-6"/></>}
      </svg>
    </div>
    <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.04em]">{step === "email" ? "Lupa kata sandi?" : step === "code" ? "Periksa email Anda" : "Kata sandi diperbarui"}</h1>
    <p className="mt-3 mb-7 text-sm leading-6 text-[var(--color-ink-secondary)]">
      {step === "email" ? "Masukkan email akun VeriFace Anda untuk menerima kode pemulihan." : step === "code" ? <>Jika <strong className="break-all">{email.trim()}</strong> terdaftar, kode 4 angka akan dikirim ke alamat tersebut. Kode berlaku 10 menit.</> : "Anda sudah bisa masuk ke VeriFace dengan kata sandi baru."}
    </p>
    {step === "done" ? <button className={primary} onClick={onBack} autoFocus>Masuk ke VeriFace</button> : <>
      <form className="space-y-4 text-xs font-semibold" onSubmit={submit}>
        {step === "email" ? <label className="block">Email akun<input className={field} autoFocus type="email" required autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@perusahaan.com"/></label> : <>
          <label className="block">Kode pemulihan
            <input className={field + " !bg-[var(--color-brand-wash)] text-center !text-2xl font-mono tracking-[0.5em]"} autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4}" required maxLength={4} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} placeholder="0000"/>
          </label>
          <div className="flex justify-between gap-3">
            <button type="button" className={link} disabled={busy || seconds > 0} onClick={send}>{seconds ? `Kirim ulang dalam ${seconds} dtk` : "Kirim ulang kode"}</button>
            <button type="button" className={link} disabled={busy} onClick={() => { setStep("email"); setError(""); setNotice(""); setPassword(""); setConfirm(""); }}>Ubah email</button>
          </div>
          <label className="block">Kata sandi baru<input className={field} type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 8 karakter"/></label>
          <label className="block">Konfirmasi kata sandi<input className={field} type="password" required autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}/></label>
        </>}
        {notice && <p role="status" className="font-normal">{notice}</p>}
        {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-surface)] p-3 text-[var(--color-danger)]">{error}</p>}
        <button className={primary} disabled={busy}>{busy ? "Memproses…" : step === "email" ? "Kirim kode pemulihan" : "Simpan kata sandi baru"}</button>
      </form>
      <button className={link + " mt-6 w-full"} disabled={busy} onClick={onBack}>Kembali ke login</button>
    </>}
  </div>;
}
