import Link from "next/link";
import { fetchInquiry } from "@/lib/api";

export const dynamic = "force-dynamic";
import { fmt } from "@/lib/data";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: "noindex, nofollow",
  referrer: "no-referrer",
};

export default async function InquiryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inquiry = await fetchInquiry(token);

  if (!inquiry) {
    return (
      <main style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "80vh", gap: "16px", color: "var(--mut)", fontFamily: "var(--font-dm-sans), sans-serif" }}>
        <p style={{ fontSize: "18px" }}>Inquiry not found.</p>
        <Link href="/" style={{ color: "var(--brand)", textDecoration: "underline" }}>Back to Belur</Link>
      </main>
    );
  }

  const date = new Date(inquiry.created_at).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return (
    <main className="inq-wrap">
      {/* Header */}
      <header className="inq-header">
        <Link href="/" className="inq-brand">
          <img src="/logo.jpg" alt="BELUR" className="brand-logo" />
          <span className="brand-name">BELUR</span>
        </Link>
      </header>

      <div className="inq-body wrap">
        <div className="inq-title-row">
          <div>
            <h1 className="inq-title">Inquiry Details</h1>
            <p className="inq-ref">Reference: <strong>{inquiry.reference}</strong></p>
            <p className="inq-date">{date} · via {inquiry.channel === "whatsapp" ? "WhatsApp" : "Telegram"}</p>
          </div>
        </div>

        {/* Products table */}
        <section className="inq-section">
          <h2 className="inq-section-title">Products</h2>
          <div className="inq-table">
            <div className="inq-table-head">
              <span>Product</span>
              <span>Type</span>
              <span>Qty</span>
              <span className="inq-col-price">Price</span>
            </div>
            {inquiry.items.map((item, i) => (
              <div key={i} className="inq-table-row">
                <span className="inq-item-name">
                  {item.product_url ? (
                    <Link href={item.product_url}>{item.name}</Link>
                  ) : item.name}
                </span>
                <span className="inq-item-kind">{item.kind === "plant" ? "Plant" : "Pot"}</span>
                <span>{item.quantity}</span>
                <span className="inq-col-price">{fmt(parseFloat(item.unit_price))} ETB</span>
              </div>
            ))}
          </div>
        </section>

        {/* Summary */}
        <section className="inq-summary">
          <div className="inq-summary-row">
            <span>{inquiry.item_count} {inquiry.item_count === 1 ? "product" : "products"}</span>
            <span className="inq-total">Total: <strong>{fmt(parseFloat(inquiry.total))} ETB</strong></span>
          </div>
        </section>

        {/* Footer */}
        <footer className="inq-footer">
          <p>Thank you for choosing Belur.</p>
          <p>For additional information, please <Link href="/visit">contact us</Link>.</p>
        </footer>
      </div>
    </main>
  );
}
