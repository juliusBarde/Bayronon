import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useThemeStore } from '../../store/themeStore';
import { colors } from '../../theme/colors';
import { OBLIGATION_CATEGORIES } from '../../utils/category';
import type { CategorySelection } from '../../utils/category';
import { addThousandsSeparators, getAmountCaret, sanitizeAmount } from '../../utils/amount';
import { getDefaultPaymentPriority } from '../../utils/paymentPriority';
import { formatLocalDate } from '../../utils/recurrence';
import type { AmountVariability, NewObligation, Obligation, ObligationTiming, PaymentPriority } from '../../models';
import { useObligationsStore } from '../../store/obligationsStore';
import { CATEGORY_ICONS, SUBCATEGORY_ICONS } from './categoryIcons';
import CategoryPickerSheet from './CategoryPickerSheet';
import RecurrenceFields, { createRecurrenceDraft, toRecurrence, toRecurrenceDraft } from './RecurrenceFields';
import type { RecurrenceDraft } from './RecurrenceFields';

const AMOUNT_VARIABILITY_OPTIONS: { value: AmountVariability; label: string }[] = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'variable', label: 'Variable' },
];

const PAYMENT_PRIORITY_OPTIONS: {
  value: PaymentPriority;
  label: string;
  description: string;
  icon: 'priority-high' | 'schedule' | 'event-available';
  color: string;
}[] = [
  {
    value: 'cannot_delay',
    label: 'No',
    description: 'Must be paid by the due date',
    icon: 'priority-high',
    color: '#EF4444',
  },
  {
    value: 'late_fee',
    label: 'Yes, with a fee',
    description: 'Paying late costs extra',
    icon: 'schedule',
    color: '#F59E0B',
  },
  {
    value: 'can_delay',
    label: 'Yes, no fee',
    description: 'Safe to move if money is tight',
    icon: 'event-available',
    color: '#22C55E',
  },
];

type Field = 'amount' | 'name' | 'dueDate';

// BottomSheetTextInput throws on blur under react-native-web.
const Input = Platform.OS === 'web' ? TextInput : BottomSheetTextInput;

interface ObligationFormProps {
  /** Edits this obligation instead of adding one. Only read on mount. */
  obligation?: Obligation;
  onSaved: () => void;
}

function isValidDueDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
}

