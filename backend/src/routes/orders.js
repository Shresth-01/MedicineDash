import { randomBytes } from "node:crypto";
import { Router } from "express";
import {
  DELIVERY_FEE,
  ETA_MINUTES,
  FREE_DELIVERY_MIN,
  MAX_QTY_PER_ITEM,
  ORDER_STAGES,
} from "../config.js";
import { readJson, updateJson } from "../store.js";

const router = Router();

function validateOrder(body) {
  const errors = [];
  if (!body || typeof body !== "object") {
    errors.push("body required");
    return errors;
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push("items must be a non-empty array");
  } else {
    body.items.forEach((it, i) => {
      if (!it || !it.id) errors.push(`items[${i}].id required`);
      if (typeof it?.qty !== "number" || it.qty < 1)
        errors.push(`items[${i}].qty must be >= 1`);
    });
  }
  const a = body.address || {};
  if (!a.name || a.name.trim().length < 2) errors.push("address.name required");
  if (!/^\d{10}$/.test(String(a.phone || "")))
    errors.push("address.phone must be 10 digits");
  if (!a.address || a.address.trim().length < 5)
    errors.push("address.address required");
  if (!/^\d{6}$/.test(String(a.pincode || "")))
    errors.push("address.pincode must be 6 digits");
  if (!["upi", "card", "cod"].includes(body.payment))
    errors.push("payment must be upi | card | cod");
  return errors;
}

function generateOrderId() {
  // Cryptographically random, hard to enumerate (16 hex chars = 64 bits).
  return "MD" + randomBytes(8).toString("hex").toUpperCase();
}

// POST /api/orders — place an order
router.post("/", async (req, res, next) => {
  try {
    const errors = validateOrder(req.body);
    if (errors.length) return res.status(400).json({ errors });

    // Re-price server-side to avoid client tampering
    const products = await readJson("products.json");
    const productMap = new Map(products.map((p) => [p.id, p]));
    const items = [];
    let subtotal = 0;
    let totalQty = 0;

    for (const incoming of req.body.items) {
      const p = productMap.get(incoming.id);
      if (!p)
        return res
          .status(400)
          .json({ error: `Unknown product ${incoming.id}` });
      const qty = Math.min(
        MAX_QTY_PER_ITEM,
        Math.max(1, parseInt(incoming.qty, 10)),
      );
      items.push({ ...p, qty });
      subtotal += p.price * qty;
      totalQty += qty;
    }

    const deliveryFee = subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
    const grandTotal = subtotal + deliveryFee;

    const order = {
      id: generateOrderId(),
      items,
      totalQty,
      subtotal,
      deliveryFee,
      grandTotal,
      address: {
        name: req.body.address.name.trim(),
        phone: String(req.body.address.phone),
        address: req.body.address.address.trim(),
        landmark: (req.body.address.landmark || "").trim(),
        pincode: String(req.body.address.pincode),
      },
      payment: req.body.payment,
      placedAt: new Date().toISOString(),
      etaMinutes: ETA_MINUTES,
      status: "confirmed",
    };

    // Atomic read-modify-write under per-file lock
    await updateJson("orders.json", (existing) => [order, ...existing]);

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders?phone=xxx&limit=20&offset=0
router.get("/", async (req, res, next) => {
  try {
    const orders = await readJson("orders.json");
    const phone = String(req.query.phone || "").trim();
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 20),
    );
    const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);

    const filtered = phone
      ? orders.filter((o) => o.address?.phone === phone)
      : orders;
    const page = filtered.slice(offset, offset + limit);

    const summary = page.map((o) => ({
      id: o.id,
      placedAt: o.placedAt,
      etaMinutes: o.etaMinutes,
      status: o.status,
      totalQty: o.totalQty,
      grandTotal: o.grandTotal,
      payment: o.payment,
      itemPreview: o.items.slice(0, 3).map((i) => i.name),
    }));
    res.json({
      count: summary.length,
      total: filtered.length,
      offset,
      limit,
      items: summary,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id — fetch one order
router.get("/:id", async (req, res, next) => {
  try {
    const orders = await readJson("orders.json");
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id/track — live tracking status (computed from time)
router.get("/:id/track", async (req, res, next) => {
  try {
    const orders = await readJson("orders.json");
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const placedMs = new Date(order.placedAt).getTime();
    const totalMs = order.etaMinutes * 60 * 1000;
    const etaMs = placedMs + totalMs;
    const now = Date.now();
    const elapsed = Math.max(0, now - placedMs);
    const remainingMs = Math.max(0, etaMs - now);
    const fraction = Math.min(1, elapsed / totalMs);

    const stagesWithStatus = ORDER_STAGES.map((s) => ({
      ...s,
      reachedAt: new Date(placedMs + s.at * totalMs).toISOString(),
      reached: fraction >= s.at,
    }));

    const currentStageIdx = stagesWithStatus.reduce(
      (acc, s, i) => (s.reached ? i : acc),
      0,
    );

    const status =
      remainingMs === 0 ? "delivered" : stagesWithStatus[currentStageIdx].id;

    res.json({
      orderId: order.id,
      status,
      placedAt: order.placedAt,
      etaAt: new Date(etaMs).toISOString(),
      etaMinutes: order.etaMinutes,
      remainingMs,
      progress: fraction,
      currentStage: stagesWithStatus[currentStageIdx],
      stages: stagesWithStatus,
      rider:
        currentStageIdx >= 2 && remainingMs > 0
          ? {
              name: "Rohan K.",
              phone: "+91 98765 43210",
              vehicle: "Bike · DL 2C AB 1234",
              rating: 4.9,
            }
          : null,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
