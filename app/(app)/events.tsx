import { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { ChevronLeft, Calendar, MapPin, Users } from "lucide-react-native";
import { toast } from "sonner-native";
import { api } from "../../convex/_generated/api";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

export default function EventsScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const events = useQuery(api.events.list as any, {});
  const register = useMutation(api.events.register as any);
  const [registering, setRegistering] = useState<string | null>(null);

  async function handleRegister(eventId: string) {
    setRegistering(eventId);
    try {
      await register({ eventId });
      toast.success(t({ en: "Registered successfully!", fr: "Inscription réussie !" }));
    } catch {
      toast.error(t({ en: "Failed to register.", fr: "Échec de l'inscription." }));
    } finally {
      setRegistering(null);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-sans-semibold text-foreground flex-1">
          {t({ en: "Events", fr: "Événements" })}
        </Text>
      </View>

      {events === undefined ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(e: any) => e._id}
          contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Calendar size={40} color={Colors.mutedForeground} />
              <Text className="text-muted-foreground font-sans mt-3">
                {t({ en: "No upcoming events.", fr: "Aucun événement à venir." })}
              </Text>
            </View>
          }
          renderItem={({ item }: { item: any }) => {
            const dateStr = new Date(item.date).toLocaleDateString(undefined, {
              weekday: "short", month: "short", day: "numeric", year: "numeric",
            });
            const isFull = item.registered >= item.capacity;
            return (
              <View className="bg-white border border-border rounded-2xl p-5">
                <Text className="text-base font-sans-semibold text-foreground mb-1">{item.title}</Text>
                <Text className="text-sm text-muted-foreground font-sans mb-3" numberOfLines={2}>
                  {item.description}
                </Text>
                <View className="gap-1.5 mb-4">
                  <View className="flex-row items-center gap-2">
                    <Calendar size={13} color={Colors.primary} />
                    <Text className="text-sm text-muted-foreground font-sans">{dateStr}</Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <MapPin size={13} color={Colors.primary} />
                    <Text className="text-sm text-muted-foreground font-sans">{item.location}</Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Users size={13} color={Colors.primary} />
                    <Text className="text-sm text-muted-foreground font-sans">
                      {item.registered}/{item.capacity} {t({ en: "registered", fr: "inscrits" })}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleRegister(item._id)}
                  disabled={isFull || registering === item._id}
                  className={`rounded-xl py-2.5 items-center ${isFull ? "bg-muted" : "bg-primary"}`}
                >
                  <Text className={`font-sans-semibold text-sm ${isFull ? "text-muted-foreground" : "text-white"}`}>
                    {isFull
                      ? t({ en: "Full", fr: "Complet" })
                      : registering === item._id
                        ? t({ en: "Registering…", fr: "Inscription…" })
                        : t({ en: "Register", fr: "S'inscrire" })}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
