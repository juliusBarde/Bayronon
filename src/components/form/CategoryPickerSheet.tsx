import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '../../store/themeStore';
import { colors } from '../../theme/colors';
import { OBLIGATION_CATEGORIES } from '../../utils/category';
import type { CategoryId, CategorySelection } from '../../utils/category';
import { CATEGORY_ICONS, SUBCATEGORY_ICONS } from './categoryIcons';

const Input = Platform.OS === 'web' ? TextInput : BottomSheetTextInput;

interface CategoryPickerSheetProps {
  selection: CategorySelection | null;
  onSelect: (selection: CategorySelection) => void;
  onClose: () => void;
}

const CategoryPickerSheet = forwardRef<BottomSheetModal, CategoryPickerSheetProps>(
  ({ selection, onSelect, onClose }, ref) => {
    const isDark = useThemeStore((s) => s.isDark);
    const theme = isDark ? colors.dark : colors.light;
    const insets = useSafeAreaInsets();
    const [search, setSearch] = useState('');
    // The modal can retain an older dismiss callback during its animation.
    const selectionRef = useRef(selection);
    const [activeCategoryId, setActiveCategoryId] = useState<CategoryId | null>(
      selection?.category ?? null,
    );
    const activeCategory = OBLIGATION_CATEGORIES.find((category) => category.value === activeCategoryId);
    const activeIcon = activeCategory ? CATEGORY_ICONS[activeCategory.value] : null;
    const query = search.trim().toLowerCase();
    const options = activeCategory
      ? activeCategory.subcategories
          .filter((label) => label.toLowerCase().includes(query))
          .map((label) => ({
            value: label,
            label,
            icon: {
              color: CATEGORY_ICONS[activeCategory.value].color,
              name: SUBCATEGORY_ICONS[label],
            },
            selected: selection?.category === activeCategory.value && selection.subcategory === label,
            onPress: () => onSelect({ category: activeCategory.value, subcategory: label }),
          }))
      : OBLIGATION_CATEGORIES
          .filter((category) => category.label.toLowerCase().includes(query))
          .map((category) => ({
            value: category.value,
            label: category.label,
            icon: CATEGORY_ICONS[category.value],
            selected: selection?.category === category.value,
            onPress: () => {
              setSearch('');
              setActiveCategoryId(category.value);
            },
          }));

    useEffect(() => {
      selectionRef.current = selection;
      setActiveCategoryId(selection?.category ?? null);
      setSearch('');
    }, [selection]);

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
        snapPoints={['75%']}
        enableDynamicSizing={false}
        enablePanDownToClose
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        onDismiss={() => {
          setSearch('');
          setActiveCategoryId(selectionRef.current?.category ?? null);
        }}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: theme.background }}
        handleIndicatorStyle={{ backgroundColor: theme.border }}
      >
        <View style={[styles.column, styles.header]}>
          <View className="flex-row items-center justify-between">
            {activeCategory && activeIcon ? (
              <View className="flex-1 flex-row items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to categories"
                  className="mr-2 h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.card }}
                  onPress={() => {
                    setSearch('');
                    setActiveCategoryId(null);
                  }}
                >
                  <MaterialIcons name="arrow-back" size={20} color={theme.textSecondary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${activeCategory.label} only`}
                  className="mr-2 flex-1 flex-row items-center"
                  onPress={() => onSelect({ category: activeCategory.value, subcategory: null })}
                >
                  <View
                    className="mr-2 h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${activeIcon.color}26` }}
                  >
                    <MaterialIcons name={activeIcon.name} size={20} color={activeIcon.color} />
                  </View>
                  <Text className="flex-1 text-[18px] font-bold" style={{ color: theme.text }}>
                    {activeCategory.label}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Text className="text-[18px] font-bold" style={{ color: theme.text }}>
                Select category
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close category picker"
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.card }}
              onPress={onClose}
            >
              <MaterialIcons name="close" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>
          {activeCategory && (
            <Text className="mt-2 text-[12px]" style={{ color: theme.textSecondary }}>
              Choose a subcategory, or tap the heading to use the category only.
            </Text>
          )}
          <View
            className="mt-3 flex-row items-center rounded-2xl border px-3"
            style={{ backgroundColor: theme.card, borderColor: theme.cardBorder }}
          >
            <MaterialIcons name="search" size={20} color={theme.textTertiary} />
            <Input
              accessibilityLabel={activeCategory ? 'Search subcategories' : 'Search categories'}
              placeholder={activeCategory ? 'Search subcategories' : 'Search categories'}
              placeholderTextColor={theme.textTertiary}
              selectionColor={theme.accent}
              autoCorrect={false}
              autoCapitalize="none"
              value={search}
              onChangeText={setSearch}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>
        </View>
        <BottomSheetScrollView
          key={activeCategoryId ?? 'categories'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.column,
            { paddingHorizontal: 20, paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View className="-mx-1 flex-row flex-wrap">
            {options.map((option) => {
              const { selected, icon } = option;
              return (
                <View key={option.value} className="w-1/3 p-1">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected }}
                    aria-selected={selected}
                    className="h-[96px] items-center justify-center rounded-2xl px-1"
                    style={[
                      styles.tile,
                      {
                        backgroundColor: selected ? theme.elevated : theme.card,
                        borderColor: selected ? theme.accent : theme.cardBorder,
                      },
                    ]}
                    onPress={option.onPress}
                  >
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${icon.color}26` }}
                    >
                      <MaterialIcons name={icon.name} size={20} color={icon.color} />
                    </View>
                    <Text
                      className="mt-1.5 text-center text-[11px] font-medium"
                      numberOfLines={3}
                      style={{ color: selected ? theme.text : theme.textSecondary }}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          {options.length === 0 && (
            <Text className="py-8 text-center text-[14px]" style={{ color: theme.textSecondary }}>
              {activeCategory ? 'No subcategories found' : 'No categories found'}
            </Text>
          )}
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

export default CategoryPickerSheet;

const styles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    marginLeft: 8,
    paddingVertical: 12,
    fontSize: 14,
    outlineWidth: 0,
    borderWidth: 0,
  },
  tile: {
    borderWidth: 1.5,
  },
});
