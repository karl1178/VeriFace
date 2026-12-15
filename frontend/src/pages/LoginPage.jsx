import { useState } from "react";
import { apiRequest } from "../api.js";
import CodeInput from "../components/CodeInput.jsx";
import MfaRecoveryCodes from "../components/MfaRecoveryCodes.jsx";
import PasswordRecovery from "../components/PasswordRecovery.jsx";
import logoWhite from "../assets/logo-white.png";

export default function LoginPage({ recoveryStep, recoveryStatus }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfaStep, setMfaStep] = useState("credentials");
  const [mfaToken, setMfaToken] = useState("");
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaRecoveryCode, setMfaRecoveryCode] = useState("");
  const [usingRecoveryCode, setUsingRecoveryCode] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState(null);

  async function loadMfaSetup() {
    const setup = await apiRequest("/api/auth/mfa/setup");
    setMfaSetup(setup);
  }

  async function submitLogin(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (result.mfaSetupRequired) {
        await loadMfaSetup();
        setMfaStep("setup");
        return;
      }
      setMfaStep("token");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  }

  async function submitMfa(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const useRecoveryCode = mfaStep === "token" && usingRecoveryCode;
      const result = await apiRequest("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useRecoveryCode ? { recoveryCode: mfaRecoveryCode } : { token: mfaToken }),
      });
      if (result.mfaSetup) {
        setMfaSetup({ ...result.mfaSetup, replacing: true });
        setMfaRecoveryCode("");
        setUsingRecoveryCode(false);
        setMfaToken("");
        setMfaStep("setup");
        return;
      }
      if (result.setupComplete) {
        setRecoveryCodes(result.recoveryCodes);
        setMfaStep("recovery-codes");
        return;
      }
      window.location.href = "/dashboard";
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Gagal memverifikasi kode.");
    } finally {
      setLoading(false);
    }
  }

  function backToLogin() {
    setMfaStep("credentials");
    setMfaSetup(null);
    setMfaToken("");
    setMfaRecoveryCode("");
    setUsingRecoveryCode(false);
    setError("");
  }

  return (
    <main className="min-h-screen bg-[var(--color-auth-page)] px-4 py-5 text-[var(--color-ink)] sm:px-8 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100vh-40px)] max-w-[1120px] overflow-hidden rounded-[18px] border border-white/80 bg-white shadow-[0_18px_50px_rgba(42,74,57,0.09)] sm:min-h-[calc(100vh-64px)]">
        <section className="relative hidden w-[47%] flex-col overflow-hidden bg-[var(--color-brand)] px-12 py-11 text-white lg:flex">
          <div className="absolute -top-24 -right-24 h-[280px] w-[280px] rounded-full border border-white/10" />
          <div className="absolute -top-10 -right-10 h-[180px] w-[180px] rounded-full border border-white/10" />

          <a href="/" className="relative z-10 inline-block no-underline">
            <img src={logoWhite} className="block h-10 w-[130px] object-contain object-left" alt="VeriFace" />
          </a>

          <div className="relative z-10 my-auto">
            <h2 className="m-0 max-w-[430px] text-[36px] leading-[1.12] font-semibold tracking-[-0.045em]">
              Kelola kehadiran dengan mudah.
            </h2>
            <p className="mt-4 mb-0 max-w-[390px] text-[13px] leading-6 text-[var(--color-brand-on-dark)]">
              Pantau absensi dan data karyawan dari satu ruang kerja yang aman.
            </p>

          </div>
        </section>

        <section className="flex w-full items-center justify-center px-6 py-10 sm:px-12 lg:w-[53%]">
          <div className="w-full max-w-[390px]">
            <a href="/" className="mb-14 inline-block no-underline lg:hidden">
              <img src={logoWhite} className="block h-9 w-[118px] object-contain object-left" alt="VeriFace" />
            </a>

            {recoveryStep || mfaStep === "recovery" ? (
              <PasswordRecovery
                initialStep={recoveryStep}
                initialEmail={recoveryStatus?.email ?? email}
                initialResendAt={recoveryStatus?.resendAt}
                onBack={recoveryStep ? () => window.location.assign("/login") : () => setMfaStep("credentials")}
              />
            ) : (
              <>
                <div className="mb-8 mt-12 lg:mt-0">
                  <h1 className="m-0 text-[28px] leading-tight font-semibold tracking-[-0.04em] text-[var(--color-ink)]">
                    {mfaStep === "setup" ? (mfaSetup?.replacing ? "Tautkan autentikator baru" : "Aktifkan keamanan akun") :
                      mfaStep === "recovery-codes" ? "Simpan kode pemulihan" : "Masuk sebagai Admin"}
                  </h1>
                </div>

                {mfaStep === "credentials" && (
                  <form className="space-y-5" onSubmit={submitLogin}>
                    <div>
                      <label
                        className="mb-2 block text-[12px] font-semibold text-[var(--color-ink-secondary)]"
                        htmlFor="email"
                      >
                        Email
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="email"
                        placeholder="admin@veriface.com"
                        className="h-[48px] w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 text-[13px] text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-text-placeholder)] focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]"
                      />
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label
                          className="text-[12px] font-semibold text-[var(--color-ink-secondary)]"
                          htmlFor="password"
                        >
                          Kata sandi
                        </label>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => {
                            setError("");
                            setPassword("");
                            setMfaStep("recovery");
                          }}
                          className="border-0 bg-transparent p-0 text-[11px] font-semibold text-[var(--color-brand)]"
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          autoComplete="current-password"
                          placeholder="Masukkan kata sandi"
                          className="h-[48px] w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 pr-12 text-[13px] text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-text-placeholder)] focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((visible) => !visible)}
                          className="absolute top-1/2 right-3 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md border-0 bg-transparent text-[var(--color-text-soft)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-brand)]"
                          aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        >
                          {showPassword ? (
                            <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.3A10.7 10.7 0 0 1 12 4c5 0 9 4 9 8a8.7 8.7 0 0 1-1.9 4.3M6.6 6.5A9.8 9.8 0 0 0 3 12c0 4 4 8 9 8a10 10 0 0 0 4-.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : (
                            <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                              <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.7" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="h-[48px] w-full rounded-lg border-0 bg-[var(--color-brand)] text-[13px] font-semibold text-white transition hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand)]"
                    >
                      {loading ? "Memproses..." : "Masuk"}
                    </button>
                  </form>
                )}

                {mfaStep === "setup" && mfaSetup && (
                  <form className="space-y-5" onSubmit={submitMfa}>
                    <p className="text-[13px] leading-6 text-[var(--color-ink-secondary)]">
                      Pindai QR ini dengan Google Authenticator atau Microsoft Authenticator, lalu
                      masukkan kode 6 angka.
                    </p>
                    <img
                      src={mfaSetup.qrCode}
                      alt="QR code MFA"
                      className="mx-auto h-48 w-48 rounded border p-2"
                    />
                    <p className="break-all rounded bg-[var(--color-surface-muted)] p-3 text-center text-xs">
                      {mfaSetup.secret}
                    </p>
                    <CodeInput
                      digits={6}
                      value={mfaToken}
                      onChange={(event) => setMfaToken(event.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="h-[48px] w-full rounded-lg border-0 bg-[var(--color-brand)] text-[13px] font-semibold text-white transition hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand)]"
                    >
                      {loading ? "Memverifikasi..." : "Aktifkan MFA"}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={backToLogin}
                      className="w-full border-0 bg-transparent text-[12px] font-semibold text-[var(--color-text-soft)] hover:text-[var(--color-brand)]"
                    >
                      Kembali ke login
                    </button>
                  </form>
                )}

                {mfaStep === "token" && (
                  <form className="space-y-5" onSubmit={submitMfa}>
                    <p className="text-[13px] leading-6 text-[var(--color-ink-secondary)]">
                      {usingRecoveryCode
                        ? "Masukkan salah satu kode pemulihan untuk menautkan aplikasi autentikator baru."
                        : "Masukkan kode 6 angka dari aplikasi autentikator Anda."}
                    </p>
                    {usingRecoveryCode ? (
                      <input
                        autoFocus
                        required
                        autoComplete="one-time-code"
                        value={mfaRecoveryCode}
                        onChange={(event) => setMfaRecoveryCode(event.target.value)}
                        placeholder="XXXXXX-XXXXXX"
                        className="h-[48px] w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 text-center font-mono text-[13px] tracking-[0.12em] text-[var(--color-ink)] outline-none focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]"
                      />
                    ) : (
                      <CodeInput digits={6} value={mfaToken} onChange={(event) => setMfaToken(event.target.value)} />
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      className="h-[48px] w-full rounded-lg border-0 bg-[var(--color-brand)] text-[13px] font-semibold text-white transition hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand)] focus:outline-none focus:ring-4 focus:ring-[var(--color-brand-wash)]"
                    >
                      {loading ? "Memverifikasi..." : "Verifikasi"}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setUsingRecoveryCode((using) => !using);
                        setMfaToken("");
                        setMfaRecoveryCode("");
                        setError("");
                      }}
                      className="w-full border-0 bg-transparent text-[12px] font-semibold text-[var(--color-brand)]"
                    >
                      {usingRecoveryCode ? "Gunakan aplikasi autentikator" : "Gunakan kode pemulihan"}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={backToLogin}
                      className="w-full border-0 bg-transparent text-[12px] font-semibold text-[var(--color-text-soft)] hover:text-[var(--color-brand)]"
                    >
                      Kembali ke login
                    </button>
                  </form>
                )}
                {mfaStep === "recovery-codes" && recoveryCodes && (
                  <MfaRecoveryCodes codes={recoveryCodes} onContinue={() => window.location.assign("/dashboard")} />
                )}
                {error && (
                  <p role="alert" className="mt-3 text-center text-[12px] text-[var(--color-danger)]">
                    {error}
                  </p>
                )}

                <p className="mt-6 mb-0 text-center text-[12px] text-[var(--color-text-soft)]">
                  Don&apos;t have an account?
                  <a
                    href="/signup"
                    className="ml-1 font-semibold text-[var(--color-brand)] no-underline hover:text-[var(--color-brand-hover)]"
                  >
                    Sign up
                  </a>
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
