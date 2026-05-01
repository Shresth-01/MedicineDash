import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function CartDrawer() {
  const {
    items,
    totalQty,
    subtotal,
    savings,
    deliveryFee,
    grandTotal,
    freeDeliveryMin,
    amountToFreeDelivery,
    isDrawerOpen,
    closeDrawer,
    addItem,
    decItem,
    removeItem,
  } = useCart();
  const navigate = useNavigate();

  // Close on Escape
  useEffect(() => {
    if (!isDrawerOpen) return;
    const handler = (e) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const goCheckout = () => {
    closeDrawer();
    navigate("/checkout");
  };

  return (
    <div className="fixed inset-0 z-40">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={closeDrawer}
        aria-hidden
      />
      {/* Sheet */}
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className="absolute right-0 top-0 h-full w-full max-w-md bg-slate-50 shadow-2xl flex flex-col animate-[slideIn_.25s_ease-out]"
      >
        <div className="bg-white px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-ink">Your Cart</h2>
            <p className="text-xs text-brand-dark font-semibold">
              Delivery in 10 minutes
            </p>
          </div>
          <button
            onClick={closeDrawer}
            aria-label="Close cart"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="text-6xl mb-3">🛒</div>
            <p className="font-semibold text-ink">Your cart is empty</p>
            <p className="text-sm text-slate-500 mt-1">
              Add medicines from the catalog
            </p>
            <button onClick={closeDrawer} className="btn-primary mt-6">
              Continue browsing
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
              {items.map((item) => (
                <div key={item.id} className="card p-3 flex gap-3 items-center">
                  <div className="w-14 h-14 bg-brand-light rounded-lg flex items-center justify-center text-2xl shrink-0">
                    {item.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-slate-500 font-medium uppercase">
                      {item.brand}
                    </div>
                    <div className="text-sm font-semibold text-ink truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-500">{item.pack}</div>
                    <div className="text-sm font-bold text-ink mt-1">
                      ₹{item.price * item.qty}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center bg-brand text-white rounded-lg overflow-hidden">
                      <button
                        onClick={() => decItem(item.id)}
                        aria-label={`Decrease ${item.name}`}
                        className="px-2.5 py-1.5 text-base font-bold hover:bg-brand-dark"
                      >
                        −
                      </button>
                      <span className="px-2 font-bold text-sm min-w-[20px] text-center">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => addItem(item)}
                        aria-label={`Increase ${item.name}`}
                        className="px-2.5 py-1.5 text-base font-bold hover:bg-brand-dark"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-[11px] text-slate-400 hover:text-emergency"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border-t border-slate-200 px-4 py-3 space-y-2">
              {savings > 0 && (
                <div className="bg-green-50 text-green-700 text-xs font-semibold rounded-lg px-3 py-2">
                  You're saving ₹{savings} on this order 🎉
                </div>
              )}

              {/* Free-delivery nudge */}
              {amountToFreeDelivery > 0 ? (
                <div className="bg-amber-50 text-amber-800 text-xs font-semibold rounded-lg px-3 py-2">
                  Add <strong>₹{amountToFreeDelivery}</strong> more to get FREE
                  delivery
                  <div className="mt-1.5 h-1.5 bg-amber-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{
                        width: `${Math.min(100, (subtotal / freeDeliveryMin) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 text-green-700 text-xs font-semibold rounded-lg px-3 py-2">
                  ✓ FREE delivery unlocked
                </div>
              )}

              <div className="flex justify-between text-sm">
                <span className="text-slate-600">
                  Subtotal ({totalQty} items)
                </span>
                <span className="font-semibold">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Delivery fee</span>
                {deliveryFee === 0 ? (
                  <span className="font-semibold text-green-600">FREE</span>
                ) : (
                  <span className="font-semibold">₹{deliveryFee}</span>
                )}
              </div>
              <button
                onClick={goCheckout}
                className="btn-primary w-full text-base"
              >
                Checkout Now · ₹{grandTotal}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
