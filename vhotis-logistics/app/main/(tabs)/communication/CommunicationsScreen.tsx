import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import StyledText from "@/app/components/helpers/others/StyledText";
import { FlatList } from "react-native-gesture-handler";
import {
  NotificationInterface,
  ChatInterface,
} from "@/app/interfaces/Communications";
import NotificationComponent from "@/app/components/communications/NotificationComponent";
import ChatComponent from "@/app/components/communications/ChatComponent";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useCommunications } from "@/app/hook/useCommunications";
import { formatRelativeTime } from "@/app/utils/formatters";

const CommunicationsScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const iconColor = useThemeColor({}, "icons");
  const textColor = useThemeColor({}, "text");

  const {
    notifications,
    chats,
    notificationsLoading,
    chatsLoading,
    loading,
    handleMarkAsRead,
    handleDeleteNotification,
  } = useCommunications();

  const [context, setContext] = React.useState<"notifications" | "support">(
    "notifications"
  );

  /** Render the notification component by passing using the item prop
   * @param {Object} item - The notification item to render.
   */
  const renderItem = ({
    item,
  }: {
    item: NotificationInterface | ChatInterface;
  }) => {
    return (
      <View style={styles.item}>
        {context === "notifications" ? (
          <NotificationComponent
            notification={{
              ...(item as NotificationInterface),
              date: formatRelativeTime((item as NotificationInterface).date),
            }}
            onPress={handleMarkAsRead}
            onLongPress={handleDeleteNotification}
          />
        ) : (
          <ChatComponent
            chat={item as ChatInterface}
            onPress={() => {}}
            onLongPress={() => {}}
          />
        )}
      </View>
    );
  };

  // Get the data based on the current context
  const getData = () => {
    return context === "notifications" ? notifications : chats;
  };

  // Get loading state based on context
  const isLoading =
    context === "notifications" ? notificationsLoading : chatsLoading;

  // Empty state component
  const EmptyState = () => (
    <View style={[styles.emptyContainer, { backgroundColor }]}>
      <Ionicons
        name={
          context === "notifications"
            ? "notifications-outline"
            : "chatbubbles-outline"
        }
        size={64}
        color={iconColor}
        style={styles.emptyIcon}
      />
      <StyledText
        variant="titleLarge"
        style={[styles.emptyTitle, { color: textColor }]}
      >
        {context === "notifications" ? "No Notifications" : "No Support Chats"}
      </StyledText>
      <StyledText
        variant="bodyMedium"
        style={[styles.emptyMessage, { color: textColor }]}
      >
        {context === "notifications"
          ? "You have no notifications at the moment. Check back later for updates."
          : "You have no active support chats. Start a conversation if you need help."}
      </StyledText>
    </View>
  );

  // Loading state
  if (isLoading) {
    return (
      <View
        style={[
          styles.maincontainer,
          { backgroundColor, justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#4285F4" />
      </View>
    );
  }

  return (
    <View style={[styles.maincontainer, { backgroundColor }]}>
      {/* Display the back button and the archive box button */}
      <View style={styles.headersection}>
        {router.canGoBack() && (
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={24} color={iconColor} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="archive" size={24} color={iconColor} />
        </TouchableOpacity>
      </View>

      {/* Display the main content which will be in two parts split between the notifications and the support sections */}
      <View style={styles.mainsection}>
        <StyledText children="Inbox" variant="displaySmall" />
        {/* Display the toggle buttons */}
        <View style={styles.togglebuttonsection}>
          <TouchableOpacity
            onPress={() => setContext("notifications")}
            style={[
              styles.togglebutton,
              context === "notifications" && styles.togglebuttonactive,
              { borderBottomColor: iconColor },
            ]}
          >
            <StyledText children="Notifications" variant="titleMedium" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setContext("support")}
            style={[
              styles.togglebutton,
              context === "support" && styles.togglebuttonactive,
              { borderBottomColor: iconColor },
            ]}
          >
            <StyledText children="Support" variant="titleMedium" />
          </TouchableOpacity>
        </View>

        {/* Display the section */}
        <FlatList
          data={getData()}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<EmptyState />}
          contentContainerStyle={
            getData().length === 0 ? styles.emptyListContainer : undefined
          }
        />
      </View>
    </View>
  );
};

export default CommunicationsScreen;

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    padding: 5,
  },
  headersection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  mainsection: {
    flex: 1,
    padding: 5,
  },
  togglebuttonsection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginVertical: 10,
  },
  togglebutton: {
    paddingBottom: 5,
    flex: 1,
    alignItems: "center",
    borderBottomWidth: 1,
  },
  togglebuttonactive: {
    borderBottomWidth: 2,
    borderBottomColor: "#000",
  },
  togglebuttoninactive: {
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  item: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyIcon: {
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyTitle: {
    textAlign: "center",
    marginBottom: 10,
  },
  emptyMessage: {
    textAlign: "center",
    opacity: 0.7,
  },
  emptyListContainer: {
    flexGrow: 1,
  },
});
