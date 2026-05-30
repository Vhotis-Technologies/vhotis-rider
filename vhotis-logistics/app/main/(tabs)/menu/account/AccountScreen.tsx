import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import React, { useRef, useState } from "react";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { ScrollView } from "react-native-gesture-handler";
import AccountItemComponent from "@/app/components/accounts/AccountItemComponent";
import { useThemeColor } from "@/hooks/useThemeColor";

const AccountScreen = () => {
  const scrollY = useRef(new Animated.Value(0)).current;
  const [isScrolled, setIsScrolled] = useState(false);

  const backgroundColor = useThemeColor({}, "background");
  const iconColor = useThemeColor({}, "icons");
  // Calculate opacity based on scroll position
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const accountTypes = [
    "vehicle",
    "manage account",
    "documents",
    "payment",
    "tax info",
    "edit address",
    "about",
    "privacy",
    "settings",
  ];
  /* Manage the routing of the account items given the type passed */
  const handleRouting = (type: string) => {
    switch (type) {
      case "manage account":
        router.push("/main/(tabs)/menu/account/AccountManageScreen");
        break;
      case "payment":
        router.push("/main/(tabs)/menu/account/PaymentScreen");
        break;
      case "settings":
        router.push("/main/(tabs)/menu/setting/SettingsScreen");
        break;
      default:
        break;
    }
  };

  return (
    <View style={[styles.maincontainer, { backgroundColor }]}>
      {router.canGoBack() && (
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.arrowbutton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={iconColor} />
          </Pressable>
          <Animated.View style={{ opacity: headerOpacity }}>
            <StyledText children="Account" variant="headlineLarge" />
          </Animated.View>
        </View>
      )}
      {/* Display only when not scrolled. if scrolled hide the header */}
      {!isScrolled && (
        <Animated.View
          style={{
            opacity: scrollY.interpolate({
              inputRange: [0, 50],
              outputRange: [1, 0],
              extrapolate: "clamp",
            }),
          }}
        >
          <StyledText children="Account" variant="headlineLarge" />
        </Animated.View>
      )}
      <View style={styles.scrollViewcontainer}>
        <ScrollView
          style={styles.scrollView}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            {
              useNativeDriver: false,
              listener: ({
                nativeEvent,
              }: {
                nativeEvent: { contentOffset: { y: number } };
              }) => {
                setIsScrolled(nativeEvent.contentOffset.y > 0);
              },
            }
          )}
          scrollEventThrottle={16}
        >
          {accountTypes.map((type) => (
            <AccountItemComponent
              key={type}
              type={type}
              vehicle={type === "vehicle" ? "motorbike" : undefined}
              onPress={() => handleRouting(type)}
            />
          ))}

        </ScrollView>
      </View>
    </View>
  );
};

export default AccountScreen;

const styles = StyleSheet.create({
  maincontainer: {
    width: "100%",
    padding: 5,
    flex: 1,
  },
  arrowbutton: {
    padding: 5,
    marginVertical: 10,
  },
  scrollViewcontainer: {
    flex: 1,
    padding: 5,
  },
  scrollView: {
    flex: 1,
    gap: 20,
  },
  logoutcontainer: {
    marginVertical: 20,
    borderTopWidth: 1,
    borderColor: "gray",
    padding: 10,
    gap: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
