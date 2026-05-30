import React, { useState, useEffect } from "react";
import {
  TextInput,
  View,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Text } from "react-native-paper";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "../others/StyledText";
import {
  getPlacePredictions,
  getPlaceDetails,
  PlacePrediction,
  PlaceDetails,
} from "@/app/_utils/places";
import StyledInput from "./StyledInput";

interface AddressAutocompleteProps {
  label?: string;
  value?: string;
  onSelect: (address: AddressData) => void;
  error?: string;
  placeholder?: string;
  isEditable?: boolean;
}

export interface AddressData {
  formattedAddress: string;

  streetAddress: string;
  city: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
}

const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  label,
  value,
  onSelect,
  error,
  placeholder = "Start typing your address...",
  isEditable = true,
}) => {
  const [inputText, setInputText] = useState(value || "");
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressData | null>(
    null
  );
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");

  // Debounce search to avoid too many API calls
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (inputText.length >= 2 && isEditable) {
        fetchPredictions(inputText);
      } else {
        setPredictions([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [inputText, isEditable]);

  /* Fetch the address predictions from the Google Places API */
  const fetchPredictions = async (query: string) => {
    setIsLoading(true);
    try {
      const results = await getPlacePredictions(query);
      setPredictions(results);
      setShowSuggestions(results.length > 0);
    } catch (error) {
      console.error("Error fetching predictions:", error);
      setPredictions([]);
      setShowSuggestions(false);
    } finally {
      setIsLoading(false);
    }
  };

  /* Handle the users address selections.
   * When the selected, set the input text to the selected address and fetch the place details.
   */
  const handlePlaceSelect = async (prediction: PlacePrediction) => {
    setIsLoading(true);
    setShowSuggestions(false);
    setInputText(prediction.description);

    try {
      const details = await getPlaceDetails(prediction.place_id);
      if (details) {
        const parsedAddress = parseAddressDetails(details);
        setSelectedAddress(parsedAddress);
        onSelect(parsedAddress);
      }
    } catch (error) {
      console.error("Error fetching place details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * The address details are parsed from the place details to get the street address, city, postal code, and country.
   * @param details
   * @returns
   */
  const parseAddressDetails = (details: PlaceDetails): AddressData => {
    const addressComponents = details.address_components || [];
    let streetAddress = "";
    let city = "";
    let postalCode = "";
    let country = "";

    for (const component of addressComponents) {
      const types = component.types;

      if (types.includes("street_number")) {
        streetAddress = component.long_name + " ";
      } else if (types.includes("route")) {
        streetAddress += component.long_name;
      } else if (
        types.includes("locality") ||
        types.includes("administrative_area_level_1")
      ) {
        city = component.long_name;
      } else if (types.includes("postal_code")) {
        postalCode = component.long_name;
      } else if (types.includes("country")) {
        country = component.long_name;
      }
    }

    // Fallback to formatted_address if streetAddress is empty
    if (!streetAddress.trim()) {
      streetAddress = details.formatted_address;
    }

    // Fallbacks if components are missing
    if (!city && details.address_components) {
      const cityComponent = details.address_components.find((comp) =>
        comp.types.some((type) =>
          [
            "locality",
            "administrative_area_level_1",
            "administrative_area_level_2",
          ].includes(type)
        )
      );
      city = cityComponent?.long_name || "";
    }

    console.log("parsed address details", {
      formattedAddress: details.formatted_address,
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
      latitude: details.geometry.location.lat,
      longitude: details.geometry.location.lng,
    });
    
    return {
      formattedAddress: details.formatted_address,
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
      latitude: details.geometry.location.lat,
      longitude: details.geometry.location.lng,
    };
  };

  const renderPrediction = ({ item }: { item: PlacePrediction }) => (
    <Pressable
      style={styles.predictionItem}
      onPress={() => handlePlaceSelect(item)}
    >
      <StyledText style={styles.mainText}>
        {item.structured_formatting.main_text}
      </StyledText>
      {item.structured_formatting.secondary_text && (
        <StyledText style={styles.secondaryText}>
          {item.structured_formatting.secondary_text}
        </StyledText>
      )}
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {label && (
        <StyledText variant="labelMedium" style={styles.label}>
          {label}
        </StyledText>
      )}
      <View style={styles.inputContainer}>
        <StyledInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder={placeholder}
          placeholderTextColor="#999999"
          editable={isEditable}
          onFocus={() => {
            if (predictions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          info="Search for your address keywords"
        />
        {isLoading && (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="small" color="#4CD964" />
          </View>
        )}
      </View>
      {error && (
        <Text
          variant={Platform.OS === "web" ? "bodyMedium" : "bodySmall"}
          style={[styles.error, { color: textColor }]}
        >
          {error}
        </Text>
      )}
      {showSuggestions && predictions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          {predictions.map((item) => (
            <View key={item.place_id}>{renderPrediction({ item })}</View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
    position: "relative",
    zIndex: 1000,
  },
  label: {
    padding: 5,
  },
  inputContainer: {
    position: "relative",
  },

  input: {
    padding: 10,
    borderRadius: 15,
    fontFamily: "BarlowRegular",
    fontSize: 14,
    color: "black",
  },
  error: {
    paddingTop: 1,
    paddingBottom: 10,
    paddingStart: 10,
    fontSize: 11,
    color: "red",
  },
  errorInput: {
    borderColor: "red",
    borderWidth: 1,
  },
  loaderContainer: {
    position: "absolute",
    right: 10,
    top: 10,
  },
  suggestionsContainer: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    backgroundColor: "white",
    borderRadius: 8,
    marginTop: 4,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  predictionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  mainText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    fontFamily: "BarlowRegular",
  },
  secondaryText: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
    fontFamily: "BarlowRegular",
  },
});

export default AddressAutocomplete;
