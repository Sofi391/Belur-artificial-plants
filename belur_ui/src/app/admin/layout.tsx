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
  const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`;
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

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f0f7ec", fontFamily: "var(--font-dm-sans), sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, flexShrink: 0, background: "#fff", borderRight: "1px solid rgba(36,90,67,.15)",
        display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh",
        overflow: "auto", zIndex: 10,
        // On mobile collapse to 0 when closed
        transition: "width .2s",
      }} className={`admin-sidebar${sideOpen ? " open" : ""}`}>
        {/* Logo */}
        <div style={{ padding: "18px 16px 14px", borderBottom: "1px solid rgba(36,90,67,.1)", display: "flex", alignItems: "center", gap: 10 }}>
          <img src="/logo.jpg" alt="BELUR" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#245a43" }}>BELUR</div>
            <div style={{ fontSize: 11, color: "#6b8b7a" }}>Admin Dashboard</div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: "10px 10px" }}>
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const active = isExact(href);
            return (
              <Link key={href} href={href}
                onClick={() => setSideOpen(false)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 10px", borderRadius: 10, marginBottom: 2,
                  fontWeight: active ? 600 : 400, fontSize: 14,
                  color: active ? "#245a43" : "#3b5642",
                  background: active ? "rgba(36,90,67,.1)" : "transparent",
                  textDecoration: "none", transition: "background .15s",
                }}>
                <NavIcon icon={icon} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User + logout */}
        <div style={{ padding: "12px 14px", borderTop: "1px solid rgba(36,90,67,.1)" }}>
          <div style={{ fontSize: 12, color: "#6b8b7a", marginBottom: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {user.first_name ? `${user.first_name} ${user.last_name}` : user.username}
          </div>
          <button onClick={handleLogout} disabled={loggingOut}
            style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", border: "none", background: "none", padding: "8px 10px", borderRadius: 8, cursor: "pointer", fontSize: 13, color: "#8b2020" }}>
            <NavIcon icon="logout" />
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 8, fontSize: 13, color: "#3b5642", textDecoration: "none" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            View site
          </Link>
        </div>
      </aside>

      {/* Mobile header */}
      <style>{`
        @media (max-width: 768px) {
          .admin-sidebar { position: fixed !important; left: 0; top: 0; height: 100% !important; transform: translateX(-100%); }
          .admin-sidebar.open { transform: translateX(0); box-shadow: 4px 0 24px rgba(0,0,0,.18); }
          .admin-main { margin-left: 0 !important; }
          .admin-mobile-header { display: flex !important; }
          .admin-veil { display: block !important; }
        }
        .admin-mobile-header { display: none; }
        .admin-veil { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.35); z-index: 9; }
        .admin-veil.open { display: block; }
        .admin-main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
      `}</style>

      {/* Mobile veil */}
      <div className={`admin-veil${sideOpen ? " open" : ""}`} onClick={() => setSideOpen(false)} />

      {/* Main content */}
      <div className="admin-main">
        {/* Mobile top bar */}
        <div className="admin-mobile-header" style={{ position: "sticky", top: 0, zIndex: 8, background: "#fff", borderBottom: "1px solid rgba(36,90,67,.15)", padding: "0 16px", height: 54, alignItems: "center", gap: 12 }}>
          <button onClick={() => setSideOpen((o) => !o)} style={{ border: "none", background: "none", cursor: "pointer", display: "grid", placeItems: "center", padding: 8 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#245a43" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <span style={{ fontWeight: 700, fontSize: 15, color: "#245a43" }}>BELUR Admin</span>
        </div>

        <main style={{ flex: 1, padding: "24px 20px", maxWidth: 1200, width: "100%", margin: "0 auto" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
