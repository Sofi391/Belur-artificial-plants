"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SvgSymbols from "@/components/SvgSymbols";
import { fetchShopSettings, submitContact, type ApiShopSettings } from "@/lib/api";

function Ambient() {
  return (
    <>
      <svg className="amb" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="j1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1b6b43"/><stop offset="1" stopColor="#63b36c"/></linearGradient>
          <linearGradient id="j2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#2e8a52"/><stop offset="1" stopColor="#a6d86f"/></linearGradient>
          <linearGradient id="j3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0d4a33"/><stop offset="1" stopColor="#3f9a63"/></linearGradient>
        </defs>
        <g className="sw1">
          <path d="M-60 80C40-40 220-20 290 110C230 220 70 230-60 80z" fill="url(#j1)"/>
          <path d="M-40 300C80 190 250 220 300 340C240 440 60 450-40 300z" fill="url(#j2)"/>
          <path d="M-30 520C70 430 220 450 270 560C210 660 60 670-30 520z" fill="url(#j3)"/>
        </g>
        <g className="sw2">
          <path d="M1260 40C1150-60 980-30 920 90C990 200 1150 210 1260 40z" fill="url(#j2)"/>
          <path d="M1250 280C1140 190 970 220 930 330C1000 430 1160 430 1250 280z" fill="url(#j1)"/>
          <path d="M1260 540C1150 450 1000 480 960 590C1030 690 1180 680 1260 540z" fill="url(#j3)"/>
        </g>
        <g className="sw1">
          <path d="M300 830C320 700 380 640 470 600C470 700 420 780 300 830z" fill="url(#j2)"/>
          <path d="M820 830C850 720 920 670 1010 650C990 750 920 810 820 830z" fill="url(#j1)"/>
        </g>
      </svg>
      <div className="rays"/>
    </>
  );
}

function fmtTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

// ─── Icon components ──────────────────────────────────────────────────────────
const IconPin = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>;
const IconClock = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/></svg>;
const IconPhone = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"/></svg>;
const IconMsg = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>;
const IconNav = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21.71 11.29l-9-9a1 1 0 00-1.42 0l-9 9a1 1 0 000 1.42l9 9a1 1 0 001.42 0l9-9a1 1 0 000-1.42zM14 14.5V12h-4v3H8v-4a1 1 0 011-1h5V7.5l3.5 3.5-3.5 3.5z"/></svg>;

const IconWA = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.855L.057 23.882l6.198-1.448A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.214-3.68.859.875-3.593-.234-.369A9.818 9.818 0 1112 21.818z"/></svg>;
const IconTG = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.19 13.9l-2.965-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.963.659z"/></svg>;
const IconIG = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>;
const IconTT = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z"/></svg>;

