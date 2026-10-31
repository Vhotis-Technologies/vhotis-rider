import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  View,
  StyleSheet,
  Pressable,
  Image,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { DeliveredToOption } from "@/app/interfaces/OrderInterfaces";

interface DeliveryProofModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (proofData: {
    photo: { uri: string; name: string; type: string };
    latitude: number;
    longitude: number;
    notes: string;
    delivered_to: DeliveredToOption;
  }) => Promise<{ success: boolean; message?: string }>;
  orderId: string;
}

type LocationOption = {
  value: DeliveredToOption;
  label: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
};

const LOCATION_OPTIONS: LocationOption[] = [
  {
    value: "left_at_door",
    label: "Left at door",
    description: "Placed outside the customer's door",
    icon: "door-sliding",
  },
  {
    value: "neighbor",
    label: "With neighbor",
    description: "Handed to someone nearby",
    icon: "account-group-outline",
  },
  {
    value: "reception",
    label: "Reception / concierge",
    description: "Left with building staff",
    icon: "office-building-outline",
  },
  {
    value: "other",
    label: "Other location",
    description: "Describe in notes below",
    icon: "map-marker-outline",
  },
];

const SUCCESS_GREEN = "#22C55E";

export default function DeliveryProofModal({
  visible,
  onClose,
  onSubmit,
  orderId,
}: DeliveryProofModalProps) {
  const insets = useSafeAreaInsets();
  const [photo, setPhoto] = useState<{ uri: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [deliveredTo, setDeliveredTo] =
    useState<DeliveredToOption>("left_at_door");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backgroundColor = useThemeColor({}, "background");
  const textColor = useThemeColor({}, "text");
  const buttonColor = useThemeColor({}, "buttons");
  const cardColor = useThemeColor({}, "cards");
  const borderColor = useThemeColor({}, "borders");
  const mutedText = useThemeColor(
    { light: "#6B7280", dark: "#9CA3AF" },
    "text"
  );

  const resetForm = useCallback(() => {
    setPhoto(null);
    setNotes("");
    setDeliveredTo("left_at_door");
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!visible) {
      resetForm();
    }
  }, [visible, resetForm]);

  const handleClose = () => {
    if (loading) return;
    resetForm();
    onClose();
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera permission is required to complete this delivery.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      aspect: [4, 3],
      quality: 0.75,
    });

    if (!result.canceled) {
      setPhoto({ uri: result.assets[0].uri });
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!photo) {
      setError("Take a clear photo showing where you left the order.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const result = await onSubmit({
        photo: {
          uri: photo.uri,
          name: `delivery_${orderId}_${Date.now()}.jpg`,
          type: "image/jpeg",
        },
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        notes: notes.trim(),
        delivered_to: deliveredTo,
      });

      if (result.success) {
        resetForm();
        onClose();
      } else {
        setError(result.message || "Could not submit proof. Please try again.");
      }
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = Boolean(photo) && !loading;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: borderColor }]} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <StyledText variant="titleMedium" style={{ color: textColor }}>
                Complete delivery
              </StyledText>
              <StyledText
                variant="bodySmall"
                style={[styles.headerSubtitle, { color: mutedText }]}
              >
                Photo proof is required for this order
              </StyledText>
            </View>
            <Pressable
              onPress={handleClose}
              disabled={loading}
              style={[styles.closeBtn, { borderColor }]}
              hitSlop={12}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={textColor}
              />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.stepRow}>
              <View
                style={[
                  styles.stepBadge,
                  photo
                    ? { backgroundColor: SUCCESS_GREEN }
                    : { backgroundColor: buttonColor },
                ]}
              >
                {photo ? (
                  <MaterialCommunityIcons
                    name="check"
                    size={14}
                    color="#fff"
                  />
                ) : (
                  <StyledText variant="labelSmall" style={styles.stepNum}>
                    1
                  </StyledText>
                )}
              </View>
              <StyledText variant="labelMedium" style={{ color: textColor }}>
                Capture proof photo
              </StyledText>
            </View>

            {photo ? (
              <View style={styles.previewWrap}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
                <Pressable
                  onPress={takePhoto}
                  style={[styles.retakeChip, { backgroundColor: cardColor }]}
                >
                  <MaterialCommunityIcons
                    name="camera-retake"
                    size={18}
                    color={buttonColor}
                  />
                  <StyledText
                    variant="labelSmall"
                    style={{ color: buttonColor }}
                  >
                    Retake
                  </StyledText>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={takePhoto}
                style={[
                  styles.captureZone,
                  { borderColor, backgroundColor: cardColor },
                ]}
              >
                <View
                  style={[
                    styles.captureIconRing,
                    { backgroundColor: `${buttonColor}18` },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="camera-outline"
                    size={36}
                    color={buttonColor}
                  />
                </View>
                <StyledText
                  variant="labelLarge"
                  style={{ color: textColor, marginTop: 12 }}
                >
                  Tap to take photo
                </StyledText>
                <StyledText
                  variant="bodySmall"
                  style={[styles.captureHint, { color: mutedText }]}
                >
                  Show the package where you left it
                </StyledText>
              </Pressable>
            )}

            <View style={[styles.stepRow, styles.stepRowSpaced]}>
              <View
                style={[styles.stepBadge, { backgroundColor: buttonColor }]}
              >
                <StyledText variant="labelSmall" style={styles.stepNum}>
                  2
                </StyledText>
              </View>
              <StyledText variant="labelMedium" style={{ color: textColor }}>
                Where did you leave it?
              </StyledText>
            </View>

            <View style={styles.locationList}>
              {LOCATION_OPTIONS.map((option) => {
                const selected = deliveredTo === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setDeliveredTo(option.value)}
                    style={[
                      styles.locationCard,
                      {
                        borderColor: selected ? buttonColor : borderColor,
                        backgroundColor: selected
                          ? `${buttonColor}12`
                          : cardColor,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.locationIconWrap,
                        {
                          backgroundColor: selected
                            ? buttonColor
                            : `${buttonColor}20`,
                        },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={option.icon}
                        size={22}
                        color={selected ? "#fff" : buttonColor}
                      />
                    </View>
                    <View style={styles.locationText}>
                      <StyledText
                        variant="labelMedium"
                        style={{ color: textColor }}
                      >
                        {option.label}
                      </StyledText>
                      <StyledText
                        variant="bodySmall"
                        style={{ color: mutedText }}
                      >
                        {option.description}
                      </StyledText>
                    </View>
                    <MaterialCommunityIcons
                      name={
                        selected
                          ? "radiobox-marked"
                          : "radiobox-blank"
                      }
                      size={22}
                      color={selected ? buttonColor : borderColor}
                    />
                  </Pressable>
                );
              })}
            </View>

            <StyledText
              variant="labelMedium"
              style={[styles.notesLabel, { color: textColor }]}
            >
              Notes for customer (optional)
            </StyledText>
            <TextInput
              placeholder="e.g. Behind the planter, side gate"
              placeholderTextColor={mutedText}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={[
                styles.notesInput,
                {
                  color: textColor,
                  borderColor,
                  backgroundColor: cardColor,
                },
              ]}
            />

            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: "rgba(211, 47, 47, 0.12)" },
                ]}
              >
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={20}
                  color="#D32F2F"
                />
                <StyledText variant="bodySmall" style={styles.errorText}>
                  {error}
                </StyledText>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: borderColor }]}>
            <StyledButton
              title={loading ? "Submitting…" : "Confirm & finish delivery"}
              onPress={handleSubmit}
              variant="large"
              loading={loading}
              disabled={!canSubmit}
              buttonStyles={[
                styles.submitBtn,
                !canSubmit && styles.submitBtnDisabled,
              ]}
            />
            {!photo && !loading ? (
              <StyledText
                variant="labelSmall"
                style={[styles.footerHint, { color: mutedText }]}
              >
                Add a photo to continue
              </StyledText>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
    overflow: "hidden",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  headerSubtitle: {
    marginTop: 4,
    lineHeight: 20,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  stepRowSpaced: {
    marginTop: 8,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: {
    color: "#fff",
    fontWeight: "700",
  },
  captureZone: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: 16,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: "center",
    marginBottom: 8,
  },
  captureIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  captureHint: {
    marginTop: 4,
    textAlign: "center",
  },
  previewWrap: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 8,
    position: "relative",
  },
  previewImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    backgroundColor: "#111",
  },
  retakeChip: {
    position: "absolute",
    bottom: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  locationList: {
    gap: 10,
    marginBottom: 20,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 12,
  },
  locationIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  locationText: {
    flex: 1,
    gap: 2,
  },
  notesLabel: {
    marginBottom: 8,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    minHeight: 88,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  errorText: {
    flex: 1,
    color: "#D32F2F",
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submitBtn: {
    width: "100%",
    borderRadius: 14,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  footerHint: {
    textAlign: "center",
    marginTop: 8,
  },
});
