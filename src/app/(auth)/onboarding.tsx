import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TopBarBrand } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { AppText } from "@/components/ui/AppText";
import { LOGO_IMAGE, ONBOARDING_IMAGES } from "@/constants/images";
import { colors, radius } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

const SLIDES = [
  {
    title: "Kelola armada",
    description: "Pantau status mobil tersedia, sedang disewa, dan servis dalam satu aplikasi.",
  },
  {
    title: "Booking & Pembayaran",
    description: "Catat jadwal sewa, serah-terima mobil, dan pembayaran di satu tempat.",
  },
  {
    title: "Lacak mobil real-time",
    description: "Lihat posisi armada langsung di peta, kapan pun Anda butuh.",
  },
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useApp();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    completeOnboarding();
    router.replace("/masuk");
  };

  return (
    <Screen
      contentStyle={{ gap: 0, paddingBottom: 8 }}
      footer={
        <View style={{ gap: 10 }}>
          <Button
            label={isLast ? "Mulai" : "Lanjut"}
            iconRight="arrow-forward"
            size="lg"
            onPress={() => (isLast ? finish() : setIndex((i) => i + 1))}
          />
          {index > 0 ? (
            <Button
              label="Kembali"
              variant="outline"
              size="lg"
              onPress={() => setIndex((i) => Math.max(0, i - 1))}
            />
          ) : null}
        </View>
      }
    >
      <TopBarBrand
        right={
          <Pressable
            onPress={finish}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Lewati onboarding"
          >
            <AppText variant="bodyStrong" color={colors.muted}>
              Lewati
            </AppText>
          </Pressable>
        }
      />

      <View style={{ height: 36 }} />

      <Card style={styles.heroCard} padded={false}>
        <View style={styles.imageBox}>
          <Image
            source={ONBOARDING_IMAGES[index]}
            style={styles.image}
            contentFit="contain"
            transition={150}
          />
        </View>
        <View style={{ paddingHorizontal: 18, paddingBottom: 26, paddingTop: 20 }}>
          <AppText variant="display" align="center">
            {slide.title}
          </AppText>
          <AppText
            variant="body"
            color={colors.muted}
            align="center"
            style={{ marginTop: 10, paddingHorizontal: 6 }}
          >
            {slide.description}
          </AppText>
        </View>
      </Card>

      <View style={styles.dots} accessibilityLabel={`Slide ${index + 1} dari ${SLIDES.length}`}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i === index ? styles.dotActive : null]}
          />
        ))}
      </View>

      <View style={styles.brandFooter}>
        <Image source={LOGO_IMAGE} style={{ width: 20, height: 20 }} contentFit="contain" />
        <AppText variant="caption" color={colors.subtle}>
          RentalKu · Kelola rental Anda lebih rapi
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radius.xxl,
    padding: 10,
  },
  imageBox: {
    width: "100%",
    height: 268,
    borderRadius: radius.lg + 2,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "94%",
    height: "94%",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 22,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  brandFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 28,
  },
});
