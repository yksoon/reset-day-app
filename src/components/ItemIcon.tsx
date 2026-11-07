import { StyleSheet, View } from 'react-native';

import { layout } from '@/constants/theme';

import { AppIcon } from './AppIcon';

interface ItemIconProps {
  iconName: string;
  color: string;
  size?: number;
}

/** 원형 배경 위 lucide 아이콘. 배경은 포인트 컬러의 투명 톤 */
export function ItemIcon({ iconName, color, size = layout.iconCircle }: ItemIconProps) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}22` },
      ]}>
      <AppIcon name={iconName} size={size * 0.5} color={color} strokeWidth={2.2} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
