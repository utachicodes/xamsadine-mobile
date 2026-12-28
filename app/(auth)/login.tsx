import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { SafeAreaView } from "react-native-safe-area-context";
import { Eye, EyeOff } from "lucide-react-native";
import { toast } from "sonner-native";
import { useAuth } from "@/contexts/auth";
import { Colors } from "@/constants/colors";

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signUpSchema = signInSchema.extend({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  gender: z.enum(["male", "female"]).optional(),
});

type SignUpForm = z.infer<typeof signUpSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithPassword, signUp } = useAuth();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<SignUpForm>({
    resolver: zodResolver(mode === "signIn" ? signInSchema : signUpSchema),
    defaultValues: { email: "", password: "", fullName: "", gender: undefined },
  });

  async function onSubmit(data: SignUpForm) {
    setLoading(true);
    try {
      if (mode === "signIn") {
        await signInWithPassword({ email: data.email, password: data.password });
        router.replace("/(app)");
      } else {
        const result = await signUp({
          email: data.email,
          password: data.password,
          fullName: data.fullName,
          gender: data.gender,
        });
        if (result.error) {
          toast.error(result.error.message);
          return;
        }
        router.replace("/(app)");
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 pt-12 pb-8">
            {/* Header */}
            <View className="items-center mb-10">
              <Text className="text-3xl font-sans-bold text-primary mb-2">XamSaDine</Text>
              <Text className="text-base text-muted-foreground text-center">
                {mode === "signIn" ? "Sign in to your account" : "Create your account"}
              </Text>
            </View>

            {/* Mode Toggle */}
            <View className="flex-row bg-muted rounded-xl p-1 mb-8">
              {(["signIn", "signUp"] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => { setMode(m); form.reset(); }}
                  className={`flex-1 py-2 rounded-lg items-center ${mode === m ? "bg-white shadow-sm" : ""}`}
                >
                  <Text className={`font-sans-medium text-sm ${mode === m ? "text-primary" : "text-muted-foreground"}`}>
                    {m === "signIn" ? "Sign In" : "Sign Up"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Full Name (sign up only) */}
            {mode === "signUp" && (
              <Controller
                control={form.control}
                name="fullName"
                render={({ field, fieldState }) => (
                  <View className="mb-4">
                    <Text className="text-sm font-sans-medium text-foreground mb-1.5">Full Name</Text>
                    <TextInput
                      className={`bg-white border rounded-xl px-4 py-3 text-foreground font-sans text-base ${fieldState.error ? "border-destructive" : "border-border"}`}
                      placeholder="Your full name"
                      placeholderTextColor={Colors.placeholder}
                      value={field.value}
                      onChangeText={field.onChange}
                      autoCapitalize="words"
                    />
                    {fieldState.error && (
                      <Text className="text-destructive text-xs mt-1">{fieldState.error.message}</Text>
                    )}
                  </View>
                )}
              />
            )}

            {/* Email */}
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <View className="mb-4">
                  <Text className="text-sm font-sans-medium text-foreground mb-1.5">Email</Text>
                  <TextInput
                    className={`bg-white border rounded-xl px-4 py-3 text-foreground font-sans text-base ${fieldState.error ? "border-destructive" : "border-border"}`}
                    placeholder="you@example.com"
                    placeholderTextColor={Colors.placeholder}
                    value={field.value}
                    onChangeText={field.onChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                  {fieldState.error && (
                    <Text className="text-destructive text-xs mt-1">{fieldState.error.message}</Text>
                  )}
                </View>
              )}
            />

            {/* Password */}
            <Controller
              control={form.control}
              name="password"
              render={({ field, fieldState }) => (
                <View className="mb-4">
                  <Text className="text-sm font-sans-medium text-foreground mb-1.5">Password</Text>
                  <View className="relative">
                    <TextInput
                      className={`bg-white border rounded-xl px-4 py-3 pr-12 text-foreground font-sans text-base ${fieldState.error ? "border-destructive" : "border-border"}`}
                      placeholder="••••••••"
                      placeholderTextColor={Colors.placeholder}
                      value={field.value}
                      onChangeText={field.onChange}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-3"
                    >
                      {showPassword
                        ? <EyeOff size={20} color={Colors.mutedForeground} />
                        : <Eye size={20} color={Colors.mutedForeground} />}
                    </TouchableOpacity>
                  </View>
                  {fieldState.error && (
                    <Text className="text-destructive text-xs mt-1">{fieldState.error.message}</Text>
                  )}
                </View>
              )}
            />

            {/* Gender (sign up only) */}
            {mode === "signUp" && (
              <Controller
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <View className="mb-6">
                    <Text className="text-sm font-sans-medium text-foreground mb-1.5">I identify as…</Text>
                    <View className="flex-row gap-3">
                      {(["male", "female"] as const).map((g) => (
                        <TouchableOpacity
                          key={g}
                          onPress={() => field.onChange(g)}
                          className={`flex-1 py-3 rounded-xl border-2 items-center ${field.value === g ? "border-primary bg-primary/10" : "border-border"}`}
                        >
                          <Text className={`font-sans-medium ${field.value === g ? "text-primary" : "text-muted-foreground"}`}>
                            {g === "male" ? "Male" : "Female"}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}
              />
            )}

            {mode === "signIn" && (
              <Text className="text-xs text-muted-foreground font-sans">
                Signing in with a new email creates an account for it.
              </Text>
            )}

            {/* Submit */}
            <TouchableOpacity
              onPress={form.handleSubmit(onSubmit)}
              disabled={loading}
              className="bg-primary rounded-xl py-4 items-center mt-2"
              style={{ opacity: loading ? 0.7 : 1 }}
            >
              {loading
                ? <ActivityIndicator color="white" />
                : <Text className="text-white font-sans-semibold text-base">
                    {mode === "signIn" ? "Sign In" : "Create Account"}
                  </Text>
              }
            </TouchableOpacity>

            {/* Guest entry (#4 parity with web): capped anonymous chat */}
            <TouchableOpacity
              onPress={() => router.push("/guest-chat" as never)}
              className="rounded-xl py-3 items-center"
            >
              <Text className="text-primary font-sans-semibold text-sm">Continue as guest</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
