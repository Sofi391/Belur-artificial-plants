"use client";

import { useEffect, useState } from "react";
import {
  fetchAdminShopSettings, updateAdminShopSettings,
  type AdminShopSettings, type AdminOpeningHours,
} from "@/lib/adminApi";
import {
  PageHeader, Btn, Spinner, ErrorMsg, Input, Textarea, FormRow, C,
} from "@/components/admin/AdminUI";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type HoursRow = { weekday: number; opens: string; closes: string };

function settingsToHours(hours: AdminOpeningHours[]): HoursRow[] {
  const map = Object.fromEntries(hours.map((h) => [h.weekday, h]));
  return Array.from({ length: 7 }, (_, i) => ({
    weekday: i,
    opens: map[i]?.opens ?? "",
    closes: map[i]?.closes ?? "",
  }));
}

export default function ShopSettingsPage() {
  const [settings, setSettings] = useState<AdminShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form state
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [telegram, setTelegram] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [hoursNote, setHoursNote] = useState("");
  const [instagram, setInstagram] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [telegramChannel, setTelegramChannel] = useState("");
  const [hours, setHours] = useState<HoursRow[]>(settingsToHours([]));

  useEffect(() => {
    fetchAdminShopSettings()
      .then((s) => {
        setSettings(s);
        setShopName(s.shop_name);
        setPhone(s.phone);
        setWhatsapp(s.whatsapp_number);
        setTelegram(s.telegram_username);
        setAddress(s.address_text);
        setLandmark(s.landmark_directions);
        setMapUrl(s.map_url);
        setLat(s.latitude);
        setLng(s.longitude);
        setHoursNote(s.hours_note);
        setInstagram(s.instagram_url);
        setTiktok(s.tiktok_url);
        setTelegramChannel(s.telegram_channel_url);
        setHours(settingsToHours(s.hours));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const updateHoursRow = (weekday: number, field: "opens" | "closes", value: string) => {
    setHours((prev) => prev.map((h) => h.weekday === weekday ? { ...h, [field]: value } : h));
  };

  const handleSave = async () => {
    setError("");
    setSaving(true);
    setSaved(false);
    const hoursPayload = hours.map((h) => ({
      weekday: h.weekday,
      opens: h.opens || null,
      closes: h.closes || null,
    }));
    try {
      const updated = await updateAdminShopSettings({
        shop_name: shopName,
        phone,
        whatsapp_number: whatsapp,
        telegram_username: telegram,
        address_text: address,
        landmark_directions: landmark,
        map_url: mapUrl,
        latitude: lat as unknown as string,
        longitude: lng as unknown as string,
        hours_note: hoursNote,
        instagram_url: instagram,
        tiktok_url: tiktok,
        telegram_channel_url: telegramChannel,
        hours: hoursPayload,
      });
      setSettings(updated);
      setHours(settingsToHours(updated.hours));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      const err = e as { data?: Record<string, unknown> };
      if (err.data) {
        const msgs = Object.entries(err.data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join(" | ");
        setError(msgs);
      } else {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Shop Settings"
        subtitle={settings?.updated_at ? `Last updated ${new Date(settings.updated_at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}` : undefined}
        action={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {saved && <span style={{ fontSize: 13, color: "#1a6b2a", fontWeight: 500 }}>✓ Saved</span>}
            <Btn variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Btn>
          </div>
        }
      />

      {error && <ErrorMsg msg={error} />}

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

        {/* Contact details */}
        <Section title="Contact Details">
          <FormRow>
            <Input label="Shop name" value={shopName} onChange={(e) => setShopName(e.target.value)} />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </FormRow>
          <FormRow>
            <Input label="WhatsApp number" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="251912345678" />
            <Input label="Telegram username (no @)" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="belureshop" />
          </FormRow>
        </Section>

        {/* Location */}
        <Section title="Location">
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <Textarea label="Landmark / directions" value={landmark} onChange={(e) => setLandmark(e.target.value)} rows={3} />
          <Input label="Google Maps URL" value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} type="url" placeholder="https://maps.google.com/…" />
          <FormRow>
            <Input label="Latitude" value={lat} onChange={(e) => setLat(e.target.value)} type="number" step="any" />
            <Input label="Longitude" value={lng} onChange={(e) => setLng(e.target.value)} type="number" step="any" />
          </FormRow>
        </Section>

        {/* Social links */}
        <Section title="Social Links">
          <FormRow>
            <Input label="Instagram URL" value={instagram} onChange={(e) => setInstagram(e.target.value)} type="url" placeholder="https://instagram.com/…" />
            <Input label="TikTok URL" value={tiktok} onChange={(e) => setTiktok(e.target.value)} type="url" placeholder="https://tiktok.com/…" />
          </FormRow>
          <Input label="Telegram channel URL" value={telegramChannel} onChange={(e) => setTelegramChannel(e.target.value)} type="url" placeholder="https://t.me/…" />
        </Section>

        {/* Opening hours */}
        <Section title="Opening Hours">
          <Input label="Hours note (optional)" value={hoursNote} onChange={(e) => setHoursNote(e.target.value)} placeholder="e.g. Closed on public holidays" />
          <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, overflow: "hidden", marginTop: 4 }}>
            {hours.map((row, i) => (
              <div key={row.weekday} style={{
                display: "grid", gridTemplateColumns: "120px 1fr 1fr", alignItems: "center", gap: 12,
                padding: "10px 16px",
                borderBottom: i < 6 ? `1px solid ${C.line}` : "none",
              }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: C.ink }}>{DAYS[row.weekday]}</span>
                <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>Opens</span>
                  <input
                    type="time" value={row.opens}
                    onChange={(e) => updateHoursRow(row.weekday, "opens", e.target.value)}
                    style={{ border: `1.5px solid ${C.line}`, borderRadius: 8, padding: "6px 10px", fontSize: 13, background: "#fafffe", outline: "none" }}
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: C.mut }}>Closes</span>
                  <input
                    type="time" value={row.closes}
                    onChange={(e) => updateHoursRow(row.weekday, "closes", e.target.value)}
                    style={{ border: `1.5px solid ${C.line}`, borderRadius: 8, padding: "6px 10px", fontSize: 13, background: "#fafffe", outline: "none" }}
                  />
                </label>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 12, color: C.mut, marginTop: 4 }}>Leave both times empty to mark a day as closed.</p>
        </Section>

        {/* Save button repeated at bottom */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 4 }}>
          {saved && <span style={{ fontSize: 13, color: "#1a6b2a", fontWeight: 500, alignSelf: "center" }}>✓ Saved</span>}
          <Btn variant="primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Btn>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, padding: "20px 22px" }}>
      <h2 style={{ fontSize: 15, fontWeight: 600, color: C.ink, marginBottom: 16, fontFamily: "var(--font-lora,serif)" }}>{title}</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {children}
      </div>
    </div>
  );
}
