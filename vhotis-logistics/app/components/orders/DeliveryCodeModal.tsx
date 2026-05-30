import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
} from "react-native";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLazyGetVerificationStatusQuery } from "@/app/store/apis/orderApi";

const DELIVERY_CODE_LENGTH = 4;

interface DeliveryCodeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    code: string
  ) => Promise<{ success: boolean; pending?: boolean; message?: string }>;
  onVerificationSuccess?: () => void | Promise<void>;
  orderId: string;
}

export default function DeliveryCodeModal({
  visible,
  onClose,
  onSubmit,
  onVerificationSuccess,
  orderId,
}: DeliveryCodeModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const [getVerificationStatus] = useLazyGetVerificationStatusQuery();

  const textColor = useThemeColor({}, "text");
  const buttonColor = useThemeColor({}, "buttons");
  const cardColor = useThemeColor({}, "cards");
  const inputBorderColor = useThemeColor({}, "borders");


  /**
   * Handle the submission of the delivery code to the main app.
   * Ensure that the correct code is entered or an error is thrown After 3 attempts the code is locked and the user is redirected to the support page.
   * 
   * @returns void
   */
  const handleSubmit = async () => {
    if (code.length !== DELIVERY_CODE_LENGTH) {
      setError(`Please enter a ${DELIVERY_CODE_LENGTH}-digit code`);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const result = await onSubmit(code);

      if (result.pending) {
        setLoading(false);
        setVerifying(true);
        startPollingVerificationStatus();
      } else if (result.success) {
        await showSuccessAndClose();
      } else {
        setError(
          result.message || "Invalid verification code. Please try again."
        );
        setLoading(false);
      }
    } catch (err) {
      setError("Failed to verify code. Please try again.");
      setLoading(false);
    }
  };

  /**
   * Helper function to poll the verification status of the delivery code.
   * If the code is verified, the user is redirected to the success page.
   * If the code is not verified, the user is shown an error message.
   * If the code is not verified, the user is shown an error message.
   */
  const startPollingVerificationStatus = () => {
    stopPolling();
    pollingIntervalRef.current = setInterval(async () => {
      try {
        const result = await getVerificationStatus(
          { order_id: orderId },
          false
        ).unwrap();

        if (result.verified) {
          stopPolling();
          await showSuccessAndClose();
        } else if (!result.pending) {
          stopPolling();
          setVerifying(false);
          setError(
            result.message || "Verification failed. Please try again."
          );
        }
      } catch (error) {
        console.error("Error polling verification status:", error);
      }
    }, 2000);
  };

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  const showSuccessAndClose = async () => {
    setVerifying(false);
    setVerified(true);
    await onVerificationSuccess?.();
    setTimeout(() => {
      setCode("");
      setVerified(false);
      setError(null);
      onClose();
    }, 1500);
  };

  /**
   * Cleans up the pooling or unmounts when the modal is closed.
   */
  useEffect(() => {
    if (!visible) {
      stopPolling();
      setVerifying(false);
      setVerified(false);
      setError(null);
    }
    return () => stopPolling();
  }, [visible]);

  /**
   * Handles the closing of the modal.
   * Stops the polling and resets the state.
   * Closes the modal.
   */
  const handleClose = () => {
    stopPolling();
    setCode("");
    setError(null);
    setVerifying(false);
    setVerified(false);
    onClose();
  };

  const handleNumberPress = (num: string) => {
    if (code.length < DELIVERY_CODE_LENGTH) {
      setCode(code + num);
      setError(null);
    }
  };

  const handleBackspace = () => {
    setCode(code.slice(0, -1));
    setError(null);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: cardColor }]}>
          <StyledText variant="titleMedium" style={styles.title}>
            Enter Delivery Code
          </StyledText>

          <StyledText variant="bodyMedium" style={styles.subtitle}>
            Enter the 4-digit verification code provided by the customer
          </StyledText>

          {/* Code display */}
          <View style={styles.codeContainer}>
            {Array.from({ length: DELIVERY_CODE_LENGTH }, (_, index) => index).map((index) => (
              <View
                key={index}
                style={[
                  styles.digitBox,
                  {
                    borderColor:
                      code.length === index ? buttonColor : inputBorderColor,
                    backgroundColor: code[index] ? buttonColor : cardColor,
                  },
                ]}
              >
                <StyledText
                  variant="titleLarge"
                  style={[
                    styles.digit,
                    { color: code[index] ? "white" : textColor },
                  ]}
                >
                  {code[index] || ""}
                </StyledText>
              </View>
            ))}
          </View>

          {error && !verifying && !verified && (
            <StyledText variant="bodyMedium" style={styles.errorText}>
              {error}
            </StyledText>
          )}

          {/* Verifying state */}
          {verifying && (
            <View style={styles.verifyingContainer}>
              <ActivityIndicator size="large" color={buttonColor} />
              <StyledText
                variant="bodyLarge"
                style={[styles.verifyingText, { color: textColor }]}
              >
                Please Wait...
              </StyledText>
            </View>
          )}

          {/* Verified state */}
          {verified && (
            <View style={styles.successContainer}>
              <MaterialCommunityIcons
                name="check-circle"
                size={64}
                color="#4CAF50"
              />
              <StyledText variant="titleMedium" style={styles.successText}>
                Verified Successfully!
              </StyledText>
            </View>
          )}

          {/* Number keypad */}
          {!verifying && !verified && (
            <View style={styles.keypad}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((item, index) => {
                if (item === "") {
                  return <View key={index} style={styles.keypadButton} />;
                }
                if (item === "⌫") {
                  return (
                    <TouchableOpacity
                      key={index}
                      style={styles.keypadButton}
                      onPress={handleBackspace}
                      disabled={code.length === 0}
                    >
                      <StyledText
                        variant="titleLarge"
                        style={[
                          styles.keypadText,
                          { color: code.length === 0 ? "#ccc" : buttonColor },
                        ]}
                      >
                        {item}
                      </StyledText>
                    </TouchableOpacity>
                  );
                }
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.keypadButton,
                      { borderColor: inputBorderColor },
                    ]}
                    onPress={() => handleNumberPress(item.toString())}
                    disabled={code.length >= DELIVERY_CODE_LENGTH}
                  >
                    <StyledText
                      variant="titleLarge"
                      style={[styles.keypadText, { color: textColor }]}
                    >
                      {item}
                    </StyledText>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Buttons */}
          {!verifying && !verified && (
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.button,
                ]}
                onPress={handleClose}
                disabled={loading}
              >
                <StyledText style={{ color: textColor }} variant="labelLarge">
                  Cancel
                </StyledText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  { backgroundColor: buttonColor },
                  (loading || code.length !== DELIVERY_CODE_LENGTH) &&
                    styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={loading || code.length !== DELIVERY_CODE_LENGTH}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <StyledText style={{ color: "white" }} variant="labelLarge">
                    Verify
                  </StyledText>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 24,
    width: "90%",
    maxWidth: 400,
  },
  title: {
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    textAlign: "center",
    marginBottom: 24,
    opacity: 0.7,
  },
  codeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 8,
  },
  digitBox: {
    flex: 1,
    aspectRatio: 1,
    borderWidth: 0.5,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 40,
  },
  digit: {
    fontSize: 24,
    fontWeight: "bold",
  },
  errorText: {
    color: "#FF3B30",
    textAlign: "center",
    marginBottom: 16,
  },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 12,
  },
  keypadButton: {
    width: "28%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    minHeight: 60,
  },
  keypadText: {
    fontSize: 24,
    fontWeight: "600",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  verifyingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    marginBottom: 24,
  },
  verifyingText: {
    marginTop: 16,
    textAlign: "center",
  },
  successContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    marginBottom: 24,
  },
  successText: {
    marginTop: 16,
    color: "#4CAF50",
    fontWeight: "600",
    textAlign: "center",
  },
});
