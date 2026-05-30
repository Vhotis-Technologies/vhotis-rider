import { View, StyleSheet } from "react-native";
import React, { useState, useEffect } from "react";
import PersonalInfoForm from "@/app/components/onboarding/PersonalInfoForm";
import { router } from "expo-router";
import { PersonalInfoInterface } from "@/app/interfaces/onboarding/OnboardingInterfaces";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import {
  updatePersonalInfo,
  markStepAsCompleted,
} from "@/app/store/slices/OnboardingSlice";
import { BlurView } from "expo-blur";

/**
 * PersonalInformationScreen Component
 *
 * A two-step personal information form:
 * 1. Basic details (name, DOB, contact)
 * 2. Address information
 */
const PersonalInformationScreen = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const dispatch = useAppDispatch();
  const { personalInfo, completedSteps } = useAppSelector(
    (state) => state.onboarding
  );

  // Add state for validation errors and DOB parts
  const [errors, setErrors] = useState<
    Partial<Record<keyof PersonalInfoInterface, string>>
  >({});
  const [dobParts, setDobParts] = useState({
    day: "",
    month: "",
    year: "",
  });

  // Initialize dobParts from existing personalInfo.dateOfBirth
  useEffect(() => {
    if (personalInfo?.dob) {
      const [year, month, day] = personalInfo.dob.split("-");
      setDobParts({
        day: day || "",
        month: month || "",
        year: year || "",
      });
    }
  }, [personalInfo?.dob]);

  // Helper function to check if a date is valid and user is 18+
  const isValidDateAndAge = (
    day: number,
    month: number,
    year: number
  ): boolean => {
    const currentDate = new Date();
    const inputDate = new Date(year, month - 1, day); // month is 0-indexed in Date constructor

    // Check if the date is valid
    if (
      inputDate.getDate() !== day ||
      inputDate.getMonth() !== month - 1 ||
      inputDate.getFullYear() !== year
    ) {
      return false;
    }

    // Check if user is at least 18 years old
    const age = currentDate.getFullYear() - year;
    if (age < 18) return false;
    if (age === 18) {
      // Check if birthday has passed this year
      const birthdayThisYear = new Date(
        currentDate.getFullYear(),
        month - 1,
        day
      );
      if (currentDate < birthdayThisYear) return false;
    }

    return true;
  };

  /**
   * Validate individual steps for the personal information form to ensure they are all filled out correctly.
   * If any part of the form is not filled out, or invalid, the form will not be submitted,
   * and the user will get the error message for the part that is not filled out correctly.
   *
   * The method ensure that the user is over 18 years old given the date of birth they enter,
   * and the current date.
   * @returns
   */
  const validateStep1 = (): boolean => {
    const newErrors: Partial<Record<keyof PersonalInfoInterface, string>> = {};

    if (!personalInfo?.first_name?.trim()) {
      newErrors.first_name = "First name is required";
    }
    if (!personalInfo?.last_name?.trim()) {
      newErrors.last_name = "Last name is required";
    }
    if (!personalInfo?.gender?.trim()) {
      newErrors.gender = "Gender is required";
    }
    if (!personalInfo?.dob?.trim()) {
      newErrors.dob = "Date of birth is required";
    } else {
      const [year, month, day] = personalInfo.dob.split("-").map(Number);
      if (!isValidDateAndAge(day, month, year)) {
        newErrors.dob = "Invalid date of birth or age must be 18+";
      }
    }
    if (!personalInfo?.phoneNumber?.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    }
    if (!personalInfo?.email?.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(personalInfo?.email)) {
      newErrors.email = "Invalid email format";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const newErrors: Partial<Record<keyof PersonalInfoInterface, string>> = {};

    if (!personalInfo?.address?.trim()) {
      newErrors.address = "Address is required";
    }
    if (!personalInfo?.city?.trim()) {
      newErrors.city = "City is required";
    }
    if (!personalInfo?.postal_code?.trim()) {
      newErrors.postal_code = "Postal code is required";
    }
    if (!personalInfo?.country?.trim()) {
      newErrors.country = "Country is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    } else {
      // Only mark as completed when actually submitting the form
      dispatch(
        markStepAsCompleted({
          step: "/onboard/PersonalInformationScreen",
        })
      );
      router.back();
    }
  };

  const handleBack = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
    } else {
      router.back();
    }
  };

  const handleNext = () => {
    if (personalInfo) {
      const isValid = currentStep === 1 ? validateStep1() : validateStep2();
      if (isValid) {
        if (currentStep === 1) {
          // Format date of birth before proceeding
          const dateOfBirth = `${dobParts.year}-${dobParts.month.padStart(
            2,
            "0"
          )}-${dobParts.day.padStart(2, "0")}`;
          dispatch(updatePersonalInfo({ field: "dob", value: dateOfBirth }));
          setCurrentStep(2);
        } else {
          handleSubmit();
        }
      }
    }
  };

  const backgroundColor = useThemeColor({}, "background");
  const borderColor = useThemeColor({}, "borders");

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={[styles.header, { backgroundColor }]}>
        <StyledText
          style={{}}
          children={
            currentStep === 1 ? "Personal Details" : "Address Information"
          }
          variant="titleLarge"
        />
        <StyledText
          style={{}}
          children={
            currentStep === 1
              ? "Please provide your basic information"
              : "Please provide your current address"
          }
          variant="bodyMedium"
        />
      </View>

      <View style={styles.stepIndicator}>
        <View style={[styles.dot, styles.activeDot]} />
        <View style={[styles.dot, currentStep === 2 && styles.activeDot]} />
        <View style={styles.dot} />
      </View>

      <View style={styles.formContainer}>
        <PersonalInfoForm
          currentStep={currentStep}
          errors={errors}
          dobParts={dobParts}
          setDobParts={setDobParts}
        />
      </View>

      <BlurView
        intensity={10}
        tint="light"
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
              title={currentStep === 1 ? "Next" : "Submit"}
              variant="medium"
              onPress={handleNext}
            />
          </View>
        </View>
      </BlurView>
    </View>
  );
};

export default PersonalInformationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A2F4B",
  },
  header: {
    padding: 24,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#FFFFFF",
    opacity: 0.8,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  stepIndicator: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    opacity: 0.3,
    marginHorizontal: 4,
  },
  activeDot: {
    opacity: 1,
    backgroundColor: "#4CD964",
  },
  formContainer: {
    flex: 1,
    padding: 5,

  },
  footer: {
    padding: 12,
    paddingTop: 5,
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
