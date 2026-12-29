import { forwardRef, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { useThemeStore } from '../store/themeStore';
import ObligationForm from './form/ObligationForm';

export const ENTRY_TABS = ['Income', 'Savings', 'Obligation'] as const;

export type EntryTab = (typeof ENTRY_TABS)[number];

// Same icons and hues as the cards in AddBottomSheet.
const TAB_ICONS = {
    Income: { name: 'account-balance-wallet', color: '#10B981' },
    Savings: { name: 'savings', color: '#8B5CF6' },
    Obligation: { name: 'receipt-long', color: '#3B82F6' },
} as const;

interface AddEntrySheetProps {
    activeTab: EntryTab;
    onTabChange: (tab: EntryTab) => void;
    onClose: () => void;
    onSaved: () => void;
}

const AddEntrySheet = forwardRef<BottomSheetModal, AddEntrySheetProps>(({ activeTab, onTabChange, onClose, onSaved }, ref) => {
    const isDark = useThemeStore((s) => s.isDark);
    const theme = isDark ? colors.dark : colors.light;
    const insets = useSafeAreaInsets();

    const renderBackdrop = useCallback(
        (props: BottomSheetBackdropProps) => (
            <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
        ),
        [],
    );

    return (
        <BottomSheetModal
            ref={ref}
            stackBehavior="push"
            snapPoints={['100%']}
            topInset={insets.top}
            enablePanDownToClose
            enableDynamicSizing={false}
            keyboardBlurBehavior="restore"
            android_keyboardInputMode="adjustResize"
            backdropComponent={renderBackdrop}
            backgroundStyle={{ backgroundColor: theme.background }}
            handleIndicatorStyle={{ backgroundColor: theme.border }}
        >
            <View className="px-5 pb-3" style={styles.column}>
                <View className="flex-row items-center justify-between">
                    <Text className="text-[22px] font-bold" style={{ color: theme.text }}>
                        Add {activeTab}
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                        hitSlop={8}
                        className="h-9 w-9 items-center justify-center rounded-full"
                        style={{ backgroundColor: theme.card }}
                        onPress={onClose}
                    >
                        <MaterialIcons name="close" size={20} color={theme.textSecondary} />
                    </Pressable>
                </View>

                <View
                    accessibilityRole="tablist"
                    className="mt-4 flex-row rounded-2xl border p-1"
                    style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}
                >
                    {ENTRY_TABS.map((tab) => {
                        const selected = tab === activeTab;
                        const icon = TAB_ICONS[tab];
                        return (
                            <Pressable
                                key={tab}
                                accessibilityRole="tab"
                                accessibilityState={{ selected }}
                                aria-selected={selected}
                                className="flex-1 flex-row items-center justify-center rounded-xl py-2.5"
                                style={{ backgroundColor: selected ? theme.elevated : 'transparent' }}
                                onPress={() => onTabChange(tab)}
                            >
                                <MaterialIcons
                                    name={icon.name}
                                    size={16}
                                    color={selected ? icon.color : theme.textTertiary}
                                />
                                <Text
                                    className="ml-1.5 text-[13px] font-semibold"
                                    style={{ color: selected ? theme.text : theme.textTertiary }}
                                >
                                    {tab}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            <BottomSheetScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.column, { paddingHorizontal: 20, paddingTop: 4, paddingBottom: insets.bottom + 24 }]}
            >
                {/* Stays mounted so typed values survive switching tabs. */}
                <View style={{ display: activeTab === 'Obligation' ? 'flex' : 'none' }}>
                    <ObligationForm onSaved={onSaved} />
                </View>
            </BottomSheetScrollView>
        </BottomSheetModal>
    );
});

export default AddEntrySheet;

const styles = StyleSheet.create({
    // Keeps the form at a phone-like width on tablets and desktop web.
    column: {
        width: '100%',
        maxWidth: 520,
        alignSelf: 'center',
    },
});
