import { View, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/build/MaterialIcons";
import type { ComponentProps } from "react";
import { colors } from "../theme/colors";
import { useThemeStore } from "../store/themeStore";


interface CardProps {
    title: string;
    subTitle: string;
    iconName?: ComponentProps<typeof MaterialIcons>["name"];
    iconBgColor?: string;
    iconColor?: string;
    flexValue?: string;
    cardBgColor?: string;
}
export default function ActionCard({ title, subTitle, iconName, iconBgColor, iconColor, flexValue, cardBgColor }: CardProps) {
    const isDark = useThemeStore((s) => s.isDark);
    const theme = isDark ? colors.dark : colors.light;
    return (
        <View className={"flex items-center justify-center rounded-lg py-6 " + flexValue} style={{ backgroundColor: cardBgColor || 'white' }}>
        <View className={"h-9 w-9 items-center justify-center rounded-full " + iconBgColor}>
            <MaterialIcons name={iconName} style={{ color: iconColor, fontSize: 20 }} />
        </View>
            <Text className={"text-[11px] font-medium"}
                style={{ color: theme.text }}
                numberOfLines={1}
            >
                {title}
            </Text>
            <Text className="mt-1 text-[11px] text-center text-[#B6BDC7] "
                numberOfLines={2}
                adjustsFontSizeToFit
                style={{ color: theme.textSecondary }}
            >
                {subTitle}
            </Text>

        </View>
    );
}
