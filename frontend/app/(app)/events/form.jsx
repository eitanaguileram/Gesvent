import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getEvent, createEvent, updateEvent } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';
import DatePickerInput from '../../../components/DatePickerInput';
import TimePickerInput from '../../../components/TimePickerInput';

const STATUS_OPTIONS = [
  { value: 'draft',     label: 'Borrador'   },
  { value: 'active',    label: 'Activo'     },
  { value: 'completed', label: 'Completado' },
  { value: 'cancelled', label: 'Cancelado'  },
];

const EMPTY_FORM = {
  title: '', description: '', event_date: '',
  event_time: '', location: '', status: 'draft', capacity: '',
};

export default function EventFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY_FORM);
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Evento' : 'Nuevo Evento' });
    if (isEdit) {
      getEvent(id)
        .then(ev => setForm({
          title:       ev.title       || '',
          description: ev.description || '',
          event_date:  ev.event_date  ? ev.event_date.split('T')[0] : '',
          event_time:  ev.event_time  || '',
          location:    ev.location    || '',
          status:      ev.status      || 'draft',
          capacity:    ev.capacity    ? String(ev.capacity) : '',
        }))
        .catch(err => Alert.alert('Error', err.message))
        .finally(() => setLoading(false));
    }
  }, [id]);

  function set(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  }

  function validate() {
    const e = {};
    if (!form.title.trim())   e.title = 'El título es obligatorio';
    if (!form.event_date)     e.event_date = 'La fecha es obligatoria';
    if (form.capacity && (!/^\d+$/.test(form.capacity) || parseInt(form.capacity, 10) < 1))
      e.capacity = 'La capacidad debe ser un número entero mayor a 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const payload = {
      title:       form.title.trim(),
      description: form.description.trim() || null,
      event_date:  form.event_date,
      event_time:  form.event_time || null,
      location:    form.location.trim() || null,
      status:      form.status,
      capacity:    form.capacity ? parseInt(form.capacity, 10) : null,
    };
    setSaving(true);
    try {
      isEdit ? await updateEvent(id, payload) : await createEvent(payload);
      router.back();
    } catch (err) {
      Alert.alert('Error al guardar', err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

      <Field label="Título *" error={errors.title}>
        <TextInput
          style={[styles.input, errors.title && styles.inputError]}
          value={form.title}
          onChangeText={v => set('title', v)}
          placeholder="Nombre del evento"
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Descripción">
        <TextInput
          style={[styles.input, styles.textarea]}
          value={form.description}
          onChangeText={v => set('description', v)}
          placeholder="Descripción breve"
          placeholderTextColor={Colors.muted}
          multiline
          numberOfLines={3}
        />
      </Field>

      <Field label="Fecha *" error={errors.event_date}>
        <DatePickerInput
          value={form.event_date}
          onChange={v => set('event_date', v)}
          placeholder="Seleccionar fecha del evento"
          error={!!errors.event_date}
        />
      </Field>

      <Field label="Hora (opcional)">
        <TimePickerInput
          value={form.event_time}
          onChange={v => set('event_time', v)}
        />
      </Field>

      <Field label="Lugar">
        <TextInput
          style={styles.input}
          value={form.location}
          onChangeText={v => set('location', v)}
          placeholder="Salón, dirección, etc."
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Capacidad (personas)" error={errors.capacity}>
        <TextInput
          style={[styles.input, errors.capacity && styles.inputError]}
          value={form.capacity}
          onChangeText={v => set('capacity', v)}
          placeholder="150"
          placeholderTextColor={Colors.muted}
          keyboardType="numeric"
        />
      </Field>

      <Field label="Estado">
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

      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving
          ? <ActivityIndicator color="#FFF" />
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Crear evento'}</Text>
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
