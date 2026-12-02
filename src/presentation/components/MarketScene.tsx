import LottieView from 'lottie-react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

// Escena del login: una clienta pregunta en un puesto de mercado y la vendedora
// responde al toque. Es una animación Lottie hecha para la app (assets/lottie/mercado.json),
// con los mismos colores del tema.
const animation = require('../../../assets/lottie/mercado.json');

// Cuadro donde se ven la pregunta y la respuesta, para quien tiene "reducir movimiento".
const STILL_FRAME = 0.6;

export function MarketScene() {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => active && setReduceMotion(v));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  return (
    <View style={styles.frame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {reduceMotion !== null && (
        <LottieView
          key={reduceMotion ? 'quieta' : 'animada'}
          source={animation}
          autoPlay={!reduceMotion}
          loop={!reduceMotion}
          progress={reduceMotion ? STILL_FRAME : undefined}
          resizeMode="contain"
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 400 / 220, marginTop: 2 },
});
