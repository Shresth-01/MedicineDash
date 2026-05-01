import { Router } from "express";
import {
  DELIVERY_FEE,
  ETA_MINUTES,
  FREE_DELIVERY_MIN,
  ORDER_STAGES,
} from "../config.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    freeDeliveryMin: FREE_DELIVERY_MIN,
    deliveryFee: DELIVERY_FEE,
    etaMinutes: ETA_MINUTES,
    stages: ORDER_STAGES.map(({ id, label, at, desc }) => ({
      id,
      label,
      at,
      desc,
    })),
  });
});

export default router;
