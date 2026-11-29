"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminPlantTypes, createAdminPlantType, updateAdminPlantType, deleteAdminPlantType,
  type AdminPlantType,
} from "@/lib/adminApi";
import {
  PageHeader, Btn, Spinner, ErrorMsg, EmptyState, Confirm, Modal,
  Input, Table, TR, TD, C,
} from "@/components/admin/AdminUI";

export default function PlantTypesPage() {
  const [types, setTypes] = useState<AdminPlantType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPlantType | null>(null);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminPlantType | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetchAdminPlantTypes()
      .then((t) => { setTypes(t); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null); setName(""); setSortOrder("0"); setFormError(""); setModalOpen(true);
  };
  const openEdit = (t: AdminPlantType) => {
    setEditing(t); setName(t.name); setSortOrder(String(t.sort_order)); setFormError(""); setModalOpen(true);
  };

  const handleSave = async () => {
    setFormError("");
    if (!name.trim()) { setFormError("Name is required."); return; }
    setSaving(true);
    try {
      if (editing) {
        await updateAdminPlantType(editing.id, { name: name.trim(), sort_order: Number(sortOrder) || 0 });
      } else {
        await createAdminPlantType({ name: name.trim(), sort_order: Number(sortOrder) || 0 });
      }
      setModalOpen(false);
      load();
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
    try { await deleteAdminPlantType(deleteTarget.id); setDeleteTarget(null); load(); }
    catch (e: unknown) {
      const err = e as { data?: Record<string, unknown> };
      setError(err.data ? JSON.stringify(err.data) : (e instanceof Error ? e.message : "Delete failed"));
      setDeleteTarget(null);
    }
    finally { setDeleting(false); }
  };

  // Inline sort-order edit
  const handleReorder = async (t: AdminPlantType, newOrder: number) => {
    try { await updateAdminPlantType(t.id, { sort_order: newOrder }); load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Reorder failed"); }
  };

  return (
    <div>
      <PageHeader
        title="Plant Types"
        subtitle="Categories used to group plants (e.g. Trees, Palms)"
        action={<Btn variant="primary" onClick={openCreate}>+ New Type</Btn>}
      />

      {error && <ErrorMsg msg={error} />}

      {loading ? <Spinner /> : types.length === 0 ? (
        <EmptyState message="No plant types yet. Create the first one." />
      ) : (
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
          <Table headers={["Name", "Slug", "Sort order", "Actions"]}>
            {types.map((t) => (
              <TR key={t.id}>
                <TD style={{ fontWeight: 600, color: C.ink }}>{t.name}</TD>
                <TD style={{ color: C.mut, fontSize: 13, fontFamily: "monospace" }}>{t.slug}</TD>
                <TD>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button
                      onClick={() => handleReorder(t, t.sort_order - 1)}
                      disabled={t.sort_order === 0}
                      style={{ border: `1px solid ${C.line}`, background: "#fff", borderRadius: 6, width: 26, height: 26, cursor: "pointer", fontSize: 14, opacity: t.sort_order === 0 ? .3 : 1 }}
                    >↑</button>
                    <span style={{ fontSize: 14, minWidth: 24, textAlign: "center" }}>{t.sort_order}</span>
                    <button
                      onClick={() => handleReorder(t, t.sort_order + 1)}
                      style={{ border: `1px solid ${C.line}`, background: "#fff", borderRadius: 6, width: 26, height: 26, cursor: "pointer", fontSize: 14 }}
                    >↓</button>
                  </div>
                </TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn small onClick={() => openEdit(t)}>Edit</Btn>
                    <Btn small variant="danger" onClick={() => setDeleteTarget(t)}>Delete</Btn>
                  </div>
                </TD>
              </TR>
            ))}
          </Table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit: ${editing.name}` : "New Plant Type"} maxWidth={400}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Input label="Name *" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <Input label="Sort order" type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          {formError && <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formError}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <Btn onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Btn>
            <Btn variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create type"}</Btn>
          </div>
        </div>
      </Modal>

      <Confirm
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Delete "${deleteTarget?.name}"? Plants assigned to this type must be reassigned first.`}
        loading={deleting}
      />
    </div>
  );
}
