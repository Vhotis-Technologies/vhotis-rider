import { Stack } from "expo-router";
import { Dimensions, View, Text, Platform, StyleSheet } from "react-native";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider from "./context/ThemeProvider";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { SnackbarProvider } from "./context/SnackbarContext";
import { AlertProvider } from "./context/AlertContext";
import { Provider } from "react-redux";
import store from "./store/store";
import AuthContextProvider from "./context/AuthContextProvider";
import ModalServiceProvider from "./context/ModalServiceProvider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PermissionsProvider } from "./context/PermissionsProvider";

export default function RootLayout() {
  const width = Dimensions.get("window").width;
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <Provider store={store}>
        <PaperProvider>
          <ThemeProvider>
            <AlertProvider>
              <SnackbarProvider>
                <ModalServiceProvider>
                  <LocalizationProvider>
                    <PermissionsProvider>
                      <AuthContextProvider>
                        <GestureHandlerRootView style={{ flex: 1 }}>
                          <Stack screenOptions={{ headerShown: false }}>
                            <Stack.Screen
                              name="main"
                              options={{ headerShown: false }}
                            />
                            <Stack.Screen
                              name="index"
                              options={{ headerShown: false }}
                            />
                            <Stack.Screen
                              name="onboard"
                              options={{ headerShown: false }}
                            />
                          </Stack>
                        </GestureHandlerRootView>
                      </AuthContextProvider>
                    </PermissionsProvider>
                  </LocalizationProvider>
                </ModalServiceProvider>
              </SnackbarProvider>
            </AlertProvider>
          </ThemeProvider>
        </PaperProvider>
      </Provider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#333",
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    color: "#666",
    maxWidth: 400,
  },
});
