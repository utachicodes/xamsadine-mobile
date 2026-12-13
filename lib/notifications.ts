/**
 * Native push notifications via Expo Notifications + Convex backend.
 * On iOS, uses APNs via Expo's push service (no VAPID needed).
 * The Expo Push Token is stored in Convex so the server can send pushes.
 */
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { convex } from "./convex";
import { api } from "../convex/_generated/api";

// Tell Expo how to handle incoming notifications while app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Android 8.0+ requires a notification channel
if (Platform.OS === "android") {
  Notifications.setNotificationChannelAsync("default", {
    name: "XamSaDine",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#059669",
    sound: "default",
  });
}

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

export async function savePushTokenToConvex(): Promise<void> {
  const token = await registerForPushNotifications();
  if (!token) return;

  // Store the Expo Push Token in the pushSubscriptions table.
  // We reuse the same table with `endpoint` = the Expo push token.
  await convex.mutation(api.notifications.saveExpoPushToken, { token });
}
