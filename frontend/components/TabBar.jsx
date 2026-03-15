import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

const TABS = [
  { key: 'home',      iconOff: 'home-outline',      iconOn: 'home',           label: 'Inicio'      },
  { key: 'events',    iconOff: 'calendar-outline',   iconOn: 'calendar',       label: 'Eventos'     },
  { key: 'guests',    iconOff: 'people-outline',     iconOn: 'people',         label: 'Invitados'   },
  { key: 'providers', iconOff: 'business-outline',   iconOn: 'business',       label: 'Proveedores' },
  { key: 'more',      iconOff: 'grid-outline',       iconOn: 'grid',           label: 'Más'         },
];

const ROUTES = {
  home:      '/(app)/dashboard',
  events:    '/(app)/events',
  guests:    '/(app)/guests',
  providers: '/(app)/providers',
  more:      '/(app)/more',
};

export default function TabBar({ active }) {
  return (
    <View style={styles.bar}>
      {TABS.map(tab => {
        const isActive = active === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            onPress={() => {
              if (!isActive) {
                if (tab.key === 'home') router.replace(ROUTES[tab.key]);
                else router.push(ROUTES[tab.key]);
              }
            }}
            activeOpacity={0.7}
          >
            <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
              <Ionicons
                name={isActive ? tab.iconOn : tab.iconOff}
                size={22}
                color={isActive ? Colors.primary : Colors.muted}
              />
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    paddingTop: 10,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 12,
  },
  tab:            { flex: 1, alignItems: 'center', gap: 3 },
  iconWrap:       { width: 44, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  iconWrapActive: { backgroundColor: Colors.primary + '15' },
  label:          { fontSize: 10, color: Colors.muted,    fontFamily: 'PlusJakartaSans_500Medium' },
  labelActive:    { color: Colors.primary, fontFamily: 'PlusJakartaSans_700Bold' },
});
