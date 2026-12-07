import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { fontSize, radius, spacing, touch, type, useAppTheme } from '@/constants/theme';

interface TextFieldProps extends TextInputProps {
  label?: string;
  helper?: string;
  /** 있으면 danger 색 + role=alert로 안내 */
  error?: string | null;
  /** 바깥 래퍼 스타일 (가로 배치에서 flex 등) */
  containerStyle?: StyleProp<ViewStyle>;
}

/** 공통 입력창. 라벨·도움말·오류를 한 묶음으로 그린다. */
export function TextField({ label, helper, error, style, containerStyle, ...rest }: TextFieldProps) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? <Text style={[type.buttonSmall, { color: colors.textSecondary }]}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={rest.accessibilityLabel ?? label}
        placeholderTextColor={colors.textTertiary}
        {...rest}
        style={[
          styles.input,
          {
            backgroundColor: colors.input,
            color: colors.text,
            borderColor: error ? colors.danger : 'transparent',
          },
          style,
        ]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[type.caption, { color: colors.dangerStrong }]}>
          {error}
        </Text>
      ) : helper ? (
        <Text style={[type.caption, { color: colors.textTertiary }]}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  input: {
    minHeight: touch.comfy,
    fontSize: fontSize.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
