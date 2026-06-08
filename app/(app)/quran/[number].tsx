import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { ChevronLeft, ExternalLink } from "lucide-react-native";
import { SURAHS } from "@/constants/surahs";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

interface Ayah {
  number: number;
  text: string;
  translation: string;
  numberInSurah: number;
}

export default function SurahScreen() {
  const { number } = useLocalSearchParams<{ number: string }>();
  const router = useRouter();
  const { t } = useLanguage();

  const surahNum = parseInt(number ?? "1", 10);
  const surah = SURAHS.find((s) => s.number === surahNum);

  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAyahs();
  }, [surahNum]);

  async function loadAyahs() {
    setLoading(true);
    setError(null);
    try {
      // Fetch Arabic text
      const arRes = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}`);
      const arData = await arRes.json();
      // Fetch English translation (Sahih International)
      const enRes = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/en.sahih`);
      const enData = await enRes.json();

      if (arData.code !== 200 || enData.code !== 200) {
        setError("Failed to load ayahs.");
        return;
      }

      const merged: Ayah[] = arData.data.ayahs.map((a: any, i: number) => ({
        number: a.number,
        numberInSurah: a.numberInSurah,
        text: a.text,
        translation: enData.data.ayahs[i]?.text ?? "",
      }));
      setAyahs(merged);
    } catch {
      setError(t({ en: "Could not load ayahs. Check your connection.", fr: "Impossible de charger les versets." }));
    } finally {
      setLoading(false);
    }
  }

  if (!surah) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <Text className="text-foreground font-sans">Surah not found.</Text>
      </SafeAreaView>
    );
  }

  const hasBismillah = surahNum !== 1 && surahNum !== 9;

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-sans-semibold text-foreground">{surah.transliterationEn}</Text>
          <Text className="text-xs text-muted-foreground font-sans">
            {surah.totalVerses} {t({ en: "verses", fr: "versets" })} · {surah.revelationPlace === "makkah" ? "Makkah" : "Madinah"}
          </Text>
        </View>
        <Text className="text-2xl text-foreground" style={{ fontFamily: "serif" }}>{surah.nameAr}</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text className="text-muted-foreground font-sans">
            {t({ en: "Loading ayahs…", fr: "Chargement des versets…" })}
          </Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8 gap-4">
          <Text className="text-foreground font-sans-medium text-center">{error}</Text>
          <TouchableOpacity onPress={loadAyahs} className="bg-primary rounded-xl px-6 py-3">
            <Text className="text-white font-sans-semibold">{t({ en: "Retry", fr: "Réessayer" })}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={ayahs}
          keyExtractor={(a) => String(a.number)}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, paddingTop: 16 }}
          ListHeaderComponent={
            hasBismillah ? (
              <Text
                className="text-2xl text-center text-foreground mb-6"
                style={{ fontFamily: "serif", lineHeight: 48 }}
              >
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </Text>
            ) : null
          }
          ItemSeparatorComponent={() => <View className="h-px bg-border/40 my-3" />}
          renderItem={({ item }) => (
            <View className="py-2">
              {/* Arabic text */}
              <View className="flex-row items-start justify-between mb-3">
                <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mt-1 flex-shrink-0">
                  <Text className="text-primary text-xs font-sans-semibold">{item.numberInSurah}</Text>
                </View>
                <Text
                  className="flex-1 text-right text-xl text-foreground ml-4"
                  style={{ fontFamily: "serif", lineHeight: 40, writingDirection: "rtl" }}
                >
                  {item.text}
                </Text>
              </View>
              {/* Translation */}
              <Text className="text-sm text-muted-foreground font-sans leading-5 pl-10">{item.translation}</Text>
            </View>
          )}
          ListFooterComponent={
            <TouchableOpacity
              onPress={() => Linking.openURL(`https://quran.com/${surahNum}`)}
              className="flex-row items-center justify-center gap-2 mt-6 py-3"
            >
              <ExternalLink size={14} color={Colors.mutedForeground} />
              <Text className="text-muted-foreground font-sans text-sm">
                {t({ en: "Open on Quran.com", fr: "Ouvrir sur Quran.com" })}
              </Text>
            </TouchableOpacity>
          }
        />
      )}
    </SafeAreaView>
  );
}
