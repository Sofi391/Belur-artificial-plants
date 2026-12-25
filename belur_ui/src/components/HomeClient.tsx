"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SvgSymbols from "@/components/SvgSymbols";
import PicksCount from "@/components/PicksCount";
import { fetchPlants, fetchPots, type Item } from "@/lib/api";
import { FEATURED_NAMES, sz, fmt } from "@/lib/data";
import { productPath } from "@/lib/seo";
import { usePicksStore } from "@/stores/picksStore";

// ─── Card / carousel image with SVG fallback ─────────────────────────────────
function ItemImage({ item }: { item: Item }) {
  const [broken, setBroken] = useState(false);
  if (!item.img || broken) {
    return (
      <svg style={{ "--pc": item.c || "" } as React.CSSProperties}>
        <use href={`#${item.a}`} />
      </svg>
    );
  }
  return <img src={item.img} alt={`${item.n} artificial ${item.k === "plant" ? "plant" : "pot"} by Belur`} onError={() => setBroken(true)} />;
}

export default function HomeClient({
  initialPlants,
  initialPots,
  initialError,
}: {
  initialPlants?: Item[];
  initialPots?: Item[];
  initialError?: string;
}) {
  const router = useRouter();

  // ── API data ────────────────────────────────────────────────────────────────
  const [plants, setPlants] = useState<Item[]>(initialPlants ?? []);
  const [pots, setPots] = useState<Item[]>(initialPots ?? []);
  const [loading, setLoading] = useState(initialPlants === undefined && initialPots === undefined && initialError === undefined);
  const [apiError, setApiError] = useState(initialError ?? "");

  useEffect(() => {
    if (initialPlants !== undefined || initialPots !== undefined || initialError !== undefined) return;
    Promise.all([fetchPlants(), fetchPots()])
      .then(([p, o]) => { setPlants(p); setPots(o); })
      .catch((e) => setApiError(e.message))
      .finally(() => setLoading(false));
  }, [initialPlants, initialPots, initialError]);

  // Featured: plants marked featured by the API, ordered by FEATURED_NAMES preference
  const featured = [
    ...FEATURED_NAMES.map((n) => plants.find((x) => x.n === n)).filter(Boolean) as Item[],
    ...plants.filter((x) => x.featured && !FEATURED_NAMES.includes(x.n)),
  ].slice(0, 5);

  // ── UI state ────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<"plant" | "pot">("plant");
  const [type, setType] = useState("");
  const [stockOnly, setStockOnly] = useState(false);
  const [sort, setSort] = useState("");
  const [q, setQ] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [fi, setFi] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const catRef = useRef<HTMLElement>(null);

  // ── Picks (Zustand) ─────────────────────────────────────────────────────────
  const picks_items = usePicksStore((s) => s.items);
  const addItem = usePicksStore((s) => s.addItem);
  const removeItem = usePicksStore((s) => s.removeItem);

  useEffect(() => { usePicksStore.persist.rehydrate(); }, []);

  const togglePick = (item: Item) => {
    const has = picks_items.some((x) => x.id === item.id && x.k === item.k);
    if (has) removeItem(item.id, item.k);
    else addItem(item);
  };

  // ── Carousel ────────────────────────────────────────────────────────────────
  const show = useCallback((i: number) => {
    if (!featured.length) return;
    setFi(((i % featured.length) + featured.length) % featured.length);
  }, [featured.length]);

  const stopTimer = useCallback(() => { if (timerRef.current) clearInterval(timerRef.current); }, []);
  const playTimer = useCallback(() => {
    stopTimer();
    if (featured.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches)
      timerRef.current = setInterval(() => setFi((f) => (f + 1) % featured.length), 5000);
  }, [stopTimer, featured.length]);

  useEffect(() => { playTimer(); return stopTimer; }, [playTimer, stopTimer]);
  useEffect(() => {
    const onVis = () => document.hidden ? stopTimer() : playTimer();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [playTimer, stopTimer]);

  // ── Catalog filter / sort ───────────────────────────────────────────────────
  const source = mode === "plant" ? plants : pots;
  let results = source.filter((x) => (!type || x.t === type) && (!stockOnly || x.in));
  const qs = q.trim().toLowerCase();
  if (qs) results = results.filter((x) => [x.n, x.l, x.t, sz(x.s), ...x.g].join(" ").toLowerCase().includes(qs));
  if (sort) results = [...results].sort((a, b) => sort === "asc" ? a.p - b.p : b.p - a.p);
  else results = [...results].sort((a, b) => b.in - a.in);

  const plantTypes = ["All", ...new Set(plants.map((x) => x.t))];
  const filterCount = (type ? 1 : 0) + (stockOnly ? 1 : 0) + (sort ? 1 : 0);

  const goMode = (m: "plant" | "pot") => {
    setMode(m); setType("");
    setTimeout(() => catRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };
  const goDetail = (x: Item) => router.push(productPath(x));

  return (
    <>
      <SvgSymbols />

      {/* Ambient background */}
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
          <path d="M-60 90C60 90 180 110 270 120M-40 310C80 310 190 330 285 345" stroke="#e4f6d2" strokeOpacity=".45" strokeWidth="3" fill="none"/>
          <g fill="#f08fb0"><circle cx="150" cy="630" r="15"/><circle cx="176" cy="612" r="15"/><circle cx="170" cy="645" r="15"/><circle cx="142" cy="604" r="15"/></g>
          <circle cx="158" cy="626" r="8" fill="#ffd86b"/>
        </g>
        <g className="sw2">
          <path d="M1260 40C1150-60 980-30 920 90C990 200 1150 210 1260 40z" fill="url(#j2)"/>
          <path d="M1250 280C1140 190 970 220 930 330C1000 430 1160 430 1250 280z" fill="url(#j1)"/>
          <path d="M1260 540C1140 450 1000 480 960 590C1030 690 1180 680 1260 540z" fill="url(#j3)"/>
          <path d="M1250 60C1130 80 1030 100 940 110M1240 300C1130 320 1030 340 945 340" stroke="#e4f6d2" strokeOpacity=".45" strokeWidth="3" fill="none"/>
          <g fill="#ff9d57"><circle cx="1040" cy="395" r="14"/><circle cx="1064" cy="378" r="14"/><circle cx="1060" cy="410" r="14"/><circle cx="1034" cy="372" r="14"/></g>
          <circle cx="1050" cy="392" r="7" fill="#ffe27a"/>
        </g>
        <g className="sw1">
          <path d="M300 830C320 700 380 640 470 600C470 700 420 780 300 830z" fill="url(#j2)"/>
          <path d="M820 830C850 720 920 670 1010 650C990 750 920 810 820 830z" fill="url(#j1)"/>
          <path d="M560 840C570 760 610 720 670 700C670 770 630 820 560 840z" fill="url(#j3)"/>
        </g>
      </svg>
      <div className="rays" />

      {/* NAV */}
      <nav>
        <div className="wrap">
          <Link href="/" className="brand" aria-label="BELUR, back to top" onClick={() => {
            setMode("plant"); setType(""); setStockOnly(false); setSort(""); setQ("");
            setPanelOpen(false);
          }}>
            <img src="/logo.jpg" alt="Belur artificial plants and pots" className="brand-logo" />
            <span className="brand-name">BELUR</span>
          </Link>
          <button className="tab" aria-pressed={mode === "plant" ? "true" : "false"} onClick={() => goMode("plant")}>Plants</button>
          <button className="tab" aria-pressed={mode === "pot" ? "true" : "false"} onClick={() => goMode("pot")}>Pots</button>
          <Link href="/visit" className="tab">Visit Us</Link>
          <Link href="/picks" className="picks" aria-label="My Picks">
            <svg width="24" height="24"><use href="#heart"/></svg>
            <span className="picks-label">My Picks</span>
            <PicksCount />
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <header className="hero">
        <div className="wrap">
          <div className="txt">
            <span className="badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#c98a3e">
                <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>
              </svg>
              Always green, zero upkeep
            </span>
            <h1>Artificial Plants in Ethiopia for Calm, Modern Spaces</h1>
            <p className="sub">Belur brings artificial indoor plants, artificial trees, and decorative pots to Addis Ababa. Clear sizes and prices in ETB — send your picks in one tap.</p>
            <div className="bar">
              <input id="q" type="search" placeholder="Search by name or size..." aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn" aria-expanded={panelOpen} onClick={() => setPanelOpen((o) => !o)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
                Filter {filterCount > 0 && <span className="cnt">{filterCount}</span>}
              </button>
              <Link href="/picks" className="btn dark">
                <svg width="20" height="20"><use href="#heart"/></svg>
                My Picks
              </Link>
            </div>
            <div id="panel" className={panelOpen ? "open" : ""}>
              {mode === "plant" && (
                <div className="row" id="types">
                  {plantTypes.map((t) => (
                    <button key={t} className="chip" aria-pressed={(t === "All" ? "" : t) === type ? "true" : "false"} onClick={() => setType(t === "All" ? "" : t)}>{t}</button>
                  ))}
                </div>
              )}
              <div className="row">
                <label><input type="checkbox" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)}/> In stock only</label>
                <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="">Featured order</option>
                  <option value="asc">Price: low to high</option>
                  <option value="desc">Price: high to low</option>
                </select>
                <button className="chip" onClick={() => { setType(""); setStockOnly(false); setSort(""); }}>Reset</button>
              </div>
            </div>
          </div>

          {/* FEATURED CAROUSEL */}
          <section className="feat" aria-roledescription="carousel" aria-label="Featured artificial plants"
            onMouseEnter={stopTimer} onMouseLeave={playTimer} onFocus={stopTimer} onBlur={playTimer}
          >
            <div id="slides">
              {featured.length === 0 ? (
                <div className="slide on">
                  <div className="cap"><div><small>Featured</small><b>Loading…</b></div></div>
                </div>
              ) : featured.map((x, i) => (
                <div key={x.id} className={`slide${i === fi ? " on" : ""}`} aria-hidden={i !== fi} style={{ cursor: "pointer" }} onClick={() => goDetail(x)}>
                  <div className="art"><ItemImage item={x} /></div>
                  <div className="cap">
                    <div>
                      <small>Featured</small>
                      <b><Link href={productPath(x)} onClick={(e) => e.stopPropagation()} tabIndex={i === fi ? 0 : -1}>{x.n}</Link></b>
                      <span>{[x.l, sz(x.s)].filter(Boolean).join(" · ")} · {fmt(x.p)} ETB</span>
                    </div>
                    <button className="heart" data-id={x.id} aria-pressed={picks_items.some((p) => p.id === x.id && p.k === x.k) ? "true" : "false"} aria-label={`Add ${x.n} to my picks`} onClick={(e) => { e.stopPropagation(); togglePick(x); }}>
                      <svg width="22" height="22"><use href="#heart"/></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="dots" onClick={(e) => {
              const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-s]");
              if (b) { show(+b.dataset.s!); playTimer(); }
            }}>
              {featured.map((x, i) => (
                <button key={i} data-s={i} aria-label={`Show ${x.n}`} aria-current={i === fi ? "true" : "false"}/>
              ))}
            </div>
          </section>
        </div>
      </header>

      {/* CATALOG */}
      <main className="wrap" ref={catRef}>
        <h2>{mode === "plant" ? "Artificial Plants" : "Decorative Pots"}</h2>
        {apiError && <p className="none" style={{ color: "#8b2020" }}>Could not load from API: {apiError}</p>}
        <p className="count">{loading ? "Loading…" : `${results.length}${mode === "plant" ? " plants" : " pots"}`}</p>
        <div className={`grid grid-${mode}`}>
          {loading
            ? <p className="none">Loading…</p>
            : results.length === 0
              ? <p className="none">Nothing matches. Try clearing the search or filters.</p>
              : results.map((x) => <Card key={`${x.k}-${x.id}`} x={x} picked={picks_items.some((p) => p.id === x.id && p.k === x.k)} onToggle={togglePick}/>)
          }
        </div>
        <section className="seo-copy">
          <h2>Artificial Plants and Pots in Addis Ababa, Ethiopia</h2>
          <p>Belur offers artificial indoor plants, artificial trees, and decorative pots for homes and offices in Addis Ababa, Ethiopia. Our artificial potted plants add lasting greenery to any room without watering, sunlight, or upkeep. Browse each product page for clear sizes, descriptions, ETB prices, and availability.</p>
          <p>Choose an artificial plant, pair it with a matching pot, and save your favourites in <Link href="/picks">My Picks</Link> to enquire in one tap. You can also <Link href="/visit">visit Belur in person</Link> to see the collection up close.</p>
        </section>
      </main>
    </>
  );
}

function Card({ x, picked, onToggle }: { x: Item; picked: boolean; onToggle: (item: Item) => void }) {
  const href = productPath(x);
  return (
    <article className={`card${x.in ? "" : " out"}`}>
      <Link href={href} className="card-link" aria-label={`${x.n}, artificial ${x.k === "plant" ? "plant" : "pot"}, ${fmt(x.p)} ETB`}>
        <div className="img">
          <ItemImage item={x} />
          <div className="tags">
            <span className="tag">{x.in ? (x.pi ? "Pot included" : x.t) : "Out of stock"}</span>
          </div>
        </div>
        <div className="body">
          <div className="top"><b>{x.n}</b><span className="price">{fmt(x.p)} ETB</span></div>
          <div className="meta">{[x.l, sz(x.s)].filter(Boolean).join(" · ") || "\u00a0"}</div>
          <p className="desc">{x.d}</p>
          <div className="pills">{x.g.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
      </Link>
      {x.in ? (
        <button className="heart" aria-pressed={picked ? "true" : "false"} aria-label={`Add ${x.n} to my picks`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle(x); }}>
          <svg width="20" height="20"><use href="#heart"/></svg>
        </button>
      ) : null}
    </article>
  );
}