function parseDueDate(value: string): Date {
  if (isValidDueDate(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date();
}

// Browsers move the caret to the end when separators change the value, so put it back afterwards.
function keepWebAmountCaret(target: unknown): void {
  const input = target as HTMLInputElement;
  const formatted = addThousandsSeparators(sanitizeAmount(input.value));
  const caret = getAmountCaret(input.value, input.selectionStart ?? input.value.length, formatted);
  queueMicrotask(() => input.setSelectionRange(caret, caret));
}

// A one-time obligation can have no due date; otherwise the field starts on today.
function getInitialDueDate(obligation?: Obligation): string {
  if (obligation && (obligation.dueDate || !obligation.recurrence)) {
    return obligation.dueDate ?? '';
  }
  return formatLocalDate(new Date());
}

export default function ObligationForm({ obligation, onSaved }: ObligationFormProps) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const addObligation = useObligationsStore((s) => s.add);
  const updateObligation = useObligationsStore((s) => s.update);

  const [name, setName] = useState(obligation?.name ?? '');
  const [amount, setAmount] = useState(obligation ? (obligation.amountCents / 100).toFixed(2) : '');
  const [amountVariability, setAmountVariability] = useState<AmountVariability>(
    obligation?.amountVariability ?? 'fixed',
  );
  const [paymentPriorityOverride, setPaymentPriorityOverride] = useState<PaymentPriority | null>(
    obligation?.paymentPriority ?? null,
  );
  const [dueDate, setDueDate] = useState(() => getInitialDueDate(obligation));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selection, setSelection] = useState<CategorySelection | null>(
    obligation ? { category: obligation.category, subcategory: obligation.subcategory } : null,
  );
  const [isRecurring, setIsRecurring] = useState(Boolean(obligation?.recurrence));
  const [recurrenceDraft, setRecurrenceDraft] = useState<RecurrenceDraft | null>(() =>
    obligation?.recurrence
      ? toRecurrenceDraft(obligation.recurrence, parseDueDate(obligation.dueDate ?? ''))
      : null,
  );
  const [focused, setFocused] = useState<Field | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const categorySheetRef = useRef<BottomSheetModal>(null);
  const webDueDateRef = useRef<HTMLInputElement>(null);
  const selectedCategory = OBLIGATION_CATEGORIES.find((option) => option.value === selection?.category);
  const categoryIcon = CATEGORY_ICONS[selection?.category ?? 'other'];
  const categoryIconName = selection?.subcategory
    ? SUBCATEGORY_ICONS[selection.subcategory]
    : categoryIcon.name;
  const categoryLabel = selectedCategory
    ? `${selectedCategory.label}${selection?.subcategory ? ` › ${selection.subcategory}` : ''}`
    : 'Select category';
  const paymentPriority = paymentPriorityOverride ?? getDefaultPaymentPriority(selection);
  const saveLabel = obligation ? 'Save changes' : 'Save obligation';

  const surface = { backgroundColor: theme.card, borderColor: theme.cardBorder };
  const selectedOptionBackground = `${theme.accent}26`;
  const selectedOptionText = isDark ? theme.incomeColor : theme.accent;

  const inputProps = (field: Field) => ({
    placeholderTextColor: theme.textTertiary,
    selectionColor: theme.accent,
    onFocus: () => setFocused(field),
    onBlur: () => setFocused(null),
  });

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedAmount = amount.trim();
    const normalizedDueDate = dueDate.trim();

    if (!trimmedName) {
      setSaveError('Enter an obligation name.');
      return;
    }

    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(trimmedAmount)) {
      setSaveError('Enter a valid amount with up to 2 decimal places.');
      return;
    }

    const parsedAmount = Number(trimmedAmount);
    const amountCents = Math.round(parsedAmount * 100);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !Number.isSafeInteger(amountCents)) {
      setSaveError('Enter an amount greater than zero.');
      return;
    }

    if (!selection) {
      setSaveError('Select a category.');
      return;
    }

    let timing: ObligationTiming;
    if (isRecurring && recurrenceDraft) {
      const recurrence = toRecurrence(recurrenceDraft);
      if (!recurrence) {
        setSaveError('Select the day this repeats every year.');
        return;
      }
      timing = { dueDate: null, recurrence };
    } else {
      // A partly typed web date reports an empty value, so it would otherwise save as no due date.
      const isIncomplete = webDueDateRef.current?.validity.badInput ?? false;
      if (isIncomplete || (normalizedDueDate && !isValidDueDate(normalizedDueDate))) {
        setSaveError('Enter a complete due date, or clear it.');
        return;
      }
      timing = { dueDate: normalizedDueDate || null, recurrence: null };
    }

    const input: NewObligation = {
      name: trimmedName,
      amountCents,
      amountVariability,
      paymentPriority,
      category: selection.category,
      subcategory: selection.subcategory,
      ...timing,
    };

    setIsSaving(true);
    setSaveError(null);
    Keyboard.dismiss();

    try {
      if (obligation) {
        await updateObligation(obligation, input);
      } else {
        await addObligation(input);
      }
    } catch (error) {
      setSaveError(error instanceof Error ? `Unable to save obligation: ${error.message}` : 'Unable to save obligation.');
      return;
    } finally {
      setIsSaving(false);
    }

    if (obligation) {
      onSaved();
      return;
    }

    setName('');
    setAmount('');
    setAmountVariability('fixed');
    setPaymentPriorityOverride(null);
    setDueDate(formatLocalDate(new Date()));
    setShowDatePicker(false);
    setSelection(null);
    setIsRecurring(false);
    setRecurrenceDraft(null);
    onSaved();
  };

  const fieldIcon = (field: Field, icon: 'edit' | 'event') => (
    <View
      className="h-10 w-10 items-center justify-center rounded-full"
      style={{ backgroundColor: focused === field ? theme.accent : theme.elevated }}
    >
      <MaterialIcons name={icon} size={20} color={focused === field ? '#FFFFFF' : theme.textSecondary} />
    </View>
  );

  return (
    <>
    <View>
      <Text className="mb-2 text-[15px] font-bold" style={{ color: theme.text }}>Category *</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Select category"
        accessibilityValue={{ text: selectedCategory ? categoryLabel : 'No category selected' }}
        className="flex-row items-center rounded-2xl border px-4 py-3"
        style={surface}
        onPress={() => {
          Keyboard.dismiss();
          categorySheetRef.current?.present();
        }}
      >
        <View
          className="h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: `${categoryIcon.color}26` }}
        >
          <MaterialIcons name={categoryIconName} size={20} color={categoryIcon.color} />
        </View>
        <Text
          className="ml-3 flex-1 text-[14px] font-medium"
          style={{ color: selectedCategory ? theme.text : theme.textTertiary }}
        >
          {categoryLabel}
        </Text>
        <MaterialIcons name="chevron-right" size={20} color={theme.textTertiary} />
      </Pressable>

      <View
        className="mt-3 rounded-2xl border px-5 py-4"
        style={surface}
      >
        <Text className="text-[13px] font-medium" style={{ color: theme.text }}>Amount</Text>
        <View
          className="mt-2 flex-row items-center rounded-xl border px-3 py-2"
          style={{ borderColor: focused === 'amount' ? theme.accent : theme.border }}
        >
          <Text className="text-[24px] font-bold" style={{ color: theme.text }}>₱</Text>
          <Input
            {...inputProps('amount')}
            accessibilityLabel="Amount"
            style={[styles.amountInput, { color: theme.text }]}
            placeholder="0.00"
            keyboardType="decimal-pad"
            value={addThousandsSeparators(amount)}
            onChange={Platform.OS === 'web' ? (event) => keepWebAmountCaret(event.target) : undefined}
            onChangeText={(text) => {
              setAmount(sanitizeAmount(text));
              setSaveError(null);
            }}
          />
        </View>
        <View
          className="mt-3 flex-row rounded-xl border p-1"
          style={{ backgroundColor: theme.background, borderColor: theme.border }}
        >
          {AMOUNT_VARIABILITY_OPTIONS.map((option) => {
            const selected = amountVariability === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={`${option.label} amount`}
                accessibilityState={{ selected }}
                aria-selected={selected}
                className="flex-1 items-center rounded-lg py-2.5"
                style={{ backgroundColor: selected ? selectedOptionBackground : 'transparent' }}
                onPress={() => {
                  setAmountVariability(option.value);
                  setSaveError(null);
                }}
              >
                <Text
                  className="text-[13px] font-semibold"
                  style={{ color: selected ? selectedOptionText : theme.textSecondary }}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="mt-3 rounded-2xl border px-4" style={surface}>
        <View className="flex-row items-center py-3">
          {fieldIcon('name', 'edit')}
          <View className="ml-3 flex-1">
            <Text className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>Name</Text>
            <Input
              {...inputProps('name')}
              accessibilityLabel="Name"
              style={[styles.input, { color: theme.text }]}
              placeholder="e.g. MERALCO"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setSaveError(null);
              }}
            />
          </View>
        </View>
      </View>

      <RecurrenceFields
        enabled={isRecurring}
        draft={recurrenceDraft}
        onEnabledChange={(enabled) => {
          setIsRecurring(enabled);
          if (enabled) {
            setRecurrenceDraft((current) => current ?? createRecurrenceDraft());
          }
          setShowDatePicker(false);
          setSaveError(null);
        }}
        onDraftChange={(draft) => {
          setRecurrenceDraft(draft);
          setSaveError(null);
        }}
      >
        <View className="flex-row items-center py-3">
          {fieldIcon('dueDate', 'event')}
          <View className="ml-3 flex-1">
            <Text className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>Due date</Text>
            {Platform.OS === 'web' ? (
              <input
                ref={webDueDateRef}
                type="date"
                aria-label="Due date"
                max="9999-12-31"
                value={dueDate}
                onChange={(event) => {
                  setDueDate(event.currentTarget.value);
                  setSaveError(null);
                }}
                onClick={(event) => event.currentTarget.showPicker?.()}
                onFocus={() => setFocused('dueDate')}
                onBlur={() => setFocused(null)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '2px 0',
                  border: 0,
                  outline: 'none',
                  background: 'transparent',
                  color: dueDate ? theme.text : theme.textTertiary,
                  colorScheme: isDark ? 'dark' : 'light',
                  accentColor: theme.accent,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 15,
                  fontWeight: 600,
                }}
              />
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Select due date"
                  hitSlop={8}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text
                    style={[
                      styles.input,
                      { color: dueDate ? theme.text : theme.textTertiary },
                    ]}
                  >
                    {dueDate || 'Select date'}
                  </Text>
                </Pressable>
                {showDatePicker && (
                  <DateTimePicker
                    value={parseDueDate(dueDate)}
                    mode="date"
                    display="default"
                    onValueChange={(_, selectedDate) => {
                      setDueDate(formatLocalDate(selectedDate));
                      setSaveError(null);
                      setShowDatePicker(false);
                    }}
                    onDismiss={() => setShowDatePicker(false)}
                  />
                )}
              </>
            )}
          </View>
        </View>
      </RecurrenceFields>

      <View className="mb-3 mt-6">
        <Text className="text-[15px] font-bold" style={{ color: theme.text }}>Can this be paid late?</Text>
        {selectedCategory && paymentPriorityOverride === null && (
          <Text className="mt-1 text-[12px]" style={{ color: theme.textSecondary }}>
            {`Suggested for ${selection?.subcategory ?? selectedCategory.label}. You can change it.`}
          </Text>
        )}
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Can this be paid late?"
        className="rounded-2xl border p-1"
        style={surface}
      >
        {PAYMENT_PRIORITY_OPTIONS.map((option) => {
          const selected = paymentPriority === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={`${option.label}. ${option.description}`}
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              className="flex-row items-center rounded-xl px-3 py-2.5"
              style={{ backgroundColor: selected ? selectedOptionBackground : 'transparent' }}
              onPress={() => {
                setPaymentPriorityOverride(option.value);
                setSaveError(null);
              }}
            >
              <View
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: `${option.color}26` }}
              >
                <MaterialIcons name={option.icon} size={20} color={option.color} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-[14px] font-semibold" style={{ color: theme.text }}>
                  {option.label}
                </Text>
                <Text className="mt-0.5 text-[12px]" style={{ color: theme.textSecondary }}>
                  {option.description}
                </Text>
              </View>
              <MaterialIcons
                name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
                size={22}
                color={selected ? theme.accent : theme.textTertiary}
              />
            </Pressable>
          );
        })}
      </View>

      {saveError && (
        <Text accessibilityRole="alert" className="mt-3 text-[13px]" style={{ color: '#EF4444' }}>
          {saveError}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saveLabel}
        accessibilityState={{ disabled: isSaving }}
        className="mt-5 flex-row items-center justify-center rounded-2xl py-4"
        style={{ backgroundColor: theme.accent, opacity: isSaving ? 0.7 : 1 }}
        disabled={isSaving}
        onPress={() => void handleSave()}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text className="text-[15px] font-bold text-white">{saveLabel}</Text>
        )}
      </Pressable>
    </View>
    <CategoryPickerSheet
      ref={categorySheetRef}
      selection={selection}
      onSelect={(value) => {
        setSelection(value);
        setSaveError(null);
        Keyboard.dismiss();
        categorySheetRef.current?.dismiss();
      }}
      onClose={() => {
        Keyboard.dismiss();
        categorySheetRef.current?.dismiss();
      }}
    />
    </>
  );
}

// NativeWind's className doesn't reach BottomSheetTextInput, so inputs are styled here.
const styles = StyleSheet.create({
  amountInput: {
    flex: 1,
    minWidth: 0,
    marginLeft: 6,
    padding: 0,
    fontSize: 24,
    fontWeight: '700',
    outlineWidth: 0,
  },
  input: {
    width: '100%',
    paddingHorizontal: 0,
    paddingVertical: 2,
    fontSize: 15,
    fontWeight: '600',
    outlineWidth: 0,
  },
});
