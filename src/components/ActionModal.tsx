import type { ComponentProps } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../theme/colors';

export interface ModalAction {
  label: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  color: string;
  onPress: () => void;
}

interface ActionModalProps {
  title: string;
  subtitle: string;
  error: string | null;
  actions: ModalAction[];
  /** Label of the action in progress. The modal can't be closed until it finishes. */
  busyLabel: string | null;
  onClose: () => void;
}

export default function ActionModal({ title, subtitle, error, actions, busyLabel, onClose }: ActionModalProps) {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;
  const isBusy = busyLabel !== null;

  const close = () => {
    if (!isBusy) {
      onClose();
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.6)' }]}
          onPress={close}
        />
        <View
          accessibilityViewIsModal
          className="w-full rounded-3xl border p-5"
          style={{ backgroundColor: theme.card, borderColor: theme.cardBorder, maxWidth: 420 }}
        >
          <Text className="text-[18px] font-bold" style={{ color: theme.text }}>
            {title}
          </Text>
          <Text className="mb-4 mt-1 text-[13px]" style={{ color: theme.textSecondary }}>
            {subtitle}
          </Text>

          {error && (
            <Text accessibilityRole="alert" className="mb-3 text-[13px]" style={{ color: '#EF4444' }}>
              {error}
            </Text>
          )}

          {actions.map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              accessibilityState={{ disabled: isBusy, busy: busyLabel === action.label }}
              disabled={isBusy}
              className="mb-2 flex-row items-center rounded-2xl px-4 py-3.5 active:opacity-70"
              style={{ backgroundColor: theme.elevated }}
              onPress={action.onPress}
            >
              {busyLabel === action.label ? (
                <ActivityIndicator size={22} color={action.color} />
              ) : (
                <MaterialIcons name={action.icon} size={22} color={action.color} />
              )}
              <Text className="ml-3 text-[15px] font-semibold" style={{ color: theme.text }}>
                {action.label}
              </Text>
            </Pressable>
          ))}

          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            className="items-center px-4 pb-1 pt-3 active:opacity-70"
            onPress={close}
          >
            <Text className="text-[14px] font-semibold" style={{ color: theme.textSecondary }}>
              Cancel
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
