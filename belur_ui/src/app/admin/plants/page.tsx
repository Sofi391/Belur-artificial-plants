"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminPlants, createAdminPlant, updateAdminPlant, deleteAdminPlant,
  fetchAdminPlantTypes, fetchAdminPots,
  type AdminPlant, type AdminPlantType, type AdminPlantFilters, type AdminPot,
} from "@/lib/adminApi";
import {
  PageHeader, Btn, Badge, Spinner, ErrorMsg, EmptyState, Confirm, Modal,
  Input, Textarea, Select, Toggle, FormRow, SearchBar, Table, TR, TD, C, ImageManager,
} from "@/components/admin/AdminUI";

type FormState = {
  name: string; local_name: string; description: string;
  price: string; size_m: string; type_id: string;
  in_stock: boolean; featured: boolean; is_published: boolean; pot_included: boolean;
  sort_order: string;
  suggested_pot_ids: [string, string, string]; // up to 3 slots, "" = none
};

const EMPTY: FormState = {
  name: "", local_name: "", description: "", price: "", size_m: "",
  type_id: "", in_stock: true, featured: false, is_published: false,
  pot_included: false, sort_order: "0",
  suggested_pot_ids: ["", "", ""],
};

function plantToForm(p: AdminPlant): FormState {
  const ids = p.suggested_pots.map((x) => String(x.id));
  return {
    name: p.name, local_name: p.local_name, description: p.description,
    price: p.price, size_m: p.size_m ?? "", type_id: String(p.type.id),
    in_stock: p.in_stock, featured: p.featured, is_published: p.is_published,
    pot_included: p.pot_included, sort_order: String(p.sort_order),
    suggested_pot_ids: [ids[0] ?? "", ids[1] ?? "", ids[2] ?? ""],
  };
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PlantsPage() {
  const [plants, setPlants] = useState<AdminPlant[]>([]);
  const [types, setTypes] = useState<AdminPlantType[]>([]);
  const [allPots, setAllPots] = useState<AdminPot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterPub, setFilterPub] = useState("");
  const [filterStock, setFilterStock] = useState("");
  const [filterType, setFilterType] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPlant | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState("");
  const [formInfo, setFormInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageCount, setImageCount] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<AdminPlant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    const filters: AdminPlantFilters = {};
    if (search) filters.search = search;
    if (filterPub) filters.is_published = filterPub;
    if (filterStock) filters.in_stock = filterStock;
    if (filterType) filters.type = filterType;
    setLoading(true);
    Promise.all([fetchAdminPlants(filters), fetchAdminPlantTypes()])
      .then(([p, t]) => { setPlants(p); setTypes(t); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [search, filterPub, filterStock, filterType]);

  useEffect(() => { load(); }, [load]);

  // Fetch all pots once for the suggested pots dropdowns
  useEffect(() => {
    fetchAdminPots().then(setAllPots).catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, type_id: types[0] ? String(types[0].id) : "" });
    setFormError(""); setFormInfo("");
    setImageCount(0);
    setModalOpen(true);
  };

  const openEdit = (p: AdminPlant) => {
    setEditing(p);
    setForm(plantToForm(p));
    setFormError(""); setFormInfo("");
    setImageCount(p.images?.length ?? 0);
    setModalOpen(true);
  };

  const setSuggestedPot = (slot: 0 | 1 | 2, value: string) => {
    setForm((prev) => {
      const next: [string, string, string] = [...prev.suggested_pot_ids] as [string, string, string];
      next[slot] = value;
      return { ...prev, suggested_pot_ids: next };
    });
  };

  const handleSave = async () => {
    setFormError(""); setFormInfo("");
    if (!form.name.trim()) { setFormError("Name is required."); return; }
    if (!form.price || isNaN(+form.price) || +form.price <= 0) { setFormError("Price must be a positive number."); return; }
    if (!form.type_id) { setFormError("Plant type is required."); return; }

    if (form.is_published && imageCount === 0) {
      setFormError("Upload at least one image before publishing.");
      setForm((prev) => ({ ...prev, is_published: false }));
      return;
    }

    // Collect unique non-empty suggested pot ids
    const suggested_pot_ids = [...new Set(form.suggested_pot_ids.filter(Boolean))].map(Number);

    setSaving(true);
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      local_name: form.local_name.trim(),
      description: form.description.trim(),
      price: form.price,
      size_m: form.size_m ? form.size_m : null,
      type_id: Number(form.type_id),
      in_stock: form.in_stock,
      featured: form.featured,
      is_published: form.is_published,
      pot_included: form.pot_included,
      sort_order: Number(form.sort_order) || 0,
      suggested_pot_ids,
    };
    try {
      if (editing) {
        await updateAdminPlant(editing.id, payload);
        setModalOpen(false);
        load();
      } else {
        const created = await createAdminPlant(payload);
        load();
        setEditing(created);
        setForm(plantToForm(created));
        setImageCount(0);
        setFormInfo("Plant saved as draft. Upload images below, then publish.");
      }
    } catch (e: unknown) {
      const err = e as { data?: Record<string, unknown> };
      if (err.data) {
        const msgs = Object.entries(err.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join(" | ");
        setFormError(msgs);
      } else {
        setFormError(e instanceof Error ? e.message : "Save failed");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminPlant(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Delete failed");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const togglePublish = async (p: AdminPlant) => {
    if (!p.is_published && (!p.images || p.images.length === 0)) {
      setError(`Cannot publish "${p.name}" — upload at least one image first.`);
      return;
    }
    try {
      await updateAdminPlant(p.id, { is_published: !p.is_published });
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  };

  const f = (k: keyof FormState, v: string | boolean) => setForm((prev) => ({ ...prev, [k]: v }));

  // For each slot, options exclude pots already chosen in other slots
  const potOptionsFor = (slot: 0 | 1 | 2) =>
    allPots.filter((p) =>
      !form.suggested_pot_ids.some((id, i) => i !== slot && id === String(p.id))
    );

  return (
    <div>
      <PageHeader
        title="Plants"
        subtitle={`${plants.length} plants`}
        action={<Btn variant="primary" onClick={openCreate}>+ New Plant</Btn>}
      />

      {error && <ErrorMsg msg={error} />}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <SearchBar value={search} onChange={(v) => setSearch(v)} placeholder="Search by name…" />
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
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          style={{ border: `1.5px solid ${C.line}`, borderRadius: 99, padding: "8px 12px", fontSize: 13, background: "#fff", outline: "none" }}>
          <option value="">All types</option>
          {types.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
        </select>
      </div>

      {loading ? <Spinner /> : plants.length === 0 ? (
        <EmptyState message="No plants found. Adjust filters or create one." />
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
          <Table headers={["Name", "Type", "Price", "Stock", "Published", "Created", "Actions"]}>
            {plants.map((p) => (
              <TR key={p.id}>
                <TD>
                  <div style={{ fontWeight: 600, color: C.ink }}>{p.name}</div>
                  {p.local_name && <div style={{ fontSize: 12, color: C.mut }}>{p.local_name}</div>}
                  {p.featured && <Badge color="yellow">Featured</Badge>}
                  {(!p.images || p.images.length === 0) && <Badge color="red">No image</Badge>}
                </TD>
                <TD><Badge color="neutral">{p.type.name}</Badge></TD>
                <TD style={{ whiteSpace: "nowrap" }}>{Number(p.price).toLocaleString()} ETB</TD>
                <TD><Badge color={p.in_stock ? "green" : "red"}>{p.in_stock ? "In stock" : "Out of stock"}</Badge></TD>
                <TD>
                  <Toggle checked={p.is_published} onChange={() => togglePublish(p)} />
                </TD>
                <TD style={{ fontSize: 12, color: C.mut }}>{fmt(p.created_at)}</TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn small onClick={() => openEdit(p)}>Edit</Btn>
                    <Btn small variant="danger" onClick={(e) => { e.stopPropagation(); setDeleteTarget(p); }}>Delete</Btn>
                  </div>
                </TD>
              </TR>
            ))}
          </Table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit: ${editing.name}` : "New Plant"} maxWidth={640}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <FormRow>
            <Input label="Name *" value={form.name} onChange={(e) => f("name", e.target.value)} required />
            <Input label="Local name" value={form.local_name} onChange={(e) => f("local_name", e.target.value)} />
          </FormRow>
          <FormRow>
            <Input label="Price (ETB) *" type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => f("price", e.target.value)} required />
            <Input label="Size (m)" type="number" min="0.01" step="0.01" value={form.size_m} onChange={(e) => f("size_m", e.target.value)} placeholder="e.g. 1.20" />
          </FormRow>
          <Select label="Plant Type *" value={form.type_id} onChange={(e) => f("type_id", e.target.value)}>
            <option value="">— Select type —</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Textarea label="Description" value={form.description} onChange={(e) => f("description", e.target.value)} rows={3} />
          <Input label="Sort order" type="number" min="0" value={form.sort_order} onChange={(e) => f("sort_order", e.target.value)} />

          {/* Suggested pots — up to 3 slots */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>
              Suggested Pots (up to 3)
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
              {([0, 1, 2] as const).map((slot) => (
                <select
                  key={slot}
                  value={form.suggested_pot_ids[slot]}
                  onChange={(e) => setSuggestedPot(slot, e.target.value)}
                  style={{ border: `1.5px solid ${C.line}`, borderRadius: 10, padding: "9px 12px", fontSize: 13, background: "#fafffe", outline: "none" }}
                >
                  <option value="">— None —</option>
                  {potOptionsFor(slot).map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}{p.size_m ? ` (${p.size_m}m)` : ""} — {Number(p.price).toLocaleString()} ETB
                    </option>
                  ))}
                </select>
              ))}
            </div>
          </div>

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
            <Toggle label="Pot included" checked={form.pot_included} onChange={(v) => f("pot_included", v)} />
          </div>
          {formInfo && <div style={{ background: "rgba(26,107,42,.1)", color: "#1a6b2a", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formInfo}</div>}
          {formError && <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formError}</div>}
          {editing && (
            <ImageManager
              key={editing.id}
              productType="plant"
              productId={editing.id}
              initialImages={editing.images ?? []}
              onImageCountChange={setImageCount}
            />
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <Btn onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Btn>
            <Btn variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create plant"}
            </Btn>
          </div>
        </div>
      </Modal>

      <Confirm
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}
