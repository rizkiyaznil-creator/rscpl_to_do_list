// Pembaca "Laporan RS ke Dewan Pengawas" (Excel tahunan berisi data BULANAN Jan–Des).
// Dipakai di browser (impor Performa RS). Sheet yang dikenali (berdasarkan judul):
//   Jumlah Pasien         : AKTIVITAS × JAN..DES (volume, Barber-Johnson, INM, PPI, IKP)
//                           + tabel samping TAHUN | AKTIVITAS (IRJA/IRNA/T. BEDAH) multi-tahun
//   Rekap Px Poliklinik   : kunjungan per poli per bulan (termasuk IGD & Pemkes PPDS)
//   Rekap Px Rawat Inap   : pasien rawat inap per KSM per bulan
//   Bedah                 : operasi per sub-spesialis per bulan
//   ... IGD per KSM       : kunjungan IGD per spesialisasi per bulan
//   BOR                   : Barber-Johnson TAHUNAN (beberapa tahun)
// Hasil dibentuk seperti laporan RM (lihat rmParse.js) agar tampil di bagian A/B/H.

const MONTH_RE = [/^jan/, /^feb/, /^mar/, /^apr/, /^mei|^may/, /^jun/, /^jul/, /^ag|^aug/, /^sep/, /^okt|^oct/, /^nov/, /^des|^dec/];
const norm = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const low = (v) => norm(v).toLowerCase();
const pad = (n) => String(n).padStart(2, "0");

function cellVal(c) {
  let v = c.value;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    v = v.result ?? v.text ?? (v.richText ? v.richText.map((t) => t.text).join("") : null);
  }
  return v;
}

// Angka sel: 12 / "61,53" / "1.056" ; "-" atau kosong -> null.
export function toNum(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/\s/g, "");
  if (!s || /^[-–—]+$/.test(s)) return null;
  let t = s;
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  else t = t.replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function rowsOf(ws) {
  const out = [];
  for (let r = 1; r <= ws.rowCount; r++) {
    const cells = {};
    ws.getRow(r).eachCell((c, i) => {
      const v = cellVal(c);
      if (v !== null && v !== "") cells[i] = v;
    });
    out.push({ r, cells });
  }
  return out;
}

// Kolom bulan pada sebuah baris judul: [col Jan, col Feb, ...] (null bila tidak ada).
function monthCols(cells, fromCol = 1, toCol = 99) {
  const cols = Array(12).fill(null);
  for (const [k, v] of Object.entries(cells)) {
    const c = Number(k);
    if (c < fromCol || c > toCol) continue;
    const t = low(v);
    const m = MONTH_RE.findIndex((re) => re.test(t));
    if (m >= 0 && cols[m] == null) cols[m] = c;
  }
  return cols.filter((x) => x != null).length >= 10 ? cols : null;
}

// Tabel "nama × 12 bulan". headRe: judul kolom nama. Berhenti di baris total.
function monthlyTable(rows, headRe, { stopRe = /^(total|jumlah)$/i } = {}) {
  const h = rows.findIndex((x) => Object.values(x.cells).some((v) => typeof v === "string" && headRe.test(norm(v))));
  if (h < 0) return null;
  const labelCol = Number(Object.keys(rows[h].cells).find((k) => headRe.test(norm(rows[h].cells[k]))));
  let cols = monthCols(rows[h].cells, labelCol + 1, labelCol + 14);
  let start = h + 1;
  if (!cols && rows[h + 1]) {
    cols = monthCols(rows[h + 1].cells, labelCol + 1, labelCol + 14);
    start = h + 2;
  }
  if (!cols) return null;
  const items = [];
  for (let i = start; i < rows.length; i++) {
    const c = rows[i].cells;
    const label = norm(c[labelCol] ?? c[labelCol - 1]);
    if (headRe.test(label) || MONTH_RE.some((re) => re.test(low(c[cols[0]] ?? "")))) continue; // judul ganda
    if (!label) {
      if (items.length && cols.some((col) => toNum(c[col]) != null)) break; // baris total tanpa label
      continue;
    }
    if (stopRe.test(label) || /^(bpjs|non bpjs)$/i.test(label)) break;
    items.push({ nama: label, bulan: cols.map((col) => toNum(c[col])) });
  }
  return items;
}

