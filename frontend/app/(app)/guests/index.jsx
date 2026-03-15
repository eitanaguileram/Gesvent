import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getGuests, patchGuestStatus, deleteGuest } from '../../../services/guests.service';
import { Colors } from '../../../constants/colors';
import TabBar from '../../../components/TabBar';

const STATUS_CONFIG = {
  pending:   { label: 'Pendiente',   color: '#9CA3AF' },
  confirmed: { label: 'Confirmado',  color: Colors.success },
  rejected:  { label: 'Rechazado',   color: Colors.danger },
};

function SummaryBar({ summary }) {
  if (!summary) return null;
  return (
    <View style={styles.summaryBar}>
      <SummaryItem value={summary.total}     label="Total"       color={Colors.primary} />
      <SummaryItem value={summary.confirmed} label="Confirmados" color={Colors.success} />
      <SummaryItem value={summary.pending}   label="Pendientes"  color="#9CA3AF" />
      <SummaryItem value={summary.rejected}  label="Rechazados"  color={Colors.danger} />
    </View>
  );
}

function SummaryItem({ value, label, color }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryValue, { color }]}>{value ?? 0}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function GuestCard({ guest, onStatusChange, onDelete }) {
  const sc = STATUS_CONFIG[guest.status];

  function confirmDelete() {
    Alert.alert('Eliminar invitado', `¿Eliminar a "${guest.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(guest.id) },
    ]);
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardName}>{guest.name}</Text>
        <View style={[styles.badge, { backgroundColor: sc.color }]}>
          <Text style={styles.badgeText}>{sc.label}</Text>
        </View>
      </View>

      {guest.email ? <Text style={styles.cardInfo}>✉️  {guest.email}</Text> : null}
      {guest.phone ? <Text style={styles.cardInfo}>📱 {guest.phone}</Text> : null}
      {guest.event_title ? <Text style={styles.cardEvent}>📅 {guest.event_title}</Text> : null}

      <View style={styles.cardActions}>
        {/* Cambio de estado rápido */}
        {guest.status !== 'confirmed' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.success }]}
            onPress={() => onStatusChange(guest.id, 'confirmed')}
          >
            <Text style={styles.actionBtnText}>✓ Confirmar</Text>
          </TouchableOpacity>
        )}
        {guest.status !== 'rejected' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
            onPress={() => onStatusChange(guest.id, 'rejected')}
          >
            <Text style={[styles.actionBtnText, { color: Colors.danger }]}>✕ Rechazar</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push({ pathname: '/(app)/guests/form', params: { id: guest.id } })}
        >
          <Text style={styles.editBtnText}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={confirmDelete} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function GuestsScreen() {
  const navigation = useNavigation();
  const [guests,  setGuests]  = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all');

  useEffect(() => {
    navigation.setOptions({
      title: 'Invitados',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={() => router.push('/(app)/guests/form')}>
          <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 15 }}>+ Nuevo</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const loadGuests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getGuests();
      setGuests(data.guests);
      setSummary(data.summary);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadGuests(); }, [loadGuests]));

  async function handleStatusChange(id, status) {
    try {
      await patchGuestStatus(id, status);
      setGuests(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteGuest(id);
      setGuests(prev => prev.filter(g => g.id !== id));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  const displayed = filter === 'all' ? guests : guests.filter(g => g.status === filter);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  return (
    <View style={styles.root}>
      <SummaryBar summary={guests.length > 0 ? {
        total:     guests.length,
        confirmed: guests.filter(g => g.status === 'confirmed').length,
        pending:   guests.filter(g => g.status === 'pending').length,
        rejected:  guests.filter(g => g.status === 'rejected').length,
      } : null} />

      {/* Filtros */}
      <View style={styles.filterRow}>
        {['all','pending','confirmed','rejected'].map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterBtnText, filter === f && styles.filterBtnTextActive]}>
              {f === 'all' ? 'Todos' : STATUS_CONFIG[f].label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        contentContainerStyle={styles.content}
        data={displayed}
        keyExtractor={g => String(g.id)}
        renderItem={({ item }) => (
          <GuestCard
            guest={item}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyText}>No hay invitados</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(app)/guests/form')}>
              <Text style={styles.emptyBtnText}>Agregar invitado</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <TabBar active="guests" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:                { flex: 1, backgroundColor: Colors.background },
  container:           { flex: 1, backgroundColor: Colors.background },
  content:             { padding: 16, gap: 12, paddingBottom: 32 },
  center:              { flex: 1, justifyContent: 'center', alignItems: 'center' },
  summaryBar:          { flexDirection: 'row', backgroundColor: Colors.surface, paddingVertical: 12, paddingHorizontal: 16,
                         borderBottomWidth: 1, borderBottomColor: Colors.border },
  summaryItem:         { flex: 1, alignItems: 'center' },
  summaryValue:        { fontSize: 22, fontWeight: '800' },
  summaryLabel:        { fontSize: 10, color: Colors.textSecondary, fontWeight: '600', marginTop: 2 },
  filterRow:           { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  filterBtn:           { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
                         borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  filterBtnActive:     { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterBtnText:       { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  filterBtnTextActive: { color: '#FFF' },
  card:                { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 5,
                         shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                         shadowOpacity: 0.06, shadowRadius: 5, elevation: 3 },
  cardHeader:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardName:            { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  badge:               { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText:           { fontSize: 11, fontWeight: '700', color: '#FFF' },
  cardInfo:            { fontSize: 13, color: Colors.textSecondary },
  cardEvent:           { fontSize: 12, color: Colors.muted },
  cardActions:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  actionBtn:           { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  actionBtnText:       { fontSize: 12, fontWeight: '700', color: '#FFF' },
  editBtn:             { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
                         borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  editBtnText:         { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  deleteBtn:           { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
                         backgroundColor: '#FEE2E2', justifyContent: 'center' },
  deleteBtnText:       { color: Colors.danger, fontSize: 14, fontWeight: '700' },
  empty:               { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon:           { fontSize: 48 },
  emptyText:           { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:            { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  emptyBtnText:        { color: '#FFF', fontWeight: '700' },
});
