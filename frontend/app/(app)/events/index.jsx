import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getEvents, deleteEvent } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';
import TabBar from '../../../components/TabBar';

const STATUS_COLORS = {
  draft:     '#9CA3AF',
  active:    Colors.success,
  completed: Colors.primaryLight,
  cancelled: Colors.danger,
};

const STATUS_LABELS = {
  draft:     'Borrador',
  active:    'Activo',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

function EventCard({ event, onDelete }) {
  const date = new Date(event.event_date).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
  });

  function confirmDelete() {
    Alert.alert('Eliminar evento', `¿Eliminar "${event.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(event.id) },
    ]);
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(app)/events/${event.id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={1}>{event.title}</Text>
        <View style={[styles.badge, { backgroundColor: STATUS_COLORS[event.status] }]}>
          <Text style={styles.badgeText}>{STATUS_LABELS[event.status]}</Text>
        </View>
      </View>
      <Text style={styles.cardDate}>📅 {date}</Text>
      {event.location ? <Text style={styles.cardLocation} numberOfLines={1}>📍 {event.location}</Text> : null}
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push({ pathname: '/(app)/events/form', params: { id: event.id } })}
        >
          <Text style={styles.editBtnText}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
          <Text style={styles.deleteBtnText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export default function EventsScreen() {
  const navigation = useNavigation();
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    navigation.setOptions({
      title: 'Eventos',
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => router.push('/(app)/events/form')}
        >
          <Text style={styles.headerBtnText}>+ Nuevo</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadEvents(); }, [loadEvents]));

  async function handleDelete(id) {
    try {
      await deleteEvent(id);
      setEvents(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadEvents}>
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FlatList
        style={styles.container}
        contentContainerStyle={styles.content}
        data={events}
        keyExtractor={e => String(e.id)}
        renderItem={({ item }) => <EventCard event={item} onDelete={handleDelete} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No hay eventos todavía</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/(app)/events/form')}
            >
              <Text style={styles.emptyBtnText}>Crear primer evento</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <TabBar active="events" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:          { flex: 1, backgroundColor: Colors.background },
  container:     { flex: 1, backgroundColor: Colors.background },
  content:       { padding: 16, gap: 12, paddingBottom: 32 },
  center:        { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  headerBtn:     { marginRight: 4 },
  headerBtnText: { color: Colors.accent, fontWeight: '700', fontSize: 15 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle:    { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  badge:        { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText:    { fontSize: 11, fontWeight: '700', color: '#FFF' },
  cardDate:     { fontSize: 13, color: Colors.textSecondary },
  cardLocation: { fontSize: 13, color: Colors.textSecondary },
  cardActions:  { flexDirection: 'row', gap: 8, marginTop: 4 },
  editBtn:      { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  editBtnText:  { color: '#FFF', fontSize: 13, fontWeight: '600' },
  deleteBtn:    { backgroundColor: '#FEE2E2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  deleteBtnText:{ color: Colors.danger, fontSize: 13, fontWeight: '600' },
  empty:        { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon:    { fontSize: 48 },
  emptyText:    { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:     { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  emptyBtnText: { color: '#FFF', fontWeight: '700' },
  errorText:    { color: Colors.danger, fontSize: 15 },
  retryBtn:     { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  retryBtnText: { color: '#FFF', fontWeight: '600' },
});
