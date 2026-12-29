import { useEffect, useMemo, useState } from "react";

import type { Car, TrackingPosition } from "@/domain/types";
import { trackingProvider } from "@/services/tracking";

/**
 * Mengambil posisi terbaru armada dari TrackingProvider (mock API bila dikonfigurasi,
 * atau data simulasi lokal). Mengembalikan peta posisi berdasarkan nomor pelat.
 */
export function useTrackingPositions(cars: Car[]) {
  const [byPlate, setByPlate] = useState<Record<string, TrackingPosition>>({});
  const [source, setSource] = useState<"local" | "api">("local");
  const [loading, setLoading] = useState(true);

  const signature = useMemo(
    () =>
      cars
        .filter((c) => c.status !== "arsip")
        .map((c) => `${c.plate}:${c.location.latitude}:${c.location.longitude}:${c.location.updatedAt}`)
        .sort()
        .join("|"),
    [cars],
  );

  useEffect(() => {
    let active = true;
    trackingProvider
      .getPositions(cars)
      .then((snapshot) => {
        if (!active) return;
        const next: Record<string, TrackingPosition> = {};
        for (const position of snapshot.positions) next[position.plate] = position;
        setByPlate(next);
        setSource(snapshot.source);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // `cars` dibaca lewat signature agar tidak memicu fetch berulang saat render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return { byPlate, source, loading };
}
