import { View, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/build/MaterialIcons";
import type { ComponentProps } from "react";
import { useThemeStore } from "../store/themeStore";
import { colors } from "../theme/colors";

type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];

interface CardProps {
    title: string;
    value: string;
    subTitle: string;
    flex: string;
    titleColor?: string;
    iconName?: MaterialIconName;
    iconBgColor?: string;
    iconColor?: string;

}
const Card = ({
    title,
    value,
    subTitle,
    flex,
    titleColor = "text-green-400",
    iconName = "account-balance-wallet",
    iconBgColor = "bg-green-500",
    iconColor = "white",
}: CardProps) => {

    const isDark = useThemeStore((s) => s.isDark);
    const theme = isDark ? colors.dark : colors.light;

    console.log("theme", theme.background);
    return (

        <View className={"mx-2 mt-4 flex-row rounded-2xl px-4 py-5 flex-" + flex}
            style={{
                backgroundColor: theme.card,
                borderColor: theme.cardBorder,
                borderWidth: 1,
            }}
        >
            <View className="w-10 items-center justify-center">
                <View className={"h-9 w-9 items-center justify-center rounded-full " + iconBgColor}>
                    <MaterialIcons name={iconName} style={{ color: iconColor, fontSize: 20 }} />
                </View>
            </View>
            <View className="ml-2 flex-1 shrink justify-center">
                <Text className={"text-[11px] font-medium " + titleColor}
                    numberOfLines={1}
                >
                    {title}
                </Text>
                <Text className="mt-0.5 text-[22px] font-bold"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={{ color: theme.text }}
                >
                    {value}
                </Text>
                <Text className="mt-1 text-[11px] text-[#B6BDC7]"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ color: theme.textSecondary }}
                >
                    {subTitle}
                </Text>
            </View>
        </View>
    );
};


export default Card