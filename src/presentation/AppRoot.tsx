import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { Conversation } from '../domain/entities/Conversation';
import { useAuth } from './context/AuthContext';
import { AuthScreen } from './screens/AuthScreen';
import { ChatScreen } from './screens/ChatScreen';
import { HomeScreen } from './screens/HomeScreen';
import { colors } from './theme';

// Navegación mínima: la pantalla de chat va encima del home.
export function AppRoot() {
  const { user, booting } = useAuth();
  const [chat, setChat] = useState<Conversation | null>(null);

  // Si se cierra sesión, se limpia el chat abierto
  useEffect(() => {
    if (!user) setChat(null);
  }, [user]);

  const closeChat = useCallback(() => setChat(null), []);

  // Botón físico "atrás" en Android
  useEffect(() => {
    if (!chat) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeChat();
      return true;
    });
    return () => sub.remove();
  }, [chat, closeChat]);

  if (booting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.pine} />
      </View>
    );
  }
  if (!user) return <AuthScreen />;
  if (chat) return <ChatScreen user={user} conversation={chat} onBack={closeChat} />;
  return <HomeScreen user={user} onOpenChat={setChat} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
});
