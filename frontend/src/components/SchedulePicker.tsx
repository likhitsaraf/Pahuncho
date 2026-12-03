// Schedule-for-later picker: weekday, date (quick chips + calendar), hour / minute / AM-PM, live summary.
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { colors, radius, spacing } from "../theme";
import { Button, Chip, Icon, Sheet, styles } from "../ui";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
export const MIN_LEAD_MIN = 30;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
export const fmtSchedule = (d: Date) =>
  d.toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

export function SchedulePicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [calOpen, setCalOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = startOfDay(new Date());
  const hour12 = value.getHours() % 12 === 0 ? 12 : value.getHours() % 12;
  const pm = value.getHours() >= 12;

  const setDate = (d: Date) => {
    const n = new Date(value);
    n.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
    onChange(n);
  };
  const setTime = (h12: number, min: number, isPm: boolean) => {
    const n = new Date(value);
    n.setHours((h12 % 12) + (isPm ? 12 : 0), min, 0, 0);
    onChange(n);
  };
  const pickWeekday = (dow: number) => {
    const d = new Date(today);
    let add = (dow - d.getDay() + 7) % 7;
    const candidate = new Date(d.getTime() + add * 86400000);
    candidate.setHours(value.getHours(), value.getMinutes());
    if (candidate.getTime() < Date.now() + MIN_LEAD_MIN * 60000) add += 7;
    setDate(new Date(d.getTime() + add * 86400000));
  };

  const grid = useMemo(() => {
    const first = new Date(month);
    const lead = first.getDay();
    const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month]);

  const tooSoon = value.getTime() < Date.now() + MIN_LEAD_MIN * 60000;
  const tomorrow = new Date(today.getTime() + 86400000);

  return (
    <View style={{ gap: spacing.sm }} testID="schedule-picker">
      <Text style={styles.label}>Day</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {WEEK_ORDER.map((dow) => (
          <Chip key={dow} testID={`schedule-weekday-${DAYS[dow].toLowerCase()}`} label={DAYS[dow]} active={value.getDay() === dow} onPress={() => pickWeekday(dow)} />
        ))}
      </ScrollView>

      <Text style={styles.label}>Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip testID="schedule-date-today" label="Today" active={sameDay(value, today)} onPress={() => setDate(today)} />
        <Chip testID="schedule-date-tomorrow" label="Tomorrow" active={sameDay(value, tomorrow)} onPress={() => setDate(tomorrow)} />
        <Chip testID="schedule-date-calendar" icon="calendar-month" label={!sameDay(value, today) && !sameDay(value, tomorrow) ? value.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Pick a date"}
          active={!sameDay(value, today) && !sameDay(value, tomorrow)} onPress={() => { setMonth(new Date(value.getFullYear(), value.getMonth(), 1)); setCalOpen(true); }} />
      </ScrollView>

      <Text style={styles.label}>Time</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <Chip key={h} testID={`schedule-hour-${h}`} label={String(h)} active={hour12 === h} onPress={() => setTime(h, value.getMinutes(), pm)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {MINUTES.map((m) => (
          <Chip key={m} testID={`schedule-minute-${m}`} label={`:${String(m).padStart(2, "0")}`} active={value.getMinutes() === m} onPress={() => setTime(hour12, m, pm)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Chip testID="schedule-am" label="AM" active={!pm} onPress={() => setTime(hour12, value.getMinutes(), false)} />
        <Chip testID="schedule-pm" label="PM" active={pm} onPress={() => setTime(hour12, value.getMinutes(), true)} />
      </View>

      <View testID="schedule-summary" style={{ backgroundColor: tooSoon ? "#FBE1E1" : colors.surfaceTertiary, borderRadius: radius.sm, padding: spacing.md, flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
        <Icon name={tooSoon ? "alert-circle-outline" : "calendar-check"} size={24} color={tooSoon ? colors.error : colors.brandPrimary} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "800", color: colors.onSurface }} testID="schedule-summary-text">Pickup on {fmtSchedule(value)}</Text>
          <Text style={{ fontSize: 12, color: tooSoon ? colors.error : colors.muted }}>
            {tooSoon ? `Choose a time at least ${MIN_LEAD_MIN} minutes from now.` : "You can change the day, date or time before confirming."}
          </Text>
        </View>
      </View>

      <Sheet visible={calOpen} onClose={() => setCalOpen(false)} title="Choose a date" testID="schedule-calendar-sheet">
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Pressable testID="calendar-prev-month" hitSlop={10} disabled={month <= new Date(today.getFullYear(), today.getMonth(), 1)}
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Icon name="chevron-left" size={28} color={month <= new Date(today.getFullYear(), today.getMonth(), 1) ? colors.borderStrong : colors.brandPrimary} />
          </Pressable>
          <Text style={styles.h2}>{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</Text>
          <Pressable testID="calendar-next-month" hitSlop={10} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Icon name="chevron-right" size={28} color={colors.brandPrimary} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <Text key={i} style={{ width: "14.28%", textAlign: "center", color: colors.muted, fontWeight: "700" }}>{d}</Text>
          ))}
          {grid.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={{ width: "14.28%", height: 44 }} />;
            const past = d < today;
            const sel = sameDay(d, value);
            return (
              <Pressable key={d.toISOString()} testID={`calendar-day-${d.getDate()}`} disabled={past} onPress={() => { setDate(d); setCalOpen(false); }}
                style={{ width: "14.28%", height: 44, alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: sel ? colors.brandPrimary : "transparent" }}>
                  <Text style={{ fontWeight: "700", color: sel ? colors.onBrandPrimary : past ? colors.borderStrong : colors.onSurface }}>{d.getDate()}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Button small variant="ghost" label="Close" onPress={() => setCalOpen(false)} />
      </Sheet>
    </View>
  );
}
