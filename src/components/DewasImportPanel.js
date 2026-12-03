"use client";

import { useState } from "react";
import { fmt, MONTHS } from "@/lib/perfcalc";

// Impor "Laporan RS ke Dewan Pengawas" (Excel tahunan berisi data bulanan Jan–Des).
// File dibaca di browser (lib/dewasParse.js); yang dikirim hanya angka ringkasan.
const ROWS = [
  ["Rawat jalan (definisi RM)", (m) => m.rj, 0],
  ["Rawat jalan (laporan Dewas)", (m) => m.rjAsli, 0],
  ["IGD", (m) => m.igd, 0],
  ["Pasien dirawat inap", (m) => m.ri, 0],
  ["Laboratorium", (m) => m.lab, 0],
  ["Radiologi", (m) => m.rad, 0],
  ["Pasien bedah", (m) => m.bedah, 0],
  ["BOR (%)", (m) => m.bor, 1],
  ["LOS (hari)", (m) => m.los, 1],
  ["BTO (kali/bln)", (m) => m.bto, 1],
];

export default function DewasImportPanel({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [parsed, setParsed] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(null);
  const [timpa, setTimpa] = useState(false);

  async function read() {
    setBusy("Membaca file...");
    setMsg(null);
    setParsed(null);
    try {
      const { parseDewasWorkbook } = await import("@/lib/dewasParse");
      const out = [];
      for (const f of files) out.push(await parseDewasWorkbook(await f.arrayBuffer(), f.name));
      out.sort((a, b) => a.year - b.year);
      setParsed(out);
    } catch (e) {
      setMsg({ type: "error", text: e?.message || String(e) });
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setBusy("Menyimpan...");
    setMsg(null);
    try {
      // Riwayat lebih dulu (prioritas terendah), lalu data utama tiap tahun.
      const body = {
        reports: [...parsed.flatMap((p) => p.history), ...parsed.flatMap((p) => p.reports)],
        values: parsed.flatMap((p) => p.values),
        annual: parsed.flatMap((p) => p.annual),
        timpa,
      };
      const res = await fetch("/api/performa/dewas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Gagal menyimpan.");
      const lap = d.laporan || [];
      const saved = lap.filter((x) => x.status !== "lewati").length;
      const skippedRm = lap.filter((x) => /Rekam Medis/.test(x.alasan || "")).length;
      setMsg({
        type: "success",
        text:
          `Tersimpan: ${saved} laporan bulanan, ${d.nilai.baru + d.nilai.ditimpa} nilai parameter` +
          `${d.nilai.ditimpa ? ` (${d.nilai.ditimpa} ditimpa)` : ""}, ${d.tahunan} indikator tahunan.` +
          `${d.nilai.dilewati ? ` ${d.nilai.dilewati} nilai yang sudah ada dibiarkan.` : ""}` +
          `${skippedRm ? ` ${skippedRm} bulan dilewati karena sudah ada laporan Rekam Medis.` : ""}`,
      });
      setParsed(null);
      setFiles([]);
      onSaved?.();
    } catch (e) {
      setMsg({ type: "error", text: e.message });
    } finally {
      setBusy("");
    }
  }

  return (
    <details className="fsec import-box" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <b>📑 Impor Laporan Tahunan (format Dewas)</b>
        <span className="muted-sm"> — laporan RS ke Dewan Pengawas, data bulanan Jan–Des</span>
      </summary>
      <p className="muted-sm" style={{ margin: "6px 0 10px" }}>
        Pilih satu atau beberapa file laporan Dewas (.xlsx). Data bulanan mengisi volume pelayanan, Barber-Johnson, bagian Rekam
        Medis (per poli, per KSM, operasi), INM cuci tangan &amp; APD, insiden keselamatan, layanan unit, dan PPI. Riwayat
        multi-tahun (RJ/RI/bedah) dan BOR–NDR tahunan ikut tersimpan. <b>Bulan yang sudah punya laporan Rekam Medis tidak ditimpa.</b>{" "}
        Kunjungan rawat jalan disamakan dengan definisi laporan RM (tanpa IGD &amp; Pemkes PPDS).
      </p>
      <div className="row-actions" style={{ flexWrap: "wrap" }}>
        <input type="file" multiple accept=".xlsx" onChange={(e) => { setFiles([...(e.target.files || [])]); setParsed(null); setMsg(null); }} />
        <button className="btn btn-sm" onClick={read} disabled={!files.length || Boolean(busy)}>Periksa file</button>
        {parsed?.length > 0 && (
          <>
            <label className="ks-check">
              <input type="checkbox" checked={timpa} onChange={(e) => setTimpa(e.target.checked)} /> timpa nilai parameter yang sudah ada
            </label>
            <button className="btn btn-sm btn-primary" onClick={save} disabled={Boolean(busy)}>
              Simpan {parsed.map((p) => p.year).join(" & ")}
            </button>
          </>
        )}
      </div>
      {busy && <p className="muted-sm">{busy}</p>}
      {msg && <div className={`alert alert-${msg.type}`} style={{ marginTop: 10 }}>{msg.text}</div>}

      {parsed?.map((p) => {
        const hy = [...new Set(p.history.map((h) => h.bulan.slice(0, 4)))];
        const ay = [...new Set(p.annual.map((a) => a.year))];
        return (
          <div key={p.file} style={{ marginTop: 12 }}>
            <h4 className="pf-sub">
              {p.year} — {p.file}
            </h4>
            <p className="muted-sm">
              {p.reports.length} bulan · {p.values.length} nilai parameter lain (INM, insiden, layanan unit, PPI)
              {hy.length > 0 && ` · riwayat RJ/RI/bedah ${hy.join(", ")} (definisi Dewas)`}
              {ay.length > 0 && ` · BOR–NDR tahunan ${ay.join(", ")}`}
            </p>
            {p.warnings.length > 0 && (
              <ul className="dewas-warn">
                {p.warnings.map((w) => <li key={w}>⚠ {w}</li>)}
              </ul>
            )}
            <div className="table-wrap">
              <table className="t2 dewas-table">
                <thead>
                  <tr>
                    <th>Indikator</th>
                    {MONTHS.map((m) => <th key={m} className="n">{m}</th>)}
                    <th className="n">Jumlah / rata²</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, get, dig]) => {
                    const vs = Array.from({ length: 12 }, (_, i) => {
                      const m = p.months.find((x) => Number(x.bulan.slice(5)) === i + 1);
                      return m ? get(m) : null;
                    });
                    const ok = vs.filter((v) => v != null);
                    const total = dig ? (ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null) : ok.reduce((a, b) => a + b, 0);
                    return (
                      <tr key={label}>
                        <td>{label}</td>
                        {vs.map((v, i) => <td key={i} className="n">{v == null ? "—" : fmt(v, dig)}</td>)}
                        <td className="n"><b>{fmt(total, dig)}</b></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </details>
  );
}
