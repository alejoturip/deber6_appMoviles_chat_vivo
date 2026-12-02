import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, fonts, radius, type } from '../theme';

export type TextFieldRef = ComponentRef<typeof TextInput>;

interface Props extends TextInputProps {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string | null;
  hint?: string;
  password?: boolean;
}

export const TextField = forwardRef<ComponentRef<typeof TextInput>, Props>(function TextField(
  { label, icon, error, hint, password, style, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? colors.danger : focused ? colors.pine : colors.line;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, { borderColor }, focused && styles.focused]}>
        {icon && <Ionicons name={icon} size={19} color={focused ? colors.pine : colors.muted} />}
        <TextInput
          ref={ref}
          {...rest}
          secureTextEntry={password ? hidden : rest.secureTextEntry}
          accessibilityLabel={label}
          style={[styles.input, style]}
          placeholderTextColor="#9AA6A0"
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
        />
        {password && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <View style={styles.helpRow}>
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={[styles.help, { color: colors.danger }]}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.help}>{hint}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: 7 },
  label: { ...type.label, color: colors.ink },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    minHeight: 54,
  },
  focused: { boxShadow: '0px 0px 0px 4px rgba(29, 77, 59, 0.10)' },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 14,
    outlineStyle: 'none',
  } as never,
  helpRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  help: { ...type.small, color: colors.muted },
});
