import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { FlatList } from "react-native-gesture-handler";
import StyledText from "@/app/components/helpers/others/StyledText";
import {
  NotificationInterface,
  ChatInterface,
} from "@/app/interfaces/Communications";
import NotificationComponent from "@/app/components/communications/NotificationComponent";
import ChatComponent from "@/app/components/communications/ChatComponent";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useCommunications } from "@/app/hook/useCommunications";
import { formatRelativeTime } from "@/app/utils/formatters";

type InboxTab = "notifications" | "support";

const CommunicationsScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const mutedColor = useThemeColor({}, "icons");
  const buttonColor = useThemeColor({}, "buttons");
  const borderColor = useThemeColor({}, "borders");

  const {
    notifications,
    chats,
    notificationsLoading,
    chatsLoading,
    handleMarkAsRead,
    handleDeleteNotification,
    refetchNotifications,
    refetchChats,
  } = useCommunications();

  const [activeTab, setActiveTab] = useState<InboxTab>("notifications");
  const [refreshing, setRefreshing] = useState(false);

  const isLoading =
    activeTab === "notifications" ? notificationsLoading : chatsLoading;

  const listData = useMemo(
    () => (activeTab === "notifications" ? notifications : chats),
    [activeTab, notifications, chats],
  );

  const heroCopy = useMemo(() => {
    if (activeTab === "notifications") {
      const count = notifications.length;
      return {
        title: count > 0 ? `${count} update${count === 1 ? "" : "s"}` : "All caught up",
        subtitle:
          count > 0
            ? "Delivery alerts and account messages"
            : "New alerts will appear here when something needs your attention",
      };
    }

    const activeChats = chats.filter((chat) => chat.status === "active").length;
    return {
      title:
        activeChats > 0
          ? `${activeChats} active chat${activeChats === 1 ? "" : "s"}`
          : chats.length > 0
            ? `${chats.length} support chat${chats.length === 1 ? "" : "s"}`
            : "No support chats",
      subtitle:
        activeChats > 0
          ? "Continue conversations with the support team"
          : "Start a chat from Help if you need assistance on the road",
    };
  }, [activeTab, notifications.length, chats]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeTab === "notifications") {
        await refetchNotifications();
      } else {
        await refetchChats();
      }
    } finally {
      setRefreshing(false);
    }
  }, [activeTab, refetchNotifications, refetchChats]);

  const renderItem = ({
    item,
  }: {
    item: NotificationInterface | ChatInterface;
  }) => {
    if (activeTab === "notifications") {
      const notification = item as NotificationInterface;
      return (
        <NotificationComponent
          notification={{
            ...notification,
            date: formatRelativeTime(notification.date),
          }}
          onPress={handleMarkAsRead}
          onLongPress={handleDeleteNotification}
        />
      );
    }

    return (
      <ChatComponent
        chat={item as ChatInterface}
        onPress={() => {}}
        onLongPress={() => {}}
      />
    );
  };

  const renderSegment = (tab: InboxTab, label: string, count: number) => {
    const selected = activeTab === tab;
    return (
      <Pressable
        onPress={() => setActiveTab(tab)}
        style={({ pressed }) => [
          styles.segment,
          {
            backgroundColor: selected ? buttonColor : cardColor,
            borderColor: selected ? buttonColor : borderColor,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
      >
        <StyledText
          variant="labelLarge"
          style={{
            color: selected ? "#FFFFFF" : textColor,
            fontWeight: "600",
          }}
        >
          {label}
        </StyledText>
        {count > 0 ? (
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: selected ? "rgba(255,255,255,0.22)" : `${buttonColor}18`,
              },
            ]}
          >
            <StyledText
              variant="labelSmall"
              style={{
                color: selected ? "#FFFFFF" : buttonColor,
                fontWeight: "700",
              }}
            >
              {count}
            </StyledText>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const renderHero = () => (
    <LinearGradient
      colors={[`${buttonColor}CC`, `${buttonColor}55`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={[styles.heroIcon, { backgroundColor: cardColor }]}>
        <MaterialCommunityIcons
          name={activeTab === "notifications" ? "bell-ring-outline" : "message-text-outline"}
          size={30}
          color={buttonColor}
        />
      </View>
      <StyledText variant="headlineSmall" style={styles.heroTitle}>
        {heroCopy.title}
      </StyledText>
      <StyledText variant="bodySmall" style={styles.heroHint}>
        {heroCopy.subtitle}
      </StyledText>
    </LinearGradient>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <View
        style={[
          styles.emptyIconWrap,
          { backgroundColor: `${buttonColor}14`, borderColor: `${buttonColor}30` },
        ]}
      >
        <MaterialCommunityIcons
          name={
            activeTab === "notifications"
              ? "bell-off-outline"
              : "message-off-outline"
          }
          size={40}
          color={buttonColor}
        />
      </View>
      <StyledText
        variant="titleSmall"
        style={{ color: textColor, marginTop: 16, textAlign: "center" }}
      >
        {activeTab === "notifications"
          ? "No notifications yet"
          : "No support chats yet"}
      </StyledText>
      <StyledText
        variant="bodySmall"
        style={{
          color: mutedColor,
          marginTop: 8,
          textAlign: "center",
          lineHeight: 20,
          paddingHorizontal: 24,
        }}
      >
        {activeTab === "notifications"
          ? "Order updates, payouts, and account notices will show up here."
          : "When you contact support, your conversations will appear in this tab."}
      </StyledText>
      {activeTab === "notifications" ? (
        <StyledText
          variant="labelSmall"
          style={{ color: mutedColor, marginTop: 14, textAlign: "center" }}
        >
          Long press a notification to delete it
        </StyledText>
      ) : null}
    </View>
  );

  if (isLoading && listData.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={["top"]}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={buttonColor} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={["top"]}>
      <View style={styles.headerCopy}>
        <StyledText variant="titleMedium" style={{ color: textColor, fontWeight: "700" }}>
          Inbox
        </StyledText>
        <StyledText variant="bodySmall" style={{ color: mutedColor, marginTop: 4 }}>
          Notifications and support in one place
        </StyledText>
      </View>

      <View style={styles.segmentRow}>
        {renderSegment("notifications", "Notifications", notifications.length)}
        {renderSegment("support", "Support", chats.length)}
      </View>

      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHero}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={
          listData.length === 0 ? styles.emptyContent : styles.listContent
        }
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={buttonColor}
          />
        }
      />
    </SafeAreaView>
  );
};

export default CommunicationsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerCopy: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  hero: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  heroTitle: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "700",
  },
  heroHint: {
    color: "rgba(255,255,255,0.88)",
    marginTop: 6,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContent: {
    flexGrow: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
