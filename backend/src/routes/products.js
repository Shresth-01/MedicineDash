import { Router } from "express";
import { readJson } from "../store.js";

const router = Router();

// GET /api/products?category=fever&q=paracetamol
router.get("/", async (req, res, next) => {
  try {
    const products = await readJson("products.json");
    const { category, q } = req.query;
    let result = products;
    if (category && category !== "all") {
      result = result.filter((p) => p.category === category);
    }
    if (q && typeof q === "string" && q.trim()) {
      const term = q.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.brand.toLowerCase().includes(term),
      );
    }
    res.json({ count: result.length, items: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res, next) => {
  try {
    const products = await readJson("products.json");
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

export default router;
