import { MapCanvas } from "./MapCanvas";
import type { FleetMapProps } from "./FleetMap";

/**
 * Fallback web: react-native-maps belum mendukung web, jadi peta digambar
 * sebagai kanvas skematik interaktif dengan koordinat yang sama.
 */
export function FleetMap({
  cars,
  height = 320,
  onPressCar,
  trail,
  userLocation,
  showCaption = true,
  rounded,
}: FleetMapProps) {
  return (
    <MapCanvas
      cars={cars}
      height={height}
      onPressCar={onPressCar}
      trail={trail}
      userLocation={userLocation}
      showCaption={showCaption}
      rounded={rounded}
    />
  );
}
