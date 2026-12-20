"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminInquiries, fetchAdminInquiry, updateAdminInquiry,
  type AdminInquiry, type AdminInquiryItem,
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

export default function InquiriesPage() {
  const [data, setData] = useState<{ count: number; results: AdminInquiry[] }>({ count: 0, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterHandled, setFilterHandled] = useState("");
  const [filterChannel, setFilterChannel] = useState("");

  const [detail, setDetail] = useState<AdminInquiry | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(() => {
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (search) params.search = search;
    if (filterHandled) params.is_handled = filterHandled;
    if (filterChannel) params.channel = filterChannel;
    setLoading(true);
    fetchAdminInquiries(params)
      .then((d) => { setData(d); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search, filterHandled, filterChannel]);

  useEffect(() => { load(); }, [load]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [search, filterHandled, filterChannel]);

  const openDetail = async (inq: AdminInquiry) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const full = await fetchAdminInquiry(inq.id);
      setDetail(full);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load inquiry");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleHandled = async (inq: AdminInquiry) => {
    try {
      await updateAdminInquiry(inq.id, !inq.is_handled);
      load();
      if (detail?.id === inq.id) {
        setDetail((d) => d ? { ...d, is_handled: !d.is_handled } : d);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  };

  return (
    <div>
      <PageHeader
        title="Inquiries"
        subtitle={`${data.count} total inquiries`}
      />

      {error && <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 12, padding: "12px 16px", fontSize: 14, marginBottom: 16 }}>{error}</div>}

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by reference…" />
        <select value={filterHandled} onChange={(e) => setFilterHandled(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All statuses</option>
          <option value="false">Pending</option>
          <option value="true">Handled</option>
        </select>
        <select value={filterChannel} onChange={(e) => setFilterChannel(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All channels</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="telegram">Telegram</option>
        </select>
      </div>

      {/* Table */}
      {loading ? <Spinner /> : data.results.length === 0 ? (
        <EmptyState message="No inquiries found." />
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
          <Table headers={["Reference", "Channel", "Items", "Total", "Status", "Handled", "Date", ""]}>
            {data.results.map((inq) => (
              <TR key={inq.id} onClick={() => openDetail(inq)}>
                <TD>
                  <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 600, color: C.brand }}>{inq.reference}</span>
                </TD>
                <TD>
                  <Badge color={inq.channel === "whatsapp" ? "green" : "blue"}>
                    {inq.channel === "whatsapp" ? "WhatsApp" : "Telegram"}
                  </Badge>
                </TD>
                <TD style={{ color: C.mut, fontSize: 13 }}>{inq.item_count}</TD>
                <TD style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{Number(inq.total).toLocaleString()} ETB</TD>
                <TD><Badge color={inq.is_handled ? "green" : "yellow"}>{inq.is_handled ? "Handled" : "Pending"}</Badge></TD>
                <TD onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={inq.is_handled} onChange={() => toggleHandled(inq)} />
                </TD>
                <TD style={{ fontSize: 12, color: C.mut, whiteSpace: "nowrap" }}>{fmt(inq.created_at)}</TD>
                <TD><Btn small onClick={() => openDetail(inq)}>View</Btn></TD>
              </TR>
            ))}
          </Table>
        </div>
      )}

      <Pagination page={page} total={data.count} pageSize={PAGE_SIZE} onPage={setPage} />

      {/* Detail modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title={detail ? `Inquiry ${detail.reference}` : "Inquiry"} maxWidth={580}>
        {detailLoading ? <Spinner /> : detail ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Header info */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
              <InfoRow label="Reference" value={detail.reference} mono />
              <InfoRow label="Channel" value={detail.channel === "whatsapp" ? "WhatsApp" : "Telegram"} />
              <InfoRow label="Total" value={`${Number(detail.total).toLocaleString()} ETB`} />
              <InfoRow label="Items" value={String(detail.item_count)} />
              <InfoRow label="Date" value={fmt(detail.created_at)} />
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>Status</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Toggle checked={detail.is_handled} onChange={() => toggleHandled(detail)} />
                  <span style={{ fontSize: 13, color: C.mut }}>{detail.is_handled ? "Handled" : "Pending"}</span>
                </div>
              </div>
            </div>

            {/* Items */}
            {detail.items && detail.items.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut, marginBottom: 8 }}>Items</div>
                <div style={{ background: C.bg, borderRadius: 12, overflow: "hidden" }}>
                  {detail.items.map((item: AdminInquiryItem, i) => (
                    <div key={item.id} style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "10px 14px", borderBottom: i < detail.items!.length - 1 ? `1px solid ${C.line}` : "none",
                    }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: C.ink }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: C.mut }}>
                          <Badge color="neutral">{item.kind}</Badge>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{Number(item.unit_price).toLocaleString()} ETB</div>
                        <div style={{ fontSize: 12, color: C.mut }}>qty: {item.quantity}</div>
                      </div>
                    </div>
                  ))}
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

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>{label}</span>
      <span style={{ fontSize: 14, color: C.ink, fontFamily: mono ? "monospace" : undefined }}>{value}</span>
    </div>
  );
}
