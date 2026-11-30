/** "3 hari lalu"-style text for an ISO timestamp from the backend. */
export function waktuRelatif(iso: string | null | undefined, sekarang = Date.now()): string {
  if (!iso) return "belum ada data";
  const detik = Math.max(0, Math.round((sekarang - new Date(iso).getTime()) / 1000));
  if (detik < 60) return "baru saja";
  const menit = Math.floor(detik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 30) return `${hari} hari lalu`;
  const bulan = Math.floor(hari / 30);
  if (bulan < 12) return `${bulan} bulan lalu`;
  return `${Math.floor(bulan / 12)} tahun lalu`;
}

export const angka = (n: number) => n.toLocaleString("id-ID");

/** Decimal degrees to 4°55'22" S style text. */
export function derajat(value: number, positif: string, negatif: string): string {
  const arah = value >= 0 ? positif : negatif;
  const abs = Math.abs(value);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${d}°${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}" ${arah}`;
}
