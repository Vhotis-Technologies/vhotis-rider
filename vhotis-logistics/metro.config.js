// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Some Expo modules are native-only (Android/iOS) and throw when imported on web.
// `expo-router` eagerly evaluates every route module at startup, so on the web
// target we resolve these modules to local stubs to keep the app runnable in a
// browser (`npm run web` / `expo start --web`).
const WEB_MODULE_SHIMS = {
  "expo-maps": path.resolve(__dirname, "web-shims/expo-maps.web.js"),
  "expo-secure-store": path.resolve(
    __dirname,
    "web-shims/expo-secure-store.web.js"
  ),
};

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && WEB_MODULE_SHIMS[moduleName]) {
    return {
      type: "sourceFile",
      filePath: WEB_MODULE_SHIMS[moduleName],
    };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
