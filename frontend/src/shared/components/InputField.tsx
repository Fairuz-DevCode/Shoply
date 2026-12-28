import React, { forwardRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BORDER_RADIUS, COLORS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '../theme/colors';

export interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  rightIconAccessibilityLabel?: string;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

export type InputFieldRef = React.ComponentRef<typeof TextInput>;

export const InputField = forwardRef<InputFieldRef, InputFieldProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      rightIconAccessibilityLabel,
      onRightIconPress,
      containerStyle,
      accessibilityLabel,
      style,
      ...textInputProps
    },
    ref
  ) => {
    const hasError = Boolean(error);

    return (
      <View style={[styles.container, containerStyle]}>
        <Text style={styles.label}>{label}</Text>
        <View
          style={[
            styles.inputWrapper,
            hasError ? styles.inputWrapperError : styles.inputWrapperDefault,
          ]}
        >
          {leftIcon ? (
            <Ionicons
              name={leftIcon}
              size={20}
              color={hasError ? COLORS.error : COLORS.textMuted}
              style={styles.leftIcon}
            />
          ) : null}

          <TextInput
            ref={ref}
            style={[styles.input, style]}
            placeholderTextColor={COLORS.placeholder}
            accessibilityLabel={accessibilityLabel || label}
            accessibilityState={{ disabled: textInputProps.editable === false }}
            {...textInputProps}
          />

          {rightIcon && onRightIconPress ? (
            <Pressable
              onPress={onRightIconPress}
              accessibilityRole="button"
              accessibilityLabel={rightIconAccessibilityLabel || 'Aksi input'}
              style={({ pressed }) => [styles.rightBtn, pressed && styles.rightBtnPressed]}
            >
              <Ionicons name={rightIcon} size={20} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {hasError ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Text>
        ) : helperText ? (
          <Text style={styles.helperText}>{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

InputField.displayName = 'InputField';

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    paddingLeft: 14,
    paddingRight: 6,
  },
  inputWrapperDefault: {
    borderColor: COLORS.border,
  },
  inputWrapperError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorLight,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    ...TYPOGRAPHY.input,
    color: COLORS.textPrimary,
    paddingVertical: 10,
    minHeight: TOUCH_TARGET.minSize,
  },
  rightBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightBtnPressed: {
    opacity: 0.7,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '500',
    marginTop: 6,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 6,
  },
});
