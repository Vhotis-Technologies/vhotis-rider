// Web shim for `expo-maps`, which is a native-only module (Android/iOS) with no
// web implementation. `expo-router` eagerly evaluates every route module when it
// builds the route tree, so importing the real `expo-maps` on web throws at
// startup. This stub keeps the web bundle runnable; the map surfaces render as
// empty views on web (maps are only used on native).
const React = require("react");

const EmptyMapView = () => null;

const AppleMaps = {
  View: EmptyMapView,
  MapView: EmptyMapView,
};

const GoogleMaps = {
  View: EmptyMapView,
  MapView: EmptyMapView,
};

module.exports = { AppleMaps, GoogleMaps };
