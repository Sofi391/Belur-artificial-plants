"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminPots, createAdminPot, updateAdminPot, deleteAdminPot, type AdminPot,
} from "@/lib/adminApi";
import {
  PageHeader, Btn, Badge, Spinner, ErrorMsg, EmptyState, Confirm, Modal,
  Input, Textarea, Toggle, FormRow, SearchBar, Table, TR, TD, C, ImageManager,
} from "@/components/admin/AdminUI";

type FormState = {
  name: string; local_name: string; description: string;
  price: string; size_m: string;
  in_stock: boolean; featured: boolean; is_published: boolean;
  sort_order: string;
};

const EMPTY: FormState = {
  name: "", local_name: "", description: "", price: "", size_m: "",
  in_stock: true, featured: false, is_published: false, sort_order: "0",
};

function potToForm(p: AdminPot): FormState {
  return {
    name: p.name, local_name: p.local_name, description: p.description,
    price: p.price, size_m: p.size_m ?? "",
    in_stock: p.in_stock, featured: p.featured, is_published: p.is_published,
    sort_order: String(p.sort_order),
  };
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PotsPage() {
  const [pots, setPots] = useState<AdminPot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterPub, setFilterPub] = useState("");
  const [filterStock, setFilterStock] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPot | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState("");
  const [formInfo, setFormInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageCount, setImageCount] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<AdminPot | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    const filters: Record<string, string> = {};
    if (search) filters.search = search;
    if (filterPub) filters.is_published = filterPub;
    if (filterStock) filters.in_stock = filterStock;
    setLoading(true);
    fetchAdminPots(filters)
      .then((p) => { setPots(p); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, filterPub, filterStock]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null); setForm(EMPTY);
    setFormError(""); setFormInfo("");
    setImageCount(0);
    setModalOpen(true);
  };

  const openEdit = (p: AdminPot) => {
    setEditing(p); setForm(potToForm(p));
    setFormError(""); setFormInfo("");
    setImageCount(p.images?.length ?? 0);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setFormError(""); setFormInfo("");
    if (!form.name.trim()) { setFormError("Name is required."); return; }
    if (!form.price || isNaN(+form.price) || +form.price <= 0) { setFormError("Price must be positive."); return; }

    if (form.is_published && imageCount === 0) {
      setFormError("Upload at least one image before publishing.");
      setForm((prev) => ({ ...prev, is_published: false }));
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      name: form.name.trim(), local_name: form.local_name.trim(),
      description: form.description.trim(), price: form.price,
      size_m: form.size_m ? form.size_m : null,
      in_stock: form.in_stock, featured: form.featured,
      is_published: form.is_published,
      sort_order: Number(form.sort_order) || 0,
    };
    try {
      if (editing) {
        await updateAdminPot(editing.id, payload);
        setModalOpen(false); load();
      } else {
        const created = await createAdminPot(payload);
        load();
        setEditing(created);
        setForm(potToForm(created));
        setImageCount(0);
        setFormInfo("Pot saved as draft. Upload images below, then publish.");
      }
    } catch (e: unknown) {
      const err = e as { data?: Record<string, unknown> };
      if (err.data) {
        const msgs = Object.entries(err.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join(" | ");
        setFormError(msgs);
      } else {
        setFormError(e instanceof Error ? e.message : "Save failed");
      }
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try { await deleteAdminPot(deleteTarget.id); setDeleteTarget(null); load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Delete failed"); setDeleteTarget(null); }
    finally { setDeleting(false); }
  };

  const togglePublish = async (p: AdminPot) => {
    if (!p.is_published && (!p.images || p.images.length === 0)) {
      setError(`Cannot publish "${p.name}" — upload at least one image first.`);
      return;
    }
    try { await updateAdminPot(p.id, { is_published: !p.is_published }); load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Update failed"); }
  };

  const f = (k: keyof FormState, v: string | boolean) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <div>
      <PageHeader
        title="Pots"
        subtitle={`${pots.length} pots`}
        action={<Btn variant="primary" onClick={openCreate}>+ New Pot</Btn>}
      />

      {error && <ErrorMsg msg={error} />}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name…" />
        <select value={filterPub} onChange={(e) => setFilterPub(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All published status</option>
          <option value="true">Published</option>
          <option value="false">Unpublished</option>
        </select>
        <select value={filterStock} onChange={(e) => setFilterStock(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All stock status</option>
          <option value="true">In stock</option>
          <option value="false">Out of stock</option>
        </select>
      </div>

      {loading ? <Spinner /> : pots.length === 0 ? (
        <EmptyState message="No pots found. Adjust filters or create one." />
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
          <Table headers={["Name", "Price", "Size", "Stock", "Published", "Created", "Actions"]}>
            {pots.map((p) => (
              <TR key={p.id}>
                <TD>
                  <div style={{ fontWeight: 600, color: C.ink }}>{p.name}</div>
                  {p.local_name && <div style={{ fontSize: 12, color: C.mut }}>{p.local_name}</div>}
                  {p.featured && <Badge color="yellow">Featured</Badge>}
                  {(!p.images || p.images.length === 0) && <Badge color="red">No image</Badge>}
                </TD>
                <TD style={{ whiteSpace: "nowrap" }}>{Number(p.price).toLocaleString()} ETB</TD>
                <TD style={{ color: C.mut, fontSize: 13 }}>{p.size_m ? `${p.size_m} m` : "—"}</TD>
                <TD><Badge color={p.in_stock ? "green" : "red"}>{p.in_stock ? "In stock" : "Out of stock"}</Badge></TD>
                <TD><Toggle checked={p.is_published} onChange={() => togglePublish(p)} /></TD>
                <TD style={{ fontSize: 12, color: C.mut }}>{fmt(p.created_at)}</TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn small onClick={() => openEdit(p)}>Edit</Btn>
                    <Btn small variant="danger" onClick={() => setDeleteTarget(p)}>Delete</Btn>
                  </div>
                </TD>
              </TR>
            ))}
          </Table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit: ${editing.name}` : "New Pot"} maxWidth={560}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <FormRow>
            <Input label="Name *" value={form.name} onChange={(e) => f("name", e.target.value)} required />
            <Input label="Local name" value={form.local_name} onChange={(e) => f("local_name", e.target.value)} />
          </FormRow>
          <FormRow>
            <Input label="Price (ETB) *" type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => f("price", e.target.value)} />
            <Input label="Size (m)" type="number" min="0.01" step="0.01" value={form.size_m} onChange={(e) => f("size_m", e.target.value)} placeholder="e.g. 0.35" />
          </FormRow>
          <Textarea label="Description" value={form.description} onChange={(e) => f("description", e.target.value)} rows={3} />
          <Input label="Sort order" type="number" min="0" value={form.sort_order} onChange={(e) => f("sort_order", e.target.value)} />
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            <Toggle label="In stock" checked={form.in_stock} onChange={(v) => f("in_stock", v)} />
            <Toggle label="Featured" checked={form.featured} onChange={(v) => f("featured", v)} />
            <Toggle
              label={imageCount === 0 ? "Published (needs image first)" : "Published"}
              checked={form.is_published}
              onChange={(v) => {
                if (v && imageCount === 0) { setFormError("Upload at least one image before publishing."); return; }
                setFormError(""); f("is_published", v);
              }}
            />
          </div>
          {formInfo && <div style={{ background: "rgba(26,107,42,.1)", color: "#1a6b2a", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formInfo}</div>}
          {formError && <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formError}</div>}
          {editing && (
            <ImageManager
              key={editing.id}
              productType="pot"
              productId={editing.id}
              initialImages={editing.images ?? []}
              onImageCountChange={setImageCount}
            />
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <Btn onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Btn>
            <Btn variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create pot"}
            </Btn>
          </div>
        </div>
      </Modal>

      <Confirm open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} loading={deleting} />
    </div>
  );
}
