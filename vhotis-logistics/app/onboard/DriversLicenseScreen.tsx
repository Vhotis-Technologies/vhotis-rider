import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import React, { useState } from "react";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { Ionicons } from "@expo/vector-icons";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import {
  updatePersonalInfo,
  markStepAsCompleted,
} from "@/app/store/slices/OnboardingSlice";
import { useAlertContext } from "../context/AlertContext";

const DriversLicenseScreen = () => {
  const dispatch = useAppDispatch();
  const { setAlertConfig, setIsVisible } = useAlertContext();

  const { personalInfo } = useAppSelector((state) => state.onboarding);
  const [hasLicense, setHasLicense] = useState<boolean | null>(null);

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const buttonColor = useThemeColor({}, "buttons");
  const borderColor = useThemeColor({}, "borders");
  const textColor = useThemeColor({}, "text");

  /* Handles the slice update */
  const handleLicenseSelection = (hasLicenseValue: boolean) => {
    setHasLicense(hasLicenseValue);
    dispatch(
      updatePersonalInfo({ field: "hasDriversLicense", value: hasLicenseValue })
    );
  };

  /**
   * Handles how the system continues to the next step.
   * When the user does not have any driver license, the system will alert the user to obtain a driver license before proceeding.
   * When the user has a driver license, the system will mark the step as completed and navigate to the screen where the user will upload their identity information.
   * @returns 
   */
  const handleContinue = () => {
    if (hasLicense === null) {
      setAlertConfig({
        title: "Selection Required",
        message: "Please select whether you have a driver's license.",
        type: "error",
        isVisible: true,
        onConfirm() {
          setIsVisible(false);
        },
      });
      return;
    }

    if (!hasLicense) {
      setAlertConfig({
        title: "Driver's License Required",
        message: "A valid driver's license is required to work as a delivery driver. Please obtain a driver's license before proceeding.",
        type: "error",
        isVisible: true,
        onConfirm() {
          setIsVisible(false);
        },
      });
      return;
    }

    // Mark step as completed and navigate to password screen
    dispatch(
      markStepAsCompleted({ step: "/onboard/DriversLicenseScreen" })
    );
    router.push('/onboard/PasswordScreen');
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="card" size={32} color={buttonColor} />
          </View>
          <StyledText
            style={[styles.title, { color: textColor }]}
            variant="headlineMedium"
          >
            Driver's License
          </StyledText>
          <StyledText
            style={[styles.subtitle, { color: textColor }]}
            variant="bodyMedium"
          >
            Do you have a valid driver's license?
          </StyledText>
        </View>

        {/* Information Card */}
        <View
          style={[styles.infoCard, { backgroundColor: cardColor, borderColor }]}
        >
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle" size={24} color={buttonColor} />
            <StyledText
              style={[styles.infoTitle, { color: textColor }]}
              variant="titleMedium"
            >
              Important Information
            </StyledText>
          </View>
          <StyledText
            style={[styles.infoText, { color: textColor }]}
            variant="bodyMedium"
          >
            • A valid driver's license is required to work as a delivery driver
          </StyledText>
          <StyledText
            style={[styles.infoText, { color: textColor }]}
            variant="bodyMedium"
          >
            • Our company provides vehicles for deliveries
          </StyledText>
          <StyledText
            style={[styles.infoText, { color: textColor }]}
            variant="bodyMedium"
          >
            • You don't need to own a vehicle
          </StyledText>
        </View>

        {/* License Selection */}
        <View style={styles.selectionContainer}>
          <TouchableOpacity
            style={[
              styles.optionCard,
              { backgroundColor: cardColor, borderColor },
              hasLicense === true && styles.selectedOption,
            ]}
            onPress={() => handleLicenseSelection(true)}
          >
            <View style={styles.optionContent}>
              <Ionicons
                name="checkmark-circle"
                size={24}
                color={hasLicense === true ? "#4CD964" : borderColor}
              />
              <View style={styles.optionText}>
                <StyledText
                  style={[styles.optionTitle, { color: textColor }]}
                  variant="titleMedium"
                >
                  Yes, I have a valid driver's license
                </StyledText>
                <StyledText
                  style={[styles.optionDescription, { color: textColor }]}
                  variant="bodySmall"
                >
                  I possess a current, valid driver's license
                </StyledText>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.optionCard,
              { backgroundColor: cardColor, borderColor },
              hasLicense === false && styles.selectedOption,
            ]}
            onPress={() => handleLicenseSelection(false)}
          >
            <View style={styles.optionContent}>
              <Ionicons
                name="close-circle"
                size={24}
                color={hasLicense === false ? "#FF3B30" : borderColor}
              />
              <View style={styles.optionText}>
                <StyledText
                  style={[styles.optionTitle, { color: textColor }]}
                  variant="titleMedium"
                >
                  No, I don't have a driver's license
                </StyledText>
                <StyledText
                  style={[styles.optionDescription, { color: textColor }]}
                  variant="bodySmall"
                >
                  I do not currently have a valid driver's license
                </StyledText>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor, borderTopColor: borderColor },
        ]}
      >
        <View style={styles.buttonContainer}>
          <View style={styles.backButton}>
            <StyledButton
              title="Back"
              variant="tonal"
              onPress={handleBack}
            />
          </View>
          <View style={styles.continueButton}>
            <StyledButton
              title={hasLicense === null ? "Select an option" : "Continue"}
              variant="medium"
              onPress={handleContinue}
              disabled={hasLicense === null}
            />
          </View>
        </View>
      </View>
    </View>
  );
};

export default DriversLicenseScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
    marginTop: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(45, 91, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    textAlign: "center",
    marginBottom: 12,
    fontWeight: "700",
  },
  subtitle: {
    textAlign: "center",
    opacity: 0.7,
    lineHeight: 20,
  },
  infoCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 32,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  infoTitle: {
    marginLeft: 8,
    fontWeight: "600",
  },
  infoText: {
    marginBottom: 8,
    lineHeight: 20,
  },
  selectionContainer: {
    gap: 16,
  },
  optionCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
  },
  selectedOption: {
    borderColor: "#4CD964",
    backgroundColor: "rgba(76, 217, 100, 0.1)",
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  optionText: {
    marginLeft: 16,
    flex: 1,
  },
  optionTitle: {
    fontWeight: "600",
    marginBottom: 4,
  },
  optionDescription: {
    opacity: 0.7,
  },
  footer: {
    padding: 24,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  buttonContainer: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  backButton: {
    flex: 1,
  },
  continueButton: {
    flex: 2,
  },
});
