import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, shadows, spacing } from "../theme/tokens";

type DatePickerFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumDate?: string;
  maximumDate?: string;
};

const weekdays = ["S", "M", "T", "W", "T", "F", "S"];

export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}

function monthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function monthLabel(date: Date) {
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default function DatePickerField({ label, value, onChange, minimumDate, maximumDate }: DatePickerFieldProps) {
  const [visible, setVisible] = useState(false);
  const selectedDate = parseIsoDate(value);
  const lowerBound = minimumDate ? parseIsoDate(minimumDate) : null;
  const upperBound = maximumDate ? parseIsoDate(maximumDate) : null;
  const [displayMonth, setDisplayMonth] = useState(monthStart(selectedDate ?? new Date()));

  useEffect(() => {
    if (visible) setDisplayMonth(monthStart(selectedDate ?? new Date()));
  }, [visible, value]);

  const days = useMemo(() => {
    const first = monthStart(displayMonth);
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return [...Array<null>(first.getDay()).fill(null),
      ...Array.from({ length: count }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index + 1))];
  }, [displayMonth]);

  const previousMonth = new Date(displayMonth.getFullYear(), displayMonth.getMonth() - 1, 1);
  const nextMonth = new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 1);
  const previousDisabled = Boolean(lowerBound
    && new Date(previousMonth.getFullYear(), previousMonth.getMonth() + 1, 0) < lowerBound);
  const nextDisabled = Boolean(upperBound
    && nextMonth > monthStart(upperBound));

  function chooseDate(date: Date) {
    const isoDate = toIsoDate(date);
    if ((minimumDate && isoDate < minimumDate) || (maximumDate && isoDate > maximumDate)) return;
    onChange(isoDate);
    setVisible(false);
  }

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value || "Choose date"}`}
          onPress={() => setVisible(true)}
          style={styles.dateButton}
        >
          <Text style={[styles.dateText, !value && styles.placeholder]}>{selectedDate
            ? selectedDate.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
            : "Choose date"}</Text>
          <Text style={styles.calendarIcon}>▦</Text>
        </Pressable>
      </View>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close date picker" onPress={() => setVisible(false)} style={StyleSheet.absoluteFill} />
          <View style={styles.calendar}>
            <View style={styles.modalHeader}>
              <View style={styles.heading}>
                <Text style={styles.modalTitle}>{label}</Text>
                <Text style={styles.month}>{monthLabel(displayMonth)}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close date picker" onPress={() => setVisible(false)} style={styles.closeButton}>
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>
            <View style={styles.monthControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                disabled={previousDisabled}
                onPress={() => setDisplayMonth(previousMonth)}
                style={[styles.monthButton, previousDisabled && styles.disabled]}
              >
                <Text style={styles.monthArrow}>‹</Text>
              </Pressable>
              <Text style={styles.monthControlLabel}>{monthLabel(displayMonth)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                disabled={nextDisabled}
                onPress={() => setDisplayMonth(nextMonth)}
                style={[styles.monthButton, nextDisabled && styles.disabled]}
              >
                <Text style={styles.monthArrow}>›</Text>
              </Pressable>
            </View>
            <View style={styles.grid}>
              {weekdays.map((day, index) => (
                <View key={`${day}-${index}`} style={styles.cell}>
                  <Text style={styles.weekday}>{day}</Text>
                </View>
              ))}
              {days.map((day, index) => {
                if (!day) return <View key={`empty-${index}`} style={styles.cell} />;
                const isoDate = toIsoDate(day);
                const disabled = Boolean((minimumDate && isoDate < minimumDate)
                  || (maximumDate && isoDate > maximumDate));
                const selected = isoDate === value;
                return (
                  <View key={isoDate} style={styles.cell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={day.toLocaleDateString()}
                      accessibilityState={{ selected, disabled }}
                      disabled={disabled}
                      onPress={() => chooseDate(day)}
                      style={[styles.dayButton, selected && styles.selectedDay, disabled && styles.disabled]}
                    >
                      <Text style={[styles.dayText, selected && styles.selectedDayText, disabled && styles.disabledDayText]}>
                        {day.getDate()}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setVisible(false)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, marginBottom: spacing.md },
  label: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginBottom: spacing.xs },
  dateButton: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dateText: { color: colors.text, fontSize: 14 },
  placeholder: { color: colors.textMuted },
  calendarIcon: { color: colors.purple, fontSize: 19, fontWeight: "800" },
  overlay: { flex: 1, backgroundColor: "rgba(41,35,51,0.42)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  calendar: { width: "100%", maxWidth: 380, borderRadius: radii.xl, backgroundColor: colors.cream, padding: spacing.lg, ...shadows.card },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { flex: 1 },
  modalTitle: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  month: { color: colors.text, fontSize: 22, fontWeight: "900", marginTop: 3 },
  closeButton: { width: 36, height: 36, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center" },
  closeText: { color: colors.purpleDeep, fontSize: 25, lineHeight: 28 },
  monthControls: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.md, marginBottom: spacing.sm },
  monthButton: { width: 38, height: 38, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  monthArrow: { color: colors.purple, fontSize: 28, lineHeight: 32 },
  monthControlLabel: { color: colors.purpleDeep, fontSize: 14, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  weekday: { color: colors.textMuted, fontSize: 11, fontWeight: "800" },
  dayButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  selectedDay: { backgroundColor: colors.purple },
  dayText: { color: colors.text, fontSize: 13, fontWeight: "600" },
  selectedDayText: { color: colors.white, fontWeight: "900" },
  disabled: { opacity: 0.35 },
  disabledDayText: { color: colors.textMuted },
  cancelButton: { alignSelf: "flex-end", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginTop: spacing.sm },
  cancelText: { color: colors.purple, fontSize: 13, fontWeight: "900" }
});
