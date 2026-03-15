import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/AuthContext';
import { login } from '../../services/auth.service';
import { Colors } from '../../constants/colors';

export default function LoginScreen() {
  const { setSession } = useAuth();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [errors,   setErrors]   = useState({});

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Campos requeridos', 'Ingresa tu correo y contraseña.');
      return;
    }
    setLoading(true);
    try {
      const data = await login(email.trim().toLowerCase(), password);
      setSession(data.user, data.token);
      router.replace('/(app)/dashboard');
    } catch (err) {
      Alert.alert('Error al iniciar sesión', err.message || 'Credenciales inválidas.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Logo area */}
        <View style={styles.logoArea}>
          <View style={styles.logoMark}>
            <Ionicons name="calendar" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.logoText}>Gesvent</Text>
          <Text style={styles.tagline}>Gestión de Eventos</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bienvenido</Text>
          <Text style={styles.cardSub}>Inicia sesión para continuar</Text>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Correo electrónico</Text>
            <View style={[styles.inputWrap, errors.email && styles.inputWrapError]}>
              <Ionicons name="mail-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="correo@ejemplo.com"
                placeholderTextColor={Colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={v => {
                  setEmail(v);
                  if (v && (!v.includes('@') || !v.includes('.'))) {
                    setErrors(prev => ({ ...prev, email: 'Correo inválido' }));
                  } else {
                    setErrors(prev => ({ ...prev, email: '' }));
                  }
                }}
              />
            </View>
            {errors.email && <Text style={styles.fieldError}>{errors.email}</Text>}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contraseña</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showPass}
                textContentType="password"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity onPress={() => setShowPass(p => !p)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.muted} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} style={styles.forgotBtn}>
            <Text style={styles.forgotTxt}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>

          {/* Primary button */}
          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.btnTxt}>Iniciar sesión</Text>
            }
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerTxt}>o</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => router.push('/(auth)/register')}
            activeOpacity={0.85}
          >
            <Text style={styles.outlineBtnTxt}>Crear cuenta nueva</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  scroll:    { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 48, gap: 32 },

  logoArea:  { alignItems: 'center', gap: 12 },
  logoMark:  {
    width: 68, height: 68, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  logoText:  { fontSize: 34, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#FFFFFF', letterSpacing: 1 },
  tagline:   { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0', letterSpacing: 0.5 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  cardTitle: { fontSize: 22, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  cardSub:   { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, marginTop: -8 },

  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 12, backgroundColor: Colors.background,
    paddingHorizontal: 14,
  },
  inputWrapError: { borderColor: Colors.danger },
  inputIcon: { marginRight: 10 },
  input:     { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textPrimary, paddingVertical: 13 },
  eyeBtn:    { padding: 4 },
  fieldError: { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.danger, marginTop: 2 },

  forgotBtn: { alignSelf: 'flex-end', marginTop: -6 },
  forgotTxt: { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.primaryLight },

  btn:        { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  btnDisabled:{ opacity: 0.6 },
  btnTxt:     { color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', letterSpacing: 0.3 },

  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine:{ flex: 1, height: 1, backgroundColor: Colors.border },
  dividerTxt: { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.muted },

  outlineBtn:    { borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  outlineBtnTxt: { color: Colors.primary, fontSize: 15, fontFamily: 'PlusJakartaSans_600SemiBold' },
});
