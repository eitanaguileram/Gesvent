import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { getGuest, patchGuestStatus, deleteGuest } from '../../../services/guests.service';
import { getGuestQR } from '../../../services/notifications.service';
import { Colors } from '../../../constants/colors';

const STATUS_CONFIG = {
  pending:   { label: 'Pendiente',  color: '#9CA3AF' },
  confirmed: { label: 'Confirmado', color: Colors.success },
  rejected:  { label: 'Rechazado',  color: Colors.danger },
};

export default function GuestDetailScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();
  const [guest,   setGuest]   = useState(null);
  const [qrData,  setQrData]  = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title: 'Detalle Invitado' });
    Promise.all([getGuest(id), getGuestQR(id)])
      .then(([g, qr]) => { setGuest(g); setQrData(qr); })
      .catch(err => Alert.alert('Error', err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleStatusChange(status) {
    try {
      await patchGuestStatus(id, status);
      setGuest(prev => ({ ...prev, status }));
    } catch (err) { Alert.alert('Error', err.message); }
  }

  function confirmDelete() {
    Alert.alert('Eliminar', `¿Eliminar a "${guest.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        await deleteGuest(id);
        router.replace('/(app)/guests');
      }},
    ]);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  if (!guest)  return <View style={s.center}><Text>Invitado no encontrado</Text></View>;

  const sc = STATUS_CONFIG[guest.status];

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>

      {/* Header */}
      <View style={s.headerCard}>
        <View style={[s.badge, { backgroundColor: sc.color }]}>
          <Text style={s.badgeTxt}>{sc.label}</Text>
        </View>
        <Text style={s.name}>{guest.name}</Text>
        {guest.email ? <Text style={s.info}>✉️  {guest.email}</Text> : null}
        {guest.phone ? <Text style={s.info}>📱 {guest.phone}</Text>  : null}
        {guest.notes ? <Text style={s.notes}>{guest.notes}</Text>    : null}
      </View>

      {/* Acciones de estado */}
      <View style={s.statusActions}>
        {guest.status !== 'confirmed' && (
          <TouchableOpacity style={[s.actionBtn, { backgroundColor: Colors.success }]} onPress={() => handleStatusChange('confirmed')}>
            <Text style={s.actionBtnTxt}>✓ Confirmar asistencia</Text>
          </TouchableOpacity>
        )}
        {guest.status !== 'rejected' && (
          <TouchableOpacity style={[s.actionBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => handleStatusChange('rejected')}>
            <Text style={[s.actionBtnTxt, { color: Colors.danger }]}>✕ Marcar como rechazado</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* QR Placeholder */}
      <View style={s.qrCard}>
        <Text style={s.qrTitle}>🔲 Código QR — Check-in</Text>
        <View style={s.qrPlaceholder}>
          <Text style={s.qrPlaceholderIcon}>⬛</Text>
          <Text style={s.qrPlaceholderTxt}>QR disponible próximamente</Text>
          <Text style={s.qrNote}>Integrar librería{'\n'}expo-barcode-generator o react-native-qrcode-svg</Text>
        </View>
        {qrData?.qr_token && (
          <View style={s.tokenBox}>
            <Text style={s.tokenLabel}>Token de acceso</Text>
            <Text style={s.tokenValue} numberOfLines={1}>{qrData.qr_token}</Text>
          </View>
        )}
        <View style={s.qrSteps}>
          <Text style={s.qrStepsTitle}>Para implementar QR completo:</Text>
          <Text style={s.qrStep}>1. npm install react-native-qrcode-svg</Text>
          <Text style={s.qrStep}>2. {'<QRCode value={qrData.qr_token} />'}</Text>
          <Text style={s.qrStep}>3. Usar endpoint POST /api/v1/qr/checkin/:token</Text>
        </View>
      </View>

      {/* Editar / Eliminar */}
      <TouchableOpacity style={s.editBtn} onPress={() => router.push({ pathname: '/(app)/guests/form', params: { id } })}>
        <Text style={s.editBtnTxt}>Editar invitado</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.deleteBtn} onPress={confirmDelete}>
        <Text style={s.deleteBtnTxt}>Eliminar invitado</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.background },
  content:            { padding: 16, gap: 12, paddingBottom: 32 },
  center:             { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard:         { backgroundColor: Colors.surface, borderRadius: 14, padding: 20, gap: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 3 },
  badge:              { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTxt:           { fontSize: 12, fontWeight: '700', color: '#FFF' },
  name:               { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  info:               { fontSize: 14, color: Colors.textSecondary },
  notes:              { fontSize: 13, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 4 },
  statusActions:      { gap: 8 },
  actionBtn:          { borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  actionBtnTxt:       { fontWeight: '700', fontSize: 15, color: '#FFF' },
  qrCard:             { backgroundColor: Colors.surface, borderRadius: 14, padding: 20, gap: 12, borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed' },
  qrTitle:            { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  qrPlaceholder:      { alignItems: 'center', paddingVertical: 16, gap: 8 },
  qrPlaceholderIcon:  { fontSize: 64 },
  qrPlaceholderTxt:   { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  qrNote:             { fontSize: 12, color: Colors.muted, textAlign: 'center' },
  tokenBox:           { backgroundColor: Colors.background, borderRadius: 8, padding: 12, gap: 4 },
  tokenLabel:         { fontSize: 11, color: Colors.muted, fontWeight: '600' },
  tokenValue:         { fontSize: 13, color: Colors.primary, fontWeight: '700', fontFamily: 'monospace' },
  qrSteps:            { backgroundColor: '#F0F9FF', borderRadius: 8, padding: 12, gap: 4 },
  qrStepsTitle:       { fontSize: 12, fontWeight: '700', color: Colors.primary, marginBottom: 4 },
  qrStep:             { fontSize: 12, color: Colors.textSecondary, fontFamily: 'monospace' },
  editBtn:            { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  editBtnTxt:         { color: '#FFF', fontSize: 16, fontWeight: '700' },
  deleteBtn:          { backgroundColor: '#FEE2E2', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  deleteBtnTxt:       { color: Colors.danger, fontSize: 16, fontWeight: '700' },
});
