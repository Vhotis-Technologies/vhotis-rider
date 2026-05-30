import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
} from "react-native";
import React, { useState } from "react";
import { BankAccount } from "../../interfaces/PaymentInterface";
import StyledText from "../helpers/others/StyledText";
import StyledTextInput from "../helpers/others/StyledTextInput";
import StyledInput from "../helpers/inputs/StyledInput";
import StyledButton from "../helpers/buttons/StyledButton";

interface Props {
  onSubmit: (bankDetails: BankAccount) => void;
}

const BankDetailsForm = ({ onSubmit }: Props) => {
  const [bankDetails, setBankDetails] = useState<BankAccount>({
    iban: "",
    bic: "",
    bankName: "",
    accountHolderName: "",
  });

  const handleSubmit = () => {
    // Here you would typically validate the inputs before submitting
    onSubmit(bankDetails);
  };

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <StyledInput
          label="Account Number"
          value={bankDetails.bankName}
          onChangeText={(text) =>
            setBankDetails({ ...bankDetails, bankName: text })
          }
          placeholder="Enter account number"
        />
        <StyledInput
          label="IBAN"
          value={bankDetails.iban}
          onChangeText={(text) =>
            setBankDetails({ ...bankDetails, iban: text })
          }
          placeholder="Enter IBAN"
        />
        <StyledInput
          label="BIC/SWIFT"
          value={bankDetails.bic}
          onChangeText={(text) => setBankDetails({ ...bankDetails, bic: text })}
          placeholder="Enter BIC/SWIFT"
        />
        <StyledInput
          label="Account Holder Name"
          value={bankDetails.accountHolderName}
          onChangeText={(text) =>
            setBankDetails({ ...bankDetails, accountHolderName: text })
          }
          placeholder="Enter account holder name"
        />
      </View>

      <StyledButton
        title="Save Bank Details"
        onPress={handleSubmit}
        variant="medium"
      />
    </View>
  );
};

export default BankDetailsForm;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: "center",
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  form: {
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 16,
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  submitButton: {
    backgroundColor: "#4A90E2",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
