import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getBudget, createEntry, updateEntry } from '../../../services/budget.service';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';
import DatePickerInput from '../../../components/DatePickerInput';

const TYPE_OPTS   = [
  { value: 'income',  label: 'Ingreso' },
  { value: 'expense', label: 'Egreso'  },
];
const STATUS_OPTS = [
  { value: 'pending',   label: 'Pendiente'  },
  { value: 'paid',      label: 'Pagado'     },
  { value: 'cancelled', label: 'Cancelado'  },
];
const CATEGORIES = ['Venue', 'Catering', 'Decoración', 'Transporte', 'Personal', 'Marketing', 'Otro'];

const EMPTY = {
  event_id: '', type: 'expense', category: '',
  description: '', amount: '', status: 'pending', date: '',
};

export default function BudgetFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Registro' : 'Nuevo Registro' });
    async function load() {
      try {
        setEvents(await getEvents());
        if (isEdit) {
          const data = await getBudget({});
          const entry = data.entries.find(e => String(e.id) === String(id));
          if (entry) {
            setForm({
              event_id:    String(entry.event_id),
              type:        entry.type,
              category:    entry.category    || '',
              description: entry.description || '',
              amount:      String(entry.amount),
              status:      entry.status,
              date:        entry.date ? entry.date.split('T')[0] : '',
            });
          }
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
    if (!form.description.trim()) e.description = 'La descripción es obligatoria';
    if (!form.amount || isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0)
      e.amount = 'El monto debe ser un número mayor a 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const payload = {
      event_id:    parseInt(form.event_id, 10),
      type:        form.type,
      category:    form.category    || null,
      description: form.description.trim(),
      amount:      parseFloat(form.amount),
      status:      form.status,
      date:        form.date        || null,
    };
    setSaving(true);
    try {
      isEdit ? await updateEntry(id, payload) : await createEntry(payload);
      router.back();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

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

      <Field label="Tipo *">
        <View style={styles.optRow}>
          {TYPE_OPTS.map(o => (
            <TouchableOpacity
              key={o.value}
              style={[styles.opt, form.type === o.value && styles.optA]}
              onPress={() => set('type', o.value)}
            >
              <Text style={[styles.optT, form.type === o.value && styles.optTA]}>{o.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Field>

      <Field label="Categoría">
        <View style={styles.optRow}>
          {CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.opt, form.category === c && styles.optA]}
              onPress={() => set('category', c)}
            >
              <Text style={[styles.optT, form.category === c && styles.optTA]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Field>

      <Field label="Descripción *" error={errors.description}>
        <TextInput
          style={[styles.input, errors.description && styles.inputError]}
          value={form.description}
          onChangeText={v => set('description', v)}
          placeholder="Renta de salón, pago a DJ..."
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Monto ($) *" error={errors.amount}>
        <TextInput
          style={[styles.input, errors.amount && styles.inputError]}
          value={form.amount}
          onChangeText={v => set('amount', v)}
          placeholder="0.00"
          placeholderTextColor={Colors.muted}
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Fecha (opcional)">
        <DatePickerInput
          value={form.date}
          onChange={v => set('date', v)}
          placeholder="Seleccionar fecha"
        />
      </Field>

      <Field label="Estado">
        <View style={styles.optRow}>
          {STATUS_OPTS.map(o => (
            <TouchableOpacity
              key={o.value}
              style={[styles.opt, form.status === o.value && styles.optA]}
              onPress={() => set('status', o.value)}
            >
              <Text style={[styles.optT, form.status === o.value && styles.optTA]}>{o.label}</Text>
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
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar registro'}</Text>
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
