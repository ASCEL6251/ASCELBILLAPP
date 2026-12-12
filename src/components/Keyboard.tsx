import { HeaderHeightContext } from 'expo-router/react-navigation';
import React, { createContext, ReactNode, RefObject, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Dimensions, FlatList, Keyboard, KeyboardEvent, Platform, ScrollView, ScrollViewProps, StyleProp, TextInput, View, ViewStyle } from 'react-native';

/** Space kept above the field (its label) and below it (its hint) when it is scrolled into view. */
const ABOVE = 34;
const BELOW = 26;

const Space = createContext(0);
/** Whether a pane further out already makes room, so inner ones only pass its answer on. */
const Inside = createContext(false);

/** Put around the content of a Modal: it is a window of its own, with no header and no outer pane. */
export function KeyboardWindow({ children }: { children: ReactNode }) {
  return (
    <HeaderHeightContext.Provider value={0}>
      <Inside.Provider value={false}>
        <Space.Provider value={0}>{children}</Space.Provider>
      </Inside.Provider>
    </HeaderHeightContext.Provider>
  );
}

/** True while the keyboard covers part of the enclosing KeyboardPane. */
export const useKeyboardOpen = () => useContext(Space) > 0;

/**
 * Fills its parent and keeps its children above the keyboard.
 *
 * It measures how much of itself the keyboard really covers, so the same code is right on iOS,
 * on Android phones whose window shrinks for the keyboard, and on Android 15+ where it does not.
 * Headers and modal cards need no offsets. Pass `toEdge={false}` when something, such as the tab bar,
 * sits below the pane.
 */
export function KeyboardPane({ children, style, toEdge = true }: { children: ReactNode | ((open: boolean) => ReactNode); style?: StyleProp<ViewStyle>; toEdge?: boolean }) {
  const view = useRef<React.ComponentRef<typeof View>>(null);
  const top = useRef<number | null>(null);
  const [space, setSpace] = useState(0);
  const outer = useContext(Space);
  const inside = useContext(Inside);
  const header = useContext(HeaderHeightContext) ?? 0;

  const measure = useCallback(() => {
    if (inside || top.current === null) return setSpace(0);
    view.current?.measureInWindow((_x, y, _w, h) => {
      // Edge-to-edge Android leaves the status bar out of `y` on screens with a native header.
      // An iOS modal card reports its place inside the card, so go by the screen edge it reaches.
      const bottom = Platform.OS === 'ios' && toEdge ? Dimensions.get('window').height : Math.max(y, header) + h;
      if (top.current !== null) setSpace(Math.max(0, Math.round(bottom - top.current)));
    });
  }, [inside, header, toEdge]);

  useEffect(() => {
    const show = (e: KeyboardEvent) => {
      const { screenY, height } = e.endCoordinates;
      top.current = height > 0 ? screenY : null;
      if (Platform.OS === 'ios') Keyboard.scheduleLayoutAnimation(e);
      measure();
    };
    const hide = () => {
      top.current = null;
      setSpace(0);
    };
    // May still be on its way out, when this screen opened as the last one closed; didHide then clears it.
    const open = Keyboard.metrics();
    if (open && open.height > 0) top.current = open.screenY;
    const subs =
      Platform.OS === 'ios'
        ? [Keyboard.addListener('keyboardWillChangeFrame', show), Keyboard.addListener('keyboardDidShow', show), Keyboard.addListener('keyboardWillHide', hide), Keyboard.addListener('keyboardDidHide', hide)]
        : [Keyboard.addListener('keyboardDidShow', show), Keyboard.addListener('keyboardDidHide', hide)];
    return () => subs.forEach((s) => s.remove());
  }, [measure]);

  return (
    <Inside.Provider value>
      <Space.Provider value={space + outer}>
      <View ref={view} onLayout={measure} style={[{ flex: 1 }, style, { paddingBottom: space }]}>
        {typeof children === 'function' ? children(space + outer > 0) : children}
      </View>
      </Space.Provider>
    </Inside.Provider>
  );
}

/** ScrollView for forms: whichever field is being typed in stays visible above the keyboard. */
export function FormScroll({ children, onScroll, fill = true, ...p }: ScrollViewProps & { fill?: boolean }) {
  const space = useContext(Space);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const offset = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inside = useRef(false);

  const reveal = useCallback(() => {
    clearTimeout(timer.current);
    // Android scrolls to the field by itself as well, so look again once things have settled.
    const look = (wait: number, again: number) => {
      timer.current = setTimeout(() => {
        const field = TextInput.State.currentlyFocusedInput();
        if (!inside.current || !field) return;
        box.current?.measureInWindow((_bx, by, _bw, bh) => {
          field.measureInWindow((_x, y, _w, h) => {
            if (!bh || !h) return;
            // On a very short view the field itself comes first, then its label, then its hint.
            const above = Math.min(ABOVE, Math.max(0, bh - h));
            const below = Math.min(BELOW, Math.max(0, bh - h - above));
            const under = y + h + below - (by + bh);
            const over = by + above - y;
            // A tall field cannot show both ends; its top is where typing starts.
            const move = under > 0 ? Math.min(under, -over) : over > 0 ? -over : 0;
            if (Math.abs(move) > 1) scroll.current?.scrollTo({ y: Math.max(0, offset.current + move), animated: true });
            if (again > 0) look(380, again - 1);
          });
        });
      }, wait);
    };
    look(80, 2);
  }, []);

  useEffect(() => {
    if (space > 0) reveal();
  }, [space, reveal]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <View
      ref={box}
      style={fill ? { flex: 1 } : { flexShrink: 1 }}
      onLayout={reveal}
      onFocus={() => { inside.current = true; reveal(); }}
      onBlur={() => { inside.current = false; }}
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        {...p}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
          onScroll?.(e);
        }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

/** True while the keyboard is up anywhere in the app. */
export function useKeyboardUp() {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setUp(true)), Keyboard.addListener('keyboardDidHide', () => setUp(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return up;
}

/**
 * For a search box that sits inside a list, under summary cards. While `searching`, leave the cards
 * out so the results start right below the box and not behind the keyboard.
 */
export function useSearchMode<T>(query: string, list: RefObject<FlatList<T> | null>) {
  const [focused, setFocused] = useState(false);
  const searching = focused || !!query.trim();
  useEffect(() => {
    // Android's back button closes the keyboard but leaves the field focused.
    const sub = Keyboard.addListener('keyboardDidHide', () => setFocused(false));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [searching, list]);
  return { searching, field: { onFocus: () => setFocused(true), onBlur: () => setFocused(false) } };
}
