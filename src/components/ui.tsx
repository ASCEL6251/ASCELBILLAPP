import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { FormScroll, KeyboardPane, KeyboardWindow } from '@/components/Keyboard';
import { themedStyles } from '@/lib/appTheme';
import { initials } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/lib/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

/* ---------- Typography ---------- */

type Variant = 'display' | 'title' | 'h2' | 'h3' | 'body' | 'small' | 'eyebrow' | 'mono' | 'label';

const variantStyle: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6, color: colors.text, fontVariant: ['tabular-nums'] },
  title: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: colors.text },
  h2: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.15, color: colors.text },
  h3: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.textMuted },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  eyebrow: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: colors.textFaint },
  mono: { fontFamily: fonts.medium, fontSize: 13, color: colors.text, fontVariant: ['tabular-nums'] },
};

export function T({ v = 'body', style, ...p }: TextProps & { v?: Variant }) {
  return <Text {...p} style={[variantStyle[v], style]} />;
}

/* ---------- Brand mark ---------- */

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 6 L66 38 L34 38 Z" fill={colors.tint} />
      <Path d="M32 42 L68 42 L70 46 L80 66 L60 66 L50 46 L40 66 L20 66 L30 46 Z" fill={colors.accent} />
      <Path d="M18 70 L38 70 L26 94 L6 94 Z M82 70 L62 70 L74 94 L94 94 Z" fill={colors.ink} />
    </Svg>
  );
}

/* ---------- Layout ---------- */

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
  footer,
  refreshControl,
  scrollEnabled = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  scrollEnabled?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  footer?: ReactNode;
  refreshControl?: any;
}) {
  const insets = useSafeAreaInsets();
  const content = scroll ? (
    <FormScroll
      contentContainerStyle={[padded && { padding: 16 }, { paddingBottom: footer ? 24 : insets.bottom + 110 }, style]}
      refreshControl={refreshControl}
      scrollEnabled={scrollEnabled}
    >
      {children}
    </FormScroll>
  ) : (
    <View style={[{ flex: 1 }, padded && { padding: 16 }, style]}>{children}</View>
  );
  return (
    <KeyboardPane style={{ backgroundColor: colors.paper }}>
      {(typing) => (
        <>
          {content}
          {footer ? (
            <View style={[styles.footer, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 12) }]}>{footer}</View>
          ) : null}
        </>
      )}
    </KeyboardPane>
  );
}

export function Card({
  children,
  style,
  onPress,
  dark,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  dark?: boolean;
}) {
  const base = [styles.card, dark && styles.cardDark, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.985 }], opacity: 0.94 }]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong }, style]} />;
}

export function Section({ title, action, children, style }: { title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 22 }, style]}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 }}>
        <T v="eyebrow">{title}</T>
        {action}
      </Row>
      {children}
    </View>
  );
}

/* ---------- Buttons ---------- */

type BtnKind = 'ink' | 'accent' | 'ghost' | 'danger' | 'soft' | 'tint' | 'dark';

