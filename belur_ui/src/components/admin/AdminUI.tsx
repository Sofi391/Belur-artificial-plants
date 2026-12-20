"use client";
// Shared admin UI primitives — no external CSS required.

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

// ─── Colors ──────────────────────────────────────────────────────────────────
export const C = {
  brand: "#245a43",
  brandLight: "rgba(36,90,67,.1)",
  brandMid: "#2e7a55",
  ink: "#12281a",
  mut: "#3b5642",
  surf: "#fff",
  bg: "#f0f7ec",
  line: "rgba(36,90,67,.15)",
  danger: "#8b2020",
  dangerBg: "rgba(180,60,60,.1)",
  success: "#1a6b2a",
  successBg: "rgba(26,107,42,.1)",
  warn: "#7a5a10",
  warnBg: "rgba(180,140,20,.1)",
};

// ─── Page heading ─────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
      <div>
        <h1 style={{ fontSize: "clamp(20px,4vw,28px)", fontWeight: 600, color: C.ink, fontFamily: "var(--font-lora,serif)", margin: 0 }}>{title}</h1>
        {subtitle && <p style={{ color: C.mut, fontSize: 14, marginTop: 4 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, padding: "18px 20px", boxShadow: "0 2px 8px rgba(23,63,46,.07)" }}>
      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", color: C.mut, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: color ?? C.ink, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.mut, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
type BtnVariant = "primary" | "secondary" | "danger" | "ghost";
export function Btn({ children, variant = "secondary", onClick, disabled, type = "button", style: s, small }: {
  children: React.ReactNode; variant?: BtnVariant; onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean; type?: "button" | "submit" | "reset"; style?: React.CSSProperties; small?: boolean;
}) {
  const styles: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: C.brand, color: "#fff", border: `1px solid ${C.brand}` },
    secondary: { background: "#fff", color: C.ink, border: `1px solid ${C.line}` },
    danger: { background: C.dangerBg, color: C.danger, border: `1px solid rgba(180,60,60,.25)` },
    ghost: { background: "transparent", color: C.mut, border: "1px solid transparent" },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      style={{ display: "inline-flex", alignItems: "center", gap: 7, height: small ? 34 : 40, padding: small ? "0 12px" : "0 16px", borderRadius: 99, fontSize: small ? 13 : 14, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? .55 : 1, transition: "opacity .15s, background .15s", ...styles[variant], ...s }}>
      {children}
    </button>
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
export function Badge({ children, color = "neutral" }: { children: React.ReactNode; color?: "green" | "red" | "yellow" | "blue" | "neutral" }) {
  const map = {
    green:   { background: "rgba(36,90,67,.1)", color: "#1a5c33" },
    red:     { background: "rgba(180,60,60,.1)", color: "#7a1a1a" },
    yellow:  { background: "rgba(180,140,20,.1)", color: "#6b4a0a" },
    blue:    { background: "rgba(30,80,160,.1)", color: "#1a3c7a" },
    neutral: { background: "rgba(36,90,67,.07)", color: C.mut },
  };
  return (
    <span style={{ display: "inline-block", borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 600, ...map[color] }}>
      {children}
    </span>
  );
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Input({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>{label}</label>}
      <input {...props} style={{ border: `1.5px solid ${error ? "rgba(180,60,60,.5)" : C.line}`, borderRadius: 10, padding: "9px 12px", fontSize: 14, outline: "none", background: "#fafffe", ...props.style }} />
      {error && <span style={{ fontSize: 12, color: C.danger }}>{error}</span>}
    </div>
  );
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
export function Textarea({ label, error, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>{label}</label>}
      <textarea {...props} style={{ border: `1.5px solid ${error ? "rgba(180,60,60,.5)" : C.line}`, borderRadius: 10, padding: "9px 12px", fontSize: 14, outline: "none", background: "#fafffe", resize: "vertical", minHeight: 80, ...props.style }} />
      {error && <span style={{ fontSize: 12, color: C.danger }}>{error}</span>}
    </div>
  );
}

// ─── Select ───────────────────────────────────────────────────────────────────
export function Select({ label, error, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>{label}</label>}
      <select {...props} style={{ border: `1.5px solid ${C.line}`, borderRadius: 10, padding: "9px 12px", fontSize: 14, outline: "none", background: "#fafffe", ...props.style }}>
        {children}
      </select>
      {error && <span style={{ fontSize: 12, color: C.danger }}>{error}</span>}
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
      <span style={{
        display: "inline-block", width: 42, height: 24, borderRadius: 99, background: checked ? C.brand : "#c4d8cc",
        position: "relative", transition: "background .2s", flexShrink: 0,
      }}>
        <span style={{
          position: "absolute", top: 3, left: checked ? 21 : 3, width: 18, height: 18,
          borderRadius: "50%", background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.2)",
          transition: "left .2s",
        }} />
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
      </span>
      {label && <span style={{ fontSize: 14, color: C.ink }}>{label}</span>}
    </label>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, maxWidth = 560 }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; maxWidth?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="adm-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-modal-backdrop" onClick={onClose} />
      <div className="adm-modal-panel" style={{ maxWidth }}>
        <div className="adm-modal-head" style={{ borderBottom: `1px solid ${C.line}` }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: C.ink, fontFamily: "var(--font-lora,serif)" }}>{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" style={{ flex: "none", width: 40, height: 40, display: "grid", placeItems: "center", border: "none", borderRadius: 10, background: "none", cursor: "pointer", fontSize: 26, color: C.mut, lineHeight: 1 }}>×</button>
        </div>
        <div className="adm-modal-body" style={{ WebkitOverflowScrolling: "touch" }}>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────
export function Confirm({ open, onClose, onConfirm, message, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void; message: string; loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Confirm" maxWidth={380}>
      <p style={{ fontSize: 15, color: C.ink, marginBottom: 20 }}>{message}</p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Btn onClick={onClose} disabled={loading}>Cancel</Btn>
        <Btn variant="danger" onClick={onConfirm} disabled={loading}>
          {loading ? "Deleting…" : "Delete"}
        </Btn>
      </div>
    </Modal>
  );
}

// ─── Error / empty state ─────────────────────────────────────────────────────
export function EmptyState({ message }: { message: string }) {
  return (
    <div style={{ padding: "48px 24px", textAlign: "center", color: C.mut, fontSize: 15 }}>{message}</div>
  );
}

export function ErrorMsg({ msg }: { msg: string }) {
  return (
    <div style={{ background: C.dangerBg, color: C.danger, borderRadius: 12, padding: "12px 16px", fontSize: 14, marginBottom: 16 }}>{msg}</div>
  );
}

// ─── Loading spinner ─────────────────────────────────────────────────────────
export function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
      <div style={{ width: 32, height: 32, border: `3px solid ${C.line}`, borderTopColor: C.brand, borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Form row ─────────────────────────────────────────────────────────────────
export function FormRow({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
      {children}
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────
export function Pagination({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 20, flexWrap: "wrap" }}>
      <Btn small onClick={() => onPage(page - 1)} disabled={page <= 1}>‹ Prev</Btn>
      <span style={{ fontSize: 13, color: C.mut, padding: "0 6px" }}>Page {page} of {pages}</span>
      <Btn small onClick={() => onPage(page + 1)} disabled={page >= pages}>Next ›</Btn>
    </div>
  );
}

// ─── Search bar ───────────────────────────────────────────────────────────────
export function SearchBar({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 340 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.mut} strokeWidth="2" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input
        value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 14px 8px 36px", fontSize: 14, outline: "none", background: "#fff" }}
      />
    </div>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────
export function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} style={{ textAlign: "left", padding: "10px 14px", borderBottom: `2px solid ${C.line}`, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut, whiteSpace: "nowrap" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TR({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <tr onClick={onClick} style={{ borderBottom: `1px solid ${C.line}`, cursor: onClick ? "pointer" : undefined, transition: "background .1s" }}
      onMouseEnter={(e) => onClick && ((e.currentTarget as HTMLElement).style.background = C.brandLight)}
      onMouseLeave={(e) => onClick && ((e.currentTarget as HTMLElement).style.background = "")}>
      {children}
    </tr>
  );
}

export function TD({ children, style: s, onClick }: { children: React.ReactNode; style?: React.CSSProperties; onClick?: (e: React.MouseEvent) => void }) {
  return <td style={{ padding: "11px 14px", verticalAlign: "middle", ...s }} onClick={onClick}>{children}</td>;
}

// ─── Image Manager ──────────────────────────────────────────────────────────────────

import type { AdminImage } from "@/lib/adminApi";
import { requestUploadUrl, uploadToR2, confirmUpload, deleteAdminImage } from "@/lib/adminApi";

type SlotState =
  | { status: "empty" }
  | { status: "existing"; image: AdminImage }
  | { status: "uploading"; preview: string; progress: number }
  | { status: "error"; preview: string; message: string };

export function ImageManager({
  productType, productId, initialImages, onImageCountChange,
}: {
  productType: "plant" | "pot";
  productId: number;
  initialImages: AdminImage[];
  onImageCountChange?: (count: number) => void;
}) {
  const fileInputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  const initSlots = (): SlotState[] => {
    const slots: SlotState[] = [{ status: "empty" }, { status: "empty" }, { status: "empty" }];
    for (const img of initialImages) {
      if (img.sort_order <= 2) slots[img.sort_order] = { status: "existing", image: img };
    }
    return slots;
  };

  const [slots, setSlots] = useState<SlotState[]>(initSlots);

  const setSlot = (i: number, s: SlotState) =>
    setSlots((prev) => {
      const next = prev.map((v, idx) => (idx === i ? s : v));
      onImageCountChange?.(next.filter((x) => x.status === "existing").length);
      return next;
    });

  // Report initial count on mount
  useEffect(() => {
    onImageCountChange?.(slots.filter((x) => x.status === "existing").length);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = async (slot: number, file: File) => {
    const ALLOWED = ["image/webp", "image/jpeg", "image/png"];
    if (!ALLOWED.includes(file.type)) {
      setSlot(slot, { status: "error", preview: "", message: "Only JPEG, PNG or WebP allowed." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSlot(slot, { status: "error", preview: "", message: "File must be under 5 MB." });
      return;
    }
    const preview = URL.createObjectURL(file);
    setSlot(slot, { status: "uploading", preview, progress: 0 });
    try {
      const { upload_url, object_key } = await requestUploadUrl(productType, productId, slot, file.type);
      setSlot(slot, { status: "uploading", preview, progress: 50 });
      await uploadToR2(upload_url, file);
      setSlot(slot, { status: "uploading", preview, progress: 80 });
      const confirmed = await confirmUpload(productType, productId, slot, object_key, file.type);
      URL.revokeObjectURL(preview);
      setSlot(slot, { status: "existing", image: { ...confirmed, url: confirmed.url ?? preview } });
    } catch (e: unknown) {
      setSlot(slot, { status: "error", preview, message: e instanceof Error ? e.message : "Upload failed" });
    }
  };

  const handleDelete = async (slot: number, image: AdminImage) => {
    try {
      await deleteAdminImage(image.id, productType);
      setSlot(slot, { status: "empty" });
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Delete failed");
    }
  };

  return (
    <div>
      <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut, display: "block", marginBottom: 8 }}>
        Images (up to 3) — slot 0 is the cover
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {slots.map((slot, i) => (
          <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: 12, overflow: "hidden",
            border: `1.5px dashed ${slot.status === "error" ? "rgba(180,60,60,.5)" : C.line}`,
            background: slot.status === "empty" ? "#fafffe" : "#000",
            display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6,
          }}>
            {slot.status === "empty" && (
              <button type="button" onClick={() => fileInputs[i].current?.click()}
                style={{ width: "100%", height: "100%", background: "none", border: "none", cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, color: C.mut }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
                <span style={{ fontSize: 11 }}>Slot {i}{i === 0 ? " (cover)" : ""}</span>
              </button>
            )}
            {(slot.status === "uploading" || slot.status === "error") && (
              <>
                {slot.preview && <img src={slot.preview} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: slot.status === "uploading" ? 0.5 : 0.3 }} />}
                {slot.status === "uploading" && (
                  <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
                    <div style={{ width: 32, height: 32, border: "3px solid rgba(255,255,255,.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", margin: "0 auto 4px" }} />
                    <span style={{ fontSize: 11, color: "#fff" }}>{slot.progress}%</span>
                  </div>
                )}
                {slot.status === "error" && (
                  <div style={{ position: "relative", zIndex: 1, textAlign: "center", padding: 8 }}>
                    <div style={{ fontSize: 11, color: "#ffaaaa", marginBottom: 6 }}>{slot.message}</div>
                    <button type="button" onClick={() => setSlot(i, { status: "empty" })}
                      style={{ fontSize: 11, color: "#fff", background: "rgba(180,60,60,.7)", border: "none", borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}>Retry</button>
                  </div>
                )}
              </>
            )}
            {slot.status === "existing" && (
              <>
                <img src={slot.image.url} alt={`Slot ${i}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0)", transition: "background .15s", display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: 6 }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,0,0,.35)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0)")}>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button type="button" onClick={() => fileInputs[i].current?.click()}
                      style={{ fontSize: 11, background: "rgba(255,255,255,.85)", border: "none", borderRadius: 6, padding: "3px 8px", cursor: "pointer", color: C.ink }}>Replace</button>
                    <button type="button" onClick={() => handleDelete(i, slot.image)}
                      style={{ fontSize: 11, background: "rgba(180,60,60,.85)", border: "none", borderRadius: 6, padding: "3px 8px", cursor: "pointer", color: "#fff" }}>✕</button>
                  </div>
                </div>
              </>
            )}
            <input ref={fileInputs[i]} type="file" accept="image/webp,image/jpeg,image/png" style={{ display: "none" }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(i, f); e.target.value = ""; }} />
          </div>
        ))}
      </div>
    </div>
  );
}
