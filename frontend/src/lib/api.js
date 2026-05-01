const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let body = null;
    try {
      body = await res.json();
    } catch {
      /* ignore */
    }
    const msg = body?.error || body?.errors?.join(", ") || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  // Config (delivery fees, ETA, stage labels)
  getConfig: () => request("/config"),

  // Products
  getProducts: ({ category, q } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ""}`);
  },
  getCategories: () => request("/categories"),

  // Orders
  placeOrder: (payload) =>
    request("/orders", { method: "POST", body: JSON.stringify(payload) }),
  listOrders: ({ phone } = {}) => {
    const params = new URLSearchParams();
    if (phone) params.set("phone", phone);
    const qs = params.toString();
    return request(`/orders${qs ? `?${qs}` : ""}`);
  },
  getOrder: (id) => request(`/orders/${id}`),
  trackOrder: (id) => request(`/orders/${id}/track`),
};
