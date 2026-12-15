export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return <p role="status" className={`mb-4 rounded-lg p-3 text-sm font-semibold ${err ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>{err ? `⚠ ${err}` : `✓ ${ok}`}</p>;
}
