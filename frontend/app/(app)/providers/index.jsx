import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getProviders, deleteProvider } from '../../../services/providers.service';
import { Colors } from '../../../constants/colors';
import TabBar from '../../../components/TabBar';

const CONTRACT = { pending: { label: 'Sin contrato', color: '#9CA3AF' }, signed: { label: 'Firmado', color: Colors.success }, cancelled: { label: 'Cancelado', color: Colors.danger } };
const PAYMENT  = { pending: { label: 'Pendiente', color: Colors.warning }, partial: { label: 'Parcial', color: '#2E86AB' }, paid: { label: 'Pagado', color: Colors.success } };

export default function ProvidersScreen() {
  const navigation = useNavigation();
  const [providers, setProviders] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    navigation.setOptions({
      title: 'Proveedores',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={() => router.push('/(app)/providers/form')}>
          <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 15 }}>+ Nuevo</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const load = useCallback(async () => {
    setLoading(true);
    try { setProviders(await getProviders()); }
    catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleDelete(id, name) {
    Alert.alert('Eliminar', `¿Eliminar "${name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try { await deleteProvider(id); setProviders(p => p.filter(x => x.id !== id)); }
        catch (err) { Alert.alert('Error', err.message); }
      }},
    ]);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <View style={s.root}>
      <FlatList
        style={{ backgroundColor: Colors.background }}
        contentContainerStyle={s.content}
        data={providers}
        keyExtractor={p => String(p.id)}
        renderItem={({ item: p }) => (
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.name}>{p.name}</Text>
              <View style={[s.badge, { backgroundColor: CONTRACT[p.contract_status].color }]}>
                <Text style={s.badgeText}>{CONTRACT[p.contract_status].label}</Text>
              </View>
            </View>
            {p.service_type ? <Text style={s.sub}>🔧 {p.service_type}</Text> : null}
            {p.contact_name ? <Text style={s.sub}>👤 {p.contact_name}</Text> : null}
            {p.event_title  ? <Text style={s.sub}>📅 {p.event_title}</Text>  : null}
            <View style={s.amountRow}>
              <View style={[s.payBadge, { backgroundColor: PAYMENT[p.payment_status].color }]}>
                <Text style={s.badgeText}>{PAYMENT[p.payment_status].label}</Text>
              </View>
              <Text style={s.amount}>${Number(p.paid_amount).toFixed(2)} / ${Number(p.total_amount).toFixed(2)}</Text>
            </View>
            <View style={s.actions}>
              <TouchableOpacity style={s.editBtn} onPress={() => router.push({ pathname: '/(app)/providers/form', params: { id: p.id } })}>
                <Text style={s.editTxt}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.delBtn} onPress={() => handleDelete(p.id, p.name)}>
                <Text style={s.delTxt}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{ fontSize: 48 }}>🏢</Text>
            <Text style={s.emptyTxt}>No hay proveedores</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(app)/providers/form')}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Agregar proveedor</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <TabBar active="providers" />
    </View>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: Colors.background },
  content:   { padding: 16, gap: 12, paddingBottom: 32 },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card:      { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 3 },
  row:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name:      { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  sub:       { fontSize: 13, color: Colors.textSecondary },
  badge:     { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  payBadge:  { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  amount:    { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  actions:   { flexDirection: 'row', gap: 8, marginTop: 4 },
  editBtn:   { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  editTxt:   { color: '#FFF', fontSize: 12, fontWeight: '600' },
  delBtn:    { backgroundColor: '#FEE2E2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  delTxt:    { color: Colors.danger, fontSize: 12, fontWeight: '600' },
  empty:     { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTxt:  { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:  { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
});
