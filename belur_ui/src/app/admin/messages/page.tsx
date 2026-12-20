"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminMessages, fetchAdminMessage, updateAdminMessage,
  type AdminMessage,
} from "@/lib/adminApi";
import {
  PageHeader, Btn, Badge, Spinner, ErrorMsg, EmptyState, Modal,
  Pagination, SearchBar, Table, TR, TD, Toggle, C,
} from "@/components/admin/AdminUI";

const PAGE_SIZE = 25;

function fmt(d: string) {
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function MessagesPage() {
  const [data, setData] = useState<{ count: number; results: AdminMessage[] }>({ count: 0, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterHandled, setFilterHandled] = useState("");

  const [detail, setDetail] = useState<AdminMessage | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(() => {
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (search) params.search = search;
    if (filterHandled) params.is_handled = filterHandled;
    setLoading(true);
    fetchAdminMessages(params)
      .then((d) => { setData(d); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search, filterHandled]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, filterHandled]);

  const openDetail = async (msg: AdminMessage) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const full = await fetchAdminMessage(msg.id);
      setDetail(full);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load message");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleHandled = async (msg: AdminMessage) => {
    try {
      await updateAdminMessage(msg.id, !msg.is_handled);
      load();
      if (detail?.id === msg.id) {
        setDetail((d) => d ? { ...d, is_handled: !d.is_handled } : d);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle={`${data.count} contact form submissions`}
      />

      {error && <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 12, padding: "12px 16px", fontSize: 14, marginBottom: 16 }}>{error}</div>}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name or phone…" />
        <select value={filterHandled} onChange={(e) => setFilterHandled(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All statuses</option>
          <option value="false">Pending</option>
          <option value="true">Handled</option>
        </select>
      </div>

      {loading ? <Spinner /> : data.results.length === 0 ? (
        <EmptyState message="No messages found." />
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
          <Table headers={["Name", "Phone", "Status", "Handled", "Date", ""]}>
            {data.results.map((msg) => (
              <TR key={msg.id} onClick={() => openDetail(msg)}>
                <TD style={{ fontWeight: 600, color: C.ink }}>{msg.name}</TD>
                <TD style={{ color: C.mut, fontSize: 13 }}>{msg.phone}</TD>
                <TD><Badge color={msg.is_handled ? "green" : "yellow"}>{msg.is_handled ? "Handled" : "Pending"}</Badge></TD>
                <TD onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={msg.is_handled} onChange={() => toggleHandled(msg)} />
                </TD>
                <TD style={{ fontSize: 12, color: C.mut, whiteSpace: "nowrap" }}>{fmt(msg.created_at)}</TD>
                <TD><Btn small onClick={() => openDetail(msg)}>View</Btn></TD>
              </TR>
            ))}
          </Table>
        </div>
      )}

      <Pagination page={page} total={data.count} pageSize={PAGE_SIZE} onPage={setPage} />

      {/* Detail modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Message" maxWidth={500}>
        {detailLoading ? <Spinner /> : detail ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
              <InfoRow label="Name" value={detail.name} />
              <InfoRow label="Phone" value={detail.phone} />
              <InfoRow label="Date" value={fmt(detail.created_at)} />
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>Status</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Toggle checked={detail.is_handled} onChange={() => toggleHandled(detail)} />
                  <span style={{ fontSize: 13, color: C.mut }}>{detail.is_handled ? "Handled" : "Pending"}</span>
                </div>
              </div>
            </div>

            {detail.message && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut, marginBottom: 8 }}>Message</div>
                <div style={{ background: C.bg, borderRadius: 12, padding: "14px 16px", fontSize: 14, color: C.ink, lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                  {detail.message}
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
              <Btn onClick={() => setDetailOpen(false)}>Close</Btn>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>{label}</span>
      <span style={{ fontSize: 14, color: C.ink }}>{value}</span>
    </div>
  );
}
