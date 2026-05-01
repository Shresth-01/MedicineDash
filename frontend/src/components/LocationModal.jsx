import { useEffect, useState } from "react";
import { useLocation } from "../context/LocationContext";

const PRESETS = [
  { label: "Home", icon: "🏠" },
  { label: "Work", icon: "💼" },
  { label: "Hotel", icon: "🏨" },
  { label: "Other", icon: "📍" },
];

export default function LocationModal({ open, onClose }) {
  const { location, update } = useLocation();
  const [form, setForm] = useState(location);

  useEffect(() => {
    if (open) setForm(location);
  }, [open, location]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const valid =
    form.label.trim().length > 0 &&
    /^\d{6}$/.test(form.pincode) &&
    form.city.trim().length > 0;

  const save = (e) => {
    e.preventDefault();
    if (!valid) return;
    update(form);
    onClose();
  };

  const useGPS = () => {
    if (!navigator.geolocation) return;
    // Mock GPS detection — in a real app we'd reverse-geocode
    update({ label: "Current Location", pincode: "110001", city: "New Delhi" });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-label="Edit delivery location"
        className="relative bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl animate-[slideDown_.25s_ease-out]"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-bold text-ink">Delivery location</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={save} className="p-5 space-y-4">
          <button
            type="button"
            onClick={useGPS}
            className="w-full flex items-center justify-center gap-2 bg-brand-light text-brand-dark font-semibold rounded-xl py-2.5 text-sm hover:bg-brand/20"
          >
            📡 Use my current location
          </button>

          <div>
            <span className="text-xs font-semibold text-slate-600">
              Save as
            </span>
            <div className="grid grid-cols-4 gap-2 mt-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, label: p.label }))}
                  className={`rounded-xl py-2 text-xs font-semibold border transition ${
                    form.label === p.label
                      ? "bg-brand text-white border-brand"
                      : "bg-white text-ink border-slate-200 hover:border-brand"
                  }`}
                >
                  <div className="text-base">{p.icon}</div>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Pincode" required>
            <input
              type="text"
              value={form.pincode}
              maxLength={6}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  pincode: e.target.value.replace(/\D/g, ""),
                }))
              }
              className="input"
              placeholder="6-digit pincode"
              required
            />
          </Field>

          <Field label="City" required>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              className="input"
              placeholder="e.g. New Delhi"
              required
            />
          </Field>

          <Field label="Address line (optional)">
            <input
              type="text"
              value={form.address}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: e.target.value }))
              }
              className="input"
              placeholder="Flat / House, Street"
            />
          </Field>

          <button
            type="submit"
            disabled={!valid}
            className="btn-primary w-full"
          >
            Save location
          </button>
        </form>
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
