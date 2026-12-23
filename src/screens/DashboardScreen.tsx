import { Image, ScrollView, Text, View, StyleSheet, Button, Alert } from 'react-native';
import Card from '../components/Card';
import UpcomingBills from '../components/UpcomingBills';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../theme/colors';

const DashboardScreen = () => {
  const isDark = useThemeStore((s) => s.isDark);
  const theme = isDark ? colors.dark : colors.light;

  return (
    <ScrollView className="flex-1 bg-[#111418]" contentContainerStyle={{ paddingBottom: 24 }}
      style={{ backgroundColor: theme.background }}
    >

      <View className="flex-1 px-4 pt-5">
        <View className="text-white">
          <Text className="text-[30px] font-bold text-white"
            style={{ color: theme.text }}
          >Good evening, Julius!👋</Text>
          <Text className="mt-1.5 text-[14px] text-[#B6BDC7]" style={{ color: theme.textSecondary }}>Here is your financial overview.</Text>
        </View>

        <View className="mt-5 rounded-2xl p-4"
        style={{
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
          borderWidth: 1,
        }}
        >
          <View className="flex-row items-center">
            <View style={styles.container}>
              <Image
                source={require('../assets/happy_bay.png')}
                style={styles.image}
              />
            </View>
            <View className="ml-3.5 flex-1"
            >
              <Text className="text-[12px] font-medium uppercase"
              >
                Cash on Hand
              </Text>
              <Text className="mt-1 text-[28px] font-extrabold"
                style={{ color: theme.text }}
              >
                P8,250.00
              </Text>
              <View className="mt-2.5 h-px bg-[#2B333C] " />
              <Text className="mt-2.5 text-[11px] font-medium uppercase text-[#9AA4B2]">
                Expected Balance!
              </Text>
              <Text className="mt-1 text-[20px] font-semibold text-green-300"
              style={{ color: theme.text }}
              >
                P13,900
              </Text>
              <Text className="mt-0.5 text-[12px] text-[#C2C9D1]">
                After all obligations
              </Text>
            </View>
          </View>
        </View>

        <View className={"h-[132px] mx-2 mt-4 flex-row rounded-2xl p-5"}
          style={{
            backgroundColor: theme.card,
            borderColor: theme.cardBorder,
            borderWidth: 1,
          }}
        >
          <View className="ml-2 flex-1 justify-center">
            <Text className="text-[13px] font-medium text-green-400">
              Cash on Hand
            </Text>
            <Text className="mt-0.5 text-[27px] font-bold"
              style={{ color: theme.text }}

            >
              $8,250.00
            </Text>
            <Text className="mt-1 text-[12px]"
              style={{ color: theme.textSecondary }}
            >
              Available to spend
            </Text>
          </View>
        </View>

        <View className="mt-1 flex-row">
          <Card title="Projected Income" value="$30,000" subTitle="2 Income Entries" flex="1" titleColor="text-emerald-400" iconName="trending-up" iconBgColor="bg-emerald-500" />
          <Card title="Bills Remaining" value="$15,000" subTitle="9 Bills left" flex="1" titleColor="text-amber-400" iconName="receipt-long" iconBgColor="bg-amber-500" />
        </View>

        <View className="mt-1 flex-row">
          <Card title="Total Obligations" value="6" subTitle="Active commitments" flex="1" titleColor="text-rose-400" iconName="warning-amber" iconBgColor="bg-rose-500" />
          <Card title="Expected Balance" value="$15,000" subTitle="End of this month" flex="1" titleColor="text-cyan-300" iconName="savings" iconBgColor="bg-cyan-500" />

        </View>
        <UpcomingBills />
        <Button
          title="Press Me"
          color="#841584"
          onPress={() => {
            console.log('Button pressed!', isDark);
            useThemeStore.setState({ isDark: !isDark });
          }}
        />
      </View>
    </ScrollView>

  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 200,
    height: 200,
  },
});

export default DashboardScreen;
