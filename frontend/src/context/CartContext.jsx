import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import { api } from "../lib/api";

const CartContext = createContext(null);
const STORAGE_KEY = "medicine_dash_cart_v1";

// Fallback values used until /api/config resolves (or if backend is offline).
const DEFAULT_CONFIG = { freeDeliveryMin: 99, deliveryFee: 25 };

const initialState = { items: [] }; // items: [{ id, name, price, qty, ... }]

function reducer(state, action) {
  switch (action.type) {
    case "HYDRATE":
      return action.payload || initialState;

    case "ADD": {
      const existing = state.items.find((i) => i.id === action.product.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.id === action.product.id ? { ...i, qty: i.qty + 1 } : i,
          ),
        };
      }
      return { items: [...state.items, { ...action.product, qty: 1 }] };
    }

    case "DEC": {
      return {
        items: state.items
          .map((i) => (i.id === action.id ? { ...i, qty: i.qty - 1 } : i))
          .filter((i) => i.qty > 0),
      };
    }

    case "REMOVE":
      return { items: state.items.filter((i) => i.id !== action.id) };

    case "CLEAR":
      return initialState;

    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "HYDRATE", payload: JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  // Pull authoritative pricing config from backend once on mount
  useEffect(() => {
    let cancelled = false;
    api
      .getConfig()
      .then((c) => {
        if (cancelled) return;
        setConfig({
          freeDeliveryMin: c.freeDeliveryMin ?? DEFAULT_CONFIG.freeDeliveryMin,
          deliveryFee: c.deliveryFee ?? DEFAULT_CONFIG.deliveryFee,
        });
      })
      .catch(() => {
        /* keep defaults */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const totalQty = state.items.reduce((s, i) => s + i.qty, 0);
  const subtotal = state.items.reduce((s, i) => s + i.qty * i.price, 0);
  const mrpTotal = state.items.reduce(
    (s, i) => s + i.qty * (i.mrp || i.price),
    0,
  );
  const savings = mrpTotal - subtotal;

  // Free delivery threshold from backend (with safe defaults)
  const { freeDeliveryMin: FREE_DELIVERY_MIN, deliveryFee: DELIVERY_FEE } =
    config;
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
  const amountToFreeDelivery = Math.max(0, FREE_DELIVERY_MIN - subtotal);
  const grandTotal = subtotal + deliveryFee;

  const value = {
    items: state.items,
    totalQty,
    subtotal,
    savings,
    deliveryFee,
    grandTotal,
    freeDeliveryMin: FREE_DELIVERY_MIN,
    amountToFreeDelivery,
    isDrawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
    addItem: (p) => {
      dispatch({ type: "ADD", product: p });
      setDrawerOpen(true);
    },
    decItem: (id) => dispatch({ type: "DEC", id }),
    removeItem: (id) => dispatch({ type: "REMOVE", id }),
    clearCart: () => dispatch({ type: "CLEAR" }),
    getQty: (id) => state.items.find((i) => i.id === id)?.qty || 0,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
