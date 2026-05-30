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
import { LinearGradient } from "expo-linear-gradient";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import {
  updateIdentityInfo,
  updateBankInfo,
  markStepAsCompleted,
} from "@/app/store/slices/OnboardingSlice";

const PostApprovalOnboardingScreen = () => {
  const dispatch = useAppDispatch();
  const { identityInfo, bankInfo, completedSteps } = useAppSelector(
    (state) => state.onboarding
  );
  const [currentStep, setCurrentStep] = useState(1);

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const buttonColor = useThemeColor({}, "buttons");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  const steps = [
    {
      id: 1,
      title: "Identity Verification",
      description: "Upload your identity documents",
      icon: "card",
    },
    {
      id: 2,
      title: "Right to Work",
      description: "Provide work authorization documents",
      icon: "document-text",
    },
    {
      id: 3,
      title: "Bank Details",
      description: "Add your bank account for payments",
      icon: "card-outline",
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // All steps completed, navigate to dashboard
      dispatch(
        markStepAsCompleted({
          step: "/main/screens/PostApprovalOnboardingScreen",
        })
      );
      router.replace("/main/screens/DashboardScreen");
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
    }
  };

  const handleSkip = () => {
    Alert.alert(
      "Skip Step",
      "Are you sure you want to skip this step? You can complete it later.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Skip", onPress: handleNext },
      ]
    );
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={styles.stepContent}>
            <StyledText
              style={[styles.stepTitle, { color: textColor }]}
              variant="headlineMedium"
            >
              Identity Verification
            </StyledText>
            <StyledText
              style={[styles.stepDescription, { color: textColor }]}
              variant="bodyMedium"
            >
              Please upload a clear photo of your driver's license or passport
            </StyledText>

            <View style={styles.uploadSection}>
              <TouchableOpacity
                style={[
                  styles.uploadButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              >
                <Ionicons name="camera" size={32} color={buttonColor} />
                <StyledText
                  style={[styles.uploadText, { color: textColor }]}
                  variant="bodyMedium"
                >
                  Take Photo
                </StyledText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.uploadButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              >
                <Ionicons name="folder" size={32} color={buttonColor} />
                <StyledText
                  style={[styles.uploadText, { color: textColor }]}
                  variant="bodyMedium"
                >
                  Choose from Gallery
                </StyledText>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.infoCard,
                { backgroundColor: cardColor, borderColor },
              ]}
            >
              <StyledText
                style={[styles.infoTitle, { color: textColor }]}
                variant="titleMedium"
              >
                Document Requirements:
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Document must be clearly visible
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • All text must be readable
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Document must not be expired
              </StyledText>
            </View>
          </View>
        );

      case 2:
        return (
          <View style={styles.stepContent}>
            <StyledText
              style={[styles.stepTitle, { color: textColor }]}
              variant="headlineMedium"
            >
              Right to Work
            </StyledText>
            <StyledText
              style={[styles.stepDescription, { color: textColor }]}
              variant="bodyMedium"
            >
              Please provide documents proving your right to work in the UK
            </StyledText>

            <View style={styles.uploadSection}>
              <TouchableOpacity
                style={[
                  styles.uploadButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              >
                <Ionicons name="document" size={32} color={buttonColor} />
                <StyledText
                  style={[styles.uploadText, { color: textColor }]}
                  variant="bodyMedium"
                >
                  Upload Work Visa
                </StyledText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.uploadButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              >
                <Ionicons name="card" size={32} color={buttonColor} />
                <StyledText
                  style={[styles.uploadText, { color: textColor }]}
                  variant="bodyMedium"
                >
                  Upload Passport
                </StyledText>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.infoCard,
                { backgroundColor: cardColor, borderColor },
              ]}
            >
              <StyledText
                style={[styles.infoTitle, { color: textColor }]}
                variant="titleMedium"
              >
                Accepted Documents:
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • UK Passport
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • EU Passport/ID Card
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Work Visa
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Biometric Residence Permit
              </StyledText>
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.stepContent}>
            <StyledText
              style={[styles.stepTitle, { color: textColor }]}
              variant="headlineMedium"
            >
              Bank Details
            </StyledText>
            <StyledText
              style={[styles.stepDescription, { color: textColor }]}
              variant="bodyMedium"
            >
              Add your bank account details to receive payments
            </StyledText>

            <View style={styles.formSection}>
              <StyledButton
                title="Account Holder Name"
                variant="secondary"
                style={[
                  styles.formButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              />
              <StyledButton
                title="Account Number"
                variant="secondary"
                style={[
                  styles.formButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              />
              <StyledButton
                title="Sort Code"
                variant="secondary"
                style={[
                  styles.formButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              />
              <StyledButton
                title="Bank Name"
                variant="secondary"
                style={[
                  styles.formButton,
                  { backgroundColor: cardColor, borderColor },
                ]}
              />
            </View>

            <View
              style={[
                styles.infoCard,
                { backgroundColor: cardColor, borderColor },
              ]}
            >
              <StyledText
                style={[styles.infoTitle, { color: textColor }]}
                variant="titleMedium"
              >
                Payment Information:
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Payments are made weekly
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • Bank details are encrypted and secure
              </StyledText>
              <StyledText
                style={[styles.infoText, { color: textColor }]}
                variant="bodySmall"
              >
                • You can update details anytime
              </StyledText>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={styles.header}>
        <StyledText
          style={[styles.title, { color: textColor }]}
          variant="headlineLarge"
        >
          Complete Your Profile
        </StyledText>
        <StyledText
          style={[styles.subtitle, { color: textColor }]}
          variant="bodyMedium"
        >
          Step {currentStep} of {steps.length}
        </StyledText>
      </View>

      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        {steps.map((step, index) => (
          <View key={step.id} style={styles.progressItem}>
            <View
              style={[
                styles.progressDot,
                {
                  backgroundColor:
                    index < currentStep ? buttonColor : borderColor,
                },
              ]}
            />
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.progressLine,
                  {
                    backgroundColor:
                      index < currentStep - 1 ? buttonColor : borderColor,
                  },
                ]}
              />
            )}
          </View>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderStepContent()}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.buttonContainer}>
          <StyledButton
            title="Back"
            variant="secondary"
            onPress={handleBack}
            style={styles.backButton}
          />
          <StyledButton
            title="Skip"
            variant="secondary"
            onPress={handleSkip}
            style={styles.skipButton}
          />
          <LinearGradient
            colors={[buttonColor, borderColor]}
            style={styles.nextButton}
            start={{ x: 2, y: 4 }}
            end={{ x: 1, y: 1 }}
          >
            <TouchableOpacity
              onPress={handleNext}
              style={styles.nextButtonContent}
            >
              <StyledText style={styles.nextButtonText}>
                {currentStep === steps.length ? "Complete" : "Next"}
              </StyledText>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </View>
    </View>
  );
};

export default PostApprovalOnboardingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    alignItems: "center",
  },
  title: {
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    opacity: 0.7,
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  progressItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  progressLine: {
    width: 40,
    height: 2,
    marginHorizontal: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  stepContent: {
    alignItems: "center",
  },
  stepTitle: {
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  stepDescription: {
    textAlign: "center",
    marginBottom: 32,
    opacity: 0.8,
    lineHeight: 20,
  },
  uploadSection: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 32,
  },
  uploadButton: {
    flex: 1,
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadText: {
    marginTop: 8,
    fontWeight: "600",
  },
  formSection: {
    gap: 16,
    marginBottom: 32,
    width: "100%",
  },
  formButton: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  infoCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    width: "100%",
  },
  infoTitle: {
    fontWeight: "600",
    marginBottom: 12,
  },
  infoText: {
    marginBottom: 4,
    opacity: 0.8,
  },
  footer: {
    padding: 24,
    paddingTop: 16,
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
  },
  backButton: {
    flex: 1,
  },
  skipButton: {
    flex: 1,
  },
  nextButton: {
    flex: 1,
    borderRadius: 12,
  },
  nextButtonContent: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
});
