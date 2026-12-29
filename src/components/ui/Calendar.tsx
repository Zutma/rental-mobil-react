import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { monthMatrix, sameDay, startOfDay, startOfMonth } from "@/domain/date";
import {
  DAYS_SHORT,
  formatMonthYear,
} from "@/domain/format";

import { AppText } from "./AppText";
import { IconButton } from "./Button";

export function Calendar({
  selectedStart,
  selectedEnd,
  onSelectDate,
  minDate,
  maxDate,
  anchor,
}: {
  selectedStart?: string | Date;
  selectedEnd?: string | Date;
  onSelectDate: (date: Date) => void;
  minDate?: string | Date;
  maxDate?: string | Date;
  anchor?: string | Date;
}) {
  const seed = selectedStart ?? anchor ?? selectedEnd ?? new Date();
  const [month, setMonth] = useState(() => startOfMonth(new Date(seed)));

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const cells = monthMatrix(year, monthIndex);
  const today = new Date();

  const shiftMonth = (delta: number) => {
    setMonth(new Date(year, monthIndex + delta, 1));
  };

  const isDisabled = (date: Date) => {
    const t = startOfDay(date).getTime();
    if (minDate && t < startOfDay(minDate).getTime()) return true;
    if (maxDate && t > startOfDay(maxDate).getTime()) return true;
    return false;
  };

  const isInRange = (date: Date) => {
    if (!selectedStart || !selectedEnd) return false;
    const t = startOfDay(date).getTime();
    const a = startOfDay(selectedStart).getTime();
    const b = startOfDay(selectedEnd).getTime();
    return t > a && t < b;
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <IconButton
          icon="chevron-back"
          size={34}
          onPress={() => shiftMonth(-1)}
          accessibilityLabel="Bulan sebelumnya"
        />
        <AppText variant="title">{formatMonthYear(month)}</AppText>
        <IconButton
          icon="chevron-forward"
          size={34}
          onPress={() => shiftMonth(1)}
          accessibilityLabel="Bulan berikutnya"
        />
      </View>
      <View style={styles.weekRow}>
        {DAYS_SHORT.map((day, i) => (
          <View key={day} style={styles.weekCell}>
            <AppText
              variant="tiny"
              weight="semibold"
              color={i === 0 ? colors.danger : colors.muted}
            >
              {day}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((date, index) => {
          if (!date) {
            return <View key={`empty-${index}`} style={styles.dayCell} />;
          }
          const disabled = isDisabled(date);
          const isStart = selectedStart ? sameDay(date, selectedStart) : false;
          const isEnd = selectedEnd ? sameDay(date, selectedEnd) : false;
          const isSingleDayRange =
            Boolean(selectedStart && selectedEnd) &&
            sameDay(selectedStart as string | Date, selectedEnd as string | Date);
          const endpoint = isStart || isEnd;
          const between = isInRange(date);
          const isToday = sameDay(date, today);

          return (
            <View
              key={date.toISOString()}
              style={[
                styles.dayCell,
                between ? styles.dayBetween : null,
                isStart && !isSingleDayRange ? styles.dayStartHalf : null,
                isEnd && !isSingleDayRange ? styles.dayEndHalf : null,
              ]}
            >
              <Pressable
                onPress={() => !disabled && onSelectDate(date)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`Pilih tanggal ${date.getDate()}`}
                accessibilityState={{ disabled, selected: endpoint }}
                style={[
                  styles.dayCircle,
                  endpoint ? styles.daySelected : null,
                  isToday && !endpoint ? styles.dayToday : null,
                  disabled ? { opacity: 0.28 } : null,
                ]}
              >
                <AppText
                  variant="smallStrong"
                  color={endpoint ? colors.text : colors.text}
                >
                  {date.getDate()}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  weekRow: {
    flexDirection: "row",
  },
  weekCell: {
    width: `${100 / 7}%`,
    alignItems: "center",
    paddingVertical: 6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 3,
  },
  dayBetween: {
    backgroundColor: colors.tint,
  },
  dayStartHalf: {
    borderTopLeftRadius: radius.full,
    borderBottomLeftRadius: radius.full,
    backgroundColor: colors.tint,
  },
  dayEndHalf: {
    borderTopRightRadius: radius.full,
    borderBottomRightRadius: radius.full,
    backgroundColor: colors.tint,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
});
