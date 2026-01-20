"use client";

import { useMemo, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from "recharts";

export default function Home() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  const kpis = useMemo(() => result?.kpis, [result]);
  const ts = useMemo(() => result?.charts?.timeseries ?? [], [result]);
  const top = useMemo(() => result?.charts?.top_categories ?? [], [result]);

  async function runAnalysis() {
    if (!file) return;
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${apiUrl}/analyze`, {
      method: "POST",
      body: formData
    });
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <main style={{ maxWidth: 1100, margin: "30px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>InsightDash</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>
        Upload CSV → backend analytics → dashboard charts.
      </p>

      <div style={{ display: "flex", gap: 12, alignItems: "center", margin: "18px 0" }}>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <button
          onClick={runAnalysis}
          disabled={!file || loading}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #ddd",
            cursor: (!file || loading) ? "not-allowed" : "pointer"
          }}
        >
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </div>

      {result?.error && (
        <div style={{ padding: 12, border: "1px solid #f2b8b5", borderRadius: 12, background: "#fff5f5" }}>
          <b>Error:</b> {result.error}
          <div style={{ marginTop: 6, fontSize: 13, opacity: 0.85 }}>
            Columns found: {result.columns_found?.join(", ")}
          </div>
        </div>
      )}

      {kpis && (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 18 }}>
          <Card title="Total" value={kpis.total.toLocaleString(undefined, { maximumFractionDigits: 2 })} />
          <Card title="Average" value={kpis.average.toLocaleString(undefined, { maximumFractionDigits: 2 })} />
          <Card title="Rows" value={kpis.count.toLocaleString()} />
        </section>
      )}

      {ts.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Trend over time</h2>
          <div style={{ height: 320, border: "1px solid #eee", borderRadius: 14, padding: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ts}>
                <XAxis dataKey="day" hide />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {top.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Top categories</h2>
          <div style={{ height: 320, border: "1px solid #eee", borderRadius: 14, padding: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {!result && !loading && (
        <div style={{ marginTop: 22, opacity: 0.7 }}>
          Tip: Your CSV should contain a numeric column like <b>amount</b> or <b>sales</b>, and optionally <b>date</b> + <b>category</b>.
        </div>
      )}
    </main>
  );
}

function Card({ title, value }) {
  return (
    <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <div style={{ fontSize: 13, opacity: 0.7 }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>{value}</div>
    </div>
  );
}
