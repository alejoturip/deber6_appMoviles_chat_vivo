import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, subtitle, action }: Props) {
  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Ionicons name={icon} size={30} color={colors.pine} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingTop: 64, paddingHorizontal: 36, gap: 8 },
  circle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.pineSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { ...type.h2, color: colors.ink, textAlign: 'center' },
  subtitle: { ...type.body, color: colors.muted, textAlign: 'center', maxWidth: 300 },
});