export default function VisitPage() {
  const [shop, setShop] = useState<ApiShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    fetchShopSettings()
      .then(setShop)
      .catch((e: unknown) => setApiError(e instanceof Error ? e.message : "Failed to load shop info."))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!name.trim() || !phone.trim() || !message.trim()) {
      setFormError("All fields are required.");
      return;
    }
    setSending(true);
    try {
      await submitContact({ name: name.trim(), phone: phone.trim(), message: message.trim() });
      setSent(true);
      setName(""); setPhone(""); setMessage("");
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  const socialLinks = shop ? [
    { href: `tel:${shop.phone}`, icon: <IconPhone />, label: "Phone", value: shop.phone, show: true },
    { href: `https://wa.me/${shop.whatsapp_number}`, icon: <IconWA />, label: "WhatsApp", value: "Chat with us", show: true },
    { href: `https://t.me/${shop.telegram_username}`, icon: <IconTG />, label: "Telegram", value: `@${shop.telegram_username}`, show: !!shop.telegram_username },
    { href: shop.instagram_url, icon: <IconIG />, label: "Instagram", value: "Follow us", show: !!shop.instagram_url },
    { href: shop.tiktok_url, icon: <IconTT />, label: "TikTok", value: "Watch us", show: !!shop.tiktok_url },
    { href: shop.telegram_channel_url, icon: <IconTG />, label: "Channel", value: "Join channel", show: !!shop.telegram_channel_url },
  ].filter((l) => l.show) : [];

  return (
    <>
      <SvgSymbols />
      <Ambient />

      {/* NAV */}
      <nav>
        <div className="wrap">
          <Link href="/" className="brand" aria-label="BELUR home">
            <img src="/logo.jpg" alt="Belur artificial plants and pots" className="brand-logo" />
            <span className="brand-name">BELUR</span>
          </Link>
          <Link href="/" className="det-back" style={{ marginLeft: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Back
          </Link>
        </div>
      </nav>

      {loading && <p className="vis-loading">Loading…</p>}
      {apiError && <p className="vis-loading" style={{ color: "#8b2020" }}>{apiError}</p>}

      {shop && (
        <div className="vis-wrap">

          {/* ① HERO */}
          <div className="vis-hero">
            <div className="vis-hero-inner">
              <span className="vis-hero-badge">
                <IconPin />
                Come see us in person
              </span>
              <h1 className="vis-heading">Visit {shop.shop_name}</h1>
              <p className="vis-sub">Browse our full collection of premium artificial plants and pots. We'd love to help you find the perfect piece for your space.</p>
              <span className="vis-address-pill">
                <IconPin />
                {shop.address_text}
              </span>
            </div>
          </div>

          <div className="wrap vis-sections">

            {/* ② MAP */}
            <section className="vis-section">
              <div className="vis-section-header">
                <div className="vis-section-icon"><IconPin /></div>
                <h2 className="vis-section-title">Find Us</h2>
              </div>
              <div className="vis-map-layout">
                <div className="vis-map-frame">
                  <iframe
                    title="Shop location"
                    src={`https://maps.google.com/maps?q=${shop.latitude},${shop.longitude}&z=16&output=embed`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <div className="vis-map-card">
                  <div className="vis-info-block">
                    <p className="vis-info-label">Address</p>
                    <p className="vis-info-value">{shop.address_text}</p>
                  </div>
                  {shop.landmark_directions && (
                    <div className="vis-info-block">
                      <p className="vis-info-label">How to find us</p>
                      <p className="vis-info-value" style={{ whiteSpace: "pre-line" }}>{shop.landmark_directions}</p>
                    </div>
                  )}
                  {shop.map_url && (
                    <a href={shop.map_url} target="_blank" rel="noopener noreferrer" className="vis-directions-btn">
                      <IconNav />
                      Get Directions
                    </a>
                  )}
                </div>
              </div>
            </section>

            {/* ③ HOURS + ④ CONTACT side by side */}
            <div className="vis-two-col">

              {/* ③ HOURS */}
              <section className="vis-section">
                <div className="vis-section-header">
                  <div className="vis-section-icon"><IconClock /></div>
                  <h2 className="vis-section-title">Opening Hours</h2>
                </div>
                {shop.hours_note && <p className="vis-hours-note">{shop.hours_note}</p>}
                <div className="vis-hours-table">
                  {shop.hours.map((h) => (
                    <div key={h.weekday} className="vis-hours-row">
                      <span className="vis-hours-day">{h.weekday_name}</span>
                      {h.opens && h.closes
                        ? <span className="vis-hours-time">{fmtTime(h.opens)} – {fmtTime(h.closes)}</span>
                        : <span className="vis-hours-closed">Closed</span>
                      }
                    </div>
                  ))}
                </div>
              </section>

              {/* ④ CONTACT */}
              <section className="vis-section">
                <div className="vis-section-header">
                  <div className="vis-section-icon"><IconPhone /></div>
                  <h2 className="vis-section-title">Contact & Social</h2>
                </div>
                <div className="vis-contact-grid">
                  {socialLinks.map((l) => (
                    <a key={l.label} href={l.href} target={l.href.startsWith("tel:") ? undefined : "_blank"} rel="noopener noreferrer" className="vis-contact-card">
                      <div className="vis-contact-icon">{l.icon}</div>
                      <div className="vis-contact-text">
                        <span className="vis-contact-label">{l.label}</span>
                        <span className="vis-contact-value">{l.value}</span>
                      </div>
                    </a>
                  ))}
                </div>
              </section>

            </div>

            {/* ⑤ CONTACT FORM */}
            <section className="vis-section">
              <div className="vis-section-header">
                <div className="vis-section-icon"><IconMsg /></div>
                <h2 className="vis-section-title">Send a Message</h2>
              </div>
              <div className="vis-form-layout">
                <div className="vis-form-intro">
                  <p>Have a question about a product, price, or availability? Drop us a message and we'll get back to you.</p>
                  <div className="vis-form-intro-detail">
                    <div className="vis-form-intro-row"><IconPhone /><span>We respond via phone or WhatsApp</span></div>
                    <div className="vis-form-intro-row"><IconClock /><span>Usually within the same day</span></div>
                    <div className="vis-form-intro-row"><IconPin /><span>Or visit us in person anytime</span></div>
                  </div>
                </div>
                <div className="vis-form-card">
                  {sent ? (
                    <div className="vis-form-success">
                      <div className="vis-form-success-icon">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                      </div>
                      <p>Message sent!</p>
                      <span>We'll be in touch with you soon.</span>
                    </div>
                  ) : (
                    <form className="vis-form" onSubmit={handleSubmit} noValidate>
                      <div className="vis-field">
                        <label htmlFor="cf-name">Name</label>
                        <input id="cf-name" type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
                      </div>
                      <div className="vis-field">
                        <label htmlFor="cf-phone">Phone number</label>
                        <input id="cf-phone" type="tel" placeholder="e.g. 0911 234 567" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={20} />
                      </div>
                      <div className="vis-field">
                        <label htmlFor="cf-msg">Message</label>
                        <textarea id="cf-msg" placeholder="What would you like to know?" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={1000} />
                      </div>
                      {formError && <p className="vis-form-error">{formError}</p>}
                      <button type="submit" className="vis-submit" disabled={sending}>
                        {sending ? "Sending…" : "Send Message"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </section>

          </div>
        </div>
      )}
    </>
  );
}
