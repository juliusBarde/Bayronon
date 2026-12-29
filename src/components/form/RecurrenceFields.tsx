import type { ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import type { Obligation, ObligationRecurrence, Weekday } from '../../models';
import { useThemeStore } from '../../store/themeStore';
import { colors } from '../../theme/colors';
import { MONTH_NAMES, WEEKDAY_NAMES } from '../../utils/recurrence';

const FREQUENCY_OPTIONS: { value: ObligationRecurrence['type']; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

// February includes the 29th because the year isn't part of a yearly schedule.
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Holds every frequency's selection so switching between them doesn't lose input. */
export interface RecurrenceDraft {
  type: ObligationRecurrence['type'];
  weekday: Weekday;
  dayOfMonth: number;
  yearlyMonth: number;
  /** Null after switching to a month that doesn't have the selected day. */
  yearlyDay: number | null;
}

/** Defaults every frequency to the current local date. */
export function createRecurrenceDraft(now: Date = new Date()): RecurrenceDraft {
  return {
    type: 'monthly',
    weekday: now.getDay() as Weekday,
    dayOfMonth: now.getDate(),
    yearlyMonth: now.getMonth() + 1,
    yearlyDay: now.getDate(),
  };
}

/** Fills the draft from a saved schedule. Legacy rows take their missing day from defaultDate. */
export function toRecurrenceDraft(
  recurrence: NonNullable<Obligation['recurrence']>,
  defaultDate: Date,
): RecurrenceDraft {
  const draft = createRecurrenceDraft(defaultDate);
  switch (recurrence.type) {
    case 'legacy':
      return { ...draft, type: recurrence.frequency };
    case 'daily':
      return { ...draft, type: 'daily' };
    case 'weekly':
      return { ...draft, type: 'weekly', weekday: recurrence.weekday };
    case 'monthly':
      return { ...draft, type: 'monthly', dayOfMonth: recurrence.dayOfMonth };
    case 'yearly':
      return { ...draft, type: 'yearly', yearlyMonth: recurrence.month, yearlyDay: recurrence.dayOfMonth };
  }
}

/** Returns null when the yearly day still needs a selection. */
export function toRecurrence(draft: RecurrenceDraft): ObligationRecurrence | null {
  switch (draft.type) {
    case 'daily':
      return { type: 'daily' };
    case 'weekly':
      return { type: 'weekly', weekday: draft.weekday };
    case 'monthly':
      return { type: 'monthly', dayOfMonth: draft.dayOfMonth };
    case 'yearly':
      return draft.yearlyDay === null
        ? null
        : { type: 'yearly', month: draft.yearlyMonth, dayOfMonth: draft.yearlyDay };
  }
}

interface RecurrenceFieldsProps {
  enabled: boolean;
  /** Null until recurrence is first turned on. */
  draft: RecurrenceDraft | null;
  onEnabledChange: (enabled: boolean) => void;
  onDraftChange: (draft: RecurrenceDraft) => void;
  /** One-time date field, shown under the toggle while recurrence is off. */
  children: ReactNode;
}

export default function RecurrenceFields({
  enabled,
  draft,
  onEnabledChange,
  onDraftChange,
  children,
}: RecurrenceFieldsProps) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;

  return (
    <View className="mt-3 rounded-2xl border px-3" style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Set as recurring Obligation"
        accessibilityState={{ checked: enabled }}
        aria-checked={enabled}
        className="flex-row items-center px-1 py-3"
        onPress={() => {
          Keyboard.dismiss();
          onEnabledChange(!enabled);
        }}
      >
        <View
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: enabled ? theme.accent : theme.elevated }}
        >
          <MaterialIcons name="repeat" size={20} color={enabled ? '#FFFFFF' : theme.textSecondary} />
        </View>
        <Text className="mx-3 flex-1 text-[14px] font-semibold" style={{ color: theme.text }}>
          Set as recurring Obligation
        </Text>
        <View style={[styles.track, { backgroundColor: enabled ? theme.accent : theme.textTertiary }]}>
          <Animated.View
            style={[
              styles.thumb,
              {
                transform: [{ translateX: enabled ? 20 : 0 }],
                transitionProperty: 'transform',
                transitionDuration: 160,
              },
            ]}
          />
        </View>
      </Pressable>

      {!enabled && (
        <View className="px-1">
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {children}
        </View>
      )}

      {enabled && draft && (
        <View className="pb-3">
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Repeats"
            className="flex-row flex-wrap rounded-xl border p-1"
            style={{ backgroundColor: theme.background, borderColor: theme.border }}
          >
            {FREQUENCY_OPTIONS.map((option) => (
              <Choice
                key={option.value}
                label={option.label}
                selected={draft.type === option.value}
                style={styles.frequency}
                onPress={() => {
                  Keyboard.dismiss();
                  onDraftChange({ ...draft, type: option.value });
                }}
              />
            ))}
          </View>

          {draft.type === 'weekly' && (
            <ScheduleSection title="Repeats every">
              <View accessibilityRole="radiogroup" accessibilityLabel="Day of the week" className="flex-row flex-wrap">
                {WEEKDAY_NAMES.map((name, index) => (
                  <View key={name} style={styles.dayCell}>
                    <Choice
                      label={name[0]}
                      accessibilityLabel={name}
                      selected={draft.weekday === index}
                      outlined
                      style={styles.day}
                      onPress={() => onDraftChange({ ...draft, weekday: index as Weekday })}
                    />
                  </View>
                ))}
              </View>
            </ScheduleSection>
          )}

          {draft.type === 'monthly' && (
            <ScheduleSection title="Day of the month" hint="Shorter months use their last day.">
              <DayGrid
                label="Day of the month"
                days={31}
                selected={draft.dayOfMonth}
                onSelect={(dayOfMonth) => onDraftChange({ ...draft, dayOfMonth })}
              />
            </ScheduleSection>
          )}

          {draft.type === 'yearly' && (
            <YearlyFields
              month={draft.yearlyMonth}
              day={draft.yearlyDay}
              onChange={(yearlyMonth, yearlyDay) => onDraftChange({ ...draft, yearlyMonth, yearlyDay })}
            />
          )}
        </View>
      )}
    </View>
  );
}

