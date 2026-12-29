import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import EditObligationSheet from '../components/EditObligationSheet';
import ObligationActionModal from '../components/ObligationActionModal';
import { useThemeStore } from '../store/themeStore';
import { useObligationsStore } from '../store/obligationsStore';
import { colors } from '../theme/colors';
import { OBLIGATION_CATEGORIES } from '../utils/category';
import { CATEGORY_ICONS, SUBCATEGORY_ICONS } from '../components/form/categoryIcons';
import type { Obligation } from '../models';
import { formatCents } from '../utils/amount';
import { getEffectiveDueDate } from '../utils/recurrence';

function timingLabel(obligation: Obligation): string {
  const { recurrence } = obligation;
  const date = getEffectiveDueDate(obligation);

  if (!recurrence) {
    return date ? `Due ${date}` : 'No due date';
  }
  if (recurrence.type === 'legacy') {
    return `${date ? `Due ${date} · ` : ''}Repeats ${recurrence.frequency}`;
  }
  return `Next due ${date} · Repeats ${recurrence.type}`;
}

export default function ObligationsScreen() {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const obligations = useObligationsStore((s) => s.obligations);
  const isLoading = useObligationsStore((s) => s.isLoading);
  const error = useObligationsStore((s) => s.error);
  const load = useObligationsStore((s) => s.load);
  const [selected, setSelected] = useState<Obligation | null>(null);
  const [editing, setEditing] = useState<Obligation | null>(null);
  const editSheetRef = useRef<BottomSheetModal>(null);

  useEffect(() => {
    if (editing) {
      editSheetRef.current?.present();
    }
  }, [editing]);

  useFocusEffect(
    useCallback(() => {
      void load();
      // Next due dates move with the calendar, so refresh when the app is reopened on a later day.
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          void load();
        }
      });
      return () => subscription.remove();
    }, [load]),
  );

  return (
    <>
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 }}
    >
      <Text className="mb-4 text-[22px] font-bold" style={{ color: theme.text }}>
        Your obligations
      </Text>

      {error && (
        <View className="mb-4 rounded-2xl border p-4" style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}>
          <Text accessibilityRole="alert" className="text-[14px]" style={{ color: '#EF4444' }}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            className="mt-3 self-start rounded-xl px-4 py-2"
            style={{ backgroundColor: theme.elevated }}
            onPress={() => void load()}
          >
            <Text className="text-[13px] font-semibold" style={{ color: theme.text }}>
              Retry
            </Text>
          </Pressable>
        </View>
      )}

      {isLoading && obligations.length === 0 && (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator color={theme.accent} />
        </View>
      )}

      {!isLoading && !error && obligations.length === 0 && (
        <View className="flex-1 items-center justify-center py-12">
          <MaterialIcons name="account-balance-wallet" size={40} color={theme.textTertiary} />
          <Text className="mt-3 text-[15px] font-semibold" style={{ color: theme.text }}>
            No obligations saved yet
          </Text>
          <Text className="mt-1 text-center text-[13px]" style={{ color: theme.textSecondary }}>
            Add an obligation and it will appear here.
          </Text>
        </View>
      )}

      {obligations.map((obligation) => {
        const category = OBLIGATION_CATEGORIES.find((item) => item.value === obligation.category);
        const categoryIcon = CATEGORY_ICONS[obligation.category];
        const iconName = obligation.subcategory
          ? SUBCATEGORY_ICONS[obligation.subcategory]
          : categoryIcon.name;

        return (
          <Pressable
            key={obligation.id}
            accessibilityRole="button"
            accessibilityHint="Opens edit and delete options"
            className="mb-3 flex-row items-center rounded-2xl border p-4 active:opacity-70"
            style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}
            onPress={() => setSelected(obligation)}
          >
            <View
              className="mr-3 h-11 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: `${categoryIcon.color}26` }}
            >
              <MaterialIcons name={iconName} size={21} color={categoryIcon.color} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[15px] font-semibold" numberOfLines={1} style={{ color: theme.text }}>
                {obligation.name}
              </Text>
              <Text className="mt-0.5 text-[12px]" numberOfLines={1} style={{ color: theme.textSecondary }}>
                {category?.label ?? obligation.category}
                {obligation.subcategory ? ` · ${obligation.subcategory}` : ''}
              </Text>
              <Text className="mt-1 text-[11px]" style={{ color: theme.textTertiary }}>
                {timingLabel(obligation)}
              </Text>
            </View>
            <Text className="ml-3 text-[15px] font-bold" style={{ color: theme.text }}>
              ₱{formatCents(obligation.amountCents)}
            </Text>
            <MaterialIcons name="more-vert" size={20} color={theme.textTertiary} style={{ marginLeft: 4, marginRight: -6 }} />
          </Pressable>
        );
      })}
    </ScrollView>

    {selected && (
      <ObligationActionModal
        obligation={selected}
        onEdit={() => {
          setSelected(null);
          setEditing(selected);
        }}
        onClose={() => setSelected(null)}
      />
    )}
    {editing && (
      <EditObligationSheet
        key={editing.id}
        ref={editSheetRef}
        obligation={editing}
        onClose={() => editSheetRef.current?.dismiss()}
        onDismiss={() => setEditing(null)}
      />
    )}
    </>
  );
}
