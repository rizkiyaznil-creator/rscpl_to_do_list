import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canInputPerforma } from "@/lib/constants";
import { cleanReport, saveRmReports } from "@/lib/rmServer";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const isYm = (s) => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const num = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 1e8 ? v : null);
const BJ_CODES = ["bor", "alos", "toi", "bto", "gdr", "ndr"];

// POST /api/performa/dewas — simpan hasil baca "Laporan RS ke Dewan Pengawas"
// (dibaca di browser, lihat lib/dewasParse.js). body:
//   reports : laporan bulanan berbentuk laporan RM (bagian A, B, H) — termasuk riwayat
//   values  : [{ code, bulan, value } | { code, bulan, num, den }] parameter lain (bulanan)
//   annual  : [{ year, code, value }] Barber-Johnson tahunan
//   timpa   : true = nilai parameter yang sudah ada ikut ditimpa
// Bulan yang sudah punya laporan Rekam Medis TIDAK pernah ditimpa data Dewas.
export async function POST(request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Sesi login Anda telah berakhir. Silakan login ulang." }, { status: 401 });
  if (!canInputPerforma(session.role)) {
    return Response.json({ error: "Hanya Admin / Subadmin Performa yang dapat mengimpor data." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body) return Response.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  const timpa = body.timpa === true;

  // 1) Laporan bulanan (bentuk laporan RM).
  const cleaned = (Array.isArray(body.reports) ? body.reports.slice(0, 600) : []).map(cleanReport).filter(Boolean);
  const months = cleaned.map((r) => new Date(`${r.bulan}-01T00:00:00.000Z`));
  const existing = await prisma.rmReport.findMany({ where: { month: { in: months } }, select: { month: true, data: true, sourceFile: true } });
  const fromRm = new Map(
    existing.filter((e) => !["DEWAS", "DEWAS_RIWAYAT"].includes(e.data?.sumber)).map((e) => [e.month.toISOString().slice(0, 7), e.sourceFile]),
  );
  const toSave = cleaned.filter((r) => !fromRm.has(r.bulan));
  const laporan = await saveRmReports(toSave, session.id);
  for (const r of cleaned) {
    if (fromRm.has(r.bulan)) laporan.push({ bulan: r.bulan, status: "lewati", alasan: `sudah ada laporan Rekam Medis (${fromRm.get(r.bulan)})` });
  }

  // 2) Nilai parameter lain (bulanan).
  const params = await prisma.perfParam.findMany({ where: { active: true }, select: { id: true, code: true, kind: true } });
  const pmap = new Map(params.map((p) => [p.code, p]));
  const nilai = { baru: 0, ditimpa: 0, dilewati: 0, tanpaParameter: 0 };
  for (const v of Array.isArray(body.values) ? body.values.slice(0, 5000) : []) {
    const p = pmap.get(v?.code);
    if (!p) {
      nilai.tanpaParameter++;
      continue;
    }
    if (!isYm(v.bulan)) continue;
    const data =
      p.kind === "RATIO"
        ? { value: null, num: num(v.num), den: num(v.den) }
        : { value: num(v.value), num: null, den: p.kind === "SCORE" ? num(v.den) : null };
    if (p.kind === "RATIO" ? data.num == null || !data.den : data.value == null) continue;
    const key = { paramId: p.id, periodType: "MONTH", periodStart: new Date(`${v.bulan}-01T00:00:00.000Z`) };
    const found = await prisma.perfValue.findUnique({ where: { paramId_periodType_periodStart: key }, select: { id: true } });
    if (found && !timpa) {
      nilai.dilewati++;
      continue;
    }
    await prisma.perfValue.upsert({
      where: { paramId_periodType_periodStart: key },
      update: { ...data, updatedById: session.id },
      create: { ...key, ...data, updatedById: session.id },
    });
    nilai[found ? "ditimpa" : "baru"]++;
  }

  // 3) Barber-Johnson tahunan.
  let tahunan = 0;
  for (const a of Array.isArray(body.annual) ? body.annual.slice(0, 200) : []) {
    const year = Number(a?.year);
    const value = num(a?.value);
    if (!BJ_CODES.includes(a?.code) || !(year > 2000 && year < 2100) || value == null) continue;
    await prisma.perfAnnual.upsert({
      where: { year_code: { year, code: a.code } },
      update: { value, source: "Laporan Dewas" },
      create: { year, code: a.code, value, source: "Laporan Dewas" },
    });
    tahunan++;
  }

  return Response.json({ ok: true, laporan, nilai, tahunan });
}
