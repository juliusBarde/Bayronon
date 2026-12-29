import '../global.css';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useRef } from 'react';
import AddBottomSheet from './components/AddBottomSheet';
import DashboardScreen from './screens/DashboardScreen';
import AllBillsScreen from './screens/AllBillsScreen';
import TimelineScreen from './screens/TimelineScreen';
import BillsScreen from './screens/BillsScreen';
import ObligationsScreen from './screens/ObligationsScreen';
import { useThemeStore } from './store/themeStore';

const HomeStack = createNativeStackNavigator();

function HomeStackScreen() {
  const isDark = useThemeStore((s) => s.isDark);
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <HomeStack.Screen
        name="AllBills"
        component={AllBillsScreen}
        options={{
          title: 'All Bills',
          headerStyle: { backgroundColor: isDark ? '#111418' : '#FFFFFF' },
          headerTintColor: isDark ? '#FFFFFF' : '#0F172A',
        }}
      />
    </HomeStack.Navigator>
  );
}

const Tab = createBottomTabNavigator();

function AddActionPlaceholder() {
  const isDark = useThemeStore((s) => s.isDark);

  return (
    <View style={[styles.placeholderScreen, { backgroundColor: isDark ? '#111418' : '#F1F5F9' }]}>
      <Text style={[styles.placeholderTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>Add Transaction</Text>
      <Text style={[styles.placeholderSubtitle, { color: isDark ? '#9CA3AF' : '#64748B' }]}>Primary action placeholder screen</Text>
    </View>
  );
}

type CenterActionButtonProps = BottomTabBarButtonProps & {
  backgroundColor: string;
  selectedColor: string;
};

function CenterActionButton({
  onPress,
  accessibilityState,
  backgroundColor,
  selectedColor,
}: CenterActionButtonProps) {
  const isSelected = Boolean(accessibilityState?.selected);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Add transaction"
      style={({ pressed }) => [
        styles.centerButton,
        { backgroundColor: isSelected ? selectedColor : backgroundColor },
        pressed && styles.centerButtonPressed,
      ]}
    >
      <MaterialIcons name="add" size={30} color="#FFFFFF" />
    </Pressable>
  );
}

export default function App() {
  const isDark = useThemeStore((s) => s.isDark);
  const addSheetRef = useRef<BottomSheetModal>(null);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
    <BottomSheetModalProvider>
    <NavigationContainer>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={{
          headerTitleAlign: 'center',
          headerStyle: {
            backgroundColor: isDark ? '#111418' : '#FFFFFF',
          },
          headerTintColor: isDark ? '#FFFFFF' : '#0F172A',
          tabBarActiveTintColor: isDark ? '#4ADE80' : '#4F46E5',
          tabBarInactiveTintColor: isDark ? '#6B7280' : '#97A0AF',
          tabBarStyle: {
            backgroundColor: isDark ? '#1A1F24' : '#FFFFFF',
            borderTopColor: isDark ? '#2B333C' : '#E7EAF1',
            borderTopWidth: 1,
            height: 74,
            paddingBottom: 10,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeStackScreen}
          options={{
            headerShown: false,
            tabBarLabel: 'Dashboard',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="home" style={{ color, fontSize: size }} />
            ),
          }}
        />
        <Tab.Screen
          name="Timeline"
          component={TimelineScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="timeline" style={{ color, fontSize: size }} />
            ),
          }}
        />
        <Tab.Screen
          name="Add"
          component={AddActionPlaceholder}
          options={{
            headerTitle: 'Add Transaction',
            tabBarLabel: '',
            tabBarIcon: () => null,
            tabBarButton: (props) => (
              <CenterActionButton
                {...props}
                onPress={() => addSheetRef.current?.present()}
                backgroundColor={isDark ? '#22C55E' : '#4F46E5'}
                selectedColor={isDark ? '#16A34A' : '#4338CA'}
              />
            ),
          }}
        />
        <Tab.Screen
          name="Obligation"
          component={ObligationsScreen}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="account-balance-wallet" style={{ color, fontSize: size }} />
            ),
          }}
        />
        <Tab.Screen
          name="Bills"
          component={BillsScreen}
          options={{
            tabBarLabel: 'More',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="more-horiz" style={{ color, fontSize: size }} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
    <AddBottomSheet
      ref={addSheetRef}
      onClose={() => {}}
      onSaved={() => addSheetRef.current?.dismiss()}
    />
    </BottomSheetModalProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  centerButton: {
    alignItems: 'center',
    backgroundColor: '#5B4DFA',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    shadowColor: '#2A2372',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    top: -22,
    width: 60,
    elevation: 10,
  },
  centerButtonPressed: {
    transform: [{ scale: 0.97 }],
  },
  placeholderScreen: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  placeholderSubtitle: {
    fontSize: 14,
    marginTop: 8,
  },
  placeholderTitle: {
    fontSize: 28,
    fontWeight: '700',
  },
});
