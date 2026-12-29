import { forwardRef, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Obligation } from '../models';
import { colors } from '../theme/colors';
import { useThemeStore } from '../store/themeStore';
import ObligationForm from './form/ObligationForm';

interface EditObligationSheetProps {
    obligation: Obligation;
    onClose: () => void;
    onDismiss: () => void;
}

const EditObligationSheet = forwardRef<BottomSheetModal, EditObligationSheetProps>(({ obligation, onClose, onDismiss }, ref) => {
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
            onDismiss={onDismiss}
            backdropComponent={renderBackdrop}
            backgroundStyle={{ backgroundColor: theme.background }}
            handleIndicatorStyle={{ backgroundColor: theme.border }}
        >
            <View className="flex-row items-center justify-between px-5 pb-3" style={styles.column}>
                <Text className="text-[22px] font-bold" style={{ color: theme.text }}>
                    Edit Obligation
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

            <BottomSheetScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.column, { paddingHorizontal: 20, paddingTop: 4, paddingBottom: insets.bottom + 24 }]}
            >
                <ObligationForm obligation={obligation} onSaved={onClose} />
            </BottomSheetScrollView>
        </BottomSheetModal>
    );
});

export default EditObligationSheet;

const styles = StyleSheet.create({
    // Matches AddEntrySheet's width limit on tablets and desktop web.
    column: {
        width: '100%',
        maxWidth: 520,
        alignSelf: 'center',
    },
});
