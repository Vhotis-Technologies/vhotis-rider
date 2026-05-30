import { Pressable, StyleSheet, View, ScrollView } from "react-native";
import React from "react";
import StyledText from "@/app/components/helpers/others/StyledText";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import HelpCardComponent from "@/app/components/helpers/HelpCardComponent";
import { useThemeColor } from "@/hooks/useThemeColor";

const helpCards = [
  {
    title: "Trips",
    icon: (
      <MaterialCommunityIcons name="map-marker-path" size={40} color='blue' />
    ),
    onPress: () => {},
  },
  {
    title: "Account",
    icon: (
      <MaterialCommunityIcons name="account-circle" size={40} color="white" />
    ),
    onPress: () => {},
  },
  {
    title: "Earnings",
    icon: <MaterialCommunityIcons name="cash" size={40} color="white" />,
    onPress: () => {},
  },
  {
    title: "EVs",
    icon: (
      <MaterialCommunityIcons name="car-electric" size={40} color="white" />
    ),
    onPress: () => {},
  },
  {
    title: "Guides",
    icon: (
      <MaterialCommunityIcons
        name="book-open-variant"
        size={40}
        color="white"
      />
    ),
    onPress: () => {},
  },
  {
    title: "Item delivery",
    icon: (
      <MaterialCommunityIcons name="package-variant" size={40} color="white" />
    ),
    onPress: () => {},
  },
  {
    title: "Safety",
    icon: (
      <MaterialCommunityIcons name="shield-check" size={40} color="white" />
    ),
    onPress: () => {},
  },
  {
    title: "Accessibility",
    icon: (
      <MaterialCommunityIcons name="human-wheelchair" size={40} color="white" />
    ),
    onPress: () => {},
  },
  {
    title: "Legal",
    icon: <MaterialCommunityIcons name="gavel" size={40} color="white" />,
    onPress: () => {},
  },
  {
    title: "Privacy",
    icon: <MaterialCommunityIcons name="lock" size={40} color="white" />,
    onPress: () => {},
  },
  {
    title: "Diagnostics",
    icon: <MaterialCommunityIcons name="folder" size={40} color="white" />,
    onPress: () => {},
  },
  {
    title: "Map issues",
    icon: (
      <MaterialCommunityIcons name="map-marker-plus" size={40} color="white" />
    ),
    onPress: () => {},
  },
];

const HelpScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const textColor = useThemeColor({}, "text");
  const iconColor = useThemeColor({}, "icons");

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {router.canGoBack() && (
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={textColor}
              />
            </Pressable>
          )}
          <StyledText
            variant="headlineLarge"
            style={[styles.headerTitle, { color: textColor }]}
          >
            Help
          </StyledText>
        </View>

        <Pressable
          style={[styles.inboxButton, { backgroundColor: "#333333" }]}
          onPress={() =>
            router.push("/main/(tabs)/communication/CommunicationsScreen")
          }
        >
          <MaterialCommunityIcons name="inbox" size={20} color={iconColor} />
          <StyledText
            children="Inbox"
            variant="bodyMedium"
            style={{ color: "white", marginLeft: 8 }}
          />
        </Pressable>
      </View>

      {/* All categories subtitle */}
      <View style={styles.subtitleContainer}>
        <StyledText
          children="All categories"
          variant="titleMedium"
          style={[styles.subtitle, { color: textColor }]}
        />
      </View>

      {/* Help cards grid */}
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.helpCardContainer}>
          {helpCards.map((card, index) => (
            <View key={index} style={styles.helpCardItem}>
              <HelpCardComponent
                title={card.title}
                icon={card.icon}
                onPress={card.onPress}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default HelpScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  backButton: {
    padding: 8,
    marginBottom: 8,
  },
  headerTitle: {
    fontWeight: "bold",
  },
  inboxButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  subtitleContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  subtitle: {
    fontWeight: "500",
  },
  scrollView: {
    flex: 1,
  },
  helpCardContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  helpCardItem: {
    width: "33%",
    marginBottom: 16,
  },
});
