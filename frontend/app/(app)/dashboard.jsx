import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { router, useNavigation, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/AuthContext';
import { Colors } from '../../constants/colors';
import { getNotifications } from '../../services/notifications.service';
import { getEvents } from '../../services/events.service';
import { getTasks } from '../../services/tasks.service';
import { getGuests } from '../../services/guests.service';
import TabBar from '../../components/TabBar';

const QUICK_MODULES = [
  { key: 'tasks',     label: 'Tareas',      ionIcon: 'checkmark-circle-outline', route: '/(app)/tasks',     color: '#27AE60' },
  { key: 'inventory', label: 'Inventario',  ionIcon: 'cube-outline',             route: '/(app)/inventory', color: '#16A085' },
  { key: 'budget',    label: 'Presupuesto', ionIcon: 'wallet-outline',           route: '/(app)/budget',    color: '#C0392B' },
  { key: 'operative', label: 'Operativo',   ionIcon: 'warning-outline',          route: '/(app)/operative', color: '#E67E22' },
];

const STATUS_TASK_LABEL = { pending: 'Pendiente', in_progress: 'En progreso' };
const STATUS_TASK_COLOR = { pending: '#F59E0B', in_progress: '#3B82F6' };

export default function DashboardScreen() {
  const { user } = useAuth();
  const navigation = useNavigation();

  const [unread,      setUnread]      = useState(0);
  const [activeEvent, setActiveEvent] = useState(null);
  const [guestStats,  setGuestStats]  = useState(null);
  const [tasks,       setTasks]       = useState([]);
  const [refreshing,  setRefreshing]  = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const firstName = user?.name?.split(' ')[0] || 'Usuario';

  useEffect(() => {
    navigation.setOptions({
      title: 'Gesvent',
      headerLeft: () => (
        <TouchableOpacity style={{ marginLeft: 4 }} onPress={() => router.push('/(app)/account')}>
          <Ionicons name="person-circle-outline" size={28} color="#FFF" />
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity
          style={{ marginRight: 4, position: 'relative' }}
          onPress={() => router.push('/(app)/notifications')}
        >
          <Ionicons name="notifications-outline" size={24} color="#FFF" />
          {unread > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeTxt}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          )}
        </TouchableOpacity>
      ),
    });
  }, [navigation, unread]);

  const loadData = useCallback(async () => {
    try {
      // Load events, tasks and notifications in parallel
      const [events, allTasks] = await Promise.all([
        getEvents().catch(() => []),
        getTasks().catch(() => []),
      ]);

      // Active event: prefer status='active', fallback to most recent
      const active = events.find(e => e.status === 'active') ||
                     events.sort((a, b) => new Date(b.event_date) - new Date(a.event_date))[0] ||
                     null;
      setActiveEvent(active);

      // Guest stats for active event
      if (active) {
        const gData = await getGuests({ event_id: active.id }).catch(() => ({ guests: [] }));
        const guests = gData.guests || [];
        const total     = guests.length;
        const confirmed = guests.filter(g => g.status === 'confirmed').length;
        setGuestStats({ total, confirmed, pct: total > 0 ? Math.round((confirmed / total) * 100) : 0 });
      }

      // Upcoming tasks: pending or in_progress, sorted by due_date
      const upcoming = allTasks
        .filter(t => t.status === 'pending' || t.status === 'in_progress')
        .sort((a, b) => new Date(a.due_date || '9999') - new Date(b.due_date || '9999'))
        .slice(0, 4);
      setTasks(upcoming);

      // Notifications unread count
      getNotifications().then(d => setUnread(d.unread)).catch(() => {});
    } finally {
      setLoadingData(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  function onRefresh() {
    setRefreshing(true);
    loadData();
  }

  const eventDate = activeEvent
    ? new Date(activeEvent.event_date).toLocaleDateString('es-MX', {
        day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC',
      })
    : null;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Bienvenida */}
        <View style={styles.welcome}>
          <Text style={styles.greeting}>Hola, {firstName}</Text>
          <Text style={styles.subGreeting}>¿Qué gestionamos hoy?</Text>
        </View>

        {/* Evento activo */}
        <Text style={styles.sectionTitle}>Evento en foco</Text>
        {loadingData ? (
          <View style={styles.eventCardSkeleton}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : activeEvent ? (
          <TouchableOpacity
            style={styles.eventCard}
            onPress={() => router.push(`/(app)/events/${activeEvent.id}`)}
            activeOpacity={0.85}
          >
            <View style={styles.eventCardTop}>
              <Text style={styles.eventTitle} numberOfLines={1}>{activeEvent.title}</Text>
              <View style={[styles.statusPill, { backgroundColor: activeEvent.status === 'active' ? '#27AE60' : '#9CA3AF' }]}>
                <Text style={styles.statusPillTxt}>{activeEvent.status === 'active' ? 'Activo' : activeEvent.status}</Text>
              </View>
            </View>
            <View style={styles.eventMetaRow}>
              <Ionicons name="calendar-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.eventDate}>{eventDate}</Text>
            </View>
            {activeEvent.location ? (
              <View style={styles.eventMetaRow}>
                <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
                <Text style={styles.eventLocation} numberOfLines={1}>{activeEvent.location}</Text>
              </View>
            ) : null}
            {guestStats !== null && (
              <View style={styles.guestBar}>
                <View style={styles.guestBarBg}>
                  <View style={[styles.guestBarFill, { width: `${guestStats.pct}%` }]} />
                </View>
                <Text style={styles.guestBarLabel}>
                  {guestStats.confirmed}/{guestStats.total} invitados confirmados ({guestStats.pct}%)
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.eventCardEmpty} onPress={() => router.push('/(app)/events/form')}>
            <Text style={styles.eventCardEmptyTxt}>Sin evento activo — Crear uno</Text>
          </TouchableOpacity>
        )}

        {/* Módulos rápidos */}
        <Text style={styles.sectionTitle}>Acceso rápido</Text>
        <View style={styles.quickGrid}>
          {QUICK_MODULES.map(mod => (
            <TouchableOpacity
              key={mod.key}
              style={[styles.quickCard, { borderTopColor: mod.color }]}
              onPress={() => router.push(mod.route)}
              activeOpacity={0.8}
            >
              <Ionicons name={mod.ionIcon} size={26} color={mod.color} />
              <Text style={styles.quickLabel}>{mod.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Próximas tareas */}
        <Text style={styles.sectionTitle}>Próximas tareas</Text>
        {loadingData ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: 8 }} />
        ) : tasks.length === 0 ? (
          <View style={styles.emptyTasks}>
            <Text style={styles.emptyTasksTxt}>Sin tareas pendientes</Text>
          </View>
        ) : (
          <View style={styles.tasksList}>
            {tasks.map(task => (
              <View key={task.id} style={styles.taskRow}>
                <View style={[styles.taskDot, { backgroundColor: STATUS_TASK_COLOR[task.status] || '#9CA3AF' }]} />
                <View style={styles.taskInfo}>
                  <Text style={styles.taskTitle} numberOfLines={1}>{task.title}</Text>
                  {task.due_date && (
                    <Text style={styles.taskDate}>
                      {new Date(task.due_date).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', timeZone: 'UTC' })}
                    </Text>
                  )}
                </View>
                <View style={[styles.taskBadge, { backgroundColor: STATUS_TASK_COLOR[task.status] + '22' }]}>
                  <Text style={[styles.taskBadgeTxt, { color: STATUS_TASK_COLOR[task.status] }]}>
                    {STATUS_TASK_LABEL[task.status]}
                  </Text>
                </View>
              </View>
            ))}
            <TouchableOpacity onPress={() => router.push('/(app)/tasks')} style={styles.seeAllBtn}>
              <Text style={styles.seeAllTxt}>Ver todas</Text>
              <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Modo operativo */}
        <Text style={styles.sectionTitle}>Operación</Text>
        <TouchableOpacity
          style={styles.operativeCard}
          onPress={() => router.push('/(app)/operative')}
          activeOpacity={0.85}
        >
          <Ionicons name="warning" size={32} color="#FFF" />
          <View>
            <Text style={styles.operativeTitle}>Modo Operativo</Text>
            <Text style={styles.operativeDesc}>Día del evento — incidencias y pendientes</Text>
          </View>
        </TouchableOpacity>

        {/* Admin */}
        {user?.role === 'admin' && (
          <>
            <Text style={styles.sectionTitle}>Administración</Text>
            <TouchableOpacity
              style={styles.adminCard}
              onPress={() => router.push('/(app)/admin/users')}
              activeOpacity={0.85}
            >
              <Ionicons name="shield-checkmark" size={32} color="#C0A000" />
              <View>
                <Text style={styles.adminTitle}>Gestión de Usuarios</Text>
                <Text style={styles.adminDesc}>Ver usuarios y asignar roles</Text>
              </View>
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
      <TabBar active="home" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:      { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  content:   { padding: 20, gap: 14, paddingBottom: 24 },

  welcome: {
    backgroundColor: Colors.primary, borderRadius: 16, padding: 20, gap: 4,
  },
  greeting:    { fontSize: 22, fontFamily: 'PlusJakartaSans_700Bold', color: '#FFFFFF' },
  subGreeting: { fontSize: 14, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0' },

  sectionTitle: {
    fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1, marginTop: 4,
  },

  // Event card
  eventCard: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 6, elevation: 3,
  },
  eventCardSkeleton: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 24,
    alignItems: 'center',
  },
  eventCardEmpty: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 18,
    alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed',
  },
  eventCardEmptyTxt: { color: Colors.primary, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 },
  eventCardTop:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eventTitle:    { fontSize: 17, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  statusPill:    { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusPillTxt: { color: '#FFF', fontSize: 11, fontFamily: 'PlusJakartaSans_700Bold' },
  eventMetaRow:  { flexDirection: 'row', alignItems: 'center', gap: 5 },
  eventDate:     { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  eventLocation: { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, flex: 1 },
  guestBar: { gap: 4, marginTop: 4 },
  guestBarBg:   { height: 6, backgroundColor: '#E5E7EB', borderRadius: 3 },
  guestBarFill: { height: 6, backgroundColor: '#27AE60', borderRadius: 3 },
  guestBarLabel:{ fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },

  // Quick grid
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickCard: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    width: '47%', borderTopWidth: 3, alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  quickLabel: { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textPrimary },

  // Tasks
  tasksList: {
    backgroundColor: Colors.surface, borderRadius: 14, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 3,
  },
  taskRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  taskDot:      { width: 8, height: 8, borderRadius: 4 },
  taskInfo:     { flex: 1, gap: 2 },
  taskTitle:    { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textPrimary },
  taskDate:     { fontSize: 11, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  taskBadge:    { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  taskBadgeTxt: { fontSize: 11, fontFamily: 'PlusJakartaSans_700Bold' },
  emptyTasks:   { backgroundColor: Colors.surface, borderRadius: 14, padding: 20, alignItems: 'center' },
  emptyTasksTxt:{ fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary, fontSize: 14 },
  seeAllBtn:    { padding: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  seeAllTxt:    { color: Colors.primary, fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13 },

  // Operative
  operativeCard: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 18,
    flexDirection: 'row', alignItems: 'center', gap: 16,
  },
  operativeTitle: { fontSize: 16, fontFamily: 'PlusJakartaSans_700Bold', color: '#FFFFFF' },
  operativeDesc:  { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0', marginTop: 2 },

  // Admin
  adminCard: {
    backgroundColor: '#1A1A2E', borderRadius: 14, padding: 18,
    flexDirection: 'row', alignItems: 'center', gap: 16,
  },
  adminTitle: { fontSize: 16, fontFamily: 'PlusJakartaSans_700Bold', color: '#FFFFFF' },
  adminDesc:  { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: '#9CA3AF', marginTop: 2 },

  // Notification badge
  badge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.danger, borderRadius: 8,
    minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  badgeTxt: { color: '#FFF', fontSize: 10, fontFamily: 'PlusJakartaSans_800ExtraBold' },
});
