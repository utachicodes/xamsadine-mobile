import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, Switch, Alert, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import * as Notifications from "expo-notifications";
import * as Location from "expo-location";
import * as Device from "expo-device";
import { Bell, Globe, User, LogOut, ChevronRight, CheckCircle2, MapPin } from "lucide-react-native";
import { toast } from "sonner-native";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/contexts/auth";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";
import { savePushTokenToConvex } from "@/lib/notifications";

export default function SettingsScreen() {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [notifGranted, setNotifGranted] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [locating, setLocating] = useState(false);

  const notifSettings = useQuery(api.notifications.getMySettings as any);
  const saveSettings = useMutation(api.notifications.saveSettings as any);

  useEffect(() => {
    Notifications.getPermissionsAsync().then(({ status }) => {
      setNotifGranted(status === "granted");
    });
  }, []);

  async function handleEnableNotifications() {
    if (!Device.isDevice) {
      Alert.alert(t({ en: "Physical device required for push notifications.", fr: "Un appareil physique est requis." }));
      return;
    }
    setRegistering(true);
    try {
      const { status: existing } = await Notifications.getPermissionsAsync();
      let finalStatus = existing;
      if (existing !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        toast.error(t({ en: "Permission denied. Enable notifications in Settings.", fr: "Permission refusée. Activez dans Réglages." }));
        return;
      }
      setNotifGranted(true);
      await savePushTokenToConvex();
      toast.success(t({ en: "Notifications enabled!", fr: "Notifications activées !" }));
    } catch {
      toast.error(t({ en: "Failed to enable notifications.", fr: "Impossible d'activer les notifications." }));
    } finally {
      setRegistering(false);
    }
  }

  async function handleSetLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.error(t({ en: "Location permission denied.", fr: "Permission de localisation refusée." }));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      // Detect timezone from device
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      await saveSettings({
        latitude,
        longitude,
        timezone,
        prayerEnabled: true,
        fajrEnabled: true,
        dhuhrEnabled: true,
        asrEnabled: true,
        maghribEnabled: true,
        ishaEnabled: true,
      } as any);
      toast.success(t({ en: "Location saved. Prayer notifications active.", fr: "Localisation enregistrée. Prières activées." }));
    } catch {
      toast.error(t({ en: "Could not get location.", fr: "Impossible d'obtenir la localisation." }));
    } finally {
      setLocating(false);
    }
  }

  async function togglePrayerNotif(value: boolean) {
    try {
      await saveSettings({ prayerEnabled: value } as any);
      toast.success(t({ en: "Saved.", fr: "Enregistré." }));
    } catch {
      toast.error(t({ en: "Failed to save.", fr: "Erreur lors de la sauvegarde." }));
    }
  }

  async function toggleQuranNotif(value: boolean) {
    try { await saveSettings({ quranEnabled: value } as any); } catch {}
  }

  async function toggleDailyNotif(value: boolean) {
    try { await saveSettings({ dailyContentEnabled: value } as any); } catch {}
  }

  async function handleSignOut() {
    Alert.alert(
      t({ en: "Sign Out", fr: "Déconnexion" }),
      t({ en: "Are you sure you want to sign out?", fr: "Êtes-vous sûr de vouloir vous déconnecter ?" }),
      [
        { text: t({ en: "Cancel", fr: "Annuler" }), style: "cancel" },
        {
          text: t({ en: "Sign Out", fr: "Déconnecter" }),
          style: "destructive",
          onPress: async () => { await signOut(); router.replace("/(auth)/login"); },
        },
      ]
    );
  }

  const hasLocation = !!(notifSettings as any)?.latitude;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View className="mb-5">
      <Text className="text-xs font-sans-semibold uppercase tracking-widest text-muted-foreground px-5 mb-2">{title}</Text>
      <View className="bg-white border border-border mx-4 rounded-2xl overflow-hidden">{children}</View>
    </View>
  );

  const Row = ({
    icon: Icon, label, subtitle, right, onPress, border = true, iconBg,
  }: {
    icon: any; label: string; subtitle?: string;
    right?: React.ReactNode; onPress?: () => void; border?: boolean; iconBg?: string;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      className={`flex-row items-center px-4 py-4 gap-3 ${border ? "border-b border-border/60" : ""}`}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <View className={`w-8 h-8 rounded-lg items-center justify-center ${iconBg ?? "bg-emerald-50"}`}>
        <Icon size={16} color={Colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-sans-medium text-foreground">{label}</Text>
        {subtitle && <Text className="text-xs text-muted-foreground font-sans mt-0.5" numberOfLines={1}>{subtitle}</Text>}
      </View>
      {right ?? (onPress ? <ChevronRight size={16} color={Colors.mutedForeground} /> : null)}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View className="px-5 pt-4 pb-6">
          <Text className="text-2xl font-sans-bold text-foreground">{t({ en: "Settings", fr: "Paramètres" })}</Text>
          {profile && <Text className="text-sm text-muted-foreground font-sans mt-0.5">{profile.email}</Text>}
        </View>

        {/* Account */}
        <Section title={t({ en: "Account", fr: "Compte" })}>
          <Row icon={User} label={t({ en: "Profile", fr: "Profil" })} onPress={() => router.push("/(app)/profile")} />
          <Row
            icon={Globe}
            label={t({ en: "Language", fr: "Langue" })}
            border={false}
            right={
              <View className="flex-row gap-2">
                {(["en", "fr", "ar"] as const).map((l) => (
                  <TouchableOpacity
                    key={l}
                    onPress={() => setLanguage(l)}
                    className={`px-3 py-1.5 rounded-lg border ${language === l ? "border-primary bg-primary/10" : "border-border"}`}
                  >
                    <Text className={`text-xs font-sans-semibold ${language === l ? "text-primary" : "text-muted-foreground"}`}>
                      {l.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            }
          />
        </Section>

        {/* Notifications */}
        <Section title={t({ en: "Notifications", fr: "Notifications" })}>
          {/* Push permission row */}
          <Row
            icon={Bell}
            label={t({ en: "Push Notifications", fr: "Notifications push" })}
            subtitle={notifGranted
              ? t({ en: "Enabled", fr: "Activées" })
              : registering
                ? t({ en: "Enabling…", fr: "Activation…" })
                : t({ en: "Tap to enable", fr: "Appuyez pour activer" })}
            border={notifGranted}
            onPress={notifGranted ? undefined : handleEnableNotifications}
            right={notifGranted
              ? <CheckCircle2 size={18} color={Colors.primary} />
              : registering
                ? <ActivityIndicator size="small" color={Colors.primary} />
                : undefined}
          />

          {notifGranted && (
            <>
              {/* Prayer times — requires location */}
              <Row
                icon={MapPin}
                label={t({ en: "Prayer Time Alerts", fr: "Alertes prière" })}
                subtitle={hasLocation
                  ? t({ en: "Location set — prayers active", fr: "Localisation définie — prières actives" })
                  : t({ en: "Tap to set your location", fr: "Appuyez pour définir votre position" })}
                border
                onPress={locating ? undefined : handleSetLocation}
                right={locating
                  ? <ActivityIndicator size="small" color={Colors.primary} />
                  : hasLocation
                    ? (
                      <View className="flex-row items-center gap-2">
                        <Switch
                          value={!!(notifSettings as any)?.prayerEnabled}
                          onValueChange={togglePrayerNotif}
                          trackColor={{ true: Colors.primary }}
                          thumbColor="white"
                        />
                      </View>
                    )
                    : <ChevronRight size={16} color={Colors.mutedForeground} />}
              />

              {/* Quran reminder */}
              <Row
                icon={Bell}
                label={t({ en: "Quran Reminder", fr: "Rappel Coran" })}
                subtitle="10:00 AM"
                border
                right={
                  <Switch
                    value={(notifSettings as any)?.quranEnabled !== false}
                    onValueChange={toggleQuranNotif}
                    trackColor={{ true: Colors.primary }}
                    thumbColor="white"
                  />
                }
              />

              {/* Daily content */}
              <Row
                icon={Bell}
                label={t({ en: "Daily Content", fr: "Contenu quotidien" })}
                subtitle="10:00 PM"
                border={false}
                right={
                  <Switch
                    value={(notifSettings as any)?.dailyContentEnabled !== false}
                    onValueChange={toggleDailyNotif}
                    trackColor={{ true: Colors.primary }}
                    thumbColor="white"
                  />
                }
              />
            </>
          )}
        </Section>

        {/* Sign Out */}
        <View className="px-4">
          <TouchableOpacity
            onPress={handleSignOut}
            className="bg-white border border-border rounded-2xl py-4 items-center"
          >
            <View className="flex-row items-center gap-2">
              <LogOut size={16} color={Colors.destructive} />
              <Text className="text-destructive font-sans-semibold text-base">
                {t({ en: "Sign Out", fr: "Déconnexion" })}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
