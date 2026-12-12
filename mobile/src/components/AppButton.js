import { Pressable, Text } from 'react-native';

const variants = {
  primary: 'bg-brand-500 active:bg-brand-600',
  secondary: 'border border-slate-200 bg-white active:bg-slate-50',
  danger: 'bg-red-600 active:bg-red-700',
};

const textVariants = {
  primary: 'text-white',
  secondary: 'text-ink-900',
  danger: 'text-white',
};

export function AppButton({ label, onPress, variant = 'primary', disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`min-h-11 items-center justify-center rounded-xl px-4 ${disabled ? 'bg-slate-300' : variants[variant]}`}
      disabled={disabled}
      onPress={onPress}
    >
      <Text className={`text-sm font-semibold ${disabled ? 'text-slate-600' : textVariants[variant]}`}>{label}</Text>
    </Pressable>
  );
}
