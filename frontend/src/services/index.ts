// Single entry point for all data access. Screens import { api, realtime } from "@/src/services".
import { config } from "../config";
import { liveApi } from "./live";
import { tokens } from "./http";
import { demoApi, demoSubscribe, demoAdvanceAfterArrival } from "../mocks/demo";
import type { RealtimeEvent, LatLng } from "../types";

export const api = config.demoMode ? demoApi : liveApi;
export { ApiError } from "./http";

// Real-time ride channel. Live: WebSocket ${wsUrl}/rides/{id}?token=... sending RealtimeEvent JSON.
// Falls back to polling GET /v1/rides/{id} every 5s if the socket can't connect.
export const realtime = {
  subscribeRide(rideId: string, onEvent: (e: RealtimeEvent) => void): () => void {
    if (config.demoMode) {
      const off = demoSubscribe(rideId, (e) => {
        onEvent(e);
        if (e.type === "ride.status" && e.ride.status === "driver_arrived") demoAdvanceAfterArrival(rideId);
      });
      return off;
    }
    let ws: WebSocket | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;
    let closed = false;
    const startPolling = () => {
      if (poll || closed) return;
      poll = setInterval(async () => {
        try {
          onEvent({ type: "ride.status", ride: await liveApi.rides.get(rideId) });
        } catch {}
      }, 5000);
    };
    try {
      ws = new WebSocket(`${config.wsUrl}/rides/${rideId}?token=${encodeURIComponent(tokens.access ?? "")}`);
      ws.onmessage = (m) => {
        try {
          onEvent(JSON.parse(String(m.data)));
        } catch {}
      };
      ws.onerror = startPolling;
      ws.onclose = startPolling;
    } catch {
      startPolling();
    }
    return () => {
      closed = true;
      ws?.close();
      if (poll) clearInterval(poll);
    };
  },
  // Driver app: pushes the device location while online / on a trip. Live: WebSocket ${wsUrl}/driver/location.
  driverLocationChannel() {
    if (config.demoMode) return { send: (_l: LatLng) => {}, close: () => {} };
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${config.wsUrl}/driver/location?token=${encodeURIComponent(tokens.access ?? "")}`);
    } catch {}
    return {
      send: (l: LatLng) => ws?.readyState === 1 && ws.send(JSON.stringify({ ...l, at: new Date().toISOString() })),
      close: () => ws?.close(),
    };
  },
};
