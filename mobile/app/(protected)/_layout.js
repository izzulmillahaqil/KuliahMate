import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthProvider';
import { ResponsiveNavigation } from '../../src/components/ResponsiveNavigation';

export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return <SafeAreaView className="flex-1 bg-surface" edges={['top', 'right', 'bottom', 'left']}>
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#2563eb" />
        <Text className="mt-3 text-sm text-ink-600">Memeriksa sesi...</Text>
      </View>
    </SafeAreaView>;
  }
  if (!user) return <Redirect href="/login" />;
  return <SafeAreaView className="flex-1 bg-surface" edges={['top', 'right', 'bottom', 'left']}>
    <ResponsiveNavigation fullName={user?.fullName}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F9FC' } }} />
    </ResponsiveNavigation>
  </SafeAreaView>;
}
