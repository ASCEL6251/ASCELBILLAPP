import { memo, useMemo, type Ref } from 'react';
import { Platform, View } from 'react-native';
import Svg, { SvgXml } from 'react-native-svg';
import type { Business } from '@/db/types';
import { useTheme } from '@/lib/appTheme';
import { colors } from '@/lib/theme';
import { cardSvg, getCard, type CardOptions } from '@/templates/cards';

/** A visiting card at any width, drawn from the live business details. */
export const CardView = memo(function CardView({ biz, options, side = 'front', width, svgRef, bare }: { biz: Business; options: CardOptions; side?: 'front' | 'back'; width: number; svgRef?: Ref<Svg>; /** No border or rounded corners. */ bare?: boolean }) {
  useTheme();
  const xml = useMemo(() => cardSvg(biz, options, side, Platform.OS === 'android' ? 'android' : 'ios'), [biz, options, side]);
  const height = getCard(options.template).vertical ? width / 0.6 : width * 0.6;
  const inset = bare ? 0 : 2;
  return (
    <View accessible accessibilityLabel={`Visiting card, ${side}`} style={bare ? { width, height } : { width, height, borderRadius: Math.min(8, width * 0.03), overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff' }}>
      <SvgXml xml={xml} width={width - inset} height={height - inset} override={{ width: width - inset, height: height - inset, ref: svgRef } as object} />
    </View>
  );
});
