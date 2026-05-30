import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  TextInput,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useThemeColor } from "@/hooks/useThemeColor";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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

export default function DeliveryProofModal({
  visible,
  onClose,
  onSubmit,
  orderId,
}: DeliveryProofModalProps) {
  const [photo, setPhoto] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [deliveredTo, setDeliveredTo] =
    useState<DeliveredToOption>("left_at_door");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textColor = useThemeColor({}, "text");
  const buttonColor = useThemeColor({}, "buttons");
  const cardColor = useThemeColor({}, "cards");

  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0]);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!photo) {
      setError("Please take a photo of the delivery");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const location = await Location.getCurrentPositionAsync({});

      const result = await onSubmit({
        photo: {
          uri: photo.uri,
          name: `delivery_${orderId}_${Date.now()}.jpg`,
          type: "image/jpeg",
        },
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        notes,
        delivered_to: deliveredTo,
      });

      if (result.success) {
        setPhoto(null);
        setNotes("");
        setDeliveredTo("left_at_door");
        onClose();
      } else {
        setError(result.message || "Failed to submit proof");
      }
    } catch (err) {
      setError("Failed to submit delivery proof");
    } finally {
      setLoading(false);
    }
  };

  const deliveredToOptions: { value: DeliveredToOption; label: string }[] = [
    { value: "left_at_door", label: "Left at Door" },
    { value: "neighbor", label: "Neighbor" },
    { value: "reception", label: "Reception/Concierge" },
    { value: "other", label: "Other" },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: cardColor }]}>
          <Text style={[styles.title, { color: textColor }]}>
            Proof of Delivery
          </Text>

          {photo ? (
            <View style={styles.photoContainer}>
              <Image source={{ uri: photo.uri }} style={styles.photo} />
              <Pressable onPress={takePhoto} style={styles.retakeButton}>
                <Text style={{ color: buttonColor }}>Retake Photo</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={takePhoto}
              style={[styles.cameraButton, { backgroundColor: buttonColor }]}
            >
              <MaterialCommunityIcons name="camera" size={32} color="white" />
              <Text style={styles.cameraText}>Take Photo</Text>
            </Pressable>
          )}

          <Text style={[styles.label, { color: textColor }]}>
            Delivered To:
          </Text>
          <View style={styles.optionsContainer}>
            {deliveredToOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setDeliveredTo(option.value)}
                style={[
                  styles.option,
                  deliveredTo === option.value && {
                    backgroundColor: buttonColor,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    {
                      color: deliveredTo === option.value ? "white" : textColor,
                    },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            placeholder="Add notes (optional)"
            value={notes}
            onChangeText={setNotes}
            style={[styles.input, { color: textColor }]}
            placeholderTextColor="#999"
            multiline
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.buttons}>
            <Pressable onPress={onClose} style={styles.cancelButton}>
              <Text style={{ color: textColor }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSubmit}
              disabled={loading || !photo}
              style={[
                styles.submitButton,
                { backgroundColor: buttonColor },
                (loading || !photo) && styles.disabledButton,
              ]}
            >
              <Text style={styles.submitText}>
                {loading ? "Submitting..." : "Complete Delivery"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    borderRadius: 16,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  cameraButton: {
    padding: 40,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
  },
  cameraText: {
    color: "white",
    marginTop: 8,
    fontSize: 16,
  },
  photoContainer: {
    marginBottom: 20,
  },
  photo: {
    width: "100%",
    height: 200,
    borderRadius: 12,
  },
  retakeButton: {
    marginTop: 8,
    alignItems: "center",
    padding: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  option: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  optionText: {
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    minHeight: 60,
  },
  error: {
    color: "red",
    marginBottom: 12,
    textAlign: "center",
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  submitButton: {
    flex: 2,
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  submitText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
