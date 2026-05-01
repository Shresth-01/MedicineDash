import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useOrder } from "../context/OrderContext";
import { api } from "../lib/api";

// Icon mapping for server-provided stages
const STAGE_ICONS = {
  confirmed: "✅",
  packed: "📦",
  out: "🛵",
  delivered: "🏠",
};

export default function Track() {
  const { id: urlOrderId } = useParams();
  const { order: contextOrder } = useOrder();
  const [fetchedOrder, setFetchedOrder] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [tracking, setTracking] = useState(null);
  const [trackError, setTrackError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [lastKnownStage, setLastKnownStage] = useState(null);
  const [pollInterval, setPollInterval] = useState(3000);

  // If URL has an order ID, fetch it from API (for cross-device tracking)
  useEffect(() => {
    if (!urlOrderId) return;
    let cancelled = false;
    api
      .getOrder(urlOrderId)
      .then((data) => !cancelled && setFetchedOrder(data))
      .catch(() => {
        /* silently fail, fall back to context */
      });
    return () => {
      cancelled = true;
    };
  }, [urlOrderId]);

  // Use URL-fetched order, or fall back to context order
  const order = urlOrderId ? fetchedOrder : contextOrder;

  // Show loading shell while fetching order by URL ID
  if (urlOrderId && !fetchedOrder) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        <Link to="/" className="text-sm text-brand-dark font-semibold">
          ← Back to home
        </Link>
        <div className="card p-8 mt-4 text-center">
          <div className="text-5xl animate-pulse">🛵</div>
          <h2 className="font-bold text-ink mt-3">Loading order…</h2>
          <p className="text-sm text-slate-500 mt-1">Fetching your order details</p>
        </div>
      </div>
    );
  }

  // Redirect to home if no order found (either from context or API)
  if (!order) return <Navigate to="/" replace />;

  // Smooth 1s ticks (only used for countdown display when online).
  // Pause when the tab is hidden — saves battery and avoids stale paint.
  useEffect(() => {
    let t = null;
    const start = () => {
      stop();
      t = setInterval(() => setNow(Date.now()), 1000);
    };
    const stop = () => {
      if (t) clearInterval(t);
      t = null;
    };
    const onVis = () =>
      document.hidden ? stop() : (setNow(Date.now()), start());
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Poll backend tracking API — smart polling with exponential backoff.
  // Only poll when order is not delivered. Reduce interval back to 3s on stage transition.
  useEffect(() => {
    if (!order?.id) return;
    let cancelled = false;
    let t = null;
    const fetchStatus = () =>
      api
        .trackOrder(order.id)
        .then((data) => {
          if (cancelled) return;

          // Stop polling if order is delivered
          if (data.status === "delivered") {
            setTracking(data);
            setTrackError(null);
            setLastSyncedAt(Date.now());
            setLastKnownStage(
              data.stages[data.stages.length - 1]?.id || "delivered",
            );
            if (t) clearInterval(t); // Stop polling
            t = null;
            return;
          }

          // Detect stage transition
          const currentStageId = data.stages.find((s) => s.reached)?.id;
          const stageChanged =
            lastKnownStage && currentStageId !== lastKnownStage;

          setTracking(data);
          setTrackError(null);
          setLastSyncedAt(Date.now());

          // Smart backoff: reset to 3s if stage changed, otherwise back off
          if (stageChanged) {
            setLastKnownStage(currentStageId);
            setPollInterval(3000); // Reset to fast polling on transition
            if (t) {
              clearInterval(t);
              t = setInterval(fetchStatus, 3000); // Reschedule with new interval
            }
          } else {
            // No stage change: increase backoff (3s → 6s → 12s → 30s max)
            setPollInterval((prev) => Math.min(prev * 2, 30000));
          }

          // First response: set initial stage
          if (!lastKnownStage) {
            setLastKnownStage(currentStageId);
          }
        })
        .catch((err) => !cancelled && setTrackError(err.message));

    const start = () => {
      stop();
      fetchStatus();
      t = setInterval(fetchStatus, pollInterval);
    };
    const stop = () => {
      if (t) clearInterval(t);
      t = null;
    };
    const onVis = () => (document.hidden ? stop() : start());
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [order?.id, pollInterval]);

  // Loading shell until first server response (no client-side guessing)
  if (!tracking) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        <Link to="/" className="text-sm text-brand-dark font-semibold">
          ← Back to home
        </Link>
        <div className="card p-8 mt-4 text-center">
          {trackError ? (
            <>
              <div className="text-5xl">📡</div>
              <h2 className="font-bold text-ink mt-3">Can't reach pharmacy</h2>
              <p className="text-sm text-slate-500 mt-1">
                We'll keep retrying. Your order is safe.
              </p>
              <p className="text-[11px] text-amber-600 mt-3">⚠️ {trackError}</p>
            </>
          ) : (
            <>
              <div className="text-5xl animate-pulse">🛵</div>
              <h2 className="font-bold text-ink mt-3">
                Connecting to pharmacy…
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Fetching live status
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  // Everything below is driven by server response
  const placedMs = new Date(order.placedAt).getTime();
  const totalMs = order.etaMinutes * 60 * 1000;
  const etaMs = placedMs + totalMs;

  // Server is the source of truth for stages
  const stages = tracking.stages.map((s) => ({
    ...s,
    icon: STAGE_ICONS[s.id] || "•",
  }));
  const currentStageIdx = stages.reduce(
    (acc, s, i) => (s.reached ? i : acc),
    0,
  );
  const arrived = tracking.status === "delivered";
  const rider = tracking.rider;

  // Countdown: when online, smoothly extrapolate from server's remainingMs;
  // when offline, freeze at last synced remainingMs (don't keep counting).
  const isOnline = !trackError;
  const remaining = isOnline
    ? Math.max(0, etaMs - now)
    : Math.max(0, tracking.remainingMs);
  const progress = isOnline
    ? Math.min(1, Math.max(0, (now - placedMs) / totalMs))
    : tracking.progress;

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000)
    .toString()
    .padStart(2, "0");

  const eta = new Date(etaMs);
  const etaTime = eta.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const stageTime = (atFraction) =>
    new Date(placedMs + atFraction * totalMs).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  const lastSyncLabel = lastSyncedAt
    ? `${Math.max(0, Math.floor((now - lastSyncedAt) / 1000))}s ago`
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 pt-4">
      <div className="py-2 flex items-center justify-between">
        <Link to="/" className="text-sm text-brand-dark font-semibold">
          ← Back to home
        </Link>
        <span className="text-[11px] text-slate-400">
          {trackError ? (
            <span className="text-amber-600 font-semibold">
              ⚠️ Offline · status frozen at last sync ({lastSyncLabel})
            </span>
          ) : (
            <span className="text-green-700 font-semibold">
              ● Live · synced {lastSyncLabel}
            </span>
          )}
        </span>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-6 mt-2">
        {/* LEFT: Live status */}
        <div className="space-y-4">
          {/* ETA hero */}
          <section
            className={`rounded-2xl lg:rounded-3xl p-6 sm:p-8 text-white shadow-md ${
              arrived
                ? "bg-gradient-to-br from-green-500 to-green-700"
                : "bg-gradient-to-br from-brand to-brand-dark"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider opacity-90">
                  {arrived ? "Order delivered" : "Arriving in"}
                </div>
                <div className="text-5xl sm:text-6xl font-bold mt-1 tabular-nums">
                  {arrived ? "Delivered" : `${mins}:${secs}`}
                </div>
                <div className="text-sm opacity-90 mt-1">
                  {arrived
                    ? `Order #${order.id}`
                    : `By ${etaTime} · Order #${order.id}`}
                </div>
              </div>
              <div className="text-6xl sm:text-7xl">
                {arrived ? "🎉" : stages[currentStageIdx]?.icon || "🛵"}
              </div>
            </div>

            <div className="mt-5 h-2.5 bg-white/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-white transition-all duration-1000"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="mt-2 text-xs font-semibold opacity-90">
              {stages[currentStageIdx]?.label} · {stages[currentStageIdx]?.desc}
            </div>
          </section>

          {/* Timeline */}
          <section className="card p-5 sm:p-6">
            <h2 className="font-bold text-ink text-base sm:text-lg mb-4">
              Order journey
            </h2>
            <ol className="relative">
              {stages.map((s, i) => {
                const done = s.reached;
                const active = i === currentStageIdx && !arrived;
                const isLast = i === stages.length - 1;
                return (
                  <li key={s.id} className="flex gap-3 pb-5 last:pb-0 relative">
                    {!isLast && (
                      <div
                        className={`absolute left-[18px] top-9 bottom-0 w-0.5 ${
                          i < currentStageIdx ? "bg-brand" : "bg-slate-200"
                        }`}
                      />
                    )}
                    <div
                      className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-lg shadow-sm ${
                        done
                          ? "bg-brand text-white"
                          : "bg-slate-100 text-slate-400"
                      } ${active ? "ring-4 ring-brand/20 animate-pulse" : ""}`}
                    >
                      {done ? s.icon : "•"}
                    </div>
                    <div className="flex-1 pt-1">
                      <div
                        className={`text-sm font-semibold ${
                          done ? "text-ink" : "text-slate-400"
                        }`}
                      >
                        {s.label}
                        {active && (
                          <span className="ml-2 text-[10px] font-bold bg-brand text-white px-1.5 py-0.5 rounded uppercase">
                            Now
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {s.desc}
                      </div>
                      {done && (
                        <div className="text-[11px] text-slate-400 mt-1">
                          {stageTime(s.at)}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Rider card — comes from API or dummy data */}
          {rider && (
            <section className="card p-4 sm:p-5 flex items-center gap-4 animate-[slideDown_.3s_ease-out]">
              <div className="w-14 h-14 rounded-full bg-brand-light flex items-center justify-center text-2xl shrink-0">
                🧑‍✈️
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs text-slate-500 font-semibold uppercase">
                  Your delivery agent
                </div>
                <div className="font-bold text-ink">
                  {rider.name}{" "}
                  <span className="text-xs text-amber-500">
                    ★ {rider.rating}
                  </span>
                </div>
                <div className="text-xs text-slate-500">{rider.vehicle}</div>
              </div>
              <a
                href="tel:5555-222-9999"
                className="bg-brand text-white rounded-xl px-3 py-2 text-sm font-semibold hover:bg-brand-dark"
              >
                📞 5555-222-9999
              </a>
            </section>
          )}
        </div>

        {/* RIGHT: Sidebar */}
        <aside className="mt-4 lg:mt-0 space-y-4">
          <section className="card p-4 sm:p-5">
            <h3 className="font-bold text-ink mb-1">Delivering to</h3>
            <p className="text-sm text-slate-700">
              <strong>{order.address.name}</strong> · {order.address.phone}
            </p>
            <p className="text-sm text-slate-600 mt-0.5">
              {order.address.address}
              {order.address.landmark && `, ${order.address.landmark}`} —{" "}
              {order.address.pincode}
            </p>
            <button
              onClick={() => {
                const text = `Track my MedicineDash order ${order.id} — arriving by ${etaTime}!`;
                const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                window.open(url, "_blank", "noopener");
              }}
              className="mt-3 w-full bg-green-500 text-white font-semibold rounded-xl py-2.5 text-sm hover:bg-green-600"
            >
              Share tracking on WhatsApp
            </button>
          </section>

          <section className="card p-4 sm:p-5">
            <h3 className="font-bold text-ink mb-2">
              Items ({order.totalQty})
            </h3>
            <ul className="space-y-2 max-h-60 overflow-y-auto">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between text-sm">
                  <span className="text-slate-700 truncate pr-2">
                    {i.name} <span className="text-slate-400">× {i.qty}</span>
                  </span>
                  <span className="font-semibold shrink-0">
                    ₹{i.price * i.qty}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-200 mt-3 pt-2 flex justify-between font-bold">
              <span>Paid via {order.payment.toUpperCase()}</span>
              <span>₹{order.grandTotal ?? order.subtotal}</span>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
