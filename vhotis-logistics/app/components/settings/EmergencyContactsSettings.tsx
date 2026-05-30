import React, { useMemo, useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";
import ToggleComponent from "@/app/components/helpers/ToggleComponent";
import useSettings from "@/app/hook/useSettings";
import StyledInput from "../helpers/inputs/StyledInput";

const EmergencyContactsSettings = () => {
  const background = useThemeColor({}, "background");
  const icon = useThemeColor({}, "icons");
  const border = useThemeColor({}, "borders");

  const {
    emergencyContacts,
    handleDeleteEmergencyContact,
    isCreatingEmergencyContact,
    isLoadingEmergencyContacts,
    errorEmergencyContacts,
    saveNewEmergencyContact,
    refetchEmergencyContacts,
    form,
    setForm,
  } = useSettings();

  const renderItem = ({ item }: any) => (
    <View style={[styles.item, { borderBottomColor: border }]}>
      <View style={styles.itemLeft}>
        <MaterialCommunityIcons name="account-box" size={22} color={icon} />
      </View>
      <View style={{ flex: 1 }}>
        <StyledText variant="labelLarge">{item.name}</StyledText>
        <StyledText variant="labelSmall" style={{ opacity: 0.8 }}>
          {item.relationship} · {item.phone}
          {item.email ? ` · ${item.email}` : ""}
        </StyledText>
      </View>
      {item.is_primary ? (
        <View style={[styles.badge, { borderColor: border }]}>
          <StyledText variant="labelSmall">Primary</StyledText>
        </View>
      ) : null}
      <Pressable
        onPress={() => handleDeleteEmergencyContact(item.id)}
        style={{ padding: 6, marginLeft: 8 }}
      >
        <MaterialCommunityIcons name="delete" size={20} color={icon} />
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <View style={styles.header}>
        <StyledText variant="headlineSmall">Emergency Contacts</StyledText>
        <StyledText variant="labelSmall" style={{ marginTop: 6 }}>
          Add contacts that can receive your Follow My Ride updates.
        </StyledText>
      </View>

      <View style={[styles.card, { borderColor: border }]}>
        <StyledText variant="labelMedium" style={{ marginBottom: 8 }}>
          Add new contact
        </StyledText>
        <StyledInput
          label="Name"
          placeholder="Name"
          value={form.name}
          onChangeText={(t) => setForm((p) => ({ ...p, name: t }))}
          style={[styles.input, { borderColor: border }]}
        />
        <StyledInput
          label="Relationship"
          placeholder="Relationship"
          value={form.relationship}
          onChangeText={(t) => setForm((p) => ({ ...p, relationship: t }))}
          style={[styles.input, { borderColor: border }]}
        />
        <StyledInput
          label="Phone"
          value={form.phone}
          onChangeText={(t) => setForm((p) => ({ ...p, phone: t }))}
          keyboardType="phone-pad"
          style={[styles.input, { borderColor: border }]}
        />
        <StyledInput
          label="Alternative Phone (optional)"
          value={form.phone_alternative}
          onChangeText={(t) => setForm((p) => ({ ...p, phone_alternative: t }))}
          keyboardType="phone-pad"
          style={[styles.input, { borderColor: border }]}
        />
        <StyledInput
          placeholder="Email (optional)"
          value={form.email}
          onChangeText={(t) => setForm((p) => ({ ...p, email: t }))}
          keyboardType="email-address"
          style={[styles.input, { borderColor: border }]}
        />

        <View style={[styles.row, { marginTop: 8, marginBottom: 12 }]}>
          <StyledText variant="labelLarge" style={{ marginRight: 12 }}>
            Set as primary
          </StyledText>
          <ToggleComponent
            label="Primary"
            value={form.is_primary}
            onValueChange={(v) => setForm((p) => ({ ...p, is_primary: v }))}
            size="large"
          />
        </View>

        <Pressable
          onPress={saveNewEmergencyContact}
          style={[styles.primaryBtn, { borderColor: border }]}
          disabled={isCreatingEmergencyContact || !form.name || !form.phone}
        >
          <MaterialCommunityIcons name="content-save" size={18} color={icon} />
          <StyledText variant="labelLarge" style={{ marginLeft: 8 }}>
            {isCreatingEmergencyContact ? "Saving..." : "Save contact"}
          </StyledText>
        </Pressable>
      </View>

      {isLoadingEmergencyContacts ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <StyledText variant="labelSmall" style={{ marginTop: 8 }}>
            Loading contacts…
          </StyledText>
        </View>
      ) : errorEmergencyContacts ? (
        <View style={styles.center}>
          <StyledText variant="labelSmall" style={{ marginBottom: 8 }}>
            Failed to load contacts.
          </StyledText>
          <Pressable
            onPress={() => refetchEmergencyContacts()}
            style={[styles.secondaryBtn, { borderColor: border }]}
          >
            <StyledText variant="labelLarge">Retry</StyledText>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {emergencyContacts?.map((item: any) => (
            <View key={item.id}>{renderItem(item)}</View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default EmergencyContactsSettings;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  card: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  row: { flexDirection: "row", alignItems: "center" },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  center: { alignItems: "center", justifyContent: "center", padding: 24 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  itemLeft: { width: 36, alignItems: "center", marginRight: 12 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
});
