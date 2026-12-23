import { ScrollView, View, Text } from 'react-native';
import MaterialIcons from '@expo/vector-icons/build/MaterialIcons';
import type { ComponentProps } from 'react';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

interface Bill {
    id: string;
    name: string;
    category: string;
    amount: string;
    month: string;
    day: number;
    dueLabel: string;
    urgency: 'urgent' | 'soon' | 'upcoming';
    iconName: MaterialIconName;
    iconBg: string;
    iconColor: string;
    isDelayable: boolean;
}

const ALL_BILLS: Bill[] = [
    {
        id: '1',
        name: 'MERALCO',
        category: 'Electricity Bill',
        amount: '₱2,450.00',
        month: 'MAY',
        day: 18,
        dueLabel: 'Due tomorrow',
        urgency: 'urgent',
        iconName: 'bolt',
        iconBg: '#7B1E1E',
        iconColor: '#FF4444',
        isDelayable: false,
    },
    {
        id: '11',
        name: 'Veco',
        category: 'Electricity Bill',
        amount: '₱2,450.00',
        month: 'MAY',
        day: 18,
        dueLabel: 'Due tomorrow',
        urgency: 'urgent',
        iconName: 'bolt',
        iconBg: '#7B1E1E',
        iconColor: '#FF4444',
        isDelayable: false,
    },
    {
        id: '2',
        name: 'MCWD',
        category: 'Water Bill',
        amount: '₱620.00',
        month: 'MAY',
        day: 20,
        dueLabel: 'Due in 3 days',
        urgency: 'soon',
        iconName: 'water-drop',
        iconBg: '#1A3A4A',
        iconColor: '#4ECDC4',
        isDelayable: true,
    },
    {
        id: '3',
        name: 'PLDT FIBR',
        category: 'Internet Bill',
        amount: '₱1,899.00',
        month: 'MAY',
        day: 25,
        dueLabel: 'Due in 8 days',
        urgency: 'upcoming',
        iconName: 'wifi',
        iconBg: '#1A2A1A',
        iconColor: '#4ADE80',
        isDelayable: true,
    },
    {
        id: '4',
        name: 'Globe Postpaid',
        category: 'Mobile Bill',
        amount: '₱999.00',
        month: 'MAY',
        day: 28,
        dueLabel: 'Due in 11 days',
        urgency: 'upcoming',
        iconName: 'phone-android',
        iconBg: '#1A1A3A',
        iconColor: '#818CF8',
        isDelayable: true,
    },
    {
        id: '5',
        name: 'Rent',
        category: 'Housing',
        amount: '₱8,000.00',
        month: 'JUN',
        day: 1,
        dueLabel: 'Due in 14 days',
        urgency: 'upcoming',
        iconName: 'home',
        iconBg: '#2A1A1A',
        iconColor: '#FB923C',
        isDelayable: false,
    },
];

const urgencyStyles = {
    urgent: { dot: '#EF4444', label: 'text-red-400', date: 'text-red-400' },
    soon: { dot: '#F59E0B', label: 'text-amber-400', date: 'text-amber-400' },
    upcoming: { dot: '#6B7280', label: 'text-gray-400', date: 'text-gray-400' },
};

const CARD_HEIGHT = 72;

interface DateGroup {
    key: string;
    month: string;
    day: number;
    bills: Bill[];
}

function groupBillsByDate(bills: Bill[]): DateGroup[] {
    const groups: DateGroup[] = [];
    for (const bill of bills) {
        const key = `${bill.month}-${bill.day}`;
        const existing = groups.find((g) => g.key === key);
        if (existing) {
            existing.bills.push(bill);
        } else {
            groups.push({ key, month: bill.month, day: bill.day, bills: [bill] });
        }
    }
    return groups;
}

const BillCard = ({ bill }: { bill: Bill }) => {
    const s = urgencyStyles[bill.urgency];

    return (
        <View
            className="ml-3 flex-1 flex-row items-center rounded-2xl bg-[#1A1F24] px-4"
            style={{ height: CARD_HEIGHT }}
        >
            <View
                className="h-11 w-11 items-center justify-center rounded-full"
                style={{ backgroundColor: bill.iconBg }}
            >
                <MaterialIcons name={bill.iconName} size={22} color={bill.iconColor} />
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[14px] font-bold text-white">{bill.name}</Text>
                <Text className="mt-0.5 text-[12px] text-gray-500">{bill.category}</Text>
            </View>

            <View className="items-end">
                <Text className="text-[14px] font-bold text-white">{bill.amount}</Text>
                <Text className={`mt-0.5 text-[11px] font-semibold ${s.label}`}>{bill.dueLabel}</Text>
                <View
                    className="mt-1 flex-row items-center rounded-md px-1.5 py-0.5"
                    style={{ backgroundColor: bill.isDelayable ? '#1E293B' : '#2D1515' }}
                >
                    <MaterialIcons
                        name={bill.isDelayable ? 'schedule' : 'warning'}
                        size={10}
                        color={bill.isDelayable ? '#60A5FA' : '#F87171'}
                    />
                    <Text
                        className="ml-1 text-[10px] font-semibold"
                        style={{ color: bill.isDelayable ? '#60A5FA' : '#F87171' }}
                    >
                        {bill.isDelayable ? 'Can be delayed' : 'Cannot be delayed'}
                    </Text>
                </View>
            </View>

            <MaterialIcons name="chevron-right" size={18} color="#374151" style={{ marginLeft: 6 }} />
        </View>
    );
};

const DateGroupRow = ({ group, isFirst, isLast }: { group: DateGroup; isFirst: boolean; isLast: boolean }) => {
    const s = urgencyStyles[group.bills[0].urgency];
    const dueLabel = group.bills[0].dueLabel;
    const totalHeight = CARD_HEIGHT * group.bills.length + 8 * (group.bills.length - 1);

    return (
        <View className="flex-row" style={{ marginBottom: isLast ? 0 : 8 }}>
            <View className="w-[58px] justify-center" style={{ height: totalHeight }}>
                <Text className="text-[10px] font-bold tracking-widest text-gray-500">{group.month}</Text>
                <Text className="text-[30px] font-extrabold leading-none text-white">{group.day}</Text>
                <Text className={`mt-0.5 text-[11px] font-semibold ${s.date}`}>
                    {group.bills[0].urgency === 'urgent' ? 'Tomorrow' : dueLabel.replace('Due ', '')}
                </Text>
            </View>

            <View className="w-5 items-center" style={{ height: totalHeight }}>
                <View className="w-[2px] flex-1" style={{ backgroundColor: isFirst ? 'transparent' : '#2B333C' }} />
                <View className="h-[10px] w-[10px] rounded-full" style={{ backgroundColor: s.dot }} />
                <View className="w-[2px] flex-1" style={{ backgroundColor: isLast ? 'transparent' : '#2B333C' }} />
            </View>

            <View className="flex-1" style={{ gap: 8 }}>
                {group.bills.map((bill) => (
                    <BillCard key={bill.id} bill={bill} />
                ))}
            </View>
        </View>
    );
};

export default function AllBillsScreen() {
    const groups = groupBillsByDate(ALL_BILLS);

    return (
        <ScrollView className="flex-1 bg-[#111418]" contentContainerStyle={{ paddingVertical: 24 }}>
            <View className="px-4">
                {groups.map((group, index) => (
                    <DateGroupRow
                        key={group.key}
                        group={group}
                        isFirst={index === 0}
                        isLast={index === groups.length - 1}
                    />
                ))}
            </View>
        </ScrollView>
    );
}