// Baris "Jumlah Pasien" -> kunci.
const KEYS = [
  ["rjUmum", /^jumlah pasien unit rawat jalan \(umum\)/],
  ["rjBpjs", /^jumlah pasien unit rawat jalan \(bpjs\)/],
  ["rjJr", /^jumlah pasien rawat jalan jasa ?raharja/],
  ["riUmum", /^jumlah pasien rawat inap \(umum\)/],
  ["riBpjs", /^jumlah pasien rawat inap \(bpjs\)/],
  ["riJr", /^jumlah pasien rawat inap jasa ?raharja/],
  ["igd", /^jumlah pasien igd/],
  ["icu", /^jumlah pasien icu$/],
  ["picu", /^jumlah pasien picu/],
  ["nicu", /^jumlah pasien nicu/],
  ["bedah", /^jumlah pasien bedah/],
  ["bersalin", /^jumlah pasien bersalin/],
  ["lab", /laboratorium/],
  ["rad", /radiologi/],
  ["rehab", /rehabilitasi/],
  ["hd", /hemodialisa/],
  ["transfusi", /transfusi/],
  ["jenazah", /jenazah/],
  ["ambulans", /ambulan/],
  ["gigi", /rawat jalan gigi/],
  ["mcu", /medical check|\bmcu\b/],
  ["paps", /\(paps\)|atas permintaan sendiri/],
  ["rujuk", /^rujuk/],
  ["doa", /\(doa\)|death on arrival/],
  ["rjTotal", /^jumlah pasien rawat jalan$/],
  ["riTotal", /^jumlah pasien rawat inap$/],
  ["bor", /\(bor\)/],
  ["bto", /\(bto\)/],
  ["los", /\(los\)/],
  ["toi", /\(toi\)/],
  ["gdr", /\(gdr\)/],
  ["ndr", /\(ndr\)/],
  ["imr", /\(imr\)/],
  ["mmr", /\(mmr\)/],
  ["podr", /\(podr\)/],
  ["hh", /cuci tangan/],
  ["apd", /alat pelindung diri/],
  ["vap", /\(vap\)/],
  ["isk", /\(isk\)/],
  ["ido", /\(ido\)/],
  ["iadp", /\(iadp\)/],
  ["plebitis", /^plebitis/],
  ["etik", /pelanggaran etik/],
  ["kpcs", /^kpcs\b/],
  ["kpc", /^kpc\b/],
  ["knc", /^knc\b/],
  ["ktc", /^ktc\b/],
  ["ktd", /^ktd\b/],
  ["sentinel", /^sentinel\b/],
];

// Nilai parameter Performa (PerfValue bulanan) dari kunci "Jumlah Pasien".
// [kunci, kode parameter, jenis]: RATIO = persentase (pembilang=%, penyebut=100).
const VALUE_MAP = [
  ["hh", "inm_hh", "RATIO"],
  ["apd", "inm_apd", "RATIO"],
  ["ktd", "ktd"],
  ["knc", "knc"],
  ["ktc", "ktc"],
  ["kpc", "kpc"],
  ["sentinel", "sentinel"],
  ["bersalin", "persalinan"],
  ["icu", "icu"],
  ["picu", "picu"],
  ["nicu", "nicu"],
  ["hd", "hd"],
  ["rehab", "rehab"],
  ["transfusi", "transfusi"],
  ["jenazah", "jenazah"],
  ["ambulans", "ambulans"],
  ["gigi", "gigi_mulut"],
  ["mcu", "mcu"],
  ["etik", "etik"],
  ["vap", "vap"],
  ["isk", "isk"],
  ["ido", "ido"],
  ["iadp", "iadp"],
  ["plebitis", "plebitis"],
];

