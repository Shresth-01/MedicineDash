import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useOrder } from "../context/OrderContext";
import { useLocation } from "../context/LocationContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";

const PROFILE_KEY = "medicine_dash_profile_v1";

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : { name: "", phone: "" };
  } catch {
    return { name: "", phone: "" };
  }
}

function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

export default function Account() {
  const { orders, isActive, clearOrders } = useOrder();
  const { location, update: updateLocation } = useLocation();
  const { showToast } = useToast();
  const [tab, setTab] = useState("orders");
  const [profile, setProfile] = useState(loadProfile);
  const [serverOrders, setServerOrders] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [savedFlash, setSavedFlash] = useState(false);

  // Try to fetch server orders for this profile phone (richer history)
  useEffect(() => {
    if (!profile.phone || profile.phone.length !== 10) {
      setServerOrders(null);
      return;
    }
    api
      .listOrders({ phone: profile.phone })
      .then((data) => {
        setServerOrders(data.items);
        setServerError(null);
      })
      .catch((err) => setServerError(err.message));
  }, [profile.phone]);

  // Merge: prefer local order objects (have full items), supplement with server-only
  const mergedOrders = useMemo(() => {
    const localIds = new Set(orders.map((o) => o.id));
    const extras = (serverOrders || [])
      .filter((s) => !localIds.has(s.id))
      .map((s) => ({
        ...s,
        items: (s.itemPreview || []).map((name) => ({
          id: name,
          name,
          qty: 1,
          price: 0,
        })),
        address: { phone: profile.phone },
        _serverOnly: true,
      }));
    return [...orders, ...extras].sort(
      (a, b) => new Date(b.placedAt) - new Date(a.placedAt),
    );
  }, [orders, serverOrders, profile.phone]);

  const inProgress = mergedOrders.filter((o) => isActive(o));
  const past = mergedOrders.filter((o) => !isActive(o));

  function saveProfile(e) {
    e.preventDefault();
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      /* ignore */
    }
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
    showToast("Profile saved");
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-12">
      <div className="py-2">
        <Link to="/" className="text-sm text-brand-dark font-semibold">
          ← Back to home
        </Link>
      </div>

      <div className="flex items-center gap-3 mt-2">
        <div className="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center text-2xl font-bold shrink-0">
          {(profile.name || "👤").trim().charAt(0).toUpperCase() || "👤"}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-ink truncate">
            {profile.name || "Welcome!"}
          </h1>
          <p className="text-xs text-slate-500">
            {profile.phone
              ? `+91 ${profile.phone}`
              : "Set up your profile to save addresses"}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 border-b border-slate-200 flex gap-1">
        {[
          { id: "orders", label: `Orders (${mergedOrders.length})` },
          { id: "profile", label: "Profile" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold transition border-b-2 -mb-px ${
              tab === t.id
                ? "border-brand text-brand-dark"
                : "border-transparent text-slate-500 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ORDERS TAB */}
      {tab === "orders" && (
        <div className="mt-5 space-y-5">
          {mergedOrders.length === 0 && (
            <div className="card p-8 text-center">
              <div className="text-5xl">🛒</div>
              <h2 className="font-bold text-ink mt-3">No orders yet</h2>
              <p className="text-sm text-slate-500 mt-1">
                Your order history will appear here.
              </p>
              <Link to="/" className="btn-primary inline-block mt-4">
                Start shopping
              </Link>
            </div>
          )}

          {inProgress.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                In progress
              </h2>
              <div className="space-y-3">
                {inProgress.map((o) => (
                  <OrderCard key={o.id} order={o} active />
                ))}
              </div>
            </section>
          )}

          {past.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Past orders
              </h2>
              <div className="space-y-3">
                {past.map((o) => (
                  <OrderCard key={o.id} order={o} />
                ))}
              </div>
            </section>
          )}

          {serverError && profile.phone && (
            <p className="text-[11px] text-amber-600">
              ⚠️ Couldn't sync with server: {serverError}
            </p>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {tab === "profile" && (
        <div className="mt-5 space-y-5">
          <form onSubmit={saveProfile} className="card p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-bold text-ink">Personal details</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                We use these to pre-fill your checkout & match your orders.
              </p>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Full name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
                placeholder="e.g. Priya Sharma"
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Phone number
              </label>
              <div className="flex">
                <span className="bg-slate-100 border border-r-0 border-slate-300 rounded-l-lg px-3 py-2.5 text-sm text-slate-600">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                  placeholder="10-digit mobile"
                  className="flex-1 border border-slate-300 rounded-r-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Used to find your past orders across devices.
              </p>
            </div>
            <button
              type="submit"
              className={`btn-primary w-full ${savedFlash ? "bg-green-600" : ""}`}
            >
              {savedFlash ? "✓ Saved" : "Save profile"}
            </button>
          </form>

          <div className="card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-ink">
                  Default delivery location
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Used as the default at checkout.
                </p>
              </div>
              <span className="text-2xl">📍</span>
            </div>
            <div className="mt-3 text-sm text-slate-700">
              <strong>{location.label}</strong> · {location.pincode},{" "}
              {location.city}
              {location.address && (
                <div className="text-xs text-slate-500 mt-0.5">
                  {location.address}
                </div>
              )}
            </div>
            <button
              onClick={() => updateLocation({ address: "" })}
              className="mt-3 text-xs text-brand-dark font-semibold hover:underline"
            >
              Tap location pill in header to change →
            </button>
          </div>

          <div className="card p-5 sm:p-6 border-red-100">
            <h2 className="font-bold text-ink">Privacy</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clear all locally-stored orders and profile data on this device.
              Server-side orders are not deleted.
            </p>
            <button
              onClick={() => {
                if (!confirm("Clear local orders and profile data?")) return;
                clearOrders();
                setProfile({ name: "", phone: "" });
                try {
                  localStorage.removeItem(PROFILE_KEY);
                } catch {
                  /* ignore */
                }
                showToast("Local data cleared");
              }}
              className="mt-3 text-sm font-semibold text-emergency hover:underline"
            >
              Clear my data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderCard({ order, active = false }) {
  const placed = new Date(order.placedAt);
  const dateLabel = timeAgo(order.placedAt);
  const itemNames =
    order.items
      ?.slice(0, 3)
      .map((i) => i.name)
      .join(", ") || "—";

  return (
    <Link
      to={active ? `/track/${order.id}` : "#"}
      onClick={(e) => !active && e.preventDefault()}
      className={`card p-4 sm:p-5 block ${
        active
          ? "border-brand bg-brand-light/30 hover:bg-brand-light/50"
          : "hover:border-slate-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-ink text-sm">#{order.id}</span>
            {active ? (
              <span className="text-[10px] font-bold bg-brand text-white px-1.5 py-0.5 rounded uppercase animate-pulse">
                Live · arriving
              </span>
            ) : (
              <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded uppercase">
                {order.status || "delivered"}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {dateLabel} ·{" "}
            {placed.toLocaleDateString([], { day: "numeric", month: "short" })}
          </p>
          <p className="text-sm text-slate-700 mt-2 truncate">{itemNames}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {order.totalQty} items · ₹{order.grandTotal ?? "—"}
          </p>
        </div>
        {active && <span className="text-2xl shrink-0">🛵</span>}
      </div>
      {active && (
        <div className="mt-3 text-xs font-bold text-brand-dark">
          Tap to track →
        </div>
      )}
    </Link>
  );
}
