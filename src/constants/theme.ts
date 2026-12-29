export const colors = {
  bg: "#FAF7F2",
  surface: "#FFFFFF",
  surfaceWarm: "#F6F1EA",
  primary: "#F47B2E",
  primaryPressed: "#E06A1F",
  primaryDark: "#9D4400",
  tint: "#FFEDE6",
  tintStrong: "#FFE0D1",
  text: "#1F2328",
  muted: "#5B5F64",
  subtle: "#8A8F94",
  border: "#F0EBE3",
  borderStrong: "#E3DCD2",
  success: "#15803D",
  successBg: "#DCFCE7",
  warning: "#B45309",
  warningBg: "#FEF3C7",
  danger: "#DC2626",
  dangerBg: "#FEE2E2",
  info: "#1D4ED8",
  infoBg: "#DBEAFE",
  purple: "#6D28D9",
  purpleBg: "#EDE9FE",
  overlay: "rgba(31, 35, 40, 0.45)",
  mapBg: "#EAF1E4",
  road: "#FFFFFF",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const font = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
};

export const shadow = {
  shadowColor: "#1F2328",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 10,
  elevation: 2,
};

export const shadowStrong = {
  shadowColor: "#1F2328",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.12,
  shadowRadius: 18,
  elevation: 6,
};

export const statusTones = {
  car: {
    tersedia: { bg: colors.successBg, fg: colors.success },
    disewa: { bg: colors.infoBg, fg: colors.info },
    servis: { bg: colors.warningBg, fg: colors.warning },
    arsip: { bg: "#EEF0F2", fg: colors.muted },
  },
  booking: {
    menunggu_bayar: { bg: colors.warningBg, fg: colors.warning },
    akan_datang: { bg: colors.infoBg, fg: colors.info },
    sedang_berjalan: { bg: colors.tint, fg: colors.primaryDark },
    selesai: { bg: colors.successBg, fg: colors.success },
    batal: { bg: colors.dangerBg, fg: colors.danger },
  },
  payment: {
    belum_bayar: { bg: colors.dangerBg, fg: colors.danger },
    dp: { bg: colors.warningBg, fg: colors.warning },
    lunas: { bg: colors.successBg, fg: colors.success },
    refund: { bg: colors.purpleBg, fg: colors.purple },
  },
} as const;
