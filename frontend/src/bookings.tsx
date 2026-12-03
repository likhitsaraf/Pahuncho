// In-progress booking draft shared by search → vehicle → fare screens.
import React, { createContext, useContext, useState } from "react";
import type { FareEstimate, Place, RideMode, VehicleCategory } from "./types";

type Draft = {
  pickup: Place | null;
  drop: Place | null;
  category: VehicleCategory | null;
  mode: RideMode;
  scheduledFor: Date | null;
  estimate: FareEstimate | null;
};

type Ctx = Draft & { update: (p: Partial<Draft>) => void; reset: () => void };
const empty: Draft = { pickup: null, drop: null, category: null, mode: "private", scheduledFor: null, estimate: null };
const BookingCtx = createContext<Ctx | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [d, setD] = useState<Draft>(empty);
  return (
    <BookingCtx.Provider value={{ ...d, update: (p) => setD((x) => ({ ...x, ...p })), reset: () => setD(empty) }}>
      {children}
    </BookingCtx.Provider>
  );
}

export function useBooking() {
  const v = useContext(BookingCtx);
  if (!v) throw new Error("BookingProvider missing");
  return v;
}
