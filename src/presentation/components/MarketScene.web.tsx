import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme';

// En web lottie-react-native necesita otra librería, y la app se presenta en
// teléfonos. Aquí se muestra la vista previa del chat en su lugar.
export function MarketScene() {
  const first = useRef(new Animated.Value(0)).current;
  const second = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        first.setValue(1);
        second.setValue(1);
        return;
      }
      Animated.sequence([
        Animated.timing(first, { toValue: 1, duration: 380, delay: 250, useNativeDriver: false }),
        Animated.timing(second, { toValue: 1, duration: 380, delay: 450, useNativeDriver: false }),
      ]).start();
    });
    return () => {
      cancelled = true;
    };
  }, [first, second]);

  const appear = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  });

  return (
    <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.bubble, styles.question, appear(first)]}>
        <Text style={styles.text}>¿La bicicleta tiene garantía?</Text>
      </Animated.View>
      <Animated.View style={[styles.bubble, styles.answer, appear(second)]}>
        <Text style={[styles.text, { color: colors.ink }]}>Sí, 6 meses. Te la entrego hoy en Quito.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 8, marginTop: 4 },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  question: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.12)', borderTopLeftRadius: 6 },
  answer: { alignSelf: 'flex-end', backgroundColor: colors.marigold, borderTopRightRadius: 6 },
  text: { ...type.bodyMedium, fontSize: 14, color: colors.white },
});