export function Button({
  title,
  onPress,
  kind = 'ink',
  icon,
  style,
  loading,
  disabled,
  small,
}: {
  title: string;
  onPress: () => void;
  kind?: BtnKind;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
}) {
  const palette: Record<BtnKind, { bg: string; fg: string; border?: string }> = {
    ink: { bg: colors.accent, fg: '#fff' },
    accent: { bg: colors.accent, fg: '#fff' },
    ghost: { bg: colors.card, fg: colors.text, border: colors.line },
    danger: { bg: colors.card, fg: colors.danger, border: colors.line },
    soft: { bg: colors.tintSoft, fg: colors.accentText },
    tint: { bg: colors.tint, fg: colors.inkDeep },
    dark: { bg: colors.inkRaised, fg: colors.onInk },
  };
  const p = palette[kind];
  return (
    <Pressable
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        small && { height: 40, paddingHorizontal: 14 },
        { backgroundColor: p.bg, borderColor: p.border ?? p.bg },
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
        (disabled || loading) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={p.fg} /> : null}
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: p.fg, fontFamily: fonts.medium, fontSize: small ? 13 : 14.5 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconBtn({
  name,
  onPress,
  color = colors.icon,
  bg = 'transparent',
  size = 22,
  style,
}: {
  name: IconName;
  onPress: () => void;
  color?: string;
  bg?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      hitSlop={8}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: bg }, pressed && { opacity: 0.6 }, style]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

/* ---------- Inputs ---------- */

export function Field({ label, prefix, hint, containerStyle, style, ...p }: TextInputProps & { label: string; prefix?: string; hint?: string; containerStyle?: StyleProp<ViewStyle> }) {
  {
    const [focus, setFocus] = React.useState(false);
    return (
      <View style={[{ marginBottom: 12 }, containerStyle]}>
        {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
        <View style={[styles.field, focus && { borderColor: colors.accent }]}>
          <Row gap={4}>
            {prefix ? <Text style={[styles.fieldInput, { color: colors.textMuted, flex: 0 }]}>{prefix}</Text> : null}
            <TextInput
              placeholderTextColor={colors.textFaint}
              {...p}
              onFocus={(ev) => {
                setFocus(true);
                p.onFocus?.(ev);
              }}
              onBlur={(ev) => {
                setFocus(false);
                p.onBlur?.(ev);
              }}
              style={[styles.fieldInput, p.multiline && { minHeight: 60, textAlignVertical: 'top' }, style]}
            />
          </Row>
        </View>
        {hint ? <T v="small" style={{ marginTop: 4, marginLeft: 4, fontSize: 12 }}>{hint}</T> : null}
      </View>
    );
  }
}

export function SearchBar({ value, onChangeText, placeholder, right }: { value: string; onChangeText: (s: string) => void; placeholder: string; right?: ReactNode }) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        style={{ flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.text, paddingVertical: 0 }}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {right}
    </View>
  );
}

/* ---------- Chips / segmented ---------- */

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={[styles.chip, active && { backgroundColor: colors.tintSoft, borderColor: colors.accent }]}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? colors.accentText : colors.textMuted} /> : null}
      <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: active ? colors.accentText : colors.textMuted }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.seg}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            style={[styles.segItem, active && styles.segActive]}
          >
            <Text style={{ fontFamily: active ? fonts.medium : fonts.body, fontSize: 13, color: active ? colors.text : colors.textMuted }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'danger' | 'warn' | 'accent' }) {
  const map = {
    neutral: [colors.paperSunk, colors.textMuted],
    success: [colors.successSoft, colors.success],
    danger: [colors.dangerSoft, colors.danger],
    warn: [colors.warnSoft, colors.warn],
    accent: [colors.tintSoft, colors.accent],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 11.5, color: fg }}>{label}</Text>
    </View>
  );
}

export function Avatar({ name, size = 40, dark }: { name: string; size?: number; dark?: boolean }) {
  const letters = initials(name);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: dark ? colors.inkRaised : colors.tintSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: fonts.semibold, color: dark ? colors.tint : colors.ink, fontSize: size * 0.36 }}>{letters || '·'}</Text>
    </View>
  );
}

export function Empty({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <View style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.lineSubtle, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Ionicons name={icon} size={22} color={colors.textFaint} />
      </View>
      <T v="h2" style={{ textAlign: 'center' }}>{title}</T>
      <T v="small" style={{ textAlign: 'center', marginTop: 6, maxWidth: 280 }}>{body}</T>
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </View>
  );
}

/* ---------- Bottom sheet ---------- */

/**
 * `footer` stays in view while the rest scrolls, so the save button is never under the keyboard.
 * Pass `scroll={false}` when the content is itself a list.
 */
