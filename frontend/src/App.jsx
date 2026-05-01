import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { LocationProvider } from "./context/LocationContext";
import { OrderProvider } from "./context/OrderContext";
import Header from "./components/Header";
import CartDrawer from "./components/CartDrawer";

// Eager-load Home (above-the-fold). Lazy-load the rest to shrink initial JS.
import Home from "./pages/Home";
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderConfirmed = lazy(() => import("./pages/OrderConfirmed"));
const Track = lazy(() => import("./pages/Track"));
const Account = lazy(() => import("./pages/Account"));

function PageFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="card p-8 animate-pulse">
        <div className="h-6 bg-slate-100 rounded w-1/3 mb-4" />
        <div className="h-4 bg-slate-100 rounded w-2/3 mb-2" />
        <div className="h-4 bg-slate-100 rounded w-1/2" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <LocationProvider>
        <OrderProvider>
          <CartProvider>
            <BrowserRouter>
              <div className="min-h-screen">
                <Header />
                <main>
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route
                        path="/order-confirmed"
                        element={<OrderConfirmed />}
                      />
                      <Route path="/track" element={<Track />} />
                      <Route path="/track/:id" element={<Track />} />
                      <Route path="/account" element={<Account />} />
                      <Route path="*" element={<Home />} />
                    </Routes>
                  </Suspense>
                </main>
                <CartDrawer />
              </div>
            </BrowserRouter>
          </CartProvider>
        </OrderProvider>
      </LocationProvider>
    </ToastProvider>
  );
}
