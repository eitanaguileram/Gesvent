import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getItems, deleteItem } from '../../../services/inventory.service';
import { Colors } from '../../../constants/colors';

const STATUS = { available: { label: 'Disponible', color: Colors.success }, in_use: { label: 'En uso', color: Colors.warning }, maintenance: { label: 'Mantenimiento', color: Colors.danger } };

export default function InventoryScreen() {
  const navigation = useNavigation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({
      title: 'Inventario',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={() => router.push('/(app)/inventory/form')}>
          <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 15 }}>+ Nuevo</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await getItems()); }
    catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleDelete(id, name) {
    Alert.alert('Eliminar', `¿Eliminar "${name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try { await deleteItem(id); setItems(p => p.filter(x => x.id !== id)); }
        catch (err) { Alert.alert('Error', err.message); }
      }},
    ]);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <FlatList
      style={{ backgroundColor: Colors.background }}
      contentContainerStyle={s.content}
      data={items}
      keyExtractor={i => String(i.id)}
      renderItem={({ item }) => (
        <View style={s.card}>
          <View style={s.row}>
            <Text style={s.name}>{item.name}</Text>
            <View style={[s.badge, { backgroundColor: STATUS[item.status].color }]}>
              <Text style={s.badgeTxt}>{STATUS[item.status].label}</Text>
            </View>
          </View>
          {item.category ? <Text style={s.sub}>📁 {item.category}</Text> : null}
          <Text style={s.sub}>📦 {item.quantity} {item.unit}</Text>
          <View style={s.actions}>
            <TouchableOpacity style={s.editBtn} onPress={() => router.push({ pathname: '/(app)/inventory/form', params: { id: item.id } })}>
              <Text style={s.editTxt}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.delBtn} onPress={() => handleDelete(item.id, item.name)}>
              <Text style={s.delTxt}>Eliminar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={{ fontSize: 48 }}>📦</Text>
          <Text style={s.emptyTxt}>No hay artículos en inventario</Text>
          <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(app)/inventory/form')}>
            <Text style={{ color: '#FFF', fontWeight: '700' }}>Agregar artículo</Text>
          </TouchableOpacity>
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  content:  { padding: 16, gap: 12, paddingBottom: 32 },
  center:   { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card:     { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 3 },
  row:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name:     { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  sub:      { fontSize: 13, color: Colors.textSecondary },
  badge:    { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  actions:  { flexDirection: 'row', gap: 8, marginTop: 4 },
  editBtn:  { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  editTxt:  { color: '#FFF', fontSize: 12, fontWeight: '600' },
  delBtn:   { backgroundColor: '#FEE2E2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  delTxt:   { color: Colors.danger, fontSize: 12, fontWeight: '600' },
  empty:    { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTxt: { fontSize: 16, color: Colors.textSecondary },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
});
