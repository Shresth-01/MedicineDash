import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useLocation } from "../context/LocationContext";
import { useOrder } from "../context/OrderContext";
import LocationModal from "./LocationModal";

export default function Header() {
  const { totalQty, openDrawer } = useCart();
  const { location } = useLocation();
  const { activeOrder } = useOrder();
  const navigate = useNavigate();
  const [locModalOpen, setLocModalOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl sm:text-3xl">⚡</span>
            <div className="leading-tight">
              <div className="font-bold text-ink text-base sm:text-lg">
                MedicineDash
              </div>
              <div className="text-[11px] sm:text-xs text-brand-dark font-semibold">
                Delivery in 10 mins
              </div>
            </div>
          </Link>

          {/* Location pill (clickable on all sizes, expanded on desktop) */}
          <button
            onClick={() => setLocModalOpen(true)}
            className="hidden md:flex items-center gap-2 bg-slate-100 hover:bg-slate-200 transition rounded-xl px-4 py-2 flex-1 max-w-md text-left"
            aria-label="Change delivery location"
          >
            <span className="text-lg">📍</span>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-slate-500 font-semibold uppercase">
                Deliver to
              </div>
              <div className="text-sm font-semibold text-ink truncate">
                {location.label} · {location.pincode}, {location.city}
              </div>
            </div>
            <span className="text-xs text-brand-dark font-bold">CHANGE</span>
          </button>

          {/* Mobile compact location button */}
          <button
            onClick={() => setLocModalOpen(true)}
            className="md:hidden flex items-center gap-1.5 bg-slate-100 rounded-full px-3 py-2 text-xs font-semibold text-ink"
            aria-label="Change delivery location"
          >
            📍 <span className="max-w-[80px] truncate">{location.pincode}</span>
            <span className="text-brand-dark">▾</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {activeOrder && (
              <Link
                to={`/track/${activeOrder.id}`}
                className="hidden sm:flex items-center gap-1.5 bg-brand text-white rounded-full px-3 py-2 text-xs font-bold hover:bg-brand-dark animate-pulse"
                title={`Track order ${activeOrder.id}`}
              >
                🛵 Track
              </Link>
            )}

            <Link
              to="/account"
              aria-label="My account"
              title="My account"
              className="bg-slate-100 text-ink rounded-full p-3 hover:bg-slate-200"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </Link>

            <button
              aria-label={`Open cart with ${totalQty} items`}
              onClick={() => {
                openDrawer();
                if (window.location.pathname === "/checkout") navigate("/");
              }}
              className="relative bg-brand-light text-brand-dark rounded-full p-3 hover:bg-brand/20"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
              </svg>
              {totalQty > 0 && (
                <span className="absolute -top-1 -right-1 bg-emergency text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center">
                  {totalQty}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile: track-order ribbon if order is active */}
        {activeOrder && (
          <Link
            to={`/track/${activeOrder.id}`}
            className="sm:hidden block bg-brand text-white text-center text-xs font-bold py-1.5 hover:bg-brand-dark"
          >
            🛵 Tap to track your order #{activeOrder.id}
          </Link>
        )}
      </header>

      <LocationModal
        open={locModalOpen}
        onClose={() => setLocModalOpen(false)}
      />
    </>
  );
}
