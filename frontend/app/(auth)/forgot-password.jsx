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

export default function ForgotPasswordScreen() {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState('');

  async function handleSend() {
    if (!email.trim() || !email.includes('@') || !email.includes('.')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.card}>
          <View style={styles.successIconWrap}>
            <Ionicons name="mail" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.cardTitle}>Revisa tu correo</Text>
          <Text style={styles.cardSub}>
            Si el correo <Text style={styles.emailHighlight}>{email}</Text> está registrado, recibirás un código de 6 dígitos válido por 30 minutos.
          </Text>
          <View style={styles.hintBox}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.primary} />
            <Text style={styles.hintTxt}>En desarrollo, revisa Mailpit en <Text style={styles.hintBold}>http://localhost:8025</Text></Text>
          </View>
          <TouchableOpacity style={styles.btn} onPress={() => router.push('/(auth)/reset-password')}>
            <Text style={styles.btnTxt}>Tengo mi código</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => setSent(false)}>
            <Text style={styles.outlineBtnTxt}>Reenviar código</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={16} color={Colors.textSecondary} />
            <Text style={styles.backBtnTxt}>Volver al login</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="lock-open-outline" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.cardTitle}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.cardSub}>Ingresa tu correo y te enviaremos un código para restablecerla.</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Correo electrónico</Text>
            <View style={[styles.inputWrap, error && styles.inputWrapError]}>
              <Ionicons name="mail-outline" size={18} color={Colors.muted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="correo@ejemplo.com"
                placeholderTextColor={Colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={v => { setEmail(v); setError(''); }}
                onSubmitEditing={handleSend}
              />
            </View>
            {!!error && <Text style={styles.fieldError}>{error}</Text>}
          </View>

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={handleSend} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnTxt}>Enviar código</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={16} color={Colors.textSecondary} />
            <Text style={styles.backBtnTxt}>Volver al login</Text>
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
  iconWrap:       { width: 64, height: 64, borderRadius: 16, backgroundColor: Colors.primary + '12', justifyContent: 'center', alignItems: 'center' },
  successIconWrap:{ width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primary + '12', justifyContent: 'center', alignItems: 'center' },
  cardTitle: { fontSize: 22, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  cardSub:   { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, lineHeight: 22 },
  emailHighlight: { fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },

  hintBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: Colors.primary + '0D', borderRadius: 10, padding: 12 },
  hintTxt:  { flex: 1, fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.primary, lineHeight: 18 },
  hintBold: { fontFamily: 'PlusJakartaSans_700Bold' },

  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 12, backgroundColor: Colors.background, paddingHorizontal: 14,
  },
  inputWrapError: { borderColor: Colors.danger },
  inputIcon:  { marginRight: 10 },
  input:      { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textPrimary, paddingVertical: 13 },
  fieldError: { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.danger, marginTop: 2 },

  btn:    { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  btnTxt: { color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold' },

  outlineBtn:    { borderWidth: 1.5, borderColor: Colors.border, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  outlineBtnTxt: { color: Colors.textSecondary, fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold' },

  backBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4 },
  backBtnTxt: { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
});
