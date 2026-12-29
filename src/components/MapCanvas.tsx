import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import type { CarStatus } from "@/domain/types";

import { AppText } from "./ui/AppText";
import { computeBounds, projectPoint, type MapPoint } from "./mapUtils";

export interface MapCanvasCar extends MapPoint {
  id: string;
  plate: string;
  status: CarStatus;
  label?: string;
}

const STATUS_COLOR: Record<CarStatus, string> = {
  tersedia: colors.success,
  disewa: colors.info,
  servis: colors.warning,
  arsip: colors.muted,
};

/**
 * Peta skematik berbasis View untuk web dan pratinjau ringan.
 * Peta native di Android/iOS memakai react-native-maps (FleetMap.tsx).
 */
export function MapCanvas({
  cars,
  height = 200,
  onPressCar,
  trail,
  userLocation,
  showCaption = false,
  rounded = radius.lg,
}: {
  cars: MapCanvasCar[];
  height?: number;
  onPressCar?: (id: string) => void;
  trail?: MapPoint[];
  userLocation?: MapPoint | null;
  showCaption?: boolean;
  rounded?: number;
}) {
  const points: MapPoint[] = [
    ...cars.map((c) => ({ latitude: c.latitude, longitude: c.longitude })),
    ...(trail ?? []),
    ...(userLocation ? [userLocation] : []),
  ];
  const bounds = computeBounds(points, 0.03);

  return (
    <View style={[styles.canvas, { height, borderRadius: rounded }]}>
      <View style={styles.parkA} />
      <View style={styles.parkB} />
      <View style={styles.parkC} />
      <View style={[styles.road, styles.roadH1]} />
      <View style={[styles.road, styles.roadH2]} />
      <View style={[styles.road, styles.roadH3]} />
      <View style={[styles.road, styles.roadV1]} />
      <View style={[styles.road, styles.roadV2]} />
      <View style={[styles.road, styles.roadD1]} />
      <View style={[styles.road, styles.roadD2]} />
      <View style={styles.river} />
      <View style={[styles.roadThin, styles.roadT1]} />
      <View style={[styles.roadThin, styles.roadT2]} />

      {trail && trail.length > 1
        ? trail.map((point, index) => {
            const pos = projectPoint(point, bounds);
            return (
              <View
                key={`trail-${index}`}
                style={[
                  styles.trailDot,
                  { left: `${pos.left}%`, top: `${pos.top}%` },
                ]}
              />
            );
          })
        : null}

      {userLocation ? (
        (() => {
          const pos = projectPoint(userLocation, bounds);
          return (
            <View
              pointerEvents="none"
              style={[styles.userWrap, { left: `${pos.left}%`, top: `${pos.top}%` }]}
            >
              <View style={styles.userHalo}>
                <View style={styles.userDot} />
              </View>
              <View style={styles.userLabel}>
                <AppText variant="tiny" weight="semibold" color={colors.info}>
                  Anda
                </AppText>
              </View>
            </View>
          );
        })()
      ) : null}

      {cars.map((car, index) => {
        const pos = projectPoint(car, bounds);
        const labelAbove = index % 2 === 0;
        const color = STATUS_COLOR[car.status];
        return (
          <Pressable
            key={car.id}
            onPress={() => onPressCar?.(car.id)}
            disabled={!onPressCar}
            accessibilityRole={onPressCar ? "button" : undefined}
            accessibilityLabel={`${car.label ?? car.plate}, ${car.plate}`}
            hitSlop={6}
            style={[
              styles.pin,
              { left: `${pos.left}%`, top: `${pos.top}%` },
              labelAbove ? { transform: [{ translateX: -44 }, { translateY: -36 }] } : { transform: [{ translateX: -44 }, { translateY: -10 }] },
            ]}
          >
            {labelAbove ? (
              <>
                <View style={[styles.pinLabel, { backgroundColor: color }]}>
                  <AppText variant="tiny" weight="semibold" color="#FFFFFF" numberOfLines={1}>
                    {car.plate}
                  </AppText>
                </View>
                <View style={[styles.pinDot, { backgroundColor: color }]} />
              </>
            ) : (
              <>
                <View style={[styles.pinDot, { backgroundColor: color }]} />
                <View style={[styles.pinLabel, { backgroundColor: color }]}>
                  <AppText variant="tiny" weight="semibold" color="#FFFFFF" numberOfLines={1}>
                    {car.plate}
                  </AppText>
                </View>
              </>
            )}
          </Pressable>
        );
      })}

      {showCaption ? (
        <View style={styles.caption}>
          <Ionicons name="map-outline" size={12} color={colors.muted} />
          <AppText variant="tiny" color={colors.muted}>
            Peta skematik (pratinjau web)
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: colors.mapBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  parkA: {
    position: "absolute",
    width: 110,
    height: 70,
    borderRadius: 18,
    backgroundColor: "#D5E6C8",
    top: "8%",
    left: "6%",
  },
  parkB: {
    position: "absolute",
    width: 80,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#DCEAD0",
    bottom: "10%",
    right: "8%",
  },
  parkC: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#D5E6C8",
    top: "48%",
    left: "58%",
  },
  road: {
    position: "absolute",
    backgroundColor: colors.road,
    borderRadius: 4,
  },
  roadThin: {
    position: "absolute",
    backgroundColor: "#F8F4EC",
    height: 3,
  },
  roadH1: { left: "-5%", right: "-5%", top: "22%", height: 7, transform: [{ rotate: "-4deg" }] },
  roadH2: { left: "-5%", right: "-5%", top: "55%", height: 10, transform: [{ rotate: "3deg" }] },
  roadH3: { left: "-5%", right: "-5%", bottom: "14%", height: 6, transform: [{ rotate: "-2deg" }] },
  roadV1: { top: "-10%", bottom: "-10%", left: "26%", width: 8, transform: [{ rotate: "8deg" }] },
  roadV2: { top: "-10%", bottom: "-10%", right: "24%", width: 7, transform: [{ rotate: "-6deg" }] },
  roadD1: { top: "45%", left: "-20%", width: "140%", height: 6, transform: [{ rotate: "-28deg" }] },
  roadD2: { top: "62%", left: "-20%", width: "140%", height: 5, transform: [{ rotate: "26deg" }] },
  roadT1: { top: "38%", left: "-10%", width: "120%", transform: [{ rotate: "12deg" }] },
  roadT2: { top: "76%", left: "-10%", width: "120%", transform: [{ rotate: "-10deg" }] },
  river: {
    position: "absolute",
    top: "68%",
    left: "-15%",
    width: "130%",
    height: 12,
    backgroundColor: "#BFDCEB",
    borderRadius: 10,
    transform: [{ rotate: "-8deg" }],
  },
  trailDot: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: -3,
    marginTop: -3,
    backgroundColor: colors.primary,
  },
  pin: {
    position: "absolute",
    width: 88,
    alignItems: "center",
    gap: 2,
  },
  pinLabel: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    maxWidth: 88,
  },
  pinDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  userWrap: {
    position: "absolute",
    marginLeft: -12,
    marginTop: -12,
    alignItems: "center",
  },
  userHalo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(29, 78, 216, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  userDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.info,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  userLabel: {
    backgroundColor: "#FFFFFF",
    borderRadius: radius.full,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginTop: 1,
  },
  caption: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.88)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
});
