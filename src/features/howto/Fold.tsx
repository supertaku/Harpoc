import { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { Arrive } from '../pocket/Arrive';
import { ink, ui } from '../pocket/kit';
import { GamePress } from '../pocket/Sakuga';

// A heading that opens and closes what is under it. `small` is for questions inside a group.
export function Fold({ title, text, icon, tint = '#FFFDF4', open, toggle, small, children }: {
  title: string; text?: string; icon?: TownGlyph; tint?: string; open: boolean; toggle: () => void; small?: boolean; children: ReactNode;
}) {
  return (
    <View style={{ gap: small ? 8 : 11 }}>
      <GamePress accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded: open }} onPress={toggle}
        style={[ui.row, small ? { minHeight: 52, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 15, borderWidth: open ? 2 : 1,
          borderColor: open ? ink : '#DCC8A7' } : [ui.button, { paddingHorizontal: 12, paddingVertical: 9 }], { backgroundColor: tint }]}>
        {icon && (
          <View style={[ui.center, { width: 40, height: 40, borderRadius: 14, borderWidth: 2, borderColor: ink, backgroundColor: '#FFFDF4' }]}>
            <TownIcon name={icon} size={23} color={ink} />
          </View>
        )}
        <View style={ui.fill}>
          <Text style={[ui.name, small && { fontSize: 16 }]}>{title}</Text>
          {!!text && <Text style={[ui.sub, { color: ink }]}>{text}</Text>}
        </View>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><TownIcon name="down" size={small ? 17 : 20} color={ink} /></View>
      </GamePress>
      {open && <Arrive style={{ gap: 11 }}>{children}</Arrive>}
    </View>
  );
}
