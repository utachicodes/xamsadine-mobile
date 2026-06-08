import { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput, Linking, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "convex/react";
import { ChevronLeft, Search, Download, BookOpen } from "lucide-react-native";
import { api } from "../../convex/_generated/api";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

export default function LibraryScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const books = useQuery(api.library.list as any, {});

  const filtered = (books ?? []).filter((b: any) =>
    b.title.toLowerCase().includes(query.toLowerCase()) ||
    b.author.toLowerCase().includes(query.toLowerCase())
  );

  function handleDownload(book: any) {
    if (book.fileUrl) {
      Linking.openURL(book.fileUrl);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-sans-semibold text-foreground flex-1">
          {t({ en: "Library", fr: "Bibliothèque" })}
        </Text>
      </View>

      <View className="px-5 pt-4 pb-3">
        <View className="flex-row items-center bg-white border border-border rounded-xl px-4 gap-2">
          <Search size={16} color={Colors.mutedForeground} />
          <TextInput
            className="flex-1 py-3 text-foreground font-sans text-base"
            placeholder={t({ en: "Search books…", fr: "Rechercher des livres…" })}
            placeholderTextColor={Colors.placeholder}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>

      {books === undefined ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(b: any) => b._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          ItemSeparatorComponent={() => <View className="h-3" />}
          ListEmptyComponent={
            <View className="items-center py-16">
              <BookOpen size={40} color={Colors.mutedForeground} />
              <Text className="text-muted-foreground font-sans mt-3">
                {t({ en: "No books found.", fr: "Aucun livre trouvé." })}
              </Text>
            </View>
          }
          renderItem={({ item }: { item: any }) => (
            <View className="bg-white border border-border rounded-2xl p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-base font-sans-semibold text-foreground mb-0.5">{item.title}</Text>
                  <Text className="text-sm text-muted-foreground font-sans">{item.author}</Text>
                  <View className="flex-row gap-2 mt-2">
                    <View className="bg-primary/10 rounded-lg px-2 py-0.5">
                      <Text className="text-primary text-xs font-sans-medium">{item.category}</Text>
                    </View>
                    <View className="bg-muted rounded-lg px-2 py-0.5">
                      <Text className="text-muted-foreground text-xs font-sans">{item.language?.toUpperCase()}</Text>
                    </View>
                    {item.premium && (
                      <View className="bg-amber-100 rounded-lg px-2 py-0.5">
                        <Text className="text-amber-700 text-xs font-sans-medium">Premium</Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-xs text-muted-foreground font-sans mt-1.5" numberOfLines={2}>
                    {item.description}
                  </Text>
                </View>
              </View>
              {item.fileUrl && (
                <TouchableOpacity
                  onPress={() => handleDownload(item)}
                  className="flex-row items-center gap-2 mt-3 bg-primary/10 rounded-xl py-2.5 px-4"
                >
                  <Download size={14} color={Colors.primary} />
                  <Text className="text-primary font-sans-medium text-sm">
                    {t({ en: "Download", fr: "Télécharger" })}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