export function Sheet({ visible, onClose, ...p }: SheetProps) {
  const own = React.useRef(false);
  // Android focuses an `autoFocus` field before the sheet's window can take a keyboard; ask again once
  // it is shown. A field left focused on the page behind is let go instead.
  const onShow = () => {
    const field = Platform.OS === 'android' ? TextInput.State.currentlyFocusedInput() : null;
    if (!field) return;
    const again = own.current;
    field.blur();
    if (again) setTimeout(() => field.focus(), 60);
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={onShow} statusBarTranslucent navigationBarTranslucent>
      {/* A modal is its own window, so it measures its own safe edges. */}
      <SafeAreaProvider>
        <View style={{ flex: 1 }} onFocus={() => { own.current = true; }} onBlur={() => { own.current = false; }}>
          <KeyboardWindow>
            <SheetBody onClose={onClose} {...p} />
          </KeyboardWindow>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

type SheetProps = { visible: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; scroll?: boolean };

function SheetBody({ onClose, title, children, footer, scroll = true }: Omit<SheetProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardPane>
      {(typing) => (
        <>
          <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
          <View style={[styles.sheet, { maxHeight: typing ? '96%' : '88%', paddingBottom: typing ? 12 : insets.bottom + 16 }]}>
            <View style={styles.grabber} />
            <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <T v="title" style={{ flex: 1, fontSize: 17, lineHeight: 24 }}>{title}</T>
              <IconBtn name="close" onPress={onClose} bg={colors.paperSunk} size={18} />
            </Row>
            {scroll ? <FormScroll fill={false} alwaysBounceVertical={false}>{children}</FormScroll> : children}
            {footer ? <View style={{ paddingTop: 10 }}>{footer}</View> : null}
          </View>
        </>
      )}
    </KeyboardPane>
  );
}

export type MenuAction = { label: string; icon: IconName; run: () => void; destructive?: boolean };

/** A list of actions in a sheet. Android's own alert shows three buttons at most and drops the rest. */
export function ActionMenu({ menu, onClose }: { menu: { title: string; actions: MenuAction[] } | null; onClose: () => void }) {
  // Keeps the last menu on screen while the sheet slides away.
  const [last, setLast] = React.useState(menu);
  if (menu && menu !== last) setLast(menu);
  return (
    <Sheet visible={!!menu} onClose={onClose} title={last?.title ?? ''}>
      {last?.actions.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          onPress={() => { tap(); onClose(); setTimeout(a.run, 250); }}
          style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.paperSunk }]}
        >
          <Ionicons name={a.icon} size={20} color={a.destructive ? colors.danger : colors.icon} />
          <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: a.destructive ? colors.danger : colors.text }}>{a.label}</Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

/* ---------- Header helpers ---------- */

export function BackButton() {
  return <IconBtn name="chevron-back" onPress={() => router.back()} />;
}

export function KV({ k, v, strong, color }: { k: string; v: string; strong?: boolean; color?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 5 }}>
      <T v="small" style={strong && { color: colors.text, fontFamily: fonts.semibold }}>{k}</T>
      <T v="body" style={[{ fontFamily: strong ? fonts.bold : fonts.medium, fontSize: strong ? 16 : 14.5 }, color ? { color } : null]}>{v}</T>
    </Row>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.listRow, pressed && onPress && { backgroundColor: colors.paperSunk }]}
    >
      <View style={[styles.listIcon, danger && { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name={icon} size={19} color={danger ? colors.danger : colors.icon} />
      </View>
      <View style={{ flex: 1 }}>
        <T v="h3" style={danger && { color: colors.danger }}>{title}</T>
        {subtitle ? <T v="small" style={{ fontSize: 12.5 }}>{subtitle}</T> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textFaint} /> : null)}
    </Pressable>
  );
}

const styles = themedStyles(() => ({
  card: {
    backgroundColor: colors.paperRaised,
    borderRadius: radius.l,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardDark: { backgroundColor: colors.ink, borderColor: colors.ink },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    height: 46,
    borderRadius: radius.m,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  iconBtn: { width: 38, height: 38, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  field: {
    backgroundColor: colors.paperRaised,
    borderRadius: radius.m,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.textMuted, marginBottom: 6 },
  fieldInput: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.text, paddingVertical: 2 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.paperRaised,
    borderRadius: radius.m,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    height: 32,
    borderRadius: radius.m,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paperRaised,
  },
  seg: { flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: 9, padding: 3 },
  segItem: { flex: 1, height: 34, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, ...shadow.card },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,33,48,0.45)' },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 50, paddingHorizontal: 8, borderRadius: radius.m },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.lineStrong, marginBottom: 12 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderRadius: radius.m },
  listIcon: { width: 38, height: 38, borderRadius: 8, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.lineSubtle, alignItems: 'center', justifyContent: 'center' },
}));
