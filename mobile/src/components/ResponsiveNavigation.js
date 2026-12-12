import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router, usePathname } from 'expo-router';

const navigationItems = [
  { href: '/home', label: 'Beranda', glyph: '⌂' },
  { href: '/schedules', label: 'Jadwal', glyph: '▦' },
  { href: '/tasks', label: 'Tugas', glyph: '✓' },
  { href: '/courses', label: 'Mata Kuliah', glyph: '▣' },
  { href: '/semesters', label: 'Semester', glyph: '▤' },
  { href: '/notes', label: 'Catatan', glyph: '▧' },
  { href: '/statistics', label: 'Statistik', glyph: '▥' },
  { href: '/profile', label: 'Profil', glyph: '●' },
  { href: '/settings', label: 'Pengaturan', glyph: '⚙' },
];
const mobileItems = navigationItems.slice(0, 4).concat(navigationItems[5]);

function isActive(pathname, href) {
  return href === '/home' ? pathname === '/home' || pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
function pageTitle(pathname) {
  return [...navigationItems].reverse().find((item) => isActive(pathname, item.href))?.label ?? 'KuliahMate';
}

function NavigationLink({ item, active, compact = false }) {
  return <Pressable accessibilityRole={compact ? 'tab' : 'link'} accessibilityState={{ selected: active }} accessibilityLabel={item.label}
    className={`min-h-12 items-center rounded-xl ${compact ? 'flex-1 flex-col justify-center px-1' : 'mb-1 flex-row px-3'} ${active ? 'bg-blue-50' : 'active:bg-slate-50'}`}
    onPress={() => router.replace(item.href)}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={`h-8 w-8 items-center justify-center rounded-lg ${active ? 'bg-brand-100' : 'bg-slate-100'}`}><Text className={`text-base font-bold ${active ? 'text-brand-700' : 'text-ink-600'}`}>{item.glyph}</Text></View>
    <Text numberOfLines={1} className={`${compact ? 'mt-1 text-[10px]' : 'ml-3 text-sm'} font-semibold ${active ? 'text-brand-700' : 'text-ink-600'}`}>{item.label}</Text>
  </Pressable>;
}

export function ResponsiveNavigation({ children, fullName }) {
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 900;
  const HeaderLink = ({ href, label }) => <Pressable accessibilityRole="link" accessibilityLabel={label} className="ml-2 min-h-11 justify-center rounded-xl px-3 active:bg-slate-100" onPress={() => router.push(href)}><Text className="text-sm font-semibold text-brand-700">{label}</Text></Pressable>;

  if (desktop) return <View className="flex-1 flex-row bg-surface">
    <View className="w-64 border-r border-slate-200 bg-white px-4 py-6">
      <View className="mb-7 flex-row items-center px-3"><View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-brand-600"><Text className="text-xl font-bold text-white">K</Text></View><View><Text className="text-lg font-bold text-navy">KuliahMate</Text><Text className="text-xs text-ink-600">Asisten akademik</Text></View></View>
      <Text className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-ink-400">Menu</Text>
      {navigationItems.map((item) => <NavigationLink key={item.href} item={item} active={isActive(pathname, item.href)} />)}
      <View className="mt-auto rounded-2xl bg-surface p-3"><Text numberOfLines={1} className="text-sm font-semibold text-ink-900">{fullName || 'Mahasiswa'}</Text><Text className="mt-1 text-xs text-ink-600">Akun KuliahMate</Text></View>
    </View>
    <View className="min-w-0 flex-1">
      <View className="h-16 flex-row items-center justify-between border-b border-slate-200 bg-white px-7"><View><Text className="text-xs text-ink-600">KuliahMate</Text><Text className="text-base font-bold text-navy">{pageTitle(pathname)}</Text></View><View className="flex-row items-center"><Text numberOfLines={1} className="max-w-48 text-sm text-ink-600">{fullName || 'Mahasiswa'}</Text><HeaderLink href="/profile" label="Profil" /><HeaderLink href="/settings" label="Pengaturan" /></View></View>
      <View className="min-h-0 flex-1">{children}</View>
    </View>
  </View>;

  return <View className="flex-1 bg-surface">
    {Platform.OS === 'web' ? <View className="h-14 flex-row items-center justify-between border-b border-slate-200 bg-white px-4"><View className="flex-row items-center"><View className="h-8 w-8 items-center justify-center rounded-lg bg-brand-600"><Text className="font-bold text-white">K</Text></View><Text className="ml-2 text-base font-bold text-navy">KuliahMate</Text></View><View className="flex-row items-center"><Text className="mr-1 text-sm font-semibold text-ink-900">{pageTitle(pathname)}</Text><HeaderLink href="/profile" label="Profil" /></View></View> : null}
    <View className="min-h-0 flex-1">{children}</View>
    <View className="flex-row border-t border-slate-200 bg-white px-1 pb-1 pt-1">{mobileItems.map((item) => <NavigationLink key={item.href} item={item} compact active={isActive(pathname, item.href)} />)}</View>
  </View>;
}
