import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { Colors } from '../../constants/colors';

export default function ResetPasswordScreen() {
  const [token,    setToken]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [success,  setSuccess]  = useState(false);
  const [errors,   setErrors]   = useState({});

  function validateField(field, value) {
    let msg = '';
    if (field === 'token' && value && value.length < 6) msg = 'El código tiene 6 dígitos';
    if (field === 'password' && value && value.length < 8) msg = 'Mínimo 8 caracteres';
    if (field === 'confirm' && value && value !== password) msg = 'Las contraseñas no coinciden';
    setErrors(prev => ({ ...prev, [field]: msg }));
  }

  async function handleReset() {
    if (!token.trim())       { setErrors(e => ({ ...e, token: 'Ingresa el código.' })); return; }
    if (password.length < 8) { setErrors(e => ({ ...e, password: 'Mínimo 8 caracteres.' })); return; }
    if (password !== confirm) { setErrors(e => ({ ...e, confirm: 'Las contraseñas no coinciden.' })); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password });
      setSuccess(true);
    } catch (err) {
      setErrors(e => ({ ...e, token: err.message || 'Código inválido o expirado.' }));
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark-circle" size={48} color={Colors.success} />
          </View>
          <Text style={styles.cardTitle}>¡Contraseña actualizada!</Text>
          <Text style={styles.cardSub}>Ya puedes iniciar sesión con tu nueva contraseña.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.btnTxt}>Ir al login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="key-outline" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.cardTitle}>Nueva contraseña</Text>
          <Text style={styles.cardSub}>Ingresa el código que recibiste y elige una nueva contraseña.</Text>

          {/* Code */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Código de 6 dígitos</Text>
            <TextInput
              style={[styles.codeInput, errors.token && styles.codeInputError]}
              placeholder="000000"
              placeholderTextColor={Colors.muted}
              keyboardType="numeric"
              maxLength={6}
              value={token}
              onChangeText={v => { setToken(v); validateField('token', v); }}
              textAlign="center"
            />
            {!!errors.token && <Text style={styles.fieldError}>{errors.token}</Text>}
          </View>

          {/* New password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nueva contraseña</Text>
            <View style={[styles.inputWrap, errors.password && styles.inputWrapError]}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showPass}
                textContentType="newPassword"
                value={password}
                onChangeText={v => { setPassword(v); validateField('password', v); }}
              />
              <TouchableOpacity onPress={() => setShowPass(p => !p)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.muted} />
              </TouchableOpacity>
            </View>
            {!!errors.password && <Text style={styles.fieldError}>{errors.password}</Text>}
          </View>

          {/* Confirm */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirmar contraseña</Text>
            <View style={[styles.inputWrap, errors.confirm && styles.inputWrapError]}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Repite la contraseña"
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showConfirm}
                textContentType="newPassword"
                value={confirm}
                onChangeText={v => { setConfirm(v); validateField('confirm', v); }}
                onSubmitEditing={handleReset}
              />
              <TouchableOpacity onPress={() => setShowConfirm(p => !p)} style={styles.eyeBtn}>
                <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.muted} />
              </TouchableOpacity>
            </View>
            {!!errors.confirm && <Text style={styles.fieldError}>{errors.confirm}</Text>}
          </View>

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={handleReset} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnTxt}>Cambiar contraseña</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.backBtn} onPress={() => router.push('/(auth)/forgot-password')}>
            <Ionicons name="arrow-back" size={16} color={Colors.textSecondary} />
            <Text style={styles.backBtnTxt}>No recibí el código</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.primary },
  scroll:    { flexGrow: 1, justifyContent: 'center', padding: 24 },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, padding: 28, gap: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12, shadowRadius: 24, elevation: 8,
  },
  iconWrap:        { width: 64, height: 64, borderRadius: 16, backgroundColor: Colors.primary + '12', justifyContent: 'center', alignItems: 'center' },
  successIconWrap: { alignItems: 'center' },
  cardTitle: { fontSize: 22, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  cardSub:   { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, lineHeight: 22, marginTop: -8 },

  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },

  codeInput: {
    borderWidth: 2, borderColor: Colors.primary, borderRadius: 14,
    paddingVertical: 16, fontSize: 32, fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: Colors.primary, backgroundColor: Colors.background, letterSpacing: 10,
    textAlign: 'center',
  },
  codeInputError: { borderColor: Colors.danger },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 12, backgroundColor: Colors.background, paddingHorizontal: 14,
  },
  inputWrapError: { borderColor: Colors.danger },
  inputIcon:  { marginRight: 10 },
  input:      { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textPrimary, paddingVertical: 13 },
  eyeBtn:     { padding: 4 },
  fieldError: { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.danger, marginTop: 2 },

  btn:    { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  btnTxt: { color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold' },

  backBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4 },
  backBtnTxt: { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
});
