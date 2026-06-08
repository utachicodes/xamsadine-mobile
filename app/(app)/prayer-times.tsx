import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { Coordinates, CalculationMethod, PrayerTimes, Prayer } from "adhan";
import { MapPin, RefreshCw, CheckCircle2 } from "lucide-react-native";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

type PrayerName = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

const PRAYER_LABELS: Record<PrayerName, { en: string; fr: string; ar: string }> = {
  fajr:    { en: "Fajr",    fr: "Fajr",    ar: "الفجر" },
  dhuhr:   { en: "Dhuhr",   fr: "Dhouhr",  ar: "الظهر" },
  asr:     { en: "Asr",     fr: "Asr",     ar: "العصر" },
  maghrib: { en: "Maghrib", fr: "Maghrib", ar: "المغرب" },
  isha:    { en: "Isha",    fr: "Isha",    ar: "العشاء" },
};

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
}

function getNextPrayer(times: Record<PrayerName, Date>): PrayerName | null {
  const now = new Date();
  for (const name of ["fajr", "dhuhr", "asr", "maghrib", "isha"] as PrayerName[]) {
    if (times[name] > now) return name;
  }
  return null;
}

export default function PrayerTimesScreen() {
  const { t, language } = useLanguage();
  const [times, setTimes] = useState<Record<PrayerName, Date> | null>(null);
  const [location, setLocation] = useState<{ city: string; lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Tick every minute to update "next prayer" highlight
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { fetchPrayerTimes(); }, []);

  async function fetchPrayerTimes() {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission required for prayer times.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lng } = pos.coords;

      // Reverse geocode for city name
      const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const city = place?.city ?? place?.region ?? "Your Location";
      setLocation({ city, lat, lng });

      const coords = new Coordinates(lat, lng);
      const params = CalculationMethod.MuslimWorldLeague();
      const pt = new PrayerTimes(coords, new Date(), params);

      setTimes({
        fajr: pt.fajr,
        dhuhr: pt.dhuhr,
        asr: pt.asr,
        maghrib: pt.maghrib,
        isha: pt.isha,
      });
    } catch (e: any) {
      setError("Could not load prayer times. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const nextPrayer = times ? getNextPrayer(times) : null;

  const today = new Date();
  const dateStr = today.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Header */}
        <View className="px-5 pt-4 pb-6">
          <Text className="text-2xl font-sans-bold text-foreground mb-1">
            {t({ en: "Prayer Times", fr: "Horaires de prière" })}
          </Text>
          <Text className="text-sm text-muted-foreground font-sans capitalize">{dateStr}</Text>
          {location && (
            <View className="flex-row items-center gap-1.5 mt-2">
              <MapPin size={13} color={Colors.primary} />
              <Text className="text-sm text-primary font-sans-medium">{location.city}</Text>
            </View>
          )}
        </View>

        {loading ? (
          <View className="flex-1 items-center py-16">
            <ActivityIndicator color={Colors.primary} size="large" />
            <Text className="text-muted-foreground font-sans mt-4">
              {t({ en: "Calculating prayer times…", fr: "Calcul des horaires…" })}
            </Text>
          </View>
        ) : error ? (
          <View className="mx-5 bg-white border border-border rounded-2xl p-6 items-center">
            <Text className="text-foreground font-sans-medium text-center mb-4">{error}</Text>
            <TouchableOpacity
              onPress={fetchPrayerTimes}
              className="flex-row items-center gap-2 bg-primary rounded-xl px-5 py-3"
            >
              <RefreshCw size={16} color="white" />
              <Text className="text-white font-sans-semibold">{t({ en: "Retry", fr: "Réessayer" })}</Text>
            </TouchableOpacity>
          </View>
        ) : times ? (
          <View className="px-5 gap-3">
            {(Object.entries(times) as [PrayerName, Date][]).map(([name, time]) => {
              const isNext = name === nextPrayer;
              const isPast = time < currentTime;
              const label = PRAYER_LABELS[name];
              return (
                <View
                  key={name}
                  className={`rounded-2xl px-5 py-4 flex-row items-center justify-between border ${
                    isNext
                      ? "bg-primary border-primary"
                      : "bg-white border-border"
                  }`}
                >
                  <View className="flex-row items-center gap-4">
                    <Text
                      className={`text-xl font-sans ${isNext ? "text-white" : "text-foreground"}`}
                      style={{ fontFamily: "serif" }}
                    >
                      {label.ar}
                    </Text>
                    <View>
                      <Text className={`text-base font-sans-semibold ${isNext ? "text-white" : "text-foreground"}`}>
                        {language === "fr" ? label.fr : label.en}
                      </Text>
                      {isNext && (
                        <Text className="text-white/70 text-xs font-sans">
                          {t({ en: "Next prayer", fr: "Prochaine prière" })}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View className="flex-row items-center gap-2">
                    {isPast && !isNext && (
                      <CheckCircle2 size={14} color={Colors.primary} />
                    )}
                    <Text className={`text-base font-sans-semibold ${isNext ? "text-white" : isPast ? "text-muted-foreground" : "text-foreground"}`}>
                      {formatTime(time)}
                    </Text>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              onPress={fetchPrayerTimes}
              className="flex-row items-center justify-center gap-2 mt-2"
            >
              <RefreshCw size={14} color={Colors.mutedForeground} />
              <Text className="text-muted-foreground font-sans text-sm">
                {t({ en: "Refresh", fr: "Actualiser" })}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
