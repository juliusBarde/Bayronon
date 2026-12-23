import { Text, type TextProps } from 'react-native';

interface TypographyProps extends TextProps {
    text: string;
    color: string;
    size: string;

}

const Typography = ({ text,color,size}: TypographyProps) => {
    return (
        <Text className={
            "text-"+color+" text-"+size
            }>
            {text}
        </Text>
    );
};

export default Typography;