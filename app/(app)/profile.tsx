import { View, Text, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useMutation } from "convex/react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft } from "lucide-react-native";
import { toast } from "sonner-native";
import { api } from "../../convex/_generated/api";
import { useAuth, type Gender } from "@/contexts/auth";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

const schema = z.object({ fullName: z.string().min(2, "Name too short") });

export default function ProfileScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const updateProfile = useMutation(api.users.updateProfile);
  const updateGender = useMutation(api.users.updateGender);

  const form = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: profile?.full_name ?? "" } });

  async function onSubmit({ fullName }: { fullName: string }) {
    try {
      await updateProfile({ fullName });
      toast.success(t({ en: "Profile updated.", fr: "Profil mis à jour." }));
    } catch {
      toast.error(t({ en: "Failed to update.", fr: "Échec de la mise à jour." }));
    }
  }

  async function handleGender(g: Gender) {
    try {
      await updateGender({ gender: g });
      toast.success(t({ en: "Saved.", fr: "Enregistré." }));
    } catch {}
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-sans-semibold text-foreground">{t({ en: "Profile", fr: "Profil" })}</Text>
      </View>

      <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 40 }}>
        <Controller
          control={form.control}
          name="fullName"
          render={({ field, fieldState }) => (
            <View className="mb-5">
              <Text className="text-sm font-sans-medium text-foreground mb-1.5">{t({ en: "Full Name", fr: "Nom complet" })}</Text>
              <TextInput
                className={`bg-white border rounded-xl px-4 py-3 text-foreground font-sans text-base ${fieldState.error ? "border-destructive" : "border-border"}`}
                value={field.value}
                onChangeText={field.onChange}
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="words"
              />
              {fieldState.error && <Text className="text-destructive text-xs mt-1">{fieldState.error.message}</Text>}
            </View>
          )}
        />

        <View className="mb-6">
          <Text className="text-sm font-sans-medium text-foreground mb-1.5">{t({ en: "I identify as…", fr: "Je suis…" })}</Text>
          <View className="flex-row gap-3">
            {(["male", "female"] as Gender[]).map((g) => (
              <TouchableOpacity
                key={g}
                onPress={() => handleGender(g)}
                className={`flex-1 py-3 rounded-xl border-2 items-center ${profile?.gender === g ? "border-primary bg-primary/10" : "border-border"}`}
              >
                <Text className={`font-sans-medium ${profile?.gender === g ? "text-primary" : "text-muted-foreground"}`}>
                  {g === "male" ? t({ en: "Male", fr: "Homme" }) : t({ en: "Female", fr: "Femme" })}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          onPress={form.handleSubmit(onSubmit)}
          className="bg-primary rounded-xl py-4 items-center"
        >
          <Text className="text-white font-sans-semibold text-base">{t({ en: "Save Changes", fr: "Enregistrer" })}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
