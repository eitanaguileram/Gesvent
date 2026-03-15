import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getTasks, patchTaskStatus, deleteTask } from '../../../services/tasks.service';
import { Colors } from '../../../constants/colors';

const STATUS_CONFIG = {
  pending:     { label: 'Pendiente',   color: '#9CA3AF', next: 'in_progress', nextLabel: '▶ Iniciar'  },
  in_progress: { label: 'En progreso', color: Colors.warning, next: 'done',        nextLabel: '✓ Completar' },
  done:        { label: 'Completada',  color: Colors.success, next: null,          nextLabel: null          },
};

const PRIORITY_COLORS = {
  high:   Colors.danger,
  medium: Colors.warning,
  low:    Colors.success,
};

const PRIORITY_LABELS = { high: 'Alta', medium: 'Media', low: 'Baja' };

function TaskCard({ task, onStatusChange, onDelete }) {
  const sc = STATUS_CONFIG[task.status];

  function confirmDelete() {
    Alert.alert('Eliminar tarea', `¿Eliminar "${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(task.id) },
    ]);
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardMeta}>
          <View style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[task.priority] }]} />
          <Text style={styles.priorityText}>{PRIORITY_LABELS[task.priority]}</Text>
          <View style={[styles.statusBadge, { backgroundColor: sc.color }]}>
            <Text style={styles.statusText}>{sc.label}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={confirmDelete}>
          <Text style={styles.deleteIcon}>✕</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.cardTitle}>{task.title}</Text>

      {task.event_title ? (
        <Text style={styles.cardEvent}>📅 {task.event_title}</Text>
      ) : null}

      {task.assigned_to ? (
        <Text style={styles.cardAssigned}>👤 {task.assigned_to}</Text>
      ) : null}

      {task.due_date ? (
        <Text style={styles.cardDue}>
          ⏰ {new Date(task.due_date).toLocaleDateString('es-MX', { timeZone: 'UTC' })}
        </Text>
      ) : null}

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push({ pathname: '/(app)/tasks/form', params: { id: task.id } })}
        >
          <Text style={styles.editBtnText}>Editar</Text>
        </TouchableOpacity>

        {sc.next && (
          <TouchableOpacity
            style={styles.nextBtn}
            onPress={() => onStatusChange(task.id, sc.next)}
          >
            <Text style={styles.nextBtnText}>{sc.nextLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function TasksScreen() {
  const navigation = useNavigation();
  const [tasks,   setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all'); // all | pending | in_progress | done

  useEffect(() => {
    navigation.setOptions({
      title: 'Tareas',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={() => router.push('/(app)/tasks/form')}>
          <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 15 }}>+ Nueva</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadTasks(); }, [loadTasks]));

  async function handleStatusChange(id, status) {
    try {
      await patchTaskStatus(id, status);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  const displayed = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      {/* Filtro de estado */}
      <View style={styles.filterRow}>
        {['all', 'pending', 'in_progress', 'done'].map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterBtnText, filter === f && styles.filterBtnTextActive]}>
              {f === 'all' ? 'Todas' : STATUS_CONFIG[f].label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        contentContainerStyle={styles.content}
        data={displayed}
        keyExtractor={t => String(t.id)}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>No hay tareas</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(app)/tasks/form')}>
              <Text style={styles.emptyBtnText}>Crear primera tarea</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.background },
  content:            { padding: 16, gap: 12, paddingBottom: 32 },
  center:             { flex: 1, justifyContent: 'center', alignItems: 'center' },
  filterRow:          { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  filterBtn:          { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  filterBtnActive:    { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterBtnText:      { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  filterBtnTextActive:{ color: '#FFF' },
  card: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 3,
  },
  cardTop:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardMeta:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priorityDot:   { width: 8, height: 8, borderRadius: 4 },
  priorityText:  { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  statusBadge:   { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusText:    { fontSize: 11, fontWeight: '700', color: '#FFF' },
  deleteIcon:    { color: Colors.muted, fontSize: 16, padding: 4 },
  cardTitle:     { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  cardEvent:     { fontSize: 12, color: Colors.textSecondary },
  cardAssigned:  { fontSize: 12, color: Colors.textSecondary },
  cardDue:       { fontSize: 12, color: Colors.textSecondary },
  cardActions:   { flexDirection: 'row', gap: 8, marginTop: 4 },
  editBtn:       { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  editBtnText:   { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  nextBtn:       { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  nextBtnText:   { color: '#FFF', fontSize: 12, fontWeight: '700' },
  empty:         { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon:     { fontSize: 48 },
  emptyText:     { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:      { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  emptyBtnText:  { color: '#FFF', fontWeight: '700' },
});
