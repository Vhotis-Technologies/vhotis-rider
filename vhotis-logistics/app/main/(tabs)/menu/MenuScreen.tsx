import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import React from "react";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useAppSelector } from "@/app/store/store";
import { useThemeColor } from "@/hooks/useThemeColor";

const MenuScreen = () => {
  const { user } = useAppSelector((state) => state.auth);
  const backgroundColor = useThemeColor({}, "background");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  const mainMenuItems = [
    {
      title: "Wallet",
      route: "/main/(tabs)/menu/account/WalletScreen",
      icon: "wallet",
    },
    {
      title: "Account",
      route: "/main/(tabs)/menu/account/AccountScreen", 
      icon: "account",
    },
    {
      title: "Payment",
      route: "/main/(tabs)/menu/account/PaymentScreen", 
      icon: "credit-card",
    },
  ];

  const secondaryMenuItems = [
    {
      title: "Help",
      route: "/main/(tabs)/menu/setting/HelpScreen",
      icon: "help-circle",
    },
    {
      title: "Settings",
      route: "/main/(tabs)/menu/setting/SettingsScreen",
      icon: "cog",
    },
  ];

  const handleNavigation = (route: string) => {
    router.push(route as any);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor }]}>
      {/* User Profile Section */}
      <View style={styles.profileSection}>
        <TouchableOpacity style={styles.profileImageContainer}>
          <Image
            source={require("@/assets/images/user_image.jpg")}
            style={styles.profileImage}
          />
        </TouchableOpacity>
        <StyledText variant="titleLarge" style={styles.userName}>
          {user?.first_name?.toUpperCase() || "USER"}
        </StyledText>
      </View>

      {/* Main Menu Items */}
      <View style={styles.menuSection}>
        {mainMenuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={() => handleNavigation(item.route)}
          >
            <StyledText variant="headlineSmall" style={styles.menuItemText}>
              {item.title}
            </StyledText>
          </TouchableOpacity>
        ))}
      </View>

      {/* Separator */}
      <View style={[styles.separator, { backgroundColor: borderColor }]} />

      {/* Secondary Menu Items */}
      <View style={styles.secondaryMenuSection}>
        {secondaryMenuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.secondaryMenuItem}
            onPress={() => handleNavigation(item.route)}
          >
            <StyledText
              variant="titleMedium"
              style={styles.secondaryMenuItemText}
            >
              {item.title}
            </StyledText>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

export default MenuScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  profileImageContainer: {
    width: 60,
    height: 60,
    marginRight: 20,
  },
  profileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 40,
  },
  userName: {
    fontWeight: "bold",
    letterSpacing: 1,
  },
  menuSection: {
    marginBottom: 20,
  },
  menuItem: {
    paddingVertical: 20,
    paddingHorizontal: 10,
  },
  menuItemText: {
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  separator: {
    height: 1,
    marginVertical: 10,
    marginHorizontal: 10,
  },
  secondaryMenuSection: {
    marginTop: 10,
  },
  secondaryMenuItem: {
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  secondaryMenuItemText: {
    fontWeight: "500",
  },
});
