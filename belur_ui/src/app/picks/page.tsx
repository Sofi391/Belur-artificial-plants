"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SvgSymbols from "@/components/SvgSymbols";
import PicksCount from "@/components/PicksCount";
import { usePicksStore } from "@/stores/picksStore";
import { fmt } from "@/lib/data";
import { submitInquiry, InquiryUnavailableError, type UnavailableItem } from "@/lib/api";

function ItemImage({ item }: { item: { img: string; n: string; a: string; c?: string } }) {
  const [broken, setBroken] = useState(false);
  if (!item.img || broken) {
    return (
      <svg style={{ "--pc": item.c || "" } as React.CSSProperties}>
        <use href={`#${item.a}`} />
      </svg>
    );
  }
  return <img src={item.img} alt={item.n} onError={() => setBroken(true)} />;
}

export default function PicksPage() {
  const [hydrated, setHydrated] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [loading, setLoading] = useState<"whatsapp" | "telegram" | null>(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState<UnavailableItem[]>([]);

  const items = usePicksStore((s) => s.items);
  const removeItem = usePicksStore((s) => s.removeItem);
  const clearItems = usePicksStore((s) => s.clearItems);

  useEffect(() => {
    usePicksStore.persist.rehydrate();
    setHydrated(true);
  }, []);

  const total = items.reduce((sum, x) => sum + x.p, 0);

  const handleInquiry = async (channel: "whatsapp" | "telegram") => {
    if (!items.length) return;
    setLoading(channel);
    setError("");
    setUnavailable([]);
    try {
      const result = await submitInquiry(
        channel,
        items.map((x) => ({ kind: x.k, id: x.id }))
      );
      window.open(result.handoff_url, "_blank");
    } catch (e) {
      if (e instanceof InquiryUnavailableError) {
        setUnavailable(e.unavailable);
        setError("Some products are no longer available. Remove them and try again.");
      } else {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    } finally {
      setLoading(null);
    }
  };

  const unavailableIds = new Set(unavailable.map((u) => `${u.kind}-${u.id}`));

  return (
    <>
      <SvgSymbols />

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
      </svg>
      <div className="rays" />

      <nav>
        <div className="wrap">
          <Link href="/" className="brand" aria-label="BELUR home">
            <img src="/logo.jpg" alt="BELUR" className="brand-logo" />
            <span className="brand-name">BELUR</span>
          </Link>
          <Link href="/" className="tab">Plants</Link>
          <Link href="/visit" className="tab">Visit Us</Link>
          <Link href="/picks" className="picks" aria-label="My Picks" aria-current="page">
            <svg width="24" height="24"><use href="#heart"/></svg>
            <span className="picks-label">My Picks</span>
            <PicksCount />
          </Link>
        </div>
      </nav>

      <main className="wrap picks-wrap">

        {/* Page header */}
        <div className="picks-header">
          <div>
            <h1 className="picks-title">Your Picks</h1>
            <p className="picks-sub">Keep the plants and pots you love in one place.</p>
          </div>
          {hydrated && items.length > 0 && (
            <div className="picks-header-actions">
              <span className="picks-count-label">{items.length} / 20</span>
              {confirmClear ? (
                <div className="picks-confirm">
                  <span>Clear all?</span>
                  <button className="picks-confirm-yes" onClick={() => { clearItems(); setConfirmClear(false); setUnavailable([]); setError(""); }}>Yes, clear</button>
                  <button className="btn" style={{ height: "34px", padding: "0 14px", fontSize: "13px" }} onClick={() => setConfirmClear(false)}>Cancel</button>
                </div>
              ) : (
                <button className="btn" style={{ height: "34px", padding: "0 14px", fontSize: "13px" }} onClick={() => setConfirmClear(true)}>Clear All</button>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        {!hydrated ? null : items.length === 0 ? (
          <div className="picks-empty">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--mut)", opacity: .4 }}>
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            <p className="picks-empty-title">Your Picks are waiting to grow.</p>
            <p className="picks-empty-sub">Explore our collection and save the plants and pots you&apos;re interested in.</p>
            <div className="picks-empty-actions">
              <Link href="/" className="btn dark">Explore Plants</Link>
              <Link href="/" className="btn">Explore Pots</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="picks-grid">
              {items.map((item) => {
                const isUnavailable = unavailableIds.has(`${item.k}-${item.id}`);
                const href = `/${item.k === "plant" ? "plants" : "pots"}/${item.slug}`;
                return (
                  <div key={`${item.k}-${item.id}`} className={`picks-card${isUnavailable ? " picks-card-unavailable" : ""}`}>

                    {/* Image */}
                    <Link href={href} className="picks-card-img-link" tabIndex={-1} aria-hidden="true">
                      <div className="picks-card-img">
                        <ItemImage item={item} />
                      </div>
                    </Link>

                    {/* Body */}
                    <div className="picks-card-body">
                      {/* Top row: badges + remove */}
                      <div className="picks-card-top">
                        <div className="picks-card-meta">
                          <span className="picks-card-kind">{item.k === "plant" ? "Plant" : "Pot"}</span>
                          <span className="picks-card-type">{item.t}</span>
                          {isUnavailable && <span className="picks-card-unavail-badge">Unavailable</span>}
                        </div>
                        <button
                          className="picks-card-remove-inline"
                          aria-label={`Remove ${item.n}`}
                          onClick={() => removeItem(item.id, item.k)}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <path d="M18 6L6 18M6 6l12 12"/>
                          </svg>
                        </button>
                      </div>

                      {/* Name */}
                      <Link href={href} className="picks-card-name">{item.n}</Link>
                      {item.l && <p className="picks-card-local">{item.l}</p>}

                      {/* Price + stock */}
                      <div className="picks-card-price-row">
                        <p className="picks-card-price">{fmt(item.p)} <span>ETB</span></p>
                        {!isUnavailable && (
                          <span className="picks-card-in-stock">
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>
                            In stock
                          </span>
                        )}
                      </div>

                      {/* View details link */}
                      <Link href={href} className="picks-card-view">
                        View details
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary + inquiry */}
            <div className="picks-summary">
              <div className="picks-summary-info">
                <span className="picks-summary-count">{items.length} {items.length === 1 ? "product" : "products"} selected</span>
                <span className="picks-summary-total">Estimated total: {fmt(total)} <span style={{ fontSize: "14px", fontWeight: 500, color: "var(--mut)" }}>ETB</span></span>
              </div>

              {error && <p className="picks-error">{error}</p>}

              <div className="picks-inquiry-btns">
                <button className="picks-inquiry-btn wa" disabled={!!loading} onClick={() => handleInquiry("whatsapp")}>
                  {loading === "whatsapp" ? "Opening…" : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.855L.057 23.882l6.198-1.448A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.214-3.68.859.875-3.593-.234-.369A9.818 9.818 0 1112 21.818z"/>
                      </svg>
                      Continue with WhatsApp
                    </>
                  )}
                </button>
                <button className="picks-inquiry-btn tg" disabled={!!loading} onClick={() => handleInquiry("telegram")}>
                  {loading === "telegram" ? "Opening…" : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.19 13.9l-2.965-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.963.659z"/>
                      </svg>
                      Continue with Telegram
                    </>
                  )}
                </button>
              </div>
              <p className="picks-summary-note">Your Picks won&apos;t be cleared after sending.</p>
            </div>
          </>
        )}
      </main>
    </>
  );
}
