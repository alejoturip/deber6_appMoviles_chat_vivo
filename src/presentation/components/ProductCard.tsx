import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Product } from '../../domain/entities/Product';
import { colors, radius, shadow, type } from '../theme';
import { PriceTag } from './PriceTag';

interface Props {
  product: Product;
  onAsk?: () => void; // solo el cliente puede preguntar
  busy?: boolean;
}

export function ProductCard({ product, onAsk, busy }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={styles.card}>
      <View>
        {product.imageUrl && !failed ? (
          <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" onError={() => setFailed(true)} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="image-outline" size={30} color="#9DB3A8" />
            <Text style={styles.placeholderText}>Sin foto</Text>
          </View>
        )}
        <View style={styles.tagPosition}>
          <PriceTag price={product.price} />
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {product.description}
        </Text>

        <View style={styles.footer}>
          <View style={styles.seller}>
            <Ionicons name="storefront-outline" size={15} color={colors.muted} />
            <Text style={styles.sellerText} numberOfLines={1}>
              {product.sellerName}
            </Text>
          </View>
          {onAsk && (
            <Pressable
              onPress={onAsk}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={`Preguntar por ${product.name}`}
              style={({ pressed }) => [styles.ask, (pressed || busy) && { opacity: 0.8 }]}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.white} />
              <Text style={styles.askText}>{busy ? 'Abriendo' : 'Preguntar'}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadow.soft },
  image: { width: '100%', aspectRatio: 16 / 10, backgroundColor: colors.pineSoft },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 4, aspectRatio: 16 / 7 },
  placeholderText: { ...type.small, color: '#7F988B' },
  tagPosition: { position: 'absolute', left: 14, bottom: 14 },
  body: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, gap: 6 },
  name: { ...type.h3, color: colors.ink },
  description: { ...type.body, color: colors.muted },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 10 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  sellerText: { ...type.small, color: colors.muted, flex: 1 },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.pine,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: radius.pill,
  },
  askText: { ...type.label, color: colors.white },
});
