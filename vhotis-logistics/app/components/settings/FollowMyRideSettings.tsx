import React, { useMemo, useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGetEmergencyContactsQuery } from "@/app/store/apis/settingsApi";
import { useModalService } from "@/app/context/ModalServiceProvider";
import ToggleComponent from "@/app/components/helpers/ToggleComponent";

const FollowMyRideSettings = () => {
  const backgroundColor = useThemeColor({}, "background");
  const textColor = useThemeColor({}, "text");
  const iconColor = useThemeColor({}, "icons");
  const borderColor = useThemeColor({}, "borders");
  const { showCenterModal, closeModal } = useModalService();

  const { data, isLoading, isError, refetch } = useGetEmergencyContactsQuery();

  const contacts = useMemo(() => data ?? [], [data]);

  const openContactAction = (contact: {
    id: number;
    name: string;
    relationship: string;
    phone: string;
    email?: string | null;
    is_primary: boolean;
  }) => {
    const ModalBody = () => {
      const [shareEnabled, setShareEnabled] = useState(false);
      const cardBg = useThemeColor({}, "background");
      const cardBorder = useThemeColor({}, "borders");

      return (
        <View
          style={[
            styles.popupContainer,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <StyledText variant="titleMedium" style={{ marginBottom: 8 }}>
            Follow My Ride
          </StyledText>
          <StyledText variant="labelMedium" style={{ marginBottom: 16 }}>
            {contact.name} · {contact.relationship}
          </StyledText>
          <View style={[styles.row, { marginBottom: 16 }]}>
            <StyledText variant="labelLarge" style={{ marginRight: 12 }}>
              Share every 15 minutes
            </StyledText>
            <ToggleComponent
              label="Share"
              value={shareEnabled}
              onValueChange={setShareEnabled}
              size="large"
            />
          </View>
          <StyledText
            variant="labelSmall"
            style={{ marginBottom: 12, color: textColor }}
          >
            When enabled, this will be designed to email your live location to
            this contact every 15 minutes.
          </StyledText>
          <Pressable
            style={[styles.primaryBtn, { borderColor: cardBorder }]}
            onPress={() => closeModal()}
          >
            <MaterialCommunityIcons name="check" size={18} color={iconColor} />
            <StyledText variant="labelLarge" style={{ marginLeft: 8 }}>
              Done
            </StyledText>
          </Pressable>
        </View>
      );
    };

  };

  const renderItem = (item: any) => (
    <Pressable
      onPress={() => openContactAction(item)}
      style={[styles.item, { borderBottomColor: borderColor }]}
    >
      <View style={styles.itemIconWrap}>
        <MaterialCommunityIcons
          name="account-heart"
          size={22}
          color={iconColor}
        />
      </View>
      <View style={styles.itemTextWrap}>
        <StyledText variant="labelLarge">{item.name}</StyledText>
        <StyledText variant="labelSmall" style={{ opacity: 0.8 }}>
          {item.relationship} · {item.phone}
          {item.email ? ` · ${item.email}` : ""}
        </StyledText>
      </View>
      {item.is_primary ? (
        <View style={styles.badge}>
          <StyledText variant="labelSmall">Primary</StyledText>
        </View>
      ) : null}
      <MaterialCommunityIcons
        name="chevron-right"
        size={22}
        color={iconColor}
      />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <StyledText variant="headlineSmall">Follow My Ride</StyledText>
        <StyledText variant="labelSmall" style={{ marginTop: 6 }}>
          Select any contact you would like to follow your rides at all times for your safety.
        </StyledText>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <StyledText variant="labelSmall" style={{ marginTop: 8 }}>
            Loading contacts…
          </StyledText>
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <StyledText variant="labelSmall" style={{ marginBottom: 8 }}>
            Failed to load contacts.
          </StyledText>
          <Pressable onPress={() => refetch()} style={styles.secondaryBtn}>
            <StyledText variant="labelLarge">Retry</StyledText>
          </Pressable>
        </View>
      ) : contacts.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="account-alert"
            size={28}
            color={iconColor}
          />
          <StyledText variant="labelSmall" style={{ marginTop: 8 }}>
            No emergency contacts found.
          </StyledText>
        </View>
      ) : (
        <ScrollView>
          {data?.map((item: any) => (
            <View key={item.id}>{renderItem(item)}</View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default FollowMyRideSettings;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  itemIconWrap: {
    width: 36,
    alignItems: "center",
    marginRight: 12,
  },
  itemTextWrap: {
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
  popupContainer: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 8,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
});
