import { View, Text } from 'react-native';
import { BookOpen } from 'lucide-react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <View className="mb-5 rounded-2xl bg-brand-100 p-4">
        <BookOpen color="#2463d5" size={32} strokeWidth={2} />
      </View>
      <Text className="mb-2 text-3xl font-bold text-ink-900">KuliahMate</Text>
      <Text className="mb-8 max-w-sm text-center text-base text-ink-600">
        Teman kuliahmu, siap menemani perjalanan belajar.
      </Text>
    </View>
  );
}
