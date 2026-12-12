import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthProvider';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return <SafeAreaView className="flex-1 bg-surface" edges={['top', 'right', 'bottom', 'left']}>
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#2563eb" />
        <Text className="mt-3 text-sm text-ink-600">Memeriksa sesi...</Text>
      </View>
    </SafeAreaView>;
  }
  if (user) return <Redirect href="/home" />;
  return <SafeAreaView className="flex-1 bg-surface" edges={['top', 'right', 'bottom', 'left']}><Stack screenOptions={{ headerShown: false }} /></SafeAreaView>;
}
