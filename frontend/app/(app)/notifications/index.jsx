import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from 'expo-router';
import { getNotifications, markRead, markAllRead } from '../../../services/notifications.service';
import { Colors } from '../../../constants/colors';

const TYPE_CONFIG = {
  info:     { icon: 'ℹ️',  color: Colors.primaryLight },
  warning:  { icon: '⚠️',  color: Colors.warning },
  reminder: { icon: '🔔',  color: Colors.accent },
  alert:    { icon: '🚨',  color: Colors.danger },
};

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const [notifications, setNotifications] = useState([]);
  const [unread,        setUnread]        = useState(0);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    navigation.setOptions({
      title: 'Notificaciones',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={handleMarkAll}>
          <Text style={{ color: Colors.accent, fontSize: 13, fontWeight: '700' }}>Leer todo</Text>
        </TouchableOpacity>
      ),
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data.notifications);
      setUnread(data.unread);
    } catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleMarkRead(id) {
    try {
      await markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
      setUnread(prev => Math.max(0, prev - 1));
    } catch (err) { Alert.alert('Error', err.message); }
  }

  async function handleMarkAll() {
    try {
      await markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
      setUnread(0);
    } catch (err) { Alert.alert('Error', err.message); }
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <View style={s.container}>
      {unread > 0 && (
        <View style={s.unreadBanner}>
          <Text style={s.unreadTxt}>{unread} notificación{unread > 1 ? 'es' : ''} sin leer</Text>
        </View>
      )}

      <FlatList
        contentContainerStyle={s.content}
        data={notifications}
        keyExtractor={n => String(n.id)}
        renderItem={({ item: n }) => {
          const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.info;
          const isRead = Boolean(n.read_at);
          return (
            <TouchableOpacity
              style={[s.card, isRead && s.cardRead]}
              onPress={() => !isRead && handleMarkRead(n.id)}
              activeOpacity={isRead ? 1 : 0.8}
            >
              <View style={s.cardRow}>
                <Text style={s.cardIcon}>{cfg.icon}</Text>
                <View style={s.cardBody}>
                  <Text style={[s.cardTitle, isRead && s.cardTitleRead]}>{n.title}</Text>
                  {n.body ? <Text style={s.cardBody2}>{n.body}</Text> : null}
                  <Text style={s.cardTime}>
                    {new Date(n.created_at).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                {!isRead && <View style={[s.dot, { backgroundColor: cfg.color }]} />}
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{ fontSize: 48 }}>🔔</Text>
            <Text style={s.emptyTxt}>Sin notificaciones</Text>
            <Text style={s.emptyNote}>Aquí aparecerán recordatorios,{'\n'}alertas y avisos del sistema</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: Colors.background },
  center:        { flex: 1, justifyContent: 'center', alignItems: 'center' },
  unreadBanner:  { backgroundColor: Colors.primary, paddingVertical: 8, paddingHorizontal: 16 },
  unreadTxt:     { color: '#A8C4E0', fontSize: 13, fontWeight: '600' },
  content:       { padding: 16, gap: 8, paddingBottom: 32 },
  card:          { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  cardRead:      { opacity: 0.6 },
  cardRow:       { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardIcon:      { fontSize: 22, marginTop: 2 },
  cardBody:      { flex: 1, gap: 3 },
  cardTitle:     { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  cardTitleRead: { fontWeight: '500' },
  cardBody2:     { fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  cardTime:      { fontSize: 11, color: Colors.muted, marginTop: 4 },
  dot:           { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  empty:         { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyTxt:      { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  emptyNote:     { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
