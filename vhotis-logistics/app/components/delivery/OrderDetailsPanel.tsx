import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import StyledText from "@/app/components/helpers/others/StyledText";
import { OrderInterface } from "@/app/interfaces/OrderInterfaces";
import { useThemeColor } from "@/hooks/useThemeColor";

interface OrderDetailsPanelProps {
  order: OrderInterface;
}

export default function OrderDetailsPanel({ order }: OrderDetailsPanelProps) {
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  return (
    <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
      {order.main_app_order_id ? (
        <StyledText variant="labelSmall" style={{ color: textColor }}>
          Order {order.main_app_order_id}
        </StyledText>
      ) : null}

      <StyledText variant="titleSmall" style={[styles.section, { color: textColor }]}>
        Delivery
      </StyledText>
      <StyledText variant="bodySmall" style={{ color: textColor }}>
        {order.delivery_location.name}
      </StyledText>
      <StyledText variant="bodySmall" style={{ color: textColor }}>
        {order.delivery_location.address}
      </StyledText>
      {order.delivery_location.instructions ? (
        <StyledText variant="bodySmall" style={{ color: textColor }}>
          {order.delivery_location.instructions}
        </StyledText>
      ) : null}

      <StyledText variant="titleSmall" style={[styles.section, { color: textColor }]}>
        Items ({order.items.length})
      </StyledText>
      {order.items.map((item) => (
        <View
          key={item.id}
          style={[styles.itemRow, { borderBottomColor: borderColor }]}
        >
          <StyledText variant="bodyMedium" style={{ color: textColor }}>
            {item.quantity}x {item.name}
          </StyledText>
          <StyledText variant="bodySmall" style={{ color: textColor }}>
            Pickup: {item.pickup_location.name}
          </StyledText>
        </View>
      ))}

      {order.delivery_fee != null ? (
        <StyledText variant="bodyMedium" style={[styles.section, { color: textColor }]}>
          Delivery fee: £{order.delivery_fee.toFixed(2)}
        </StyledText>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 220,
  },
  section: {
    marginTop: 12,
    marginBottom: 4,
  },
  itemRow: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
