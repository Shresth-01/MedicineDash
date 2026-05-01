import { Router } from "express";
import { readJson } from "../store.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const categories = await readJson("categories.json");
    res.json({ count: categories.length, items: categories });
  } catch (err) {
    next(err);
  }
});

export default router;
