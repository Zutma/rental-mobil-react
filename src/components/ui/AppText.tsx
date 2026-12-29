import { Text, type TextProps } from "react-native";

import { colors, font } from "@/constants/theme";

type Variant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "title"
  | "body"
  | "bodyStrong"
  | "small"
  | "smallStrong"
  | "caption"
  | "label"
  | "tiny";

const variantStyles = {
  display: { fontFamily: font.extrabold, fontSize: 28, lineHeight: 36 },
  h1: { fontFamily: font.extrabold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: font.bold, fontSize: 20, lineHeight: 28 },
  h3: { fontFamily: font.bold, fontSize: 16, lineHeight: 23 },
  title: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 21 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 14, lineHeight: 21 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 19 },
  smallStrong: { fontFamily: font.semibold, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 17 },
  label: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16 },
  tiny: { fontFamily: font.medium, fontSize: 11, lineHeight: 15 },
} as const;

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  align?: "left" | "center" | "right";
  weight?: keyof typeof font;
}

export function AppText({
  variant = "body",
  color = colors.text,
  align,
  weight,
  style,
  ...rest
}: AppTextProps) {
  const base = variantStyles[variant];
  return (
    <Text
      {...rest}
      style={[
        base,
        { color },
        align ? { textAlign: align } : null,
        weight ? { fontFamily: font[weight] } : null,
        style,
      ]}
    />
  );
}
