import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getGuest, createGuest, updateGuest } from '../../../services/guests.service';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';

const STATUS_OPTIONS = [
  { value: 'pending',   label: 'Pendiente'  },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'rejected',  label: 'Rechazado'  },
];

const EMPTY = { event_id: '', name: '', email: '', phone: '', status: 'pending', notes: '' };

export default function GuestFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Invitado' : 'Nuevo Invitado' });

    async function load() {
      try {
        const evList = await getEvents();
        setEvents(evList);
        if (isEdit) {
          const guest = await getGuest(id);
          setForm({
            event_id: String(guest.event_id),
            name:     guest.name    || '',
            email:    guest.email   || '',
            phone:    guest.phone   || '',
            status:   guest.status  || 'pending',
            notes:    guest.notes   || '',
          });
        }
      } catch (err) {
        Alert.alert('Error', err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  function set(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  }

  function validate() {
    const e = {};
    if (!form.event_id) e.event_id = 'Selecciona un evento';
    if (!form.name.trim()) e.name = 'El nombre es obligatorio';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      e.email = 'Correo inválido';
    if (form.phone.trim() && !/^[\d\s+\-().]{7,20}$/.test(form.phone.trim()))
      e.phone = 'Teléfono inválido (7-20 dígitos)';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;

    const payload = {
      event_id: parseInt(form.event_id, 10),
      name:     form.name.trim(),
      email:    form.email.trim()  || null,
      phone:    form.phone.trim()  || null,
      status:   form.status,
      notes:    form.notes.trim()  || null,
    };

    setSaving(true);
    try {
      isEdit ? await updateGuest(id, payload) : await createGuest(payload);
      router.back();
    } catch (err) {
      Alert.alert('Error al guardar', err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

      <Field label="Evento *" error={errors.event_id}>
        <View style={[styles.optContainer, errors.event_id && styles.optContainerError]}>
          {events.length === 0
            ? <Text style={{ color: Colors.muted, fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular' }}>No hay eventos creados</Text>
            : <View style={styles.optRow}>
                {events.map(ev => (
                  <TouchableOpacity
                    key={ev.id}
                    style={[styles.opt, String(ev.id) === form.event_id && styles.optA]}
                    onPress={() => set('event_id', String(ev.id))}
                  >
                    <Text style={[styles.optT, String(ev.id) === form.event_id && styles.optTA]}>
                      {ev.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
          }
        </View>
      </Field>

      <Field label="Nombre completo *" error={errors.name}>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          value={form.name}
          onChangeText={v => set('name', v)}
          placeholder="Nombre del invitado"
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Correo electrónico" error={errors.email}>
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          value={form.email}
          onChangeText={v => set('email', v)}
          placeholder="correo@ejemplo.com"
          placeholderTextColor={Colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </Field>

      <Field label="Teléfono" error={errors.phone}>
        <TextInput
          style={[styles.input, errors.phone && styles.inputError]}
          value={form.phone}
          onChangeText={v => set('phone', v)}
          placeholder="+52 55 0000 0000"
          placeholderTextColor={Colors.muted}
          keyboardType="phone-pad"
        />
      </Field>

      <Field label="Estado de confirmación">
        <View style={styles.optRow}>
          {STATUS_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.opt, form.status === opt.value && styles.optA]}
              onPress={() => set('status', opt.value)}
            >
              <Text style={[styles.optT, form.status === opt.value && styles.optTA]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Field>

      <Field label="Notas">
        <TextInput
          style={[styles.input, styles.textarea]}
          value={form.notes}
          onChangeText={v => set('notes', v)}
          placeholder="Restricciones alimentarias, mesa asignada, etc."
          placeholderTextColor={Colors.muted}
          multiline
          numberOfLines={3}
        />
      </Field>

      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving
          ? <ActivityIndicator color="#FFF" />
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar invitado'}</Text>
        }
      </TouchableOpacity>

    </ScrollView>
  );
}

function Field({ label, error, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {!!error && (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle-outline" size={13} color={Colors.danger} />
          <Text style={styles.errorTxt}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content:   { padding: 16, paddingBottom: 40 },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  field:     { marginBottom: 16 },
  label:     { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textPrimary,
  },
  inputError: { borderColor: Colors.danger },
  textarea:   { minHeight: 80, textAlignVertical: 'top' },
  errorRow:   { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  errorTxt:   { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.danger },
  optRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optContainer:      { padding: 4 },
  optContainerError: { borderWidth: 1.5, borderColor: Colors.danger, borderRadius: 10, padding: 8 },
  opt:   { borderWidth: 1.5, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  optA:  { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optT:  { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium', color: Colors.textSecondary },
  optTA: { color: '#FFF', fontFamily: 'PlusJakartaSans_700Bold' },
  saveBtn:    { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  saveBtnText:{ color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold' },
});
