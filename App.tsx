import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppRoot } from './src/presentation/AppRoot';
import { AuthProvider } from './src/presentation/context/AuthContext';
import { appFonts } from './src/presentation/fonts';
import { colors } from './src/presentation/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  if (!fontsLoaded && !fontError) return <View style={styles.splash} />;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        {/* En web se muestra como una columna de teléfono centrada */}
        <View style={styles.outer}>
          <View style={styles.frame}>
            <AppRoot />
          </View>
        </View>
        <StatusBar style="auto" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.pineDeep },
  outer: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#DCE3DD' : colors.paper, alignItems: 'center' },
  frame: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 480 : undefined, overflow: 'hidden' },
});
