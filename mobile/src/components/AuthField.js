import { Text, TextInput, View } from 'react-native';
import { colors } from '../design-system/tokens';

export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  textContentType,
}) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        className={`min-h-12 rounded-xl border bg-white px-4 text-base text-ink-900 ${error ? 'border-red-500' : 'border-slate-200'}`}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secureTextEntry}
        textContentType={textContentType}
        value={value}
      />
      {error ? <Text accessibilityRole="alert" className="mt-1 text-sm text-red-700">{error}</Text> : null}
    </View>
  );
}