const sheetBy = (wb, re) => wb.worksheets.find((w) => re.test(norm(w.name)));
const sum = (xs) => xs.reduce((a, b) => a + (b || 0), 0);
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// buffer: ArrayBuffer .xlsx -> hasil satu file (lihat bawah).
export async function parseDewasWorkbook(buffer, fileName) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const warnings = [];
  const main = sheetBy(wb, /^jumlah pasien$/i);
  if (!main) throw new Error(`${fileName}: sheet "Jumlah Pasien" tidak ditemukan — bukan format laporan Dewas.`);
  const rows = rowsOf(main);

  // Tahun laporan: "BORANG ISIAN DATA PERIODE 2024" atau dari nama file.
  let year = null;
  for (const x of rows.slice(0, 6)) {
    for (const v of Object.values(x.cells)) {
      const m = norm(v).match(/periode\s+(\d{4})/i);
      if (m) year = Number(m[1]);
    }
  }
  if (!year) year = Number((fileName.match(/(20\d{2})/) || [])[1]) || null;
  if (!year) throw new Error(`${fileName}: tahun laporan tidak terbaca.`);

  // ── Matriks utama AKTIVITAS × bulan ──
  const h = rows.findIndex((x) => /^aktivitas$/i.test(norm(x.cells[1])));
  if (h < 0) throw new Error(`${fileName}: judul kolom "AKTIVITAS" tidak ditemukan.`);
  const cols = monthCols(rows[h].cells, 2, 14);
  const data = {};
  const dashes = {};
  const labels = {};
  for (let i = h + 1; i < rows.length; i++) {
    const c = rows[i].cells;
    const label = low(c[1]);
    if (/^aktivitas$/.test(label) || /^tw/i.test(norm(c[2]))) break; // tabel triwulan di bawahnya
    if (!label) continue;
    const key = KEYS.find(([, re]) => re.test(label))?.[0];
    if (!key || data[key]) continue;
    data[key] = cols.map((col) => toNum(c[col]));
    labels[key] = norm(c[1]).replace(/\s*\(standar.*$/i, "");
    const d = cols.map((col, m) => (c[col] != null && toNum(c[col]) == null ? MONTH_NAMES[m] : null)).filter(Boolean);
    if (d.length) dashes[key] = d;
  }
  const g = (k, m) => data[k]?.[m] ?? null;

  // BTO bulanan yang jelas bukan angka bulanan (mis. 44 = angka tahunan).
  if (data.bto) {
    data.bto = data.bto.map((v, m) => {
      if (v != null && v > 15) {
        warnings.push(`BTO ${MONTH_NAMES[m]} ${year} = ${v} (bukan angka bulanan) — tidak dipakai.`);
        return null;
      }
      return v;
    });
  }
  // Jumlah kejadian/pasien harus bilangan bulat (mis. "Sentinel 1,1").
  for (const k of ["ktd", "knc", "ktc", "kpc", "sentinel", "etik", "icu", "picu", "nicu", "bersalin"]) {
    (data[k] || []).forEach((v, m) => {
      if (v != null && !Number.isInteger(v)) warnings.push(`${labels[k]} ${MONTH_NAMES[m]} ${year} = ${String(v).replace(".", ",")} (jumlah tidak bulat) — periksa sumber.`);
    });
  }
  if (data.kpcs?.some((v) => v)) warnings.push("KPCS (Kejadian Potensi Cidera Signifikan) tidak punya parameter di aplikasi — dilewati.");
  for (const [k, ms] of Object.entries(dashes)) {
    if (k !== "kpcs") warnings.push(`${labels[k]}: sel "-"/kosong pada ${ms.join(", ")} — dibiarkan kosong.`);
  }

  // ── Tabel pendukung ──
  const poliWs = sheetBy(wb, /poliklinik/i);
  const poli = poliWs ? monthlyTable(rowsOf(poliWs), /^poliklinik$/i) || [] : [];
  const riWs = sheetBy(wb, /rawat inap/i);
  const riKsm = riWs ? monthlyTable(rowsOf(riWs), /^nama ksm$/i) || [] : [];
  const bedahWs = sheetBy(wb, /^bedah$/i);
  const bedah = bedahWs ? monthlyTable(rowsOf(bedahWs), /^sub spesialis bedah$/i) || [] : [];
  const igdWs = sheetBy(wb, /igd/i);
  const igdKsm = igdWs ? monthlyTable(rowsOf(igdWs), /^spesialisasi$/i) || [] : [];

  const poliIgd = poli.find((p) => /^igd$/i.test(p.nama));
  const poliPpds = poli.find((p) => /ppds|pemkes/i.test(p.nama));
  const poliList = poli.filter((p) => p !== poliIgd && p !== poliPpds);

  const modified = wb.modified || wb.created || null;
  const catatan = `Laporan Dewas ${year}. Kunjungan rawat jalan = total kunjungan dikurangi IGD & Pemkes PPDS (disamakan dengan definisi laporan Rekam Medis).`;
  const reports = [];
  const months = [];
  for (let m = 0; m < 12; m++) {
    const rjAsli = g("rjTotal", m) ?? (poli.length ? sum(poli.map((p) => p.bulan[m])) : null);
    const riTotal = g("riTotal", m);
    if (rjAsli == null && riTotal == null) continue;
    const igdDiPoli = poliIgd?.bulan[m] || 0;
    const ppds = poliPpds?.bulan[m] || 0;
    const rj = rjAsli == null ? null : rjAsli - igdDiPoli - ppds;
    if (g("igd", m) && !igdDiPoli && poliIgd) warnings.push(`${MONTH_NAMES[m]} ${year}: IGD di sheet poliklinik = 0 (sheet Jumlah Pasien ${g("igd", m)}) — RJ bulan ini tidak dikurangi IGD.`);
    const ksmSum = riKsm.length ? sum(riKsm.map((x) => x.bulan[m])) : null;
    if (ksmSum != null && riTotal != null && Math.abs(ksmSum - riTotal) > 0) {
      warnings.push(`${MONTH_NAMES[m]} ${year}: pasien rawat inap per KSM (${ksmSum}) ≠ jumlah pasien rawat inap (${riTotal}); total yang dipakai ${riTotal}.`);
    }
    const lst = (tbl) => tbl.map((x) => ({ nama: x.nama, jumlah: x.bulan[m] ?? 0 })).filter((x) => x.jumlah != null);
    const pj = (u, b, j) => ({ umum: g(u, m) ?? 0, bpjs: g(b, m) ?? 0, jasaRaharja: g(j, m) ?? 0 });
    const bulan = `${year}-${pad(m + 1)}`;
    reports.push({
      bulan,
      file: fileName,
      modified: new Date(modified || Date.now()).toISOString(),
      sumber: "DEWAS",
      catatan,
      rj: {
        total: rj,
        pmksPpds: ppds || null,
        penjamin: pj("rjUmum", "rjBpjs", "rjJr"),
        perPoli: lst(poliList),
        penunjang: [
          ...(g("lab", m) != null ? [{ nama: "Laboratorium", jumlah: g("lab", m) }] : []),
          ...(g("rad", m) != null ? [{ nama: "Radiologi", jumlah: g("rad", m) }] : []),
        ],
        top10: [],
        ibp: { total: g("bedah", m), perJenis: [], perSub: lst(bedah) },
      },
      igd: {
        total: g("igd", m),
        perSpesialis: lst(igdKsm),
        caraKeluar: g("doa", m) != null ? [{ nama: "DOA", jumlah: g("doa", m) }] : [],
      },
      ri: {
        total: riTotal,
        penjamin: pj("riUmum", "riBpjs", "riJr"),
        perRuang: [],
        perSpesialis: lst(riKsm),
        paps: g("paps", m),
        dirujuk: g("rujuk", m),
        bor: g("bor", m),
        los: g("los", m),
        toi: g("toi", m),
        btoBulan: g("bto", m),
        gdr: g("gdr", m),
        ndr: g("ndr", m),
        imr: g("imr", m),
        mmr: g("mmr", m),
        podr: g("podr", m),
        top10: [],
      },
    });
    months.push({ bulan, rjAsli, rj, igd: g("igd", m), ri: riTotal, lab: g("lab", m), rad: g("rad", m), bedah: g("bedah", m), bor: g("bor", m), los: g("los", m), bto: g("bto", m) });
  }

  // ── Nilai parameter lain (bulanan) ──
  const values = [];
  for (const [key, code, kind] of VALUE_MAP) {
    for (let m = 0; m < 12; m++) {
      const v = g(key, m);
      if (v == null) continue;
      const bulan = `${year}-${pad(m + 1)}`;
      values.push(kind === "RATIO" ? { code, bulan, num: v, den: 100 } : { code, bulan, value: v });
    }
  }

  // ── Riwayat multi-tahun (tabel samping TAHUN | AKTIVITAS) ──
  const history = [];
  const hc = rows[h].cells;
  const tahunCol = Number(Object.keys(hc).find((k) => /^tahun$/i.test(norm(hc[k]))));
  if (tahunCol) {
    const actCol = tahunCol + 1;
    const hcols = monthCols(hc, actCol + 1, actCol + 13);
    const byYear = {};
    let cur = null;
    for (let i = h + 1; i < rows.length; i++) {
      const c = rows[i].cells;
      if (toNum(c[tahunCol])) cur = toNum(c[tahunCol]);
      const act = low(c[actCol]);
      if (!cur || !act || !hcols) continue;
      const kind = /irja/.test(act) ? "rj" : /irna/.test(act) ? "ri" : /bedah/.test(act) ? "bedah" : null;
      if (!kind) continue;
      (byYear[cur] ||= {})[kind] = hcols.map((col) => toNum(c[col]));
    }
    for (const [y, d] of Object.entries(byYear)) {
      if (Number(y) === year) continue; // tahun laporan ini memakai data utama
      for (let m = 0; m < 12; m++) {
        const rjv = d.rj?.[m] ?? null;
        const riv = d.ri?.[m] ?? null;
        if (rjv == null && riv == null) continue;
        history.push({
          bulan: `${y}-${pad(m + 1)}`,
          file: fileName,
          modified: "2000-01-01T00:00:00.000Z", // prioritas terendah: tidak menimpa laporan bulanan lain
          sumber: "DEWAS_RIWAYAT",
          catatan: `Riwayat dari laporan Dewas ${year}: rawat jalan menurut definisi Dewas (termasuk IGD).`,
          rj: { total: rjv, ibp: { total: d.bedah?.[m] ?? null } },
          ri: { total: riv },
        });
      }
    }
  }

  // ── Barber-Johnson tahunan (sheet BOR) ──
  const annual = [];
  const borWs = sheetBy(wb, /^bor$/i);
  if (borWs) {
    const br = rowsOf(borWs);
    const hh = br.find((x) => /^indikator$/i.test(norm(x.cells[1])));
    if (hh) {
      const ycols = Object.entries(hh.cells).filter(([, v]) => /^\d{4}$/.test(norm(v))).map(([k, v]) => [Number(k), Number(norm(v))]);
      const BJ = [["bor", /\bbor\b/i], ["bto", /\bbto\b/i], ["alos", /\blos\b/i], ["toi", /\btoi\b/i], ["gdr", /\bgdr\b/i], ["ndr", /\bndr\b/i]];
      for (const x of br) {
        const code = BJ.find(([, re]) => re.test(norm(x.cells[1])))?.[0];
        if (!code) continue;
        for (const [col, y] of ycols) {
          const v = toNum(x.cells[col]);
          if (v != null) annual.push({ year: y, code, value: v });
        }
      }
    }
  }

  return { year, file: fileName, reports, values, history, annual, warnings, months, data };
}
