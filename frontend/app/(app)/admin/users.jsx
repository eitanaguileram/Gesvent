import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useFocusEffect, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getUsers, updateRole } from '../../../services/users.service';
import { useAuth } from '../../../store/AuthContext';
import { Colors } from '../../../constants/colors';

const ROLES = ['organizer', 'coordinator', 'admin'];

const ROLE_CONFIG = {
  organizer:   { label: 'Organizador',   color: '#2E86AB', ionIcon: 'clipboard-outline' },
  coordinator: { label: 'Coordinador',   color: '#8E44AD', ionIcon: 'ribbon-outline' },
  admin:       { label: 'Administrador', color: Colors.danger, ionIcon: 'shield-checkmark-outline' },
};

function RoleSelector({ userId, currentRole, isSelf, onRoleChange }) {
  return (
    <View style={s.roleRow}>
      {ROLES.map(role => {
        const cfg     = ROLE_CONFIG[role];
        const isActive = currentRole === role;
        return (
          <TouchableOpacity
            key={role}
            style={[s.roleBtn, isActive && { backgroundColor: cfg.color, borderColor: cfg.color }]}
            onPress={() => !isActive && onRoleChange(userId, role)}
            disabled={isActive || isSelf}
            activeOpacity={0.8}
          >
            <View style={s.roleBtnInner}>
              <Ionicons name={cfg.ionIcon} size={13} color={isActive ? '#FFF' : Colors.textSecondary} />
              <Text style={[s.roleBtnTxt, isActive && s.roleBtnTxtActive]}>{cfg.label}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function AdminUsersScreen() {
  const navigation  = useNavigation();
  const { user: me } = useAuth();
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title: 'Gestión de Usuarios' });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try { setUsers(await getUsers()); }
    catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleRoleChange(userId, newRole) {
    const target = users.find(u => u.id === userId);
    const cfg    = ROLE_CONFIG[newRole];

    Alert.alert(
      'Cambiar rol',
      `¿Asignar rol "${cfg.label}" a ${target?.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await updateRole(userId, newRole);
              setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <FlatList
      style={{ backgroundColor: Colors.background }}
      contentContainerStyle={s.content}
      data={users}
      keyExtractor={u => String(u.id)}
      ListHeaderComponent={
        <View style={s.headerCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="shield-checkmark" size={20} color="#FFF" />
            <Text style={s.headerTitle}>Panel de Administración</Text>
          </View>
          <Text style={s.headerSub}>{users.length} usuario{users.length !== 1 ? 's' : ''} registrado{users.length !== 1 ? 's' : ''}</Text>
        </View>
      }
      renderItem={({ item: user }) => {
        const isSelf = user.id === me?.id;
        const cfg    = ROLE_CONFIG[user.role];
        const joined = new Date(user.created_at).toLocaleDateString('es-MX', {
          day: '2-digit', month: 'short', year: 'numeric',
        });

        return (
          <View style={[s.card, isSelf && s.cardSelf]}>
            <View style={s.cardHeader}>
              <View style={s.avatarCircle}>
                <Text style={s.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={s.cardInfo}>
                <View style={s.nameRow}>
                  <Text style={s.userName}>{user.name}</Text>
                  {isSelf && <View style={s.youBadge}><Text style={s.youBadgeTxt}>tú</Text></View>}
                </View>
                <Text style={s.userEmail}>{user.email}</Text>
                <Text style={s.userJoined}>Registro: {joined}</Text>
              </View>
              <View style={[s.roleBadge, { backgroundColor: cfg.color }]}>
                <Ionicons name={cfg.ionIcon} size={18} color="#FFF" />
              </View>
            </View>

            <View style={s.divider} />

            {isSelf ? (
              <Text style={s.selfNote}>No puedes cambiar tu propio rol</Text>
            ) : (
              <RoleSelector
                userId={user.id}
                currentRole={user.role}
                isSelf={isSelf}
                onRoleChange={handleRoleChange}
              />
            )}
          </View>
        );
      }}
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={{ fontSize: 48 }}>👥</Text>
          <Text style={s.emptyTxt}>No hay usuarios</Text>
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  content:         { padding: 16, gap: 12, paddingBottom: 32 },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard:      { backgroundColor: Colors.primary, borderRadius: 14, padding: 18, gap: 4, marginBottom: 4 },
  headerTitle:     { fontSize: 18, fontFamily: 'PlusJakartaSans_800ExtraBold', color: '#FFF' },
  headerSub:       { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', color: '#A8C4E0' },
  card:            { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 3 },
  cardSelf:        { borderWidth: 2, borderColor: Colors.primary },
  cardHeader:      { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle:    { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText:      { color: '#FFF', fontSize: 18, fontWeight: '800' },
  cardInfo:        { flex: 1, gap: 2 },
  nameRow:         { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userName:        { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  youBadge:        { backgroundColor: Colors.primary, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  youBadgeTxt:     { fontSize: 10, color: '#FFF', fontWeight: '700' },
  userEmail:       { fontSize: 12, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  userJoined:      { fontSize: 11, color: Colors.muted },
  roleBadge:       { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  roleBadgeTxt:    { fontSize: 18 },
  divider:         { height: 1, backgroundColor: Colors.border },
  roleRow:         { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  roleBtn:         { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  roleBtnInner:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  roleBtnTxt:      { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary },
  roleBtnTxtActive:{ color: '#FFF', fontWeight: '700' },
  selfNote:        { fontSize: 13, color: Colors.muted, fontStyle: 'italic', textAlign: 'center' },
  empty:           { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTxt:        { fontSize: 16, color: Colors.textSecondary },
});
