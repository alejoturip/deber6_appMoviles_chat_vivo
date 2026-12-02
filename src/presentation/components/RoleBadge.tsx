import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { UserRole } from '../../domain/entities/User';
import { colors, radius, type } from '../theme';

export function RoleBadge({ role }: { role: UserRole }) {
  const seller = role === 'seller';
  return (
    <View style={[styles.badge, { backgroundColor: seller ? colors.marigoldSoft : colors.pineSoft }]}>
      <Ionicons name={seller ? 'storefront' : 'bag-handle'} size={12} color={seller ? '#8A5A00' : colors.pine} />
      <Text style={[styles.text, { color: seller ? '#8A5A00' : colors.pine }]}>{seller ? 'Vendedor' : 'Cliente'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  text: { ...type.small },
});
