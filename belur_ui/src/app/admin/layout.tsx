"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { adminMe, adminLogout, fetchCsrf } from "@/lib/adminApi";
import { useAdminStore } from "@/stores/adminStore";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: "grid" },
  { href: "/admin/plants", label: "Plants", icon: "leaf" },
  { href: "/admin/pots", label: "Pots", icon: "pot" },
  { href: "/admin/plant-types", label: "Plant Types", icon: "tag" },
  { href: "/admin/inquiries", label: "Inquiries", icon: "inbox" },
  { href: "/admin/messages", label: "Messages", icon: "mail" },
  { href: "/admin/shop-settings", label: "Shop Settings", icon: "settings" },
];

function NavIcon({ icon }: { icon: string }) {
  const size = 18;
  const paths: Record<string, string> = {
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    leaf: '<path d="M2 22c1.25-1.25 2.5-2.5 3.75-3.75C8.5 15.5 11 13 12 11c1.5-3 1-6-1-9 3 0 7 2 9 7s1 10-4 13c-2.5 1.5-5 2-8 2z"/><path d="M2 22l10-10"/>',
    pot: '<path d="M6 11h12l-1.5 9H7.5L6 11z"/><path d="M4 11h16"/><path d="M9 7c0-2 1-4 3-4s3 2 3 4"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: paths[icon] ?? "" }} />
  );
}

