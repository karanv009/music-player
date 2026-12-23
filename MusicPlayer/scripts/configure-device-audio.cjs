// Preserve the project's other Expo settings; configure only Android audio access.
const fs = require("node:fs");
const path = require("node:path");
const file = path.join(__dirname, "..", "app.json");
const config = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
if (!config.expo || typeof config.expo !== "object") throw new Error("Expected expo in app.json");
const expo = config.expo;
expo.plugins = (expo.plugins || []).filter((plugin) =>
  (Array.isArray(plugin) ? plugin[0] : plugin) !== "expo-media-library");
expo.plugins.push(["expo-media-library", { granularPermissions: ["audio"], isAccessMediaLocationEnabled: false }]);
expo.android = expo.android || {};
const blocked = [
  "android.permission.READ_MEDIA_IMAGES",
  "android.permission.READ_MEDIA_VIDEO",
  "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
  "android.permission.ACCESS_MEDIA_LOCATION",
];
expo.android.blockedPermissions = [...new Set([...(expo.android.blockedPermissions || []).filter(
  (permission) => permission !== "android.permission.READ_MEDIA_AUDIO"), ...blocked])];
expo.android.permissions = [...new Set([...(expo.android.permissions || []).filter(
  (permission) => !blocked.includes(permission)), "android.permission.READ_MEDIA_AUDIO"])];
fs.writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
console.log("Configured device audio permissions in app.json.");
