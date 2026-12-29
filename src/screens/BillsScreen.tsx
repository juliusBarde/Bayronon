import { useCallback, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, SectionList, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import BillActionModal from '../components/BillActionModal';
import { CATEGORY_ICONS, SUBCATEGORY_ICONS } from '../components/form/categoryIcons';
import type { Bill } from '../models';
import { useObligationsStore } from '../store/obligationsStore';
import { useOccurrencesStore } from '../store/occurrencesStore';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../theme/colors';
import { formatCents } from '../utils/amount';
import { getBillKey, getUpcomingBills, groupBillsByMonth, UPCOMING_BILL_MONTHS } from '../utils/bills';
import { formatDisplayDate } from '../utils/recurrence';

const STATUS_STYLES: Record<Bill['status'], { label: string; color: string }> = {
  pending: { label: 'Pending', color: '#F59E0B' },
  paid: { label: 'Paid', color: '#22C55E' },
  skipped: { label: 'Skipped', color: '#94A3B8' },
};

export default function BillsScreen() {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const obligations = useObligationsStore((s) => s.obligations);
  const isLoadingObligations = useObligationsStore((s) => s.isLoading);
  const obligationsError = useObligationsStore((s) => s.error);
  const loadObligations = useObligationsStore((s) => s.load);
  const occurrences = useOccurrencesStore((s) => s.occurrences);
  const occurrencesError = useOccurrencesStore((s) => s.error);
  const loadOccurrences = useOccurrencesStore((s) => s.load);
  const [now, setNow] = useState(() => new Date());
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const refresh = useCallback(() => {
    setNow(new Date());
    void loadObligations();
    void loadOccurrences();
  }, [loadObligations, loadOccurrences]);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refresh();
        }
      });
      return () => subscription.remove();
    }, [refresh]),
  );

  const error = obligationsError ?? occurrencesError;
  const months = occurrences ? groupBillsByMonth(getUpcomingBills(obligations, occurrences, now)) : [];
  const isLoading = !error && (occurrences === null || isLoadingObligations);

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      <SectionList
        sections={months}
        keyExtractor={getBillKey}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            className="mb-2 mt-3 text-[16px] font-bold"
            style={{ color: theme.text }}
          >
            {section.title}
          </Text>
        )}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 }}
        ListHeaderComponent={
          <View className="mb-1">
            <Text className="text-[22px] font-bold" style={{ color: theme.text }}>
              Upcoming bills
            </Text>
            <Text className="mt-1 text-[13px]" style={{ color: theme.textSecondary }}>
              {`Next ${UPCOMING_BILL_MONTHS} months. Tap a pending bill to update it.`}
            </Text>
            {error && (
              <View
                className="mt-4 rounded-2xl border p-4"
                style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}
              >
                <Text accessibilityRole="alert" className="text-[14px]" style={{ color: '#EF4444' }}>
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  className="mt-3 self-start rounded-xl px-4 py-2"
                  style={{ backgroundColor: theme.elevated }}
                  onPress={refresh}
                >
                  <Text className="text-[13px] font-semibold" style={{ color: theme.text }}>
                    Retry
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View className="flex-1 items-center justify-center py-12">
              <ActivityIndicator color={theme.accent} />
            </View>
          ) : error ? null : (
            <View className="flex-1 items-center justify-center py-12">
              <MaterialIcons name="receipt-long" size={40} color={theme.textTertiary} />
              <Text className="mt-3 text-[15px] font-semibold" style={{ color: theme.text }}>
                No upcoming bills
              </Text>
              <Text className="mt-1 text-center text-[13px]" style={{ color: theme.textSecondary }}>
                Add an obligation that repeats monthly and its bills will appear here.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => <BillRow bill={item} onPress={() => setSelectedBill(item)} />}
      />

      {selectedBill && (
        <BillActionModal
          key={getBillKey(selectedBill)}
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </View>
  );
}

function BillRow({ bill, onPress }: { bill: Bill; onPress: () => void }) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const categoryIcon = CATEGORY_ICONS[bill.category];
  const iconName = bill.subcategory ? SUBCATEGORY_ICONS[bill.subcategory] : categoryIcon.name;
  const status = STATUS_STYLES[bill.status];
  const isPending = bill.status === 'pending';
  const dueDate = formatDisplayDate(bill.dueDate);
  const amount = `₱${formatCents(bill.amountCents)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${bill.name}, ${amount}, due ${dueDate}, ${status.label}`}
      accessibilityState={{ disabled: !isPending }}
      disabled={!isPending}
      className="mb-3 flex-row items-center rounded-2xl border p-4 active:opacity-70"
      style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}
      onPress={onPress}
    >
      <View
        className="mr-3 h-11 w-11 items-center justify-center rounded-full"
        style={{ backgroundColor: `${categoryIcon.color}26` }}
      >
        <MaterialIcons name={iconName} size={21} color={categoryIcon.color} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[15px] font-semibold" numberOfLines={1} style={{ color: theme.text }}>
          {bill.name}
        </Text>
        <Text className="mt-0.5 text-[12px]" style={{ color: theme.textSecondary }}>
          {`Due ${dueDate}`}
        </Text>
      </View>
      <View className="ml-3 items-end">
        <Text className="text-[15px] font-bold" style={{ color: theme.text }}>
          {amount}
        </Text>
        <View className="mt-1 flex-row items-center">
          <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />
          <Text className="text-[12px] font-semibold" style={{ color: theme.textSecondary }}>
            {status.label}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
