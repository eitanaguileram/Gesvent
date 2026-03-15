import { Stack } from 'expo-router';
import { Colors } from '../../constants/colors';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle:      { backgroundColor: Colors.primary },
        headerTintColor:  '#FFFFFF',
        headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17 },
        headerBackTitleVisible: false,
      }}
    />
  );
}
