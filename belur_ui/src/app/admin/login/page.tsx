"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { adminLogin, adminMe, fetchCsrf } from "@/lib/adminApi";
import { useAdminStore } from "@/stores/adminStore";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setUser, setReady } = useAdminStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // If already logged in, redirect
  useEffect(() => {
    fetchCsrf()
      .then(() => adminMe())
      .then((u) => { setUser(u); router.replace("/admin"); })
      .catch(() => setChecking(false))
      .finally(() => setReady(true));
  }, [setUser, setReady, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await fetchCsrf();
      const user = await adminLogin(username, password);
      setUser(user);
      router.replace("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f7ec", color: "#3b5642" }}>
        Checking session…
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #e8f5e0 0%, #d4ebb8 100%)", fontFamily: "var(--font-dm-sans), sans-serif", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 380, background: "#fff", borderRadius: 20, padding: "clamp(22px, 6vw, 36px) clamp(18px, 5vw, 32px)", boxShadow: "0 16px 48px rgba(23,63,46,.18)", border: "1px solid rgba(36,90,67,.12)" }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
          <img src="/logo.jpg" alt="BELUR" style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover" }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#245a43", fontFamily: "var(--font-lora), serif" }}>BELUR</div>
            <div style={{ fontSize: 12, color: "#6b8b7a" }}>Admin Dashboard</div>
          </div>
        </div>

        <h1 style={{ fontSize: 20, fontWeight: 600, color: "#12281a", marginBottom: 20, fontFamily: "var(--font-lora), serif" }}>Sign in</h1>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "#6b8b7a" }}>Username</span>
            <input
              type="text" value={username} onChange={(e) => setUsername(e.target.value)}
              required autoFocus autoComplete="username"
              style={{ border: "1.5px solid rgba(36,90,67,.2)", borderRadius: 12, padding: "11px 14px", fontSize: 16, outline: "none", minHeight: 46 }}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "#6b8b7a" }}>Password</span>
            <input
              type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              required autoComplete="current-password"
              style={{ border: "1.5px solid rgba(36,90,67,.2)", borderRadius: 12, padding: "11px 14px", fontSize: 16, outline: "none", minHeight: 46 }}
            />
          </label>

          {error && (
            <div style={{ background: "rgba(180,60,60,.1)", color: "#8b2020", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            style={{ marginTop: 4, height: 48, borderRadius: 99, border: "none", background: loading ? "#7aab89" : "#245a43", color: "#fff", fontSize: 15, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", transition: "background .2s" }}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
