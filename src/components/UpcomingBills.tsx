import { View, Text, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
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

const MOCK_BILLS: Bill[] = [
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
];

const urgencyStyles = {
    urgent: { dot: '#EF4444', label: 'text-red-400', date: 'text-red-400' },
    soon: { dot: '#F59E0B', label: 'text-amber-400', date: 'text-amber-400' },
    upcoming: { dot: '#6B7280', label: 'text-gray-400', date: 'text-gray-400' },
};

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
            className="ml-2 flex-1 flex-row items-center rounded-2xl bg-[#1A1F24] px-3 py-3"
        >
            <View
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: bill.iconBg }}
            >
                <MaterialIcons name={bill.iconName} size={18} color={bill.iconColor} />
            </View>

            <View className="ml-2 flex-1 shrink">
                <Text className="text-[13px] font-bold text-white"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                >{bill.name}</Text>
                <Text className="text-[11px] text-gray-500" numberOfLines={1}>{bill.category}</Text>
            </View>

            <View className="ml-2 items-end shrink-0">
                <Text className="text-[13px] font-bold text-white"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                >{bill.amount}</Text>
                <Text className={`text-[10px] font-semibold ${s.label}`} numberOfLines={1}>{bill.dueLabel}</Text>
                <View
                    className="mt-0.5 flex-row items-center rounded px-1 py-0.5"
                    style={{ backgroundColor: bill.isDelayable ? '#1E293B' : '#2D1515' }}
                >
                    <MaterialIcons
                        name={bill.isDelayable ? 'schedule' : 'warning'}
                        size={9}
                        color={bill.isDelayable ? '#60A5FA' : '#F87171'}
                    />
                    <Text
                        className="ml-0.5 text-[9px] font-semibold"
                        style={{ color: bill.isDelayable ? '#60A5FA' : '#F87171' }}
                    >
                        {bill.isDelayable ? 'Can delay' : 'Cannot delay'}
                    </Text>
                </View>
            </View>

            <MaterialIcons name="chevron-right" size={16} color="#374151" style={{ marginLeft: 4 }} />
        </View>
    );
};

const DateGroupRow = ({ group, isFirst, isLast }: { group: DateGroup; isFirst: boolean; isLast: boolean }) => {
    const s = urgencyStyles[group.bills[0].urgency];
    const dueLabel = group.bills[0].dueLabel;

    return (
        <View className="flex-row" style={{ marginBottom: isLast ? 0 : 8 }}>
            {/* Date column */}
            <View className="w-[46px] justify-center">
                <Text className="text-[9px] font-bold tracking-widest text-gray-500">{group.month}</Text>
                <Text className="text-xl font-extrabold leading-none text-white">{group.day}</Text>
                <Text className={`mt-0.5 text-[9px] font-semibold ${s.date}`}>
                    {group.bills[0].urgency === 'urgent' ? 'Tomorrow' : dueLabel.replace('Due ', '')}
                </Text>
            </View>

            {/* Timeline column */}
            <View className="w-4 items-center">
                <View className="w-[2px] flex-1" style={{ backgroundColor: isFirst ? 'transparent' : '#2B333C' }} />
                <View className="h-2 w-2 rounded-full" style={{ backgroundColor: s.dot }} />
                <View className="w-[2px] flex-1" style={{ backgroundColor: isLast ? 'transparent' : '#2B333C' }} />
            </View>

            {/* Stacked bill cards */}
            <View className="flex-1" style={{ gap: 6 }}>
                {group.bills.map((bill) => (
                    <BillCard key={bill.id} bill={bill} />
                ))}
            </View>
        </View>
    );
};

const UpcomingBills = () => {
    const navigation = useNavigation<any>();
    const groups = groupBillsByDate(MOCK_BILLS);

    return (
        <View className="mt-6 px-2">
            {/* Header */}
            <View className="mb-4 flex-row items-center justify-between px-1">
                <Text className="text-2xl font-bold text-white">Upcoming Bills</Text>
                <TouchableOpacity onPress={() => navigation.navigate('AllBills')}>
                    <Text className="text-sm font-medium text-green-400">View all</Text>
                </TouchableOpacity>
            </View>

            {/* Bill rows grouped by date */}
            {groups.map((group, index) => (
                <DateGroupRow
                    key={group.key}
                    group={group}
                    isFirst={index === 0}
                    isLast={index === groups.length - 1}
                />
            ))}
        </View>
    );
};

export default UpcomingBills;
