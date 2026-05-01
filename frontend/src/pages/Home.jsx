import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import { api } from "../lib/api";

export default function Home() {
  const [activeCat, setActiveCat] = useState("all");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([api.getProducts(), api.getCategories()])
      .then(([p, c]) => {
        if (cancelled) return;
        setProducts(p.items);
        setCategories(c.items);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = activeCat === "all" || p.category === activeCat;
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [products, activeCat, query]);

  // Pre-compute counts once per (products, categories) change instead of
  // O(categories × products) per render.
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
      {/* Hero */}
      <div className="mt-4 rounded-2xl lg:rounded-3xl bg-gradient-to-r from-brand to-brand-dark text-white p-5 sm:p-8 lg:p-12 shadow-sm">
        <div className="max-w-2xl">
          <div className="text-xs sm:text-sm font-semibold opacity-90 uppercase tracking-wider">
            Need it now?
          </div>
          <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold leading-tight mt-1">
            OTC medicines at your door in 10 minutes
          </h1>
          <p className="text-sm sm:text-base opacity-90 mt-2">
            Open 24×7 · No prescription needed · Free delivery
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mt-4 sm:mt-6 relative max-w-2xl">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 'Paracetamol', 'ORS'..."
          className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-brand"
          aria-label="Search medicines"
        />
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          🔍
        </span>
      </div>

      {/* Mobile/tablet: chip categories */}
      <section className="mt-5 lg:hidden">
        <h2 className="text-sm font-bold text-ink mb-2">
          Emergency Categories
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          <CategoryChip
            active={activeCat === "all"}
            onClick={() => setActiveCat("all")}
            icon="🧬"
            name="All"
            index={0}
          />
          {categories.map((c, i) => (
            <CategoryChip
              key={c.id}
              active={activeCat === c.id}
              onClick={() => setActiveCat(c.id)}
              icon={c.icon}
              name={c.name}
              index={i + 1}
            />
          ))}
        </div>
      </section>

      {/* Desktop: sidebar + grid */}
      <div className="mt-6 lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <h2 className="text-sm font-bold text-ink mb-3 uppercase tracking-wide">
              Categories
            </h2>
            <div className="space-y-1.5">
              <CategoryRow
                active={activeCat === "all"}
                onClick={() => setActiveCat("all")}
                icon="🧬"
                name="All medicines"
                count={products.length}
              />
              {categories.map((c) => (
                <CategoryRow
                  key={c.id}
                  active={activeCat === c.id}
                  onClick={() => setActiveCat(c.id)}
                  icon={c.icon}
                  name={c.name}
                  count={categoryCounts[c.id] || 0}
                />
              ))}
            </div>
          </div>
        </aside>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-bold text-ink">
              {activeCat === "all"
                ? "All medicines"
                : categories.find((c) => c.id === activeCat)?.name}
              <span className="text-slate-400 font-medium ml-2 text-sm">
                ({visible.length})
              </span>
            </h2>
          </div>
          {error ? (
            <div className="text-center text-emergency py-12 text-sm">
              ⚠️ Couldn't load medicines: {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card p-3 animate-pulse">
                  <div className="h-24 sm:h-28 lg:h-32 bg-slate-100 rounded-xl mb-2" />
                  <div className="h-3 bg-slate-100 rounded w-1/3 mb-1" />
                  <div className="h-4 bg-slate-100 rounded w-3/4 mb-1" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="text-center text-slate-500 py-12">
              No medicines match your search.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {visible.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CategoryChip({ icon, name, active, onClick, index = 0 }) {
  // Chessboard alternation matching ProductCard style
  const tileBg =
    index % 2 === 0 ? "bg-brand-light text-brand-dark" : "bg-white text-ink";
  return (
    <button
      onClick={onClick}
      className={`rounded-xl p-2 flex flex-col items-center justify-center text-center min-h-[72px] border transition ${
        active
          ? "bg-brand text-white border-brand shadow-md"
          : `${tileBg} border-slate-100 hover:border-brand/40`
      }`}
    >
      <span className="text-xl" aria-hidden>
        {icon}
      </span>
      <span className="text-[11px] sm:text-xs font-semibold mt-0.5 leading-tight">
        {name}
      </span>
    </button>
  );
}

function CategoryRow({ icon, name, count, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
        active ? "bg-brand text-white shadow-sm" : "text-ink hover:bg-slate-100"
      }`}
    >
      <span className="text-xl" aria-hidden>
        {icon}
      </span>
      <span className="flex-1 text-sm font-semibold">{name}</span>
      <span
        className={`text-xs font-medium ${
          active ? "text-white/80" : "text-slate-400"
        }`}
      >
        {count}
      </span>
    </button>
  );
}
