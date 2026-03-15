import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getItem, createItem, updateItem } from '../../../services/inventory.service';
import { Colors } from '../../../constants/colors';

const STATUS_OPTS = [
  { value: 'available',   label: 'Disponible'   },
  { value: 'in_use',      label: 'En uso'        },
  { value: 'maintenance', label: 'Mantenimiento' },
];

const EMPTY = { name: '', category: '', quantity: '0', unit: 'pcs', status: 'available', notes: '' };

export default function InventoryFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Artículo' : 'Nuevo Artículo' });
    if (isEdit) {
      getItem(id)
        .then(item => setForm({
          name:     item.name     || '',
          category: item.category || '',
          quantity: String(item.quantity ?? 0),
          unit:     item.unit     || 'pcs',
          status:   item.status   || 'available',
          notes:    item.notes    || '',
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
    if (!form.name.trim()) e.name = 'El nombre es obligatorio';
    if (form.quantity && (!/^\d+$/.test(form.quantity) || parseInt(form.quantity, 10) < 0))
      e.quantity = 'La cantidad debe ser un número entero (≥ 0)';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const payload = {
      name:     form.name.trim(),
      category: form.category || null,
      quantity: parseInt(form.quantity, 10) || 0,
      unit:     form.unit || 'pcs',
      status:   form.status,
      notes:    form.notes || null,
    };
    setSaving(true);
    try {
      isEdit ? await updateItem(id, payload) : await createItem(payload);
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

      <Field label="Nombre *" error={errors.name}>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          value={form.name}
          onChangeText={v => set('name', v)}
          placeholder="Silla plegable, proyector..."
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Categoría">
        <TextInput
          style={styles.input}
          value={form.category}
          onChangeText={v => set('category', v)}
          placeholder="Mobiliario, equipo AV..."
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Cantidad" error={errors.quantity}>
        <TextInput
          style={[styles.input, errors.quantity && styles.inputError]}
          value={form.quantity}
          onChangeText={v => set('quantity', v)}
          placeholder="0"
          placeholderTextColor={Colors.muted}
          keyboardType="numeric"
        />
      </Field>

      <Field label="Unidad">
        <TextInput
          style={styles.input}
          value={form.unit}
          onChangeText={v => set('unit', v)}
          placeholder="pcs, kg, m..."
          placeholderTextColor={Colors.muted}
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

      <Field label="Notas">
        <TextInput
          style={[styles.input, styles.textarea]}
          value={form.notes}
          onChangeText={v => set('notes', v)}
          placeholder="Observaciones"
          placeholderTextColor={Colors.muted}
          multiline
        />
      </Field>

      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving
          ? <ActivityIndicator color="#FFF" />
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar artículo'}</Text>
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
