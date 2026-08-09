// Web shim for `expo-secure-store`, which is a native-only module (Android/iOS).
// On web it throws (there is no secure enclave), which breaks any flow that reads
// or writes tokens (e.g. login). This stub provides a localStorage-backed
// implementation so the app can be exercised in a browser during development.
// It is NOT secure storage and is only used for the web dev target.
function getStore() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch (e) {
    // ignore
  }
  return null;
}

const memory = {};

async function getItemAsync(key) {
  const store = getStore();
  if (store) {
    return store.getItem(key);
  }
  return key in memory ? memory[key] : null;
}

async function setItemAsync(key, value) {
  const store = getStore();
  if (store) {
    store.setItem(key, value);
    return;
  }
  memory[key] = value;
}

async function deleteItemAsync(key) {
  const store = getStore();
  if (store) {
    store.removeItem(key);
    return;
  }
  delete memory[key];
}

async function isAvailableAsync() {
  return true;
}

module.exports = {
  getItemAsync,
  setItemAsync,
  deleteItemAsync,
  isAvailableAsync,
  // Some call sites import the option enums; provide harmless placeholders.
  WHEN_UNLOCKED: "afterFirstUnlock",
  AFTER_FIRST_UNLOCK: "afterFirstUnlock",
};
