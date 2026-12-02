import { StyleSheet, Text, View } from 'react-native';
import { colorForName, fonts } from '../theme';

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <View
      style={[styles.box, { width: size, height: size, borderRadius: size / 2, backgroundColor: colorForName(name) }]}
      accessibilityLabel={name}
    >
      <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontFamily: fonts.bold },
});
