// Shared business constants for the MedicineDash API.
// Surfaced via GET /api/config so the frontend stays in sync.

export const FREE_DELIVERY_MIN = 99;
export const DELIVERY_FEE = 25;
export const ETA_MINUTES = 10;
export const MAX_QTY_PER_ITEM = 99;

// Stage thresholds as a fraction of total ETA.
// Mirrored to the frontend via /api/config.
export const ORDER_STAGES = [
  {
    id: "confirmed",
    label: "Order Confirmed",
    at: 0.0,
    desc: "We've received your order",
  },
  {
    id: "packed",
    label: "Packed at Pharmacy",
    at: 0.2,
    desc: "Your medicines are securely packed",
  },
  {
    id: "out",
    label: "Out for Delivery",
    at: 0.4,
    desc: "Rider is on the way to you",
  },
  {
    id: "delivered",
    label: "Delivered",
    at: 1.0,
    desc: "Enjoy your speedy recovery!",
  },
];
