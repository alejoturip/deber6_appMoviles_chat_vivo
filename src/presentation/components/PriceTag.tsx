import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { formatPrice } from '../utils';

// Etiqueta de precio con "agujero", el único detalle decorativo de la app.
export function PriceTag({ price, size = 'md' }: { price: number; size?: 'sm' | 'md' }) {
  const small = size === 'sm';
  return (
    <View style={[styles.tag, small && styles.tagSmall]}>
      <View style={styles.hole} />
      <Text style={[styles.text, small && { fontSize: 13 }]}>{formatPrice(price)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.marigold,
    paddingLeft: 9,
    paddingRight: 12,
    height: 30,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderTopRightRadius: 15,
    borderBottomRightRadius: 15,
    alignSelf: 'flex-start',
  },
  tagSmall: { height: 24, paddingLeft: 7, paddingRight: 9 },
  hole: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.surface },
  text: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, letterSpacing: -0.2 },
});
