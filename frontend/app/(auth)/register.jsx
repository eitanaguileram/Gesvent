import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/AuthContext';
import { register } from '../../services/auth.service';
import { Colors } from '../../constants/colors';

export default function RegisterScreen() {
  const { setSession } = useAuth();

  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [errors,   setErrors]   = useState({});

  function validateField(field, value) {
    let msg = '';
    if (field === 'name' && value.trim().length < 2) msg = 'Mínimo 2 caracteres';
    if (field === 'email' && value && (!value.includes('@') || !value.includes('.'))) msg = 'Correo inválido';
    if (field === 'password' && value && value.length < 8) msg = 'Mínimo 8 caracteres';
    if (field === 'confirm' && value && value !== password) msg = 'Las contraseñas no coinciden';
    setErrors(prev => ({ ...prev, [field]: msg }));
  }

  async function handleRegister() {
    if (!name.trim())  { Alert.alert('Error', 'El nombre es obligatorio.');       return; }
    if (!email.trim()) { Alert.alert('Error', 'El correo es obligatorio.');        return; }
    if (!email.includes('@')) { Alert.alert('Error', 'Ingresa un correo válido.'); return; }
    if (password.length < 8) { Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres.'); return; }
    if (password !== confirm) { Alert.alert('Error', 'Las contraseñas no coinciden.'); return; }

    setLoading(true);
    try {
      const data = await register(name.trim(), email.trim().toLowerCase(), password);
      setSession(data.user, data.token);
      router.replace('/(app)/dashboard');
    } catch (err) {
      Alert.alert('Error al registrarse', err.message || 'Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        <View style={styles.topHeader}>
          <Text style={styles.appName}>Gesvent</Text>
          <Text style={styles.screenName}>Crear cuenta</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Registro</Text>
          <Text style={styles.cardSub}>Completa tus datos para comenzar</Text>

          {/* Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nombre completo</Text>
            <View style={[styles.inputWrap, errors.name && styles.inputWrapError]}>
              <Ionicons name="person-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Tu nombre"
                placeholderTextColor={Colors.muted}
                value={name}
                onChangeText={v => { setName(v); validateField('name', v); }}
                autoCapitalize="words"
              />
            </View>
            {errors.name && <Text style={styles.fieldError}>{errors.name}</Text>}
          </View>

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
                onChangeText={v => { setEmail(v); validateField('email', v); }}
              />
            </View>
            {errors.email && <Text style={styles.fieldError}>{errors.email}</Text>}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contraseña (mínimo 8 caracteres)</Text>
            <View style={[styles.inputWrap, errors.password && styles.inputWrapError]}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showPass}
                textContentType="newPassword"
                autoComplete="new-password"
                value={password}
                onChangeText={v => { setPassword(v); validateField('password', v); }}
              />
              <TouchableOpacity onPress={() => setShowPass(p => !p)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.muted} />
              </TouchableOpacity>
            </View>
            {errors.password && <Text style={styles.fieldError}>{errors.password}</Text>}
          </View>

          {/* Confirm password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirmar contraseña</Text>
            <View style={[styles.inputWrap, errors.confirm && styles.inputWrapError]}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showConfirm}
                textContentType="newPassword"
                autoComplete="new-password"
                value={confirm}
                onChangeText={v => { setConfirm(v); validateField('confirm', v); }}
                onSubmitEditing={handleRegister}
              />
              <TouchableOpacity onPress={() => setShowConfirm(p => !p)} style={styles.eyeBtn}>
                <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.muted} />
              </TouchableOpacity>
            </View>
            {errors.confirm && <Text style={styles.fieldError}>{errors.confirm}</Text>}
          </View>

          <Text style={styles.roleNote}>
            Tu cuenta se creará con el rol <Text style={styles.roleNoteBold}>Organizador</Text>. Un administrador puede asignarte un rol diferente.
          </Text>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#FFFFFF" />
              : <Text style={styles.btnTxt}>Crear cuenta</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginLink} onPress={() => router.back()}>
            <Text style={styles.loginLinkText}>
              ¿Ya tienes cuenta? <Text style={styles.loginLinkBold}>Iniciar sesión</Text>
            </Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  scroll:    { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40, gap: 32 },

  topHeader:  { alignItems: 'center', gap: 4, paddingTop: 8 },
  appName:    { fontSize: 28, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#FFFFFF', letterSpacing: 1 },
  screenName: { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0' },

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

  roleNote:     { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, lineHeight: 18 },
  roleNoteBold: { fontFamily: 'PlusJakartaSans_700Bold', color: Colors.primary },

  btn:        { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  btnDisabled:{ opacity: 0.6 },
  btnTxt:     { color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', letterSpacing: 0.3 },

  loginLink:     { alignItems: 'center', paddingVertical: 4 },
  loginLinkText: { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  loginLinkBold: { fontFamily: 'PlusJakartaSans_700Bold', color: Colors.primary },
});
