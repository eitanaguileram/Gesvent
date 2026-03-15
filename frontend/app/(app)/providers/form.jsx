import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getProvider, createProvider, updateProvider } from '../../../services/providers.service';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';

const CONTRACT_OPTS = [
  { value: 'pending',   label: 'Pendiente'  },
  { value: 'signed',    label: 'Firmado'    },
  { value: 'cancelled', label: 'Cancelado'  },
];
const PAYMENT_OPTS = [
  { value: 'pending', label: 'Pendiente' },
  { value: 'partial', label: 'Parcial'   },
  { value: 'paid',    label: 'Pagado'    },
];

const EMPTY = {
  event_id: '', name: '', service_type: '', contact_name: '',
  phone: '', email: '', contract_status: 'pending', payment_status: 'pending',
  total_amount: '', paid_amount: '', notes: '',
};

export default function ProviderFormScreen() {
  const { id }     = useLocalSearchParams();
  const navigation = useNavigation();
  const isEdit     = Boolean(id);

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Editar Proveedor' : 'Nuevo Proveedor' });
    async function load() {
      try {
        setEvents(await getEvents());
        if (isEdit) {
          const p = await getProvider(id);
          setForm({
            event_id:         String(p.event_id),
            name:             p.name             || '',
            service_type:     p.service_type     || '',
            contact_name:     p.contact_name     || '',
            phone:            p.phone            || '',
            email:            p.email            || '',
            contract_status:  p.contract_status  || 'pending',
            payment_status:   p.payment_status   || 'pending',
            total_amount:     String(p.total_amount || ''),
            paid_amount:      String(p.paid_amount  || ''),
            notes:            p.notes            || '',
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
    if (form.total_amount && (isNaN(parseFloat(form.total_amount)) || parseFloat(form.total_amount) < 0))
      e.total_amount = 'Ingresa un monto válido (≥ 0)';
    if (form.paid_amount && (isNaN(parseFloat(form.paid_amount)) || parseFloat(form.paid_amount) < 0))
      e.paid_amount = 'Ingresa un monto válido (≥ 0)';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    const payload = {
      event_id:        parseInt(form.event_id, 10),
      name:            form.name.trim(),
      service_type:    form.service_type    || null,
      contact_name:    form.contact_name    || null,
      phone:           form.phone           || null,
      email:           form.email           || null,
      contract_status: form.contract_status,
      payment_status:  form.payment_status,
      total_amount:    parseFloat(form.total_amount) || 0,
      paid_amount:     parseFloat(form.paid_amount)  || 0,
      notes:           form.notes           || null,
    };
    setSaving(true);
    try {
      isEdit ? await updateProvider(id, payload) : await createProvider(payload);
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

      <Field label="Nombre / Empresa *" error={errors.name}>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          value={form.name}
          onChangeText={v => set('name', v)}
          placeholder="Nombre del proveedor"
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Tipo de servicio">
        <TextInput
          style={styles.input}
          value={form.service_type}
          onChangeText={v => set('service_type', v)}
          placeholder="Catering, sonido, fotografía..."
          placeholderTextColor={Colors.muted}
        />
      </Field>

      <Field label="Contacto">
        <TextInput
          style={styles.input}
          value={form.contact_name}
          onChangeText={v => set('contact_name', v)}
          placeholder="Nombre del contacto"
          placeholderTextColor={Colors.muted}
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

      <Field label="Email" error={errors.email}>
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          value={form.email}
          onChangeText={v => set('email', v)}
          placeholder="proveedor@mail.com"
          placeholderTextColor={Colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </Field>

      <Field label="Monto total ($)" error={errors.total_amount}>
        <TextInput
          style={[styles.input, errors.total_amount && styles.inputError]}
          value={form.total_amount}
          onChangeText={v => set('total_amount', v)}
          placeholder="0.00"
          placeholderTextColor={Colors.muted}
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Monto pagado ($)" error={errors.paid_amount}>
        <TextInput
          style={[styles.input, errors.paid_amount && styles.inputError]}
          value={form.paid_amount}
          onChangeText={v => set('paid_amount', v)}
          placeholder="0.00"
          placeholderTextColor={Colors.muted}
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Contrato">
        <View style={styles.optRow}>
          {CONTRACT_OPTS.map(o => (
            <TouchableOpacity
              key={o.value}
              style={[styles.opt, form.contract_status === o.value && styles.optA]}
              onPress={() => set('contract_status', o.value)}
            >
              <Text style={[styles.optT, form.contract_status === o.value && styles.optTA]}>{o.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Field>

      <Field label="Pago">
        <View style={styles.optRow}>
          {PAYMENT_OPTS.map(o => (
            <TouchableOpacity
              key={o.value}
              style={[styles.opt, form.payment_status === o.value && styles.optA]}
              onPress={() => set('payment_status', o.value)}
            >
              <Text style={[styles.optT, form.payment_status === o.value && styles.optTA]}>{o.label}</Text>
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
          : <Text style={styles.saveBtnText}>{isEdit ? 'Guardar cambios' : 'Agregar proveedor'}</Text>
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