interface ChoiceProps {
  label: string;
  accessibilityLabel?: string;
  selected: boolean;
  outlined?: boolean;
  style: object;
  onPress: () => void;
}

function Choice({ label, accessibilityLabel = label, selected, outlined = false, style, onPress }: ChoiceProps) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const selectedText = isDark ? theme.incomeColor : theme.accent;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      style={[
        style,
        { backgroundColor: selected ? `${theme.accent}26` : outlined ? theme.background : 'transparent' },
        outlined && { borderWidth: 1, borderColor: selected ? theme.accent : theme.border },
      ]}
      onPress={onPress}
    >
      <Text
        className={`text-[13px] ${selected ? 'font-bold' : 'font-semibold'}`}
        style={{ color: selected ? selectedText : theme.textSecondary }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function ScheduleSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;

  return (
    <View className="mt-3">
      <Text className="mb-1.5 ml-1 text-[13px] font-medium" style={{ color: theme.text }}>{title}</Text>
      {children}
      {hint && (
        <Text className="ml-1 mt-1.5 text-[12px]" style={{ color: theme.textSecondary }}>{hint}</Text>
      )}
    </View>
  );
}

interface DayGridProps {
  label: string;
  days: number;
  selected: number | null;
  onSelect: (day: number) => void;
}

function DayGrid({ label, days, selected, onSelect }: DayGridProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row flex-wrap">
      {Array.from({ length: days }, (_, index) => index + 1).map((day) => (
        <View key={day} style={styles.dayCell}>
          <Choice
            label={String(day)}
            accessibilityLabel={`Day ${day}`}
            selected={selected === day}
            outlined
            style={styles.day}
            onPress={() => onSelect(day)}
          />
        </View>
      ))}
    </View>
  );
}

interface YearlyFieldsProps {
  month: number;
  day: number | null;
  onChange: (month: number, day: number | null) => void;
}

function YearlyFields({ month, day, onChange }: YearlyFieldsProps) {
  const monthName = MONTH_NAMES[month - 1];
  let hint = 'Choose a day.';
  if (day !== null) {
    hint = month === 2 && day === 29
      ? 'Repeats every February 29, or February 28 in non-leap years.'
      : `Repeats every ${monthName} ${day}.`;
  }

  return (
    <>
      <ScheduleSection title="Month">
        <View accessibilityRole="radiogroup" accessibilityLabel="Month" className="flex-row flex-wrap">
          {MONTH_NAMES.map((name, index) => (
            <View key={name} style={styles.monthCell}>
              <Choice
                label={name.slice(0, 3)}
                accessibilityLabel={name}
                selected={month === index + 1}
                outlined
                style={styles.day}
                onPress={() => onChange(index + 1, day !== null && day <= DAYS_IN_MONTH[index] ? day : null)}
              />
            </View>
          ))}
        </View>
      </ScheduleSection>
      <ScheduleSection title={`Day in ${monthName}`} hint={hint}>
        <DayGrid
          label={`Day in ${monthName}`}
          days={DAYS_IN_MONTH[month - 1]}
          selected={day}
          onSelect={(selectedDay) => onChange(month, selectedDay)}
        />
      </ScheduleSection>
    </>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  frequency: {
    flexGrow: 1,
    minWidth: '24%',
    minHeight: 44,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  // Seven per row, like a calendar; wraps instead of shrinking below a usable size.
  dayCell: {
    flexBasis: '14.28%',
    minWidth: 36,
    padding: 2,
  },
  monthCell: {
    flexBasis: '25%',
    padding: 2,
  },
  day: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
});
