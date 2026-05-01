import { createContext, useContext, useEffect, useState } from "react";

const LocationContext = createContext(null);
const STORAGE_KEY = "medicine_dash_location_v1";

const DEFAULT_LOCATION = {
  label: "Home",
  pincode: "110001",
  city: "New Delhi",
  address: "",
};

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(DEFAULT_LOCATION);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setLocation({ ...DEFAULT_LOCATION, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  const update = (patch) => {
    setLocation((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  return (
    <LocationContext.Provider value={{ location, update }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within LocationProvider");
  return ctx;
}
