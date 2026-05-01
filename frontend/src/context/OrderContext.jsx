import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const OrderContext = createContext(null);
const HISTORY_KEY = "medicine_dash_orders";
const LEGACY_LAST_KEY = "medicine_dash_last_order"; // for migration

function loadOrders() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) return JSON.parse(raw);
    // Migrate legacy single-order key
    const legacy = localStorage.getItem(LEGACY_LAST_KEY);
    if (legacy) {
      const one = JSON.parse(legacy);
      return one ? [one] : [];
    }
    return [];
  } catch {
    return [];
  }
}

function isActive(order) {
  if (!order) return false;
  const placedMs = new Date(order.placedAt).getTime();
  const etaMs = placedMs + order.etaMinutes * 60 * 1000;
  // Active until 2 mins after delivery
  return Date.now() < etaMs + 2 * 60 * 1000;
}

export function OrderProvider({ children }) {
  const [orders, setOrders] = useState(loadOrders);
  const [, setTick] = useState(0);

  // Re-evaluate active status every 30s
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // Cross-tab sync
  useEffect(() => {
    const handler = (e) => {
      if (e.key === HISTORY_KEY) setOrders(loadOrders());
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const placeOrder = useCallback((newOrder) => {
    setOrders((prev) => {
      const next = [newOrder, ...prev.filter((o) => o.id !== newOrder.id)];
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        // Keep legacy key fresh for any old code paths
        localStorage.setItem(LEGACY_LAST_KEY, JSON.stringify(newOrder));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const clearOrders = useCallback(() => {
    setOrders([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
      localStorage.removeItem(LEGACY_LAST_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  // Most recent order (used by Track page + Header indicator)
  const order = orders[0] || null;
  const activeOrder = isActive(order) ? order : null;

  const value = useMemo(
    () => ({ order, orders, activeOrder, placeOrder, clearOrders, isActive }),
    [order, orders, activeOrder, placeOrder, clearOrders],
  );

  return (
    <OrderContext.Provider value={value}>{children}</OrderContext.Provider>
  );
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder must be used within OrderProvider");
  return ctx;
}
