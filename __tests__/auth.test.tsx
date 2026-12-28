/**
 * Auth flow tests. The backend (web convex/auth.ts) registers a single
 * ConvexCredentials provider, "credentials", used for sign-in and sign-up.
 */
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react-native";
import { AuthProvider, useAuth } from "../contexts/auth";
import LoginScreen from "../app/(auth)/login";
import { toast } from "sonner-native";

const mockSignIn = jest.fn();
const mockReplace = jest.fn();

jest.mock("@convex-dev/auth/react", () => ({
  useConvexAuth: () => ({ isLoading: false, isAuthenticated: false }),
  useAuthActions: () => ({ signIn: mockSignIn, signOut: jest.fn() }),
}));

jest.mock("convex/react", () => ({ useQuery: () => null }));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace }),
}));

jest.mock("react-native-safe-area-context", () => {
  const { View } = require("react-native");
  return { SafeAreaView: View };
});

jest.mock("sonner-native", () => ({ toast: { error: jest.fn() } }));

const auth = () => renderHook(() => useAuth(), { wrapper: AuthProvider }).result.current;

// Keeps TouchableOpacity's press animation from firing after the test ends.
beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

beforeEach(() => {
  mockSignIn.mockReset().mockResolvedValue({ signingIn: true });
  mockReplace.mockReset();
});

describe("AuthProvider", () => {
  it("signs in through the credentials provider with a normalized email", async () => {
    await auth().signInWithPassword({ email: " Awa@Example.com ", password: "secret1" });

    expect(mockSignIn).toHaveBeenCalledWith("credentials", {
      email: "awa@example.com",
      password: "secret1",
    });
  });

  it("signs up through the same provider with name and gender", async () => {
    const result = await auth().signUp({
      email: "awa@example.com",
      password: "secret1",
      fullName: " Awa Diop ",
      gender: "female",
    });

    expect(result).toEqual({ error: null });
    expect(mockSignIn).toHaveBeenCalledWith("credentials", {
      email: "awa@example.com",
      password: "secret1",
      name: "Awa Diop",
      gender: "female",
    });
  });

  it("surfaces the backend's error message", async () => {
    mockSignIn.mockRejectedValue({ data: "Invalid email or password." });

    await expect(
      auth().signInWithPassword({ email: "awa@example.com", password: "wrong1" }),
    ).rejects.toThrow("Invalid email or password.");
  });

  it("hides raw Convex errors behind a fallback", async () => {
    mockSignIn.mockRejectedValue(new Error("[CONVEX A(auth:signIn)] Server Error"));

    const result = await auth().signUp({ email: "a@b.co", password: "secret1", fullName: "Awa" });

    expect(result.error?.message).toBe("Sign up failed. Please try again.");
  });

  it("does not call the backend for a blank name", async () => {
    const result = await auth().signUp({ email: "a@b.co", password: "secret1", fullName: "  " });

    expect(result.error?.message).toBe("Please enter your full name.");
    expect(mockSignIn).not.toHaveBeenCalled();
  });
});

describe("LoginScreen", () => {
  // The first render in a cold cache compiles React Native lazily and has
  // taken more than the 5 s default on CI runners.
  jest.setTimeout(30_000);

  async function submitSignIn() {
    render(
      <AuthProvider>
        <LoginScreen />
      </AuthProvider>,
    );
    fireEvent.changeText(screen.getByPlaceholderText("you@example.com"), "awa@example.com");
    fireEvent.changeText(screen.getByPlaceholderText("••••••••"), "secret1");
    await act(async () => {
      fireEvent.press(screen.getAllByText("Sign In").at(-1)!);
    });
  }

  it("says that a new email creates an account, then opens the app", async () => {
    await submitSignIn();

    expect(screen.getByText("Signing in with a new email creates an account for it.")).toBeTruthy();
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(app)");
  });

  it("stays on the login screen when sign-in fails", async () => {
    mockSignIn.mockRejectedValue({ data: "Invalid email or password." });

    await submitSignIn();

    expect(toast.error).toHaveBeenCalledWith("Invalid email or password.");
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
