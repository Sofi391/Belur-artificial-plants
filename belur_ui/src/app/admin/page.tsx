"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchDashboard, type DashboardOverview } from "@/lib/adminApi";
import { PageHeader, StatCard, Spinner, ErrorMsg, Badge, C } from "@/components/admin/AdminUI";

function fmt(d: string) {
  return new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg msg={error} />;
  if (!data) return null;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of your shop" />

      {/* Product stats */}
      <h2 style={{ fontSize: 15, fontWeight: 600, color: C.mut, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Products</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
        <StatCard label="Total Plants" value={data.plants.total} sub={`${data.plants.published} published`} />
        <StatCard label="Plants in Stock" value={data.plants.in_stock} sub={`${data.plants.out_of_stock} out of stock`} color={data.plants.out_of_stock > 0 ? "#7a5a10" : C.ink} />
        <StatCard label="Total Pots" value={data.pots.total} sub={`${data.pots.published} published`} />
        <StatCard label="Pots in Stock" value={data.pots.in_stock} sub={`${data.pots.out_of_stock} out of stock`} color={data.pots.out_of_stock > 0 ? "#7a5a10" : C.ink} />
        <StatCard label="Plant Types" value={data.plant_types} />
      </div>

      {/* Inquiry & message stats */}
      <h2 style={{ fontSize: 15, fontWeight: 600, color: C.mut, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Inquiries & Messages</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14, marginBottom: 32 }}>
        <StatCard label="Total Inquiries" value={data.inquiries.total} sub={`${data.inquiries.pending} pending`} color={data.inquiries.pending > 0 ? "#7a5a10" : C.ink} />
        <StatCard label="Inquiries Handled" value={data.inquiries.handled} />
        <StatCard label="Total Messages" value={data.messages.total} sub={`${data.messages.pending} pending`} color={data.messages.pending > 0 ? "#7a5a10" : C.ink} />
        <StatCard label="Messages Handled" value={data.messages.handled} />
      </div>

      {/* Recent activity */}
      <h2 style={{ fontSize: 15, fontWeight: 600, color: C.mut, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Recent Activity</h2>
      <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
        {data.recent_activity.length === 0 ? (
          <div style={{ padding: "24px", color: C.mut, fontSize: 14 }}>No activity yet.</div>
        ) : data.recent_activity.map((item, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 18px", borderBottom: i < data.recent_activity.length - 1 ? `1px solid ${C.line}` : "none" }}>
            <Badge color={item.type === "inquiry" ? "blue" : "neutral"}>{item.type === "inquiry" ? "Inquiry" : "Message"}</Badge>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 500, color: C.ink }}>
                {item.type === "inquiry" ? (
                  <Link href={`/admin/inquiries?highlight=${item.id}`} style={{ color: C.ink, textDecoration: "none" }}>{item.reference}</Link>
                ) : (
                  <Link href={`/admin/messages?highlight=${item.id}`} style={{ color: C.ink, textDecoration: "none" }}>{item.name}</Link>
                )}
              </span>
            </div>
            <Badge color={item.is_handled ? "green" : "yellow"}>{item.is_handled ? "Handled" : "Pending"}</Badge>
            <span style={{ fontSize: 12, color: C.mut, whiteSpace: "nowrap" }}>{fmt(item.created_at)}</span>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
        <Link href="/admin/inquiries" style={{ textDecoration: "none" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 99, background: C.brand, color: "#fff", fontSize: 13, fontWeight: 500 }}>
            View all inquiries →
          </span>
        </Link>
        <Link href="/admin/messages" style={{ textDecoration: "none" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 99, background: "#fff", color: C.ink, fontSize: 13, fontWeight: 500, border: `1px solid ${C.line}` }}>
            View all messages →
          </span>
        </Link>
      </div>
    </div>
  );
}
