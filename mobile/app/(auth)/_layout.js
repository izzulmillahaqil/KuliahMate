import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAuth } from '../../src/auth/AuthProvider';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#3478f6" />
        <Text className="mt-3 text-sm text-ink-600">Memeriksa sesi...</Text>
      </View>
    );
  }
  if (user) return <Redirect href="/home" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
