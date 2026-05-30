import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import React, { useState } from "react";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledInput from "@/app/components/helpers/inputs/StyledInput";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import { updatePersonalInfo } from "@/app/store/slices/OnboardingSlice";
import { Checkbox } from "react-native-paper";
import useOnboarding from "@/app/hook/useOnboarding";
import { useAlertContext } from "@/app/context/AlertContext";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const PasswordScreen = () => {
  const dispatch = useAppDispatch();
  const { personalInfo, completedSteps, vehicleInfo, identityInfo, bankInfo } =
    useAppSelector((state) => state.onboarding);
  const { handleOnboarding, isOnboarding } = useOnboarding();
  const { setAlertConfig, setIsVisible } = useAlertContext();
  const [showPassword, setShowPassword] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");

  const [confirmPassword, setConfirmPassword] = useState<string>();

  const isPasswordValid = (password: string) => {
    const regex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]){8,}$/;
    return regex.test(password);
  };

  /**
   * When all the fields are filled out, submit the form.
   * But first ensure that the user has agreed to the terms and conditions,
   * and that the passwords match.
   * @returns
   */
  const handleSubmit = () => {
    // Check if the user has agreed to the terms and conditions
    if (!agreeToTerms) {
      setAlertConfig({
        title: "Error",
        message: "You must agree to the terms and conditions",
        type: "error",
        isVisible: true,
        onConfirm() {
          setIsVisible(false);
        },
      });
      return;
    }

    // // Check if the password was filled out and validated
    // if (!isPasswordValid(personalInfo?.password || "")) {
    //   setAlertConfig({
    //     title: "Error",
    //     message: "Check password requirements",
    //     type: "error",
    //     isVisible: true,
    //     onConfirm() {
    //       setIsVisible(false);
    //     },
    //   });
    //   return;
    // }

    // Check if passwords match
    if (personalInfo?.password !== confirmPassword) {
      setAlertConfig({
        title: "Password Mismatch",
        message: "Please ensure both passwords are identical",
        type: "error",
        isVisible: true,
        onConfirm() {
          setIsVisible(false);
        },
      });
      return;
    }

    // Check if user has driver's license
    if (!personalInfo?.hasDriversLicense) {
      setAlertConfig({
        title: "Error",
        message: "A valid driver's license is required to proceed",
        type: "error",
        isVisible: true,
        onConfirm() {
          setIsVisible(false);
        },
      });
      return;
    }

    // If all validations pass, proceed with account creation
    handleOnboarding();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView contentContainerStyle={styles.card} showsVerticalScrollIndicator={false}>
        <StyledText
          children="Create a password"
          style={styles.title}
          variant="titleLarge"
        />

        <View style={styles.formSection}>
          <View style={styles.inputWrapper}>
            <StyledInput
              label="Password"
              value={personalInfo?.password}
              onChangeText={(value) =>
                dispatch(updatePersonalInfo({ field: "password", value }))
              }
              secureTextEntry={!showPassword}
              placeholder="Enter your password"
            />
          </View>

          <View style={styles.inputWrapper}>
            <StyledInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(value) => setConfirmPassword(value)}
              secureTextEntry={!showPassword}
              placeholder="Confirm your password"
            />
          </View>

          {/* Display password matching status */}
          {personalInfo?.password && confirmPassword && (
            <View style={styles.passwordMatchContainer}>
              {personalInfo?.password === confirmPassword ? (
                <View style={styles.matchIndicator}>
                  <Ionicons name="checkmark-circle" size={16} color="#4CD964" />
                  <StyledText style={styles.matchText} variant="bodySmall">
                    Passwords match
                  </StyledText>
                </View>
              ) : (
                <View style={styles.matchIndicator}>
                  <Ionicons name="close-circle" size={16} color="#FF3B30" />
                  <StyledText style={styles.errorText} variant="bodySmall">
                    Passwords do not match
                  </StyledText>
                </View>
              )}
            </View>
          )}

          <View style={styles.checkboxContainer}>
            <Checkbox.Item
              label="Show password"
              status={showPassword ? "checked" : "unchecked"}
              onPress={() => setShowPassword(!showPassword)}
              style={styles.checkbox}
            />
          </View>
        </View>

        {/* Password Requirements */}
        <View style={styles.requirementsSection}>
          <StyledText variant="bodyMedium" style={styles.requirementsTitle}>
            Password Requirements:
          </StyledText>
          <StyledText variant="bodySmall" style={styles.requirement}>
            • At least 12 characters
          </StyledText>
          <StyledText variant="bodySmall" style={styles.requirement}>
            • At least one uppercase letter
          </StyledText>
          <StyledText variant="bodySmall" style={styles.requirement}>
            • At least one lowercase letter
          </StyledText>
          <StyledText variant="bodySmall" style={styles.requirement}>
            • At least one number
          </StyledText>
          <StyledText variant="bodySmall" style={styles.requirement}>
            • At least one special character
          </StyledText>
        </View>

        <View style={styles.footerSection}>
          <View style={styles.termsContainer}>
            <Checkbox.Item
              label="I agree to the terms and conditions"
              status={agreeToTerms ? "checked" : "unchecked"}
              onPress={() => setAgreeToTerms(!agreeToTerms)}
              style={styles.checkbox}
            />
          </View>

          <StyledButton
            title={isOnboarding ? "Submitting..." : "Submit"}
            onPress={handleSubmit}
            disabled={isOnboarding}
            style={styles.submitButton}
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default PasswordScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 15,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    textAlign: "center",
    marginBottom: 24,
    fontWeight: "bold",
  },
  formSection: {
    marginBottom: 20,
  },
  inputWrapper: {
    position: "relative",
    marginBottom: 20,
  },
  checkboxContainer: {
    marginTop: 10,
  },
  checkbox: {
    paddingVertical: 5,
    paddingHorizontal: 0,
  },
  errorText: {
    color: "#FF3B30",
    fontSize: 12,
    marginTop: 5,
    marginBottom: 10,
  },
  requirementsSection: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 10,
    padding: 16,
    marginBottom: 20,
  },
  requirementsTitle: {
    fontWeight: "600",
    marginBottom: 8,
  },
  requirement: {
    marginBottom: 4,
    opacity: 0.8,
  },
  footerSection: {
    gap: 16,
  },
  termsContainer: {
    marginBottom: 8,
  },
  submitButton: {
    width: "100%",
  },

  iconOverlay: {
    position: "absolute",
    right: 15,
    top: 30,
    zIndex: 1,
    padding: 5,
  },
  passwordMatchContainer: {
    marginTop: 10,
    marginBottom: 10,
  },
  matchIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  matchText: {
    color: "#4CD964",
    fontSize: 12,
  },
});
