export default function MfaRecoveryCodes({ codes, onContinue }) {
  return (
    <div className="space-y-5">
      <p className="text-[13px] leading-6 text-[var(--color-ink-secondary)]">
        Simpan kode ini di tempat yang aman. Setiap kode hanya dapat digunakan satu kali dan tidak
        akan ditampilkan lagi.
      </p>
      <ol className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--color-surface-muted)] p-4 font-mono text-sm">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ol>
      <button
        type="button"
        onClick={onContinue}
        className="h-[48px] w-full rounded-lg border-0 bg-[var(--color-brand)] text-[13px] font-semibold text-white transition hover:bg-[var(--color-brand-hover)]"
      >
        Saya sudah menyimpan kode
      </button>
    </div>
  );
}
