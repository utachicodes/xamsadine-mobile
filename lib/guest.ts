import AsyncStorage from "@react-native-async-storage/async-storage";

// Guest device key for capped anonymous chat (#4 parity with web #79).
// Server format: /^[A-Za-z0-9-]{8,64}$/ (convex/llm.ts).
const KEY = "xsd-guest-key";

export async function getGuestKey(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(KEY);
    if (existing) return existing;
    const key = `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
    await AsyncStorage.setItem(KEY, key);
    return key;
  } catch {
    return "guest-ephemeral-mobile";
  }
}
