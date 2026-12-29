export interface MapPoint {
  latitude: number;
  longitude: number;
}

export interface MapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export function computeBounds(points: MapPoint[], minSpan = 0.035): MapBounds {
  if (points.length === 0) {
    return { minLat: -6.32, maxLat: -6.22, minLng: 106.76, maxLng: 106.86 };
  }
  let minLat = Math.min(...points.map((p) => p.latitude));
  let maxLat = Math.max(...points.map((p) => p.latitude));
  let minLng = Math.min(...points.map((p) => p.longitude));
  let maxLng = Math.max(...points.map((p) => p.longitude));

  const latSpan = Math.max(maxLat - minLat, minSpan * 0.7);
  const lngSpan = Math.max(maxLng - minLng, minSpan);
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;
  minLat = centerLat - latSpan / 2;
  maxLat = centerLat + latSpan / 2;
  minLng = centerLng - lngSpan / 2;
  maxLng = centerLng + lngSpan / 2;
  return { minLat, maxLat, minLng, maxLng };
}

export function toRegion(points: MapPoint[], minSpan = 0.03) {
  const b = computeBounds(points, minSpan);
  return {
    latitude: (b.minLat + b.maxLat) / 2,
    longitude: (b.minLng + b.maxLng) / 2,
    latitudeDelta: (b.maxLat - b.minLat) * 1.5,
    longitudeDelta: (b.maxLng - b.minLng) * 1.5,
  };
}

export function projectPoint(point: MapPoint, bounds: MapBounds) {
  const x = (point.longitude - bounds.minLng) / (bounds.maxLng - bounds.minLng);
  const y = 1 - (point.latitude - bounds.minLat) / (bounds.maxLat - bounds.minLat);
  return {
    left: Math.max(4, Math.min(96, x * 100)),
    top: Math.max(8, Math.min(92, y * 100)),
  };
}
