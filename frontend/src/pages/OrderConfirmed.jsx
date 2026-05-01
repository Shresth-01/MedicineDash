import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useOrder } from "../context/OrderContext";
import { api } from "../lib/api";

export default function OrderConfirmed() {
  const { order } = useOrder();
  const navigate = useNavigate();
  const [verified, setVerified] = useState(false);
  const [verifyError, setVerifyError] = useState(null);

  // Verify the order with the backend
  useEffect(() => {
    if (!order?.id) return;
    api
      .getOrder(order.id)
      .then(() => setVerified(true))
      .catch((err) => setVerifyError(err.message));
  }, [order?.id]);

  // Auto-redirect to tracking after 3s for instant gratification
  useEffect(() => {
    if (!order) return;
    const t = setTimeout(() => navigate("/track", { replace: true }), 3000);
    return () => clearTimeout(t);
  }, [order, navigate]);

  if (!order) return <Navigate to="/" replace />;

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-20 text-center">
      <div className="card p-8 sm:p-10">
        <div className="relative inline-block">
          <div className="text-6xl sm:text-7xl animate-[bounce_1s_ease-in-out_infinite]">
            ✅
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-4">
          Order placed!
        </h1>
        <p className="text-sm text-slate-500 mt-1">Order #{order.id}</p>

        <div className="mt-3">
          {verified ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 px-2 py-1 rounded-full">
              ✓ Confirmed by pharmacy
            </span>
          ) : verifyError ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
              ⚠ Saved · syncing with pharmacy
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
              <span className="w-2 h-2 bg-brand rounded-full animate-pulse" />
              Verifying with pharmacy…
            </span>
          )}
        </div>

        <div className="mt-5 bg-brand-light rounded-xl p-4 text-brand-dark">
          <div className="text-xs font-semibold uppercase tracking-wide">
            Estimated delivery
          </div>
          <div className="text-2xl font-bold mt-0.5">
            {order.etaMinutes} minutes
          </div>
        </div>

        <Link
          to="/track"
          className="btn-primary w-full mt-6 inline-block text-center"
        >
          Track my order →
        </Link>
        <Link
          to="/"
          className="block mt-3 text-sm text-slate-500 hover:text-ink"
        >
          Continue shopping
        </Link>

        <p className="text-[11px] text-slate-400 mt-4">
          Redirecting to tracking in a moment…
        </p>
      </div>
    </div>
  );
}
