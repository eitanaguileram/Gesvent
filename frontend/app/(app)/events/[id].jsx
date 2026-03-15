import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { getEvent, deleteEvent } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';

const STATUS_COLORS = {
  draft: '#9CA3AF', active: Colors.success,
  completed: Colors.primaryLight, cancelled: Colors.danger,
};
const STATUS_LABELS = {
  draft: 'Borrador', active: 'Activo',
  completed: 'Completado', cancelled: 'Cancelado',
};

function InfoRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const [event,   setEvent]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title: 'Detalle del Evento' });
    getEvent(id)
      .then(setEvent)
      .catch(err => Alert.alert('Error', err.message))
      .finally(() => setLoading(false));
  }, [id]);

  function confirmDelete() {
    Alert.alert('Eliminar evento', `¿Eliminar "${event.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: async () => {
          await deleteEvent(id);
          router.replace('/(app)/events');
        },
      },
    ]);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  if (!event) {
    return <View style={styles.center}><Text style={styles.errorText}>Evento no encontrado</Text></View>;
  }

  const date = new Date(event.event_date).toLocaleDateString('es-MX', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC',
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Header del evento */}
      <View style={styles.headerCard}>
        <View style={[styles.badge, { backgroundColor: STATUS_COLORS[event.status] }]}>
          <Text style={styles.badgeText}>{STATUS_LABELS[event.status]}</Text>
        </View>
        <Text style={styles.title}>{event.title}</Text>
        {event.description ? <Text style={styles.description}>{event.description}</Text> : null}
      </View>

      {/* Detalles */}
      <View style={styles.detailCard}>
        <InfoRow icon="📅" label="Fecha"     value={date} />
        <InfoRow icon="🕐" label="Hora"      value={event.event_time} />
        <InfoRow icon="📍" label="Lugar"     value={event.location} />
        <InfoRow icon="👥" label="Capacidad" value={event.capacity ? `${event.capacity} personas` : null} />
      </View>

      {/* Acciones */}
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() => router.push({ pathname: '/(app)/events/form', params: { id: event.id } })}
      >
        <Text style={styles.editBtnText}>Editar evento</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
        <Text style={styles.deleteBtnText}>Eliminar evento</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  content:     { padding: 16, gap: 12, paddingBottom: 32 },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText:   { color: Colors.danger },
  headerCard:  { backgroundColor: Colors.surface, borderRadius: 14, padding: 20, gap: 10,
                 shadowColor: '#000', shadowOffset: { width:0, height:2 }, shadowOpacity:0.07, shadowRadius:6, elevation:3 },
  badge:       { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText:   { fontSize: 12, fontWeight: '700', color: '#FFF' },
  title:       { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  description: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  detailCard:  { backgroundColor: Colors.surface, borderRadius: 14, padding: 20, gap: 14,
                 shadowColor: '#000', shadowOffset: { width:0, height:2 }, shadowOpacity:0.07, shadowRadius:6, elevation:3 },
  infoRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  infoIcon:    { fontSize: 20, marginTop: 2 },
  infoLabel:   { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  infoValue:   { fontSize: 15, color: Colors.textPrimary, fontWeight: '500', marginTop: 2 },
  editBtn:     { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  editBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  deleteBtn:   { backgroundColor: '#FEE2E2', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  deleteBtnText:{ color: Colors.danger, fontSize: 16, fontWeight: '700' },
});
