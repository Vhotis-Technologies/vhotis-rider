import { StyleSheet, View, ScrollView, TouchableOpacity } from "react-native";
import React from "react";
import { router } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

const PendingApprovalScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const buttonColor = useThemeColor({}, "buttons");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  const handleLogout = () => {
    // Clear user session and redirect to login
    router.replace("/");
  };

  const handleContactSupport = () => {
    // Open support contact (email, phone, etc.)
    // For now, just show an alert
    alert("Contact support at support@lapse.com or call +44 20 1234 5678");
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
            <Ionicons name="time" size={48} color={buttonColor} />
          </View>
          <StyledText
            style={[styles.title, { color: textColor }]}
            variant="headlineLarge"
          >
            Account Pending Approval
          </StyledText>
          <StyledText
            style={[styles.subtitle, { color: textColor }]}
            variant="bodyLarge"
          >
            Your account is currently under review
          </StyledText>
        </View>

        {/* Status Card */}
        <View
          style={[
            styles.statusCard,
            { backgroundColor: cardColor, borderColor },
          ]}
        >
          <View style={styles.statusHeader}>
            <Ionicons name="checkmark-circle" size={24} color="#4CD964" />
            <StyledText
              style={[styles.statusTitle, { color: textColor }]}
              variant="titleMedium"
            >
              Application Submitted
            </StyledText>
          </View>
          <StyledText
            style={[styles.statusText, { color: textColor }]}
            variant="bodyMedium"
          >
            Thank you for completing your application. Our team is currently
            reviewing your information and will notify you once approved.
          </StyledText>
        </View>

        {/* What's Next Section */}
        <View style={styles.nextStepsSection}>
          <StyledText
            style={[styles.sectionTitle, { color: textColor }]}
            variant="titleLarge"
          >
            What happens next?
          </StyledText>

          <View style={styles.stepsList}>
            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: buttonColor }]}
              >
                <StyledText style={styles.stepNumberText}>1</StyledText>
              </View>
              <View style={styles.stepContent}>
                <StyledText
                  style={[styles.stepTitle, { color: textColor }]}
                  variant="titleMedium"
                >
                  Background Check
                </StyledText>
                <StyledText
                  style={[styles.stepDescription, { color: textColor }]}
                  variant="bodyMedium"
                >
                  We'll verify your identity and run background checks
                </StyledText>
              </View>
            </View>

            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: buttonColor }]}
              >
                <StyledText style={styles.stepNumberText}>2</StyledText>
              </View>
              <View style={styles.stepContent}>
                <StyledText
                  style={[styles.stepTitle, { color: textColor }]}
                  variant="titleMedium"
                >
                  Document Verification
                </StyledText>
                <StyledText
                  style={[styles.stepDescription, { color: textColor }]}
                  variant="bodyMedium"
                >
                  Your driver's license and other documents will be verified
                </StyledText>
              </View>
            </View>

            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: buttonColor }]}
              >
                <StyledText style={styles.stepNumberText}>3</StyledText>
              </View>
              <View style={styles.stepContent}>
                <StyledText
                  style={[styles.stepTitle, { color: textColor }]}
                  variant="titleMedium"
                >
                  Approval Notification
                </StyledText>
                <StyledText
                  style={[styles.stepDescription, { color: textColor }]}
                  variant="bodyMedium"
                >
                  You'll receive an email notification once approved
                </StyledText>
              </View>
            </View>
          </View>
        </View>

        {/* Timeline Section */}
        <View
          style={[
            styles.timelineCard,
            { backgroundColor: cardColor, borderColor },
          ]}
        >
          <View style={styles.timelineHeader}>
            <Ionicons name="time" size={24} color={buttonColor} />
            <StyledText
              style={[styles.timelineTitle, { color: textColor }]}
              variant="titleMedium"
            >
              Processing Time
            </StyledText>
          </View>
          <StyledText
            style={[styles.timelineText, { color: textColor }]}
            variant="bodyMedium"
          >
            Most applications are processed within 2-3 business days. You'll
            receive updates via email.
          </StyledText>
        </View>

        {/* Contact Section */}
        <View
          style={[
            styles.contactCard,
            { backgroundColor: cardColor, borderColor },
          ]}
        >
          <View style={styles.contactHeader}>
            <Ionicons name="help-circle" size={24} color={buttonColor} />
            <StyledText
              style={[styles.contactTitle, { color: textColor }]}
              variant="titleMedium"
            >
              Need Help?
            </StyledText>
          </View>
          <StyledText
            style={[styles.contactText, { color: textColor }]}
            variant="bodyMedium"
          >
            If you have any questions about your application or need to update
            your information, please contact our support team.
          </StyledText>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
          <StyledButton
            title="Contact Support"
            variant="tonal"
            onPress={handleContactSupport}
          />
          <StyledButton
            title="Logout"
            variant="small"
            onPress={handleLogout}
          />
      </View>
    </View>
  );
};

export default PendingApprovalScreen;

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
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(45, 91, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    textAlign: "center",
    marginBottom: 12,
    fontWeight: "700",
  },
  subtitle: {
    textAlign: "center",
    opacity: 0.7,
    lineHeight: 24,
  },
  statusCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 32,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statusTitle: {
    marginLeft: 8,
    fontWeight: "600",
  },
  statusText: {
    lineHeight: 20,
  },
  nextStepsSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontWeight: "700",
    marginBottom: 20,
  },
  stepsList: {
    gap: 20,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  stepNumberText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontWeight: "600",
    marginBottom: 4,
  },
  stepDescription: {
    opacity: 0.8,
    lineHeight: 20,
  },
  timelineCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  timelineTitle: {
    marginLeft: 8,
    fontWeight: "600",
  },
  timelineText: {
    lineHeight: 20,
  },
  contactCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  contactHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  contactTitle: {
    marginLeft: 8,
    fontWeight: "600",
  },
  contactText: {
    lineHeight: 20,
  },
  footer: {
    padding: 20,
    paddingTop: 16,
    gap: 12,
    alignItems: "center",

  },
  contactButton: {
    flex: 1,
  },
});
