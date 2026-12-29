import { StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import { colors, radius } from "@/constants/theme";
import type { CarStatus } from "@/domain/types";

import { AppText } from "./ui/AppText";
import { toRegion, type MapPoint } from "./mapUtils";

export interface FleetMapCar extends MapPoint {
  id: string;
  plate: string;
  status: CarStatus;
  label?: string;
}

export interface FleetMapProps {
  cars: FleetMapCar[];
  height?: number;
  onPressCar?: (id: string) => void;
  selectedCarId?: string;
  trail?: MapPoint[];
  userLocation?: MapPoint | null;
  showCaption?: boolean;
  rounded?: number;
}

const STATUS_COLOR: Record<CarStatus, string> = {
  tersedia: colors.success,
  disewa: colors.info,
  servis: colors.warning,
  arsip: colors.muted,
};

export function FleetMap({
  cars,
  height = 320,
  onPressCar,
  selectedCarId,
  trail,
  userLocation,
  rounded = radius.lg,
}: FleetMapProps) {
  const points: MapPoint[] = [
    ...cars.map((c) => ({ latitude: c.latitude, longitude: c.longitude })),
    ...(trail ?? []),
    ...(userLocation ? [userLocation] : []),
  ];
  const regionKey = points
    .map((p) => `${p.latitude.toFixed(4)},${p.longitude.toFixed(4)}`)
    .join("|");

  return (
    <View style={[styles.wrap, { height, borderRadius: rounded }]}>
      <MapView
        key={regionKey}
        style={StyleSheet.absoluteFill}
        initialRegion={toRegion(points)}
        showsCompass={false}
        toolbarEnabled={false}
        rotateEnabled={false}
      >
        {trail && trail.length > 1 ? (
          <Polyline coordinates={trail} strokeColor={colors.primary} strokeWidth={4} />
        ) : null}

        {trail && trail.length > 0
          ? trail.map((point, index) => (
              <Marker
                key={`trail-${index}`}
                coordinate={point}
                anchor={{ x: 0.5, y: 0.5 }}
                tracksViewChanges={false}
              >
                <View style={styles.trailDot} />
              </Marker>
            ))
          : null}

        {cars.map((car) => {
          const selected = selectedCarId === car.id;
          const color = STATUS_COLOR[car.status];
          return (
            <Marker
              key={car.id}
              coordinate={{ latitude: car.latitude, longitude: car.longitude }}
              onPress={() => onPressCar?.(car.id)}
              anchor={{ x: 0.5, y: 1 }}
            >
              <View style={styles.markerWrap}>
                <View
                  style={[
                    styles.markerLabel,
                    { backgroundColor: color },
                    selected ? styles.markerSelected : null,
                  ]}
                >
                  <AppText variant="tiny" weight="semibold" color="#FFFFFF" numberOfLines={1}>
                    {car.plate}
                  </AppText>
                </View>
                <View style={[styles.markerDot, { backgroundColor: color }]} />
              </View>
            </Marker>
          );
        })}

        {userLocation ? (
          <Marker
            coordinate={userLocation}
            anchor={{ x: 0.5, y: 0.5 }}
            title="Lokasi Anda"
            tracksViewChanges={false}
          >
            <View style={styles.userHalo}>
              <View style={styles.userDot} />
            </View>
          </Marker>
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: colors.mapBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  markerWrap: {
    alignItems: "center",
  },
  markerLabel: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    maxWidth: 120,
  },
  markerSelected: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  markerDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    marginTop: 2,
  },
  trailDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  userHalo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(29, 78, 216, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  userDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.info,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
