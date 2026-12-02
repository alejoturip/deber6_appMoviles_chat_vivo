import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

export const APP_NAME = 'Al Toque';
export const APP_TAGLINE = 'Pregunta y te responden al toque';

// Logo: globo de chat con un rayo (la respuesta llega al instante) sobre la caléndula de los precios.
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <View
      style={[styles.mark, { width: size, height: size, borderRadius: size * 0.3 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name="chatbubble" size={size * 0.62} color={colors.pineDeep} />
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.center}>
          <Ionicons name="flash" size={size * 0.32} color={colors.marigold} style={{ marginTop: -size * 0.04 }} />
        </View>
      </View>
    </View>
  );
}

export function BrandLogo({ size = 34, light = false }: { size?: number; light?: boolean }) {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel={APP_NAME}>
      <BrandMark size={size} />
      <Text style={[styles.name, { fontSize: size * 0.6, color: light ? colors.white : colors.ink }]}>{APP_NAME}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { backgroundColor: colors.marigold, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: fonts.display, letterSpacing: -0.6 },
});
