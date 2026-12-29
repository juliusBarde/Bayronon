import { forwardRef, useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { colors } from '../theme/colors';
import { useThemeStore } from '../store/themeStore';
import ActionCard from './ActionCard';
import AddEntrySheet, { type EntryTab } from './AddEntrySheet';

interface AddBottomSheetProps {
    onClose: () => void;
    onSaved: () => void;
}

const ENTRY_CARDS = [
    { title: 'Income', subTitle: 'Salary, freelance & allowance', iconName: 'account-balance-wallet', iconBgColor: 'bg-emerald-600', iconColor: '#6EE7B7', cardBgColor: '#1E2A24' },
    { title: 'Savings', subTitle: 'Emergency funds & goals', iconName: 'savings', iconBgColor: 'bg-violet-600', iconColor: '#C4B5FD', cardBgColor: '#22253D' },
    { title: 'Obligation', subTitle: 'Bills, loans & subscriptions', iconName: 'receipt-long', iconBgColor: 'bg-blue-500', iconColor: '#93C5FD', cardBgColor: '#1F2430' },
] as const;

const AddBottomSheet = forwardRef<BottomSheetModal, AddBottomSheetProps>(({ onClose, onSaved }, ref) => {
    const isDark = useThemeStore((s) => s.isDark);
    const theme = isDark ? colors.dark : colors.light;
    const entrySheetRef = useRef<BottomSheetModal>(null);
    const [activeTab, setActiveTab] = useState<EntryTab>('Obligation');

    const openEntrySheet = (tab: EntryTab) => {
        setActiveTab(tab);
        entrySheetRef.current?.present();
    };

    const renderBackdrop = useCallback(
        (props: BottomSheetBackdropProps) => (
            <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
        ),
        [],
    );

    return (
        <>
            <BottomSheetModal
                ref={ref}
                snapPoints={['30%']}
                enablePanDownToClose
                enableDynamicSizing={false}
                onDismiss={onClose}
                backdropComponent={renderBackdrop}
                backgroundStyle={{ backgroundColor: theme.card }}
                handleIndicatorStyle={{ backgroundColor: theme.border }}
            >
                <BottomSheetView style={styles.content}>
                    <Text style={[styles.title, { color: theme.text }]}>What would you like to add?</Text>
                    <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                        Add an expense, income, bill, or obligation.
                    </Text>
                    <View className="flex-row space-x-1 mb-4 py-2">
                        {ENTRY_CARDS.map((card) => (
                            <Pressable
                                key={card.title}
                                className="flex-1 active:opacity-70"
                                accessibilityRole="button"
                                accessibilityLabel={`Add ${card.title}`}
                                onPress={() => openEntrySheet(card.title)}
                            >
                                <ActionCard {...card} flexValue="flex-1" />
                            </Pressable>
                        ))}
                    </View>
                </BottomSheetView>
            </BottomSheetModal>

            <AddEntrySheet
                ref={entrySheetRef}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onClose={() => entrySheetRef.current?.dismiss()}
                onSaved={() => {
                    entrySheetRef.current?.dismiss();
                    onSaved();
                }}
            />
        </>
    );
});

export default AddBottomSheet;

const styles = StyleSheet.create({
    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 13,
    },
});

