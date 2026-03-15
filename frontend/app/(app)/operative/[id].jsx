import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Modal, TextInput, RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getOperativeSummary, createIncident, patchIncidentStatus, deleteIncident } from '../../../services/operative.service';
import { Colors } from '../../../constants/colors';

const SEVERITY_CONFIG = {
  low:      { label: 'Baja',    color: Colors.success, ionIcon: 'checkmark-circle-outline' },
  medium:   { label: 'Media',   color: Colors.warning, ionIcon: 'alert-circle-outline' },
  high:     { label: 'Alta',    color: Colors.danger,  ionIcon: 'warning-outline' },
  critical: { label: 'Crítica', color: '#7C3AED',      ionIcon: 'nuclear-outline' },
};
const INCIDENT_STATUS = {
  open:        { label: 'Abierta',     color: Colors.danger },
  in_progress: { label: 'En proceso',  color: Colors.warning },
  resolved:    { label: 'Resuelta',    color: Colors.success },
};
const TASK_PRIORITY_COLOR = { high: Colors.danger, medium: Colors.warning, low: Colors.success };

// ── Sub-componentes ───────────────────────────────────────────

function StatCard({ icon, value, label, color }) {
  return (
    <View style={[s.statCard, { borderTopColor: color }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[s.statValue, { color }]}>{value ?? 0}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function SectionTitle({ icon, title, action, onAction }) {
  return (
    <View style={s.sectionHeader}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon && <Ionicons name={icon} size={16} color={Colors.textPrimary} />}
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      {action && (
        <TouchableOpacity onPress={onAction}>
          <Text style={s.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function IncidentCard({ incident, onStatusChange, onDelete }) {
  const sc = INCIDENT_STATUS[incident.status];
  const sev = SEVERITY_CONFIG[incident.severity];

  function confirmDelete() {
    Alert.alert('Eliminar incidencia', `¿Eliminar "${incident.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(incident.id) },
    ]);
  }

  return (
    <View style={[s.incidentCard, { borderLeftColor: sev.color }]}>
      <View style={s.incidentHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name={sev.ionIcon} size={14} color={sev.color} />
          <Text style={s.incidentSev}>{sev.label}</Text>
        </View>
        <View style={[s.badge, { backgroundColor: sc.color }]}>
          <Text style={s.badgeTxt}>{sc.label}</Text>
        </View>
      </View>
      <Text style={s.incidentTitle}>{incident.title}</Text>
      {incident.description ? <Text style={s.incidentDesc}>{incident.description}</Text> : null}
      <View style={s.incidentActions}>
        {incident.status === 'open' && (
          <TouchableOpacity style={s.progressBtn} onPress={() => onStatusChange(incident.id, 'in_progress')}>
            <Ionicons name="play" size={13} color="#FFF" />
            <Text style={s.progressBtnTxt}>Atender</Text>
          </TouchableOpacity>
        )}
        {incident.status !== 'resolved' && (
          <TouchableOpacity style={s.resolveBtn} onPress={() => onStatusChange(incident.id, 'resolved')}>
            <Ionicons name="checkmark" size={14} color="#FFF" />
            <Text style={s.resolveBtnTxt}>Resolver</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={s.deleteBtn} onPress={confirmDelete}>
          <Ionicons name="trash-outline" size={14} color={Colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Modal nueva incidencia ────────────────────────────────────

function NewIncidentModal({ visible, onClose, onSubmit }) {
  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [severity,    setSeverity]    = useState('medium');
  const [saving,      setSaving]      = useState(false);

  async function handleSubmit() {
    if (!title.trim()) { Alert.alert('Error', 'El título es obligatorio.'); return; }
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim() || null, severity });
      setTitle(''); setDescription(''); setSeverity('medium');
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.modalOverlay}>
        <View style={s.modalCard}>
          <View style={s.modalHandle} />
          <Text style={s.modalTitle}>Nueva Incidencia</Text>

          <Text style={s.fieldLabel}>Título *</Text>
          <TextInput style={s.input} value={title} onChangeText={setTitle}
            placeholder="Describe brevemente la incidencia" placeholderTextColor={Colors.muted} />

          <Text style={s.fieldLabel}>Descripción</Text>
          <TextInput style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]}
            value={description} onChangeText={setDescription}
            placeholder="Detalles adicionales" placeholderTextColor={Colors.muted} multiline />

          <Text style={s.fieldLabel}>Severidad</Text>
          <View style={s.severityRow}>
            {Object.entries(SEVERITY_CONFIG).map(([key, cfg]) => (
              <TouchableOpacity
                key={key}
                style={[s.sevOpt, severity === key && { backgroundColor: cfg.color, borderColor: cfg.color }]}
                onPress={() => setSeverity(key)}
              >
                <Ionicons name={cfg.ionIcon} size={14} color={severity === key ? '#FFF' : cfg.color} />
                <Text style={[s.sevOptTxt, severity === key && { color: '#FFF' }]}>{cfg.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={s.modalActions}>
            <TouchableOpacity style={s.cancelBtn} onPress={onClose}>
              <Text style={s.cancelBtnTxt}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.submitBtn, saving && { opacity: 0.6 }]} onPress={handleSubmit} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={s.submitBtnTxt}>Registrar</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Pantalla principal ────────────────────────────────────────

export default function OperativeDashboard() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation();

  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal,  setShowModal]  = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const summary = await getOperativeSummary(id);
      setData(summary);
      navigation.setOptions({ title: summary.event?.title || 'Operativo' });
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleNewIncident(payload) {
    try {
      const incident = await createIncident(id, payload);
      setData(prev => ({ ...prev, incidents: [incident, ...prev.incidents] }));
    } catch (err) { Alert.alert('Error', err.message); throw err; }
  }

  async function handleStatusChange(incidentId, status) {
    try {
      await patchIncidentStatus(incidentId, status);
      setData(prev => ({
        ...prev,
        incidents: prev.incidents.map(i => i.id === incidentId ? { ...i, status } : i),
      }));
    } catch (err) { Alert.alert('Error', err.message); }
  }

  async function handleDelete(incidentId) {
    try {
      await deleteIncident(incidentId);
      setData(prev => ({ ...prev, incidents: prev.incidents.filter(i => i.id !== incidentId) }));
    } catch (err) { Alert.alert('Error', err.message); }
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  if (!data)   return <View style={s.center}><Text style={{ color: Colors.danger }}>Error al cargar</Text></View>;

  const { event, guests, tasks, critical_tasks, providers, incidents } = data;
  const openIncidents = incidents.filter(i => i.status !== 'resolved').length;
  const eventDate = new Date(event.event_date).toLocaleDateString('es-MX', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'UTC' });

  return (
    <>
      <ScrollView
        style={s.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[Colors.primary]} />}
      >
        {/* Header del evento */}
        <View style={s.eventHeader}>
          <Text style={s.eventTitle}>{event.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="calendar-outline" size={13} color="#A8C4E0" />
            <Text style={s.eventMeta}>{eventDate}{event.event_time ? `  ${event.event_time}` : ''}</Text>
          </View>
          {event.location && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="location-outline" size={13} color="#A8C4E0" />
              <Text style={s.eventMeta}>{event.location}</Text>
            </View>
          )}
          {openIncidents > 0 && (
            <View style={[s.alertBanner, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
              <Ionicons name="warning" size={16} color="#FFF" />
              <Text style={s.alertTxt}>{openIncidents} incidencia{openIncidents > 1 ? 's' : ''} abierta{openIncidents > 1 ? 's' : ''}</Text>
            </View>
          )}
        </View>

        <View style={s.content}>
          {/* Stats invitados */}
          <SectionTitle icon="people" title="Invitados" />
          <View style={s.statsRow}>
            <StatCard icon="people" value={guests.total}     label="Total"       color={Colors.primary} />
            <StatCard icon="checkmark-circle" value={guests.confirmed} label="Confirmados" color={Colors.success} />
            <StatCard icon="time" value={guests.pending}   label="Pendientes"  color={Colors.warning} />
            <StatCard icon="close-circle" value={guests.rejected}  label="Rechazados"  color={Colors.danger} />
          </View>

          {/* Stats tareas */}
          <SectionTitle icon="checkmark-done-circle" title="Tareas" />
          <View style={s.statsRow}>
            <StatCard icon="list" value={tasks.total}           label="Total"       color={Colors.primary} />
            <StatCard icon="checkmark-done" value={tasks.done}            label="Completadas" color={Colors.success} />
            <StatCard icon="play-circle" value={tasks.in_progress}     label="En proceso"  color={Colors.warning} />
            <StatCard icon="warning" value={tasks.critical_pending} label="Críticas"   color={Colors.danger} />
          </View>

          {/* Tareas críticas pendientes */}
          {critical_tasks.length > 0 && (
            <>
              <SectionTitle icon="alert-circle" title="Pendientes críticos" />
              <View style={s.taskList}>
                {critical_tasks.map(t => (
                  <View key={t.id} style={[s.taskRow, { borderLeftColor: TASK_PRIORITY_COLOR[t.priority] }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.taskTitle}>{t.title}</Text>
                      {t.assigned_to ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="person-outline" size={12} color={Colors.textSecondary} />
                          <Text style={s.taskAssigned}>{t.assigned_to}</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={[s.badge, { backgroundColor: TASK_PRIORITY_COLOR[t.priority] }]}>
                      <Text style={s.badgeTxt}>{t.priority === 'high' ? 'Alta' : t.priority === 'medium' ? 'Media' : 'Baja'}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Proveedores */}
          {providers.length > 0 && (
            <>
              <SectionTitle icon="business" title="Proveedores" />
              <View style={s.providerList}>
                {providers.map((p, i) => (
                  <View key={i} style={s.providerRow}>
                    <Text style={s.providerName}>{p.name}</Text>
                    <Text style={s.providerService}>{p.service_type || '—'}</Text>
                    <View style={[s.badge, { backgroundColor: p.payment_status === 'paid' ? Colors.success : Colors.warning }]}>
                      <Text style={s.badgeTxt}>{p.payment_status === 'paid' ? 'Pagado' : p.payment_status === 'partial' ? 'Parcial' : 'Pendiente'}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Incidencias */}
          <SectionTitle
            icon="warning"
            title="Incidencias"
            action="+ Registrar"
            onAction={() => setShowModal(true)}
          />
          {incidents.length === 0
            ? (
              <View style={s.emptyIncidents}>
                <Text style={s.emptyIncidentsTxt}>Sin incidencias registradas</Text>
              </View>
            )
            : incidents.map(incident => (
              <IncidentCard
                key={incident.id}
                incident={incident}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))
          }
        </View>
      </ScrollView>

      {/* FAB registrar incidencia */}
      <TouchableOpacity style={s.fab} onPress={() => setShowModal(true)}>
        <Ionicons name="add-circle" size={22} color="#FFF" />
        <Text style={s.fabTxt}>Nueva incidencia</Text>
      </TouchableOpacity>

      <NewIncidentModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleNewIncident}
      />
    </>
  );
}

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  eventHeader:     { backgroundColor: Colors.primary, padding: 20, gap: 6 },
  eventTitle:      { fontSize: 22, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#FFF' },
  eventMeta:       { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0' },
  alertBanner:     { backgroundColor: Colors.danger, borderRadius: 8, padding: 10, marginTop: 6 },
  alertTxt:        { color: '#FFF', fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14 },
  content:         { padding: 16, gap: 12, paddingBottom: 100 },
  sectionHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  sectionTitle:    { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  sectionAction:   { fontSize: 14, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.accent },
  statsRow:        { flexDirection: 'row', gap: 8 },
  statCard:        { flex: 1, backgroundColor: Colors.surface, borderRadius: 10, padding: 10, alignItems: 'center', borderTopWidth: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  statValue:       { fontSize: 20, fontFamily: 'PlusJakartaSans_800ExtraBold' },
  statLabel:       { fontSize: 10, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, textAlign: 'center', marginTop: 2 },
  taskList:        { gap: 8 },
  taskRow:         { backgroundColor: Colors.surface, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4, gap: 10 },
  taskTitle:       { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textPrimary },
  taskAssigned:    { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  providerList:    { gap: 8 },
  providerRow:     { backgroundColor: Colors.surface, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  providerName:    { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, flex: 1 },
  providerService: { fontSize: 12, color: Colors.textSecondary },
  badge:           { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt:        { fontSize: 10, fontFamily: 'PlusJakartaSans_700Bold', color: '#FFF' },
  incidentCard:    { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 6, borderLeftWidth: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 5, elevation: 3 },
  incidentHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  incidentSev:     { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary },
  incidentTitle:   { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  incidentDesc:    { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  incidentActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  progressBtn:     { backgroundColor: Colors.warning, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  progressBtnTxt:  { color: '#FFF', fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold' },
  resolveBtn:      { backgroundColor: Colors.success, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  resolveBtnTxt:   { color: '#FFF', fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold' },
  deleteBtn:       { backgroundColor: '#FEE2E2', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  emptyIncidents:  { backgroundColor: Colors.surface, borderRadius: 10, padding: 20, alignItems: 'center' },
  emptyIncidentsTxt: { color: Colors.textSecondary, fontSize: 14 },
  fab:             { position: 'absolute', bottom: 24, left: 16, right: 16, backgroundColor: Colors.danger, borderRadius: 14, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 },
  fabTxt:          { color: '#FFF', fontSize: 16, fontFamily: 'PlusJakartaSans_800ExtraBold', letterSpacing: 0.5 },
  // Modal
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:       { backgroundColor: Colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, gap: 10 },
  modalHandle:     { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 8 },
  modalTitle:      { fontSize: 20, fontFamily: 'PlusJakartaSans_800ExtraBold', color: Colors.textPrimary, marginBottom: 4 },
  fieldLabel:      { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary },
  input:           { fontFamily: 'PlusJakartaSans_400Regular', backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: Colors.textPrimary },
  severityRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sevOpt:          { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  sevOptTxt:       { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary },
  modalActions:    { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn:       { flex: 1, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  cancelBtnTxt:    { color: Colors.textSecondary, fontFamily: 'PlusJakartaSans_700Bold' },
  submitBtn:       { flex: 1, backgroundColor: Colors.danger, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  submitBtnTxt:    { color: '#FFF', fontFamily: 'PlusJakartaSans_800ExtraBold' },
});
