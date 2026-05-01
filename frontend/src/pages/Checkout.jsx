import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useLocation } from "../context/LocationContext";
import { useOrder } from "../context/OrderContext";
import { api } from "../lib/api";

const PAYMENT_METHODS = [
  {
    id: "upi",
    label: "UPI",
    desc: "Pay via any UPI app",
    icon: "📱",
    recommended: true,
  },
  { id: "card", label: "Saved Card", desc: "•••• 4242", icon: "💳" },
  {
    id: "cod",
    label: "Cash on Delivery",
    desc: "Pay when it arrives",
    icon: "💵",
  },
];

export default function Checkout() {
  const { items, subtotal, totalQty, deliveryFee, grandTotal, clearCart } =
    useCart();
  const { showToast } = useToast();
  const { location } = useLocation();
  const { placeOrder } = useOrder();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: location.address || "",
    landmark: "",
    pincode: location.pincode || "",
  });
  const [payment, setPayment] = useState("upi");
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) return <Navigate to="/" replace />;

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const valid =
    form.name.trim().length > 1 &&
    /^\d{10}$/.test(form.phone) &&
    form.address.trim().length > 5 &&
    /^\d{6}$/.test(form.pincode);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!valid) {
      showToast("Please complete all required fields", "error");
      return;
    }
    setSubmitting(true);
    const payload = {
      items: items.map((i) => ({ id: i.id, qty: i.qty })),
      address: form,
      payment,
    };
    api
      .placeOrder(payload)
      .then((order) => {
        placeOrder(order); // sync state update — Header Track button shows instantly
        clearCart();
        showToast("Order placed! Arriving in 10 minutes 🚀");
        navigate("/order-confirmed", { replace: true });
      })
      .catch((err) => {
        showToast(`Order failed: ${err.message}`, "error");
        setSubmitting(false);
      });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-32 lg:pb-12">
      <div className="py-3">
        <Link to="/" className="text-sm text-brand-dark font-semibold">
          ← Continue shopping
        </Link>
      </div>

      <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-ink">
        Checkout
      </h1>
      <p className="text-sm text-slate-500">
        {totalQty} item{totalQty > 1 ? "s" : ""} · Arriving in 10 minutes
      </p>

      <div className="mt-4 lg:grid lg:grid-cols-[1fr_380px] lg:gap-8 lg:items-start">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Address */}
          <section className="card p-4 sm:p-6 space-y-3">
            <h2 className="font-bold text-ink text-base sm:text-lg">
              Delivery address
            </h2>
            <Field label="Full name" required>
              <input
                type="text"
                value={form.name}
                onChange={update("name")}
                className="input"
                placeholder="Priya Sharma"
                required
              />
            </Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Phone number" required>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={update("phone")}
                  className="input"
                  placeholder="10-digit mobile"
                  maxLength={10}
                  required
                />
              </Field>
              <Field label="Pincode" required>
                <input
                  type="text"
                  value={form.pincode}
                  onChange={update("pincode")}
                  className="input"
                  placeholder="6-digit"
                  maxLength={6}
                  required
                />
              </Field>
            </div>
            <Field label="Address" required>
              <textarea
                value={form.address}
                onChange={update("address")}
                className="input min-h-[80px]"
                placeholder="House / Flat, Street, Area"
                required
              />
            </Field>
            <Field label="Landmark">
              <input
                type="text"
                value={form.landmark}
                onChange={update("landmark")}
                className="input"
                placeholder="Optional"
              />
            </Field>
          </section>

          {/* Payment */}
          <section className="card p-4 sm:p-6 space-y-2">
            <h2 className="font-bold text-ink text-base sm:text-lg mb-1">
              Payment method
            </h2>
            {PAYMENT_METHODS.map((m) => (
              <label
                key={m.id}
                className={`flex items-center gap-3 border rounded-xl p-3 cursor-pointer transition ${
                  payment === m.id
                    ? "border-brand bg-brand-light"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={m.id}
                  checked={payment === m.id}
                  onChange={() => setPayment(m.id)}
                  className="accent-brand w-4 h-4"
                />
                <span className="text-2xl" aria-hidden>
                  {m.icon}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-ink flex items-center gap-2">
                    {m.label}
                    {m.recommended && (
                      <span className="text-[10px] bg-brand text-white px-1.5 py-0.5 rounded">
                        FAST
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{m.desc}</div>
                </div>
              </label>
            ))}
          </section>
        </form>

        {/* Bill summary — sticky sidebar on desktop */}
        <aside className="mt-4 lg:mt-0">
          <div className="lg:sticky lg:top-24 space-y-4">
            <section className="card p-4 sm:p-6">
              <h2 className="font-bold text-ink text-base sm:text-lg mb-3">
                Order summary
              </h2>
              <ul className="space-y-2 max-h-48 overflow-y-auto">
                {items.map((i) => (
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
              <div className="border-t border-slate-200 mt-3 pt-3 space-y-2">
                <Row
                  label={`Item total (${totalQty})`}
                  value={`₹${subtotal}`}
                />
                <Row
                  label="Delivery fee"
                  value={deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                  valueClass={
                    deliveryFee === 0 ? "text-green-600 font-semibold" : ""
                  }
                />
                {deliveryFee > 0 && (
                  <div className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5">
                    Add ₹{99 - subtotal} more to get FREE delivery
                  </div>
                )}
                <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-ink text-base">
                  <span>To pay</span>
                  <span>₹{grandTotal}</span>
                </div>
              </div>

              {/* Desktop CTA */}
              <button
                onClick={handleSubmit}
                disabled={!valid || submitting}
                className="btn-primary w-full text-base mt-4 hidden lg:block"
              >
                {submitting
                  ? "Placing order..."
                  : `Place order · ₹${grandTotal}`}
              </button>
            </section>
          </div>
        </aside>
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 lg:hidden">
        <div className="max-w-md mx-auto">
          <button
            onClick={handleSubmit}
            disabled={!valid || submitting}
            className="btn-primary w-full text-base"
          >
            {submitting ? "Placing order..." : `Place order · ₹${grandTotal}`}
          </button>
        </div>
      </div>

      <style>{`
        .input {
          width: 100%;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 0.65rem 0.85rem;
          font-size: 0.9rem;
          outline: none;
        }
        .input:focus {
          border-color: #0EA5A4;
          box-shadow: 0 0 0 3px rgba(14,165,164,.15);
        }
      `}</style>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">
        {label}
        {required && <span className="text-emergency ml-0.5">*</span>}
      </span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Row({ label, value, valueClass = "" }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-slate-600">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}
