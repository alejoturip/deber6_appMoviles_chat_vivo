import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UserRole } from '../../domain/entities/User';
import { BrandLogo, APP_TAGLINE } from '../components/BrandMark';
import { Button } from '../components/Button';
import { MarketScene } from '../components/MarketScene';
import { TextField, TextFieldRef } from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { colors, radius, type } from '../theme';
import { errorMessage } from '../utils';

type Mode = 'login' | 'register';
type Errors = Partial<Record<'name' | 'email' | 'password', string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLES: { value: UserRole; title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'customer', title: 'Cliente', subtitle: 'Pregunto antes de comprar', icon: 'bag-handle-outline' },
  { value: 'seller', title: 'Vendedor', subtitle: 'Publico y respondo', icon: 'storefront-outline' },
];

// Fuerza de la contraseña de 0 a 3, solo como guía visual
function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}
const STRENGTH = [
  { label: 'Muy corta', color: colors.danger },
  { label: 'Débil', color: colors.danger },
  { label: 'Aceptable', color: colors.marigold },
  { label: 'Segura', color: colors.success },
];

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<TextFieldRef>(null);

  const [mode, setMode] = useState<Mode>('login');
  const [role, setRole] = useState<UserRole>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const strength = passwordStrength(password);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setFormError(null);
  };

  const validate = (): boolean => {
    const next: Errors = {};
    if (isRegister && name.trim().length < 2) next.name = 'Escribe tu nombre y apellido.';
    if (!EMAIL_REGEX.test(email.trim())) next.email = 'Revisa el formato, por ejemplo ana@correo.com';
    if (isRegister && password.length < 8) next.password = 'Usa al menos 8 caracteres.';
    if (!isRegister && !password) next.password = 'Escribe tu contraseña.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFormError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      if (isRegister) await signUp({ name, email, password, role });
      else await signIn(email, password);
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + 28 }]}>
          <BrandLogo size={34} light />
          <Text style={styles.heroTitle}>
            {isRegister ? 'Crea tu cuenta y empieza a conversar' : APP_TAGLINE}
          </Text>
          <MarketScene />
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 28 }]}>
          <View style={styles.segment} accessibilityRole="tablist">
            {(['login', 'register'] as const).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => switchMode(m)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[styles.segmentItem, active && styles.segmentActive]}
                >
                  <Text style={[styles.segmentText, active && { color: colors.ink }]}>
                    {m === 'login' ? 'Iniciar sesión' : 'Registrarme'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {isRegister && (
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>Tipo de cuenta</Text>
              <View style={styles.roles} accessibilityRole="radiogroup">
                {ROLES.map((r) => {
                  const active = role === r.value;
                  return (
                    <Pressable
                      key={r.value}
                      onPress={() => setRole(r.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      style={[styles.role, active && styles.roleActive]}
                    >
                      <View style={styles.roleTop}>
                        <Ionicons name={r.icon} size={22} color={active ? colors.pine : colors.muted} />
                        <View style={[styles.radio, active && styles.radioActive]}>
                          {active && <View style={styles.radioDot} />}
                        </View>
                      </View>
                      <Text style={[styles.roleTitle, active && { color: colors.pine }]}>{r.title}</Text>
                      <Text style={styles.roleSubtitle}>{r.subtitle}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {isRegister && (
            <TextField
              label="Nombre y apellido"
              icon="person-outline"
              value={name}
              onChangeText={setName}
              placeholder="Ana Morales"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.name}
            />
          )}
          <TextField
            ref={emailRef}
            label="Correo electrónico"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            placeholder="ana@correo.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={errors.email}
          />
          <View style={{ gap: 8 }}>
            <TextField
              ref={passwordRef}
              label="Contraseña"
              icon="lock-closed-outline"
              value={password}
              onChangeText={setPassword}
              placeholder={isRegister ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
              password
              autoCapitalize="none"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              textContentType={isRegister ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={submit}
              error={errors.password}
            />
            {isRegister && password.length > 0 && !errors.password && (
              <View style={styles.strengthRow}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3].map((i) => (
                    <View
                      key={i}
                      style={[styles.strengthBar, i <= strength && { backgroundColor: STRENGTH[strength].color }]}
                    />
                  ))}
                </View>
                <Text style={[styles.strengthLabel, { color: STRENGTH[strength].color }]}>
                  {STRENGTH[strength].label}
                </Text>
              </View>
            )}
          </View>

          {formError && (
            <View style={styles.formError} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}

          <Button
            label={isRegister ? `Crear cuenta de ${role === 'seller' ? 'vendedor' : 'cliente'}` : 'Iniciar sesión'}
            onPress={submit}
            loading={loading}
            style={{ marginTop: 4 }}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{isRegister ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'}</Text>
            <Pressable onPress={() => switchMode(isRegister ? 'login' : 'register')} hitSlop={8} accessibilityRole="link">
              <Text style={styles.switchLink}>{isRegister ? 'Inicia sesión' : 'Crea una cuenta'}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.pineDeep },
  hero: { paddingHorizontal: 24, paddingBottom: 48, gap: 14 },
  heroTitle: { ...type.hero, fontSize: 32, lineHeight: 36, color: colors.white, maxWidth: 360 },

  sheet: {
    flexGrow: 1,
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -28,
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 18,
  },
  segment: { flexDirection: 'row', backgroundColor: '#E5EAE6', borderRadius: radius.md, padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 11 },
  segmentActive: { backgroundColor: colors.surface, boxShadow: '0px 1px 3px rgba(18, 52, 42, 0.12)' },
  segmentText: { ...type.label, fontSize: 14, color: colors.muted },
  label: { ...type.label, color: colors.ink },
  roles: { flexDirection: 'row', gap: 12 },
  role: {
    flex: 1,
    gap: 4,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  roleActive: { borderColor: colors.pine, backgroundColor: '#F1F7F3' },
  roleTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.pine },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.pine },
  roleTitle: { ...type.bodyStrong, color: colors.ink },
  roleSubtitle: { ...type.small, color: colors.muted },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  strengthBars: { flexDirection: 'row', gap: 4, flex: 1 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
  strengthLabel: { ...type.small, width: 72, textAlign: 'right' },
  formError: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    padding: 12,
    borderRadius: radius.sm,
  },
  formErrorText: { ...type.body, fontSize: 14, color: colors.danger, flex: 1 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 2 },
  switchText: { ...type.body, color: colors.muted },
  switchLink: { ...type.bodyStrong, color: colors.pine },
});
