import { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Search } from "lucide-react-native";
import { SURAHS } from "@/constants/surahs";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

export default function QuranScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [query, setQuery] = useState("");

  const filtered = SURAHS.filter((s) =>
    s.transliterationEn.toLowerCase().includes(query.toLowerCase()) ||
    s.nameAr.includes(query) ||
    String(s.number).includes(query)
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-4 pb-4">
        <Text className="text-2xl font-sans-bold text-foreground mb-4">{t({ en: "The Holy Quran", fr: "Le Saint Coran" })}</Text>
        <View className="flex-row items-center bg-white border border-border rounded-xl px-4 gap-2">
          <Search size={16} color={Colors.mutedForeground} />
          <TextInput
            className="flex-1 py-3 text-foreground font-sans text-base"
            placeholder={t({ en: "Search surah…", fr: "Rechercher une sourate…" })}
            placeholderTextColor={Colors.placeholder}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View className="h-px bg-border/60 mx-2" />}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => router.push({ pathname: "/(app)/quran/[number]", params: { number: item.number } })}
            className="flex-row items-center py-4 gap-4"
          >
            <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center flex-shrink-0">
              <Text className="text-primary font-sans-semibold text-sm">{item.number}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-sans-semibold text-foreground">{item.transliterationEn}</Text>
              <Text className="text-xs text-muted-foreground font-sans mt-0.5">
                {item.totalVerses} {t({ en: "verses", fr: "versets" })} · {item.revelationPlace === "makkah" ? "Makkah" : "Madinah"}
              </Text>
            </View>
            <Text className="text-lg text-foreground" style={{ fontFamily: "serif" }}>{item.nameAr}</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}
