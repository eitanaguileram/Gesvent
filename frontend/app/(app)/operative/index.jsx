import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';

const STATUS_COLORS = { draft: '#9CA3AF', active: Colors.success, completed: Colors.primaryLight, cancelled: Colors.danger };
const STATUS_LABELS = { draft: 'Borrador', active: 'Activo', completed: 'Completado', cancelled: 'Cancelado' };

export default function OperativeIndexScreen() {
  const navigation = useNavigation();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { navigation.setOptions({ title: 'Modo Operativo' }); }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try { setEvents(await getEvents()); }
    catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>🚨 Centro de Operaciones</Text>
        <Text style={s.headerSub}>Selecciona el evento activo para iniciar</Text>
      </View>

      <FlatList
        contentContainerStyle={s.content}
        data={events}
        keyExtractor={e => String(e.id)}
        renderItem={({ item: ev }) => {
          const date = new Date(ev.event_date).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
          return (
            <TouchableOpacity
              style={[s.card, ev.status === 'active' && s.cardActive]}
              onPress={() => router.push(`/(app)/operative/${ev.id}`)}
              activeOpacity={0.8}
            >
              <View style={s.cardRow}>
                <Text style={s.cardTitle}>{ev.title}</Text>
                <View style={[s.badge, { backgroundColor: STATUS_COLORS[ev.status] }]}>
                  <Text style={s.badgeTxt}>{STATUS_LABELS[ev.status]}</Text>
                </View>
              </View>
              <Text style={s.cardInfo}>📅 {date}</Text>
              {ev.location ? <Text style={s.cardInfo}>📍 {ev.location}</Text> : null}
              <View style={s.enterRow}>
                <Text style={s.enterTxt}>Entrar al modo operativo →</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{ fontSize: 48 }}>📋</Text>
            <Text style={s.emptyTxt}>No hay eventos disponibles</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(app)/events/form')}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Crear evento</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.background },
  center:     { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header:     { backgroundColor: Colors.primary, padding: 20, gap: 4 },
  headerTitle:{ fontSize: 20, fontWeight: '800', color: '#FFF' },
  headerSub:  { fontSize: 13, color: '#A8C4E0' },
  content:    { padding: 16, gap: 12, paddingBottom: 32 },
  card:       { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 8, borderWidth: 2, borderColor: 'transparent', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 3 },
  cardActive: { borderColor: Colors.success },
  cardRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle:  { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  cardInfo:   { fontSize: 13, color: Colors.textSecondary },
  badge:      { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt:   { fontSize: 11, fontWeight: '700', color: '#FFF' },
  enterRow:   { marginTop: 4 },
  enterTxt:   { fontSize: 13, color: Colors.primaryLight, fontWeight: '600' },
  empty:      { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTxt:   { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:   { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
});