const ADMIN_CSS = `
.adm-shell { display: flex; min-height: 100vh; background: #f0f7ec; font-family: var(--font-dm-sans), sans-serif; }
.adm-sidebar {
  position: fixed; top: 0; bottom: 0; left: 0; z-index: 20;
  width: min(288px, 86vw); background: #fff; border-right: 1px solid rgba(36,90,67,.15);
  display: flex; flex-direction: column; overflow-y: auto; overscroll-behavior: contain;
  transform: translateX(-100%); transition: transform .25s ease;
}
.adm-sidebar.open { transform: translateX(0); box-shadow: 8px 0 32px rgba(10,30,20,.24); }
.adm-veil {
  position: fixed; inset: 0; z-index: 19; background: rgba(8,24,14,.45);
  opacity: 0; visibility: hidden; transition: opacity .25s ease, visibility .25s;
}
.adm-veil.open { opacity: 1; visibility: visible; }
.adm-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.adm-mheader {
  position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 8px;
  height: 56px; padding: 0 12px; background: rgba(255,255,255,.96); backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(36,90,67,.15);
}
.adm-menu-btn {
  flex: none; width: 44px; height: 44px; border: 0; border-radius: 12px; background: none;
  display: grid; place-items: center; color: #245a43; cursor: pointer;
}
.adm-menu-btn:active { background: rgba(36,90,67,.1); }
.adm-mtitle { font-weight: 700; font-size: 15px; color: #245a43; white-space: nowrap; }
.adm-mpage {
  margin-left: auto; padding: 5px 12px; border-radius: 99px; background: rgba(36,90,67,.08);
  font-size: 12px; color: #6b8b7a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.adm-content { flex: 1; width: 100%; max-width: 1200px; margin: 0 auto; padding: 18px 14px calc(32px + env(safe-area-inset-bottom)); }
.adm-brand { display: flex; align-items: center; gap: 10px; padding: 16px 14px; border-bottom: 1px solid rgba(36,90,67,.1); }
.adm-nav { flex: 1; padding: 10px; }
.adm-nav-link {
  display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 10px 12px;
  border-radius: 12px; margin-bottom: 2px; font-size: 14px; font-weight: 400;
  color: #3b5642; text-decoration: none; transition: background .15s;
}
.adm-nav-link.active { background: rgba(36,90,67,.1); color: #245a43; font-weight: 600; }
.adm-user { padding: 12px 14px calc(14px + env(safe-area-inset-bottom)); border-top: 1px solid rgba(36,90,67,.1); }
.adm-user-name { font-size: 12px; color: #6b8b7a; margin-bottom: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adm-user-link {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 12px;
  border: 0; border-radius: 10px; background: none; text-align: left; text-decoration: none;
  font-size: 13px; cursor: pointer;
}
.adm-user-link.logout { color: #8b2020; }
.adm-user-link.site { color: #3b5642; }
.adm-close-btn { margin-left: auto; color: #6b8b7a; }
.adm-hours-row { display: grid; grid-template-columns: 120px 1fr 1fr; align-items: center; gap: 12px; padding: 10px 16px; }
@media (max-width: 599px) {
  .adm-hours-row { grid-template-columns: 1fr 1fr; gap: 10px; padding: 12px; }
  .adm-hours-day { grid-column: 1 / -1; }
}
@media (min-width: 900px) {
  .adm-sidebar { position: sticky; top: 0; bottom: auto; width: 220px; height: 100vh; transform: none; transition: none; }
  .adm-sidebar.open { box-shadow: none; }
  .adm-veil, .adm-mheader, .adm-close-btn { display: none; }
  .adm-content { padding: 24px 20px; }
}
`;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready, setUser, setReady } = useAdminStore();
  const [sideOpen, setSideOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/login") { setReady(true); return; }
    fetchCsrf()
      .then(() => adminMe())
      .then((u) => { setUser(u); setReady(true); })
      .catch(() => { setReady(true); router.replace("/admin/login"); });
  }, [pathname, setUser, setReady, router]);

  useEffect(() => {
    if (!sideOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSideOpen(false); };
    const mq = window.matchMedia("(min-width: 900px)");
    const onResize = () => { if (mq.matches) setSideOpen(false); };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onResize);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onResize);
      document.body.style.overflow = previousOverflow;
    };
  }, [sideOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await adminLogout(); } catch { /* ignore */ }
    setUser(null);
    router.replace("/admin/login");
  };

  if (!ready) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f7ec", color: "#3b5642" }}>
        Loading…
      </div>
    );
  }

  if (pathname === "/admin/login") return <>{children}</>;

  if (!user) return null;

  const isExact = (href: string) => href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const currentLabel = NAV_ITEMS.find((item) => isExact(item.href))?.label ?? "Overview";

  return (
    <div className="adm-shell">
      <style>{ADMIN_CSS}</style>

      <div className={`adm-veil${sideOpen ? " open" : ""}`} onClick={() => setSideOpen(false)} aria-hidden="true" />

      <aside id="admin-sidebar" className={`adm-sidebar${sideOpen ? " open" : ""}`}>
        <div className="adm-brand">
          <img src="/logo.jpg" alt="BELUR" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#245a43" }}>BELUR</div>
            <div style={{ fontSize: 11, color: "#6b8b7a" }}>Admin Dashboard</div>
          </div>
          <button className="adm-menu-btn adm-close-btn" onClick={() => setSideOpen(false)} aria-label="Close navigation menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const active = isExact(href);
            return (
              <Link key={href} href={href} className={`adm-nav-link${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined} onClick={() => setSideOpen(false)}>
                <NavIcon icon={icon} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="adm-user">
          <div className="adm-user-name">{user.first_name ? `${user.first_name} ${user.last_name}` : user.username}</div>
          <button className="adm-user-link logout" onClick={handleLogout} disabled={loggingOut}>
            <NavIcon icon="logout" />
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
          <Link href="/" className="adm-user-link site" onClick={() => setSideOpen(false)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            View site
          </Link>
        </div>
      </aside>

      <div className="adm-main">
        <div className="adm-mheader">
          <button className="adm-menu-btn" onClick={() => setSideOpen((o) => !o)}
            aria-label={sideOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={sideOpen} aria-controls="admin-sidebar">
            {sideOpen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
          <span className="adm-mtitle">BELUR Admin</span>
          <span className="adm-mpage">{currentLabel}</span>
        </div>

        <main className="adm-content">{children}</main>
      </div>
    </div>
  );
}
