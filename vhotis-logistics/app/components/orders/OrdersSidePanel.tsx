import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  OrderInterface,
  PickupLocationInterface,
  ItemInterface,
} from "@/app/interfaces/OrderInterfaces";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatCurrency, formatWeight } from "@/app/utils/formatters";
import StyledText from "../helpers/others/StyledText";
import { formatDistance, formatDuration } from "@/app/utils/maps";
import { useThemeContext } from "@/app/context/ThemeProvider";

type OrdersSidePanelProps = {
  visible: boolean;
  onClose: () => void;
  orders: OrderInterface[];
  onOrderPress?: (order_id: string) => void;
};

const PANEL_WIDTH = Math.floor(Dimensions.get("window").width * 0.8);

export default function OrdersSidePanel({
  visible,
  onClose,
  orders,
  onOrderPress,
}: OrdersSidePanelProps) {
  const translateX = useRef(new Animated.Value(-PANEL_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  const { currentTheme } = useThemeContext();

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.4,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -PANEL_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateX, backdropOpacity]);

  const groupItemsByPickup = (items: ItemInterface[]) => {
    return items.reduce((map, it) => {
      const key =
        it.pickup_location.id ||
        `${it.pickup_location.latitude},${it.pickup_location.longitude}`;
      if (!map[key]) {
        map[key] = { pickup: it.pickup_location, items: [] as ItemInterface[] };
      }
      map[key].items.push(it);
      return map;
    }, {} as Record<string, { pickup: PickupLocationInterface; items: ItemInterface[] }>);
  };


  /**
   * Render the order details in the side panel.
   * @param item - The order to render.
   */
  const renderItem = ({ item }: { item: OrderInterface }) => {
    // Group the items by pickup location.
    const groups = groupItemsByPickup(item.items);
    const groupEntries = Object.values(groups);

    return (
      <Pressable onPress={() => onOrderPress && onOrderPress(item.id)}>
        <View
          style={[
            styles.card,
            {
              borderColor: item.is_priority ? "#FF9500" : borderColor,
              borderWidth: item.is_priority ? 2 : 1,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.statusRow}>
              <StyledText variant="bodyMedium">{item.status}</StyledText>
              {item.is_priority && (
                <View style={styles.priorityBadge}>
                  <StyledText
                    variant="labelSmall"
                    style={styles.priorityBadgeText}
                  >
                    PRIORITY
                  </StyledText>
                </View>
              )}
            </View>
            {typeof item.delivery_fee === "number" && (
              <StyledText style={styles.fee}>
                {formatCurrency(item.delivery_fee)}
              </StyledText>
            )}
          </View>

          {groupEntries.map(({ pickup, items }) => (
            <View
              key={
                (pickup.id as string) ||
                `${pickup.latitude},${pickup.longitude}`
              }
              style={styles.pickupGroup}
            >
              <StyledText
                variant="bodyMedium"
                style={styles.pickupHeader}
                numberOfLines={1}
              >
                Pickup: {pickup.name}
              </StyledText>
              <StyledText
                variant="bodyMedium"
                style={styles.sub}
                numberOfLines={1}
              >
                {pickup.address}
              </StyledText>
              {items.map((it) => (
                <View key={it.id} style={styles.itemRow}>
                  <Text style={styles.bullet}>•</Text>
                  <StyledText
                    variant="bodyMedium"
                    style={styles.itemLine}
                    numberOfLines={1}
                  >
                    {it.name} x{it.quantity}{" "}
                    {typeof it.weight === "number"
                      ? `(${formatWeight(it.weight)})`
                      : ""}
                  </StyledText>
                </View>
              ))}
            </View>
          ))}

          <View style={styles.deliveryBlock}>
            <StyledText
              variant="bodyMedium"
              style={styles.deliveryHeader}
              numberOfLines={1}
            >
              Destination: {item.delivery_location.name}
            </StyledText>
            <StyledText
              variant="bodyMedium"
              style={styles.sub}
              numberOfLines={1}
            >
              {item.delivery_location.address}
            </StyledText>
          </View>

          <View style={styles.metaRow}>
            {typeof item.distance_meters === "number" && (
              <StyledText variant="bodyMedium" style={styles.meta}>
                {formatDistance(item.distance_meters)}
              </StyledText>
            )}
            {typeof item.duration_seconds === "number" && (
              <StyledText variant="bodyMedium" style={styles.meta}>
                {formatDuration(item.duration_seconds)}
              </StyledText>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View pointerEvents={visible ? "auto" : "none"} style={styles.container}>
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View style={[styles.panel, { transform: [{ translateX }] }]}>
        <View style={styles.header}>
          <StyledText variant="bodyMedium" style={styles.headerTitle}>
            Pending Orders
          </StyledText>
          <Pressable onPress={onClose} hitSlop={10}>
            <StyledText variant="bodyMedium" style={styles.close}>
              ✕
            </StyledText>
          </Pressable>
        </View>
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={[styles.emptyContainer, { backgroundColor: cardColor }]}>
              <StyledText variant="bodyMedium" style={[styles.emptyTitle, { color: textColor }]}>
                No Pending Orders
              </StyledText>
              <StyledText variant="bodyMedium" style={styles.emptyMessage}>
                You currently have no pending orders. Check back soon for new
                delivery opportunities!
              </StyledText>
            </View>
          }
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: PANEL_WIDTH,
    backgroundColor: "#000",
    paddingTop: 16,
    paddingHorizontal: 5,
    paddingBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
    zIndex: 1000,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 15,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  close: {
    fontSize: 18,
  },
  listContent: {
    paddingBottom: 20,
  },
  card: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 8,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  priorityBadge: {
    backgroundColor: "#FF9500",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priorityBadgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 10,
  },
  fee: {
    fontSize: 15,
  },
  pickupGroup: {
    marginVertical: 10,
    paddingLeft: 5,
  },
  pickupHeader: {
    fontSize: 14,
    fontWeight: "600",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  bullet: {
    marginRight: 6,
  },
  itemLine: {
    fontSize: 13,
  },
  deliveryBlock: {
    marginTop: 8,
  },
  deliveryHeader: {
    fontSize: 14,
    fontWeight: "600",
  },
  sub: {
    fontSize: 12,
    color: "#666",
  },
  metaRow: {
    flexDirection: "row",
    marginTop: 8,
  },
  meta: {
    fontSize: 12,
    color: "#444",
    marginRight: 12,
  },
  emptyContainer: {
    padding: 24,
    marginTop: 40,
    marginHorizontal: 10,
    borderRadius: 12,
    borderWidth: 2,
  },
  emptyTitle: {
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  emptyMessage: {
    textAlign: "center",
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
});
