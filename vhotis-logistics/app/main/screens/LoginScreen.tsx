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
import StyledTextInput from "@/app/components/helpers/others/StyledTextInput";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import { updateLoginFormData } from "@/app/store/slices/authSlice";
import { useAlertContext } from "@/app/context/AlertContext";
import StyledInput from "@/app/components/helpers/inputs/StyledInput";
import { useAuthContext } from "@/app/context/AuthContextProvider";

const LoginScreen = () => {
  const dispatch = useAppDispatch();
  const { setAlertConfig, setIsVisible } = useAlertContext();
  const { onLogin, rememberMe, setRememberMe } = useAuthContext();

  const { loginFormData, isLoading } = useAppSelector((state) => state.auth);

  const [showPassword, setShowPassword] = useState(false);

  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const buttonColor = useThemeColor({}, "buttons");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");


  const handleSignUp = () => {
    router.push('/onboard/OnboardingScreen');
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <StyledText
              style={[styles.logo, { color: buttonColor }]}
              variant="headlineLarge"
            >
              Vhotis
            </StyledText>
          </View>
          <StyledText
            style={[styles.title, { color: textColor }]}
            variant="headlineMedium"
          >
            Welcome Back
          </StyledText>
          <StyledText
            style={[styles.subtitle, { color: textColor }]}
            variant="bodyMedium"
          >
            Sign in to your account
          </StyledText>
        </View>

        {/* Login Form */}
        <View
          style={[
            styles.formContainer,
          ]}
        >
          <StyledInput
            label="Email"
            placeholder="Enter your email"
            value={loginFormData?.email || ""}
            onChangeText={(text) =>
              dispatch(updateLoginFormData({ key: "email", value: text }))
            }
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />

          <View style={styles.passwordContainer}>
            <StyledInput
              label="Password"
              placeholder="Enter your password"
              value={loginFormData?.password || ""}
              onChangeText={(text) =>
                dispatch(updateLoginFormData({ key: "password", value: text }))
              }
              secureTextEntry={!showPassword}
              style={styles.input}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-off" : "eye"}
                size={24}
                color={textColor}
              />
            </TouchableOpacity>
          </View>

          {/* Remember Me Checkbox */}
          <View style={styles.rememberMeContainer}>
            <TouchableOpacity
              style={styles.checkboxWrapper}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View style={[styles.checkbox, { backgroundColor: 'white' }]}>
                {rememberMe && (
                  <Ionicons name="checkmark" size={16}  style={{ color: 'black', backgroundColor: 'white', fontWeight: 'bold' }} />
                )}
              </View>
              <StyledText
                style={[styles.rememberMeText, { color: textColor }]}
                variant="bodyMedium"
              >
                Remember me
              </StyledText>
            </TouchableOpacity>

            <TouchableOpacity style={styles.forgotPassword}>
              <StyledText
                style={[styles.forgotPasswordText, { color: buttonColor }]}
                variant="bodySmall"
              >
                Forgot Password?
              </StyledText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Login Button */}
        <StyledButton
          title={isLoading ? "Signing In..." : "Sign In"}
          onPress={onLogin}
          disabled={isLoading}
          loading={isLoading}
          variant="tonal"
        />

        {/* Sign Up Link */}
        <View style={styles.signUpContainer}>
          <StyledText
            style={[styles.signUpText, { color: textColor }]}
            variant="bodyMedium"
          >
            Don't have an account?{" "}
          </StyledText>
          <TouchableOpacity onPress={handleSignUp}>
            <StyledText
              style={[styles.signUpLink, { color: buttonColor }]}
              variant="bodyMedium"
            >
              Sign Up
            </StyledText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 0,
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginTop: 60,
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logo: {
    fontSize: 48,
    fontWeight: "700",
  },
  title: {
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    opacity: 0.7,
    textAlign: "center",
  },
  formContainer: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  input: {
    marginBottom: 16,
  },
  passwordContainer: {
    position: "relative",
    marginBottom: 16,
  },
  eyeButton: {
    position: "absolute",
    right: 12,
    top: 32,
    padding: 4,
  },
  rememberMeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  checkboxWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 4,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  rememberMeText: {
    fontSize: 14,
  },
  forgotPassword: {
    alignSelf: "flex-end",
  },
  forgotPasswordText: {
    fontWeight: "600",
    fontSize: 12,
  },
  loginButton: {
    borderRadius: 12,
    marginBottom: 24,
  },
  loginButtonContent: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  signUpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signUpText: {
    opacity: 0.7,
  },
  signUpLink: {
    fontWeight: "600",
  },
});
