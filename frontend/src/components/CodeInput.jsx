export default function CodeInput({ digits, ...props }) {
  return (
    <input
      inputMode="numeric"
      pattern={`[0-9]{${digits}}`}
      maxLength={digits}
      required
      autoFocus
      placeholder={`Kode ${digits} angka`}
      className="h-[48px] w-full rounded-lg border border-[var(--color-border-input)] bg-white px-4 text-center text-[13px] tracking-[0.3em] text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-text-placeholder)] focus:border-[var(--color-brand)] focus:ring-4 focus:ring-[var(--color-brand-wash)]"
      {...props}
    />
  );
}
