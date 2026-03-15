import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getTask, createTask, updateTask } from '../../../services/tasks.service';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';
import DatePickerInput from '../../../components/DatePickerInput';

const STATUS_OPTIONS   = [
  { value: 'pending',     label: 'Pendiente'   },
  { value: 'in_progress', label: 'En progreso' },
  { value: 'done',        label: 'Completada'  },
];
const PRIORITY_OPTIONS = [
  { value: 'low',    label: 'Baja'  },
  { value: 'medium', label: 'Media' },
  { value: 'high',   label: 'Alta'  },
];

const EMPTY = {
  event_id: '', title: '', description: '',
  assigned_to: '', status: 'pending', priority: 'medium', due_date: '',
};

export default function TaskFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Tarea' : 'Nueva Tarea' });

    async function load() {
      try {
        const evList = await getEvents();
        setEvents(evList);
        if (isEdit) {
          const task = await getTask(id);
          setForm({
            event_id:    String(task.event_id),
            title:       task.title       || '',
            description: task.description || '',
            assigned_to: task.assigned_to || '',
            status:      task.status      || 'pending',
            priority:    task.priority    || 'medium',
            due_date:    task.due_date    ? task.due_date.split('T')[0] : '',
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
    if (!form.title.trim()) e.title = 'El título es obligatorio';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;

    const payload = {
      event_id:    parseInt(form.event_id, 10),
      title:       form.title.trim(),
      description: form.description.trim() || null,
      assigned_to: form.assigned_to.trim() || null,
      status:      form.status,
      priority:    form.priority,
      due_date:    form.due_date || null,
    };

    setSaving(true);
    try {
      isEdit ? await updateTask(id, payload) : await createTask(payload);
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

      {/* Evento */}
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

      <Field label="Título *" error={errors.title}>
        <TextInput
          style={[styles.input, errors.title && styles.inputError]}
          value={form.title}
          onChangeText={v => set('title', v)}
          placeholder="Nombre de la tarea"
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Descripción">
        <TextInput
          style={[styles.input, styles.textarea]}
          value={form.description}
          onChangeText={v => set('description', v)}
          placeholder="Detalle opcional"
          placeholderTextColor={Colors.muted}
          multiline
          numberOfLines={3}
        />
      </Field>

      <Field label="Responsable">
        <TextInput
          style={styles.input}
          value={form.assigned_to}
          onChangeText={v => set('assigned_to', v)}
          placeholder="Nombre del responsable"
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Fecha límite (opcional)">
        <DatePickerInput
          value={form.due_date}
          onChange={v => set('due_date', v)}
          placeholder="Seleccionar fecha límite"
        />
      </Field>

      <Field label="Prioridad">
        <View style={styles.optRow}>
          {PRIORITY_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.opt, form.priority === opt.value && styles.optA]}
              onPress={() => set('priority', opt.value)}
            >
              <Text style={[styles.optT, form.priority === opt.value && styles.optTA]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Crear tarea'}</Text>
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
