import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useState } from "react";
import { OnboardingCardInterface } from "@/app/interfaces/onboarding/OnboardingInterfaces";
import OnboardingCard from "@/app/components/onboarding/OnboardingCard";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "@/app/components/helpers/others/StyledText";
import { LinearGradient } from "expo-linear-gradient";
import { useAppSelector } from "@/app/store/store";
import useOnboarding from "@/app/hook/useOnboarding";

const OnboardingScreen = () => {
  const { completedSteps } = useAppSelector((state) => state.onboarding);

  const { handleOnboarding, isOnboarding } = useOnboarding();

  /**
   * Manages the displays given the employee onboarding steps.
   * For employees, we only need personal information and driver's license confirmation.
   * Company provides vehicles, so no vehicle selection needed.
   *
   * @returns
   */
  const getOnboardingSteps = (): OnboardingCardInterface[] => {
    return [
      {
        title: "Personal Information",
        description: "Add your basic details and contact information",
        icon: "person-outline",
        route: "onboard/PersonalInformationScreen",
      },
      {
        title: "Driver's License",
        description: "Confirm you have a valid driver's license",
        icon: "card-outline",
        route: "onboard/DriversLicenseScreen",
      },
    ];
  };

  /**
   * Calculate the completed steps as with the number of steps in the onboarding process.
   * When the user has completed all the steps, navigate to the password screen.
   * To enable them finish their onboarding process.
   */
  const handleContinue = () => {
    const steps = getOnboardingSteps();
    if (completedSteps.length === steps.length) {
      router.push("/onboard/PasswordScreen");
    } else {
      // Find the first incomplete step and navigate to it
      const nextStep = steps.find(
        (step) => !completedSteps.includes(step.route)
      );
      if (nextStep) {
        router.push(nextStep.route as any);
      }
    }
  };

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const buttonColor = useThemeColor({}, "buttons");

  const allStepsCompleted =
    completedSteps.length === getOnboardingSteps().length;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={[styles.header, { backgroundColor }]}>
        <StyledText
          style={{}}
          children="Complete Your Profile"
          variant="titleMedium"
        />
        <StyledText
          style={{}}
          children={`${completedSteps.length} of ${
            getOnboardingSteps().length
          } steps completed`}
          variant="bodyMedium"
        />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {getOnboardingSteps().map((step, index) => (
          <OnboardingCard
            key={index}
            {...step}
            completed={completedSteps.includes(step.route)}
          />
        ))}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor }]}>
        <LinearGradient
          colors={[buttonColor, cardColor]}
          style={styles.button}
          start={{ x: 5, y: 20 }}
          end={{ x: 1, y: 0 }}
        >
          <TouchableOpacity
            onPress={handleContinue}
            style={{
              paddingVertical: 18,
              paddingHorizontal: 10,
            }}
          >
            <StyledText
              children={
                isOnboarding
                  ? "Onboarding..."
                  : allStepsCompleted
                  ? "Complete"
                  : "Continue"
              }
            />
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </View>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  header: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 16,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
  },
  button: {
    maxWidth: 300,
    minWidth: 300,
    alignItems: "center",
    borderRadius: 30,
    alignSelf: "flex-end",
  },
});
