/**
 * First harness tests (auditor spec): registerForPushNotifications must
 * bail out with null — without asking Expo for a push token — when not
 * running on a physical device, and when notification permission is denied.
 * Mocks are local to this file; no shared setup.
 * (jest.mock calls below are hoisted above the imports by babel-jest.)
 */

import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { registerForPushNotifications } from "../notifications";

jest.mock("expo-device", () => {
  let isDevice = false;
  return {
    get isDevice() {
      return isDevice;
    },
    __setIsDevice(value: boolean) {
      isDevice = value;
    },
  };
});

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  AndroidImportance: { MAX: 5 },
}));

// Avoid constructing a ConvexReactClient (needs EXPO_PUBLIC_CONVEX_URL)
// just to import notifications.ts; savePushTokenToConvex is not under test.
jest.mock("../convex", () => ({
  convex: { mutation: jest.fn() },
}));

const setIsDevice = (
  Device as unknown as { __setIsDevice: (value: boolean) => void }
).__setIsDevice;

const getPermissionsAsync = jest.mocked(Notifications.getPermissionsAsync);
const requestPermissionsAsync = jest.mocked(
  Notifications.requestPermissionsAsync,
);
const getExpoPushTokenAsync = jest.mocked(
  Notifications.getExpoPushTokenAsync,
);

type PermissionResponse = Awaited<
  ReturnType<typeof Notifications.getPermissionsAsync>
>;

function permissionResponse(status: string): PermissionResponse {
  return { status } as PermissionResponse;
}

beforeEach(() => {
  jest.clearAllMocks();
  setIsDevice(false);
});

describe("registerForPushNotifications", () => {
  it("returns null without a token call when not a physical device", async () => {
    setIsDevice(false);

    const result = await registerForPushNotifications();

    expect(result).toBeNull();
    expect(getPermissionsAsync).not.toHaveBeenCalled();
    expect(getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  it("returns null without a token call when permission is denied", async () => {
    setIsDevice(true);
    getPermissionsAsync.mockResolvedValue(permissionResponse("denied"));
    // getPermissionsAsync != granted, so the implementation re-requests;
    // that request must also come back denied for the early return.
    requestPermissionsAsync.mockResolvedValue(permissionResponse("denied"));

    const result = await registerForPushNotifications();

    expect(result).toBeNull();
    expect(getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(getExpoPushTokenAsync).not.toHaveBeenCalled();
  });
});
