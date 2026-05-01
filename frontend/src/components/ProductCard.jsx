import { useCart } from "../context/CartContext";

export default function ProductCard({ product, index = 0 }) {
  const { addItem, decItem, getQty } = useCart();
  const qty = getQty(product.id);
  const discount =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  // Chessboard alternation: even -> soft brand tint, odd -> white
  const tileBg = index % 2 === 0 ? "bg-brand-light" : "bg-white";

  return (
    <div className={`card p-3 flex flex-col ${tileBg}`}>
      <div className="relative h-24 sm:h-28 lg:h-32 bg-white/70 rounded-xl flex items-center justify-center text-4xl sm:text-5xl mb-2 border border-brand/10">
        <span aria-hidden>{product.emoji}</span>
        {discount > 0 && (
          <span className="absolute top-1 left-1 bg-emergency text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
            {discount}% OFF
          </span>
        )}
      </div>
      <div className="flex-1">
        <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">
          {product.brand}
        </div>
        <h3 className="text-sm font-semibold text-ink leading-tight line-clamp-2">
          {product.name}
        </h3>
        <p className="text-[11px] text-slate-500 mt-0.5">{product.pack}</p>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-base font-bold text-ink">₹{product.price}</div>
          {discount > 0 && (
            <div className="text-[11px] text-slate-400 line-through leading-none">
              ₹{product.mrp}
            </div>
          )}
        </div>

        {qty === 0 ? (
          <button
            onClick={() => addItem(product)}
            aria-label={`Add ${product.name} to cart`}
            className="bg-brand text-white text-sm font-bold rounded-lg px-4 py-2 min-w-[64px] hover:bg-brand-dark active:scale-95 transition"
          >
            ADD
          </button>
        ) : (
          <div className="flex items-center bg-brand text-white rounded-lg overflow-hidden">
            <button
              onClick={() => decItem(product.id)}
              aria-label={`Decrease ${product.name}`}
              className="px-3 py-2 hover:bg-brand-dark text-lg font-bold"
            >
              −
            </button>
            <span className="px-2 font-bold text-sm min-w-[24px] text-center">
              {qty}
            </span>
            <button
              onClick={() => addItem(product)}
              aria-label={`Increase ${product.name}`}
              className="px-3 py-2 hover:bg-brand-dark text-lg font-bold"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
