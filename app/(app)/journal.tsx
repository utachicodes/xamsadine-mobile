import { useState } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput, Modal, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import { ChevronLeft, Plus, BookHeart, X } from "lucide-react-native";
import { toast } from "sonner-native";
import { api } from "../../convex/_generated/api";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

const MOODS = [
  { key: "grateful", label: { en: "Grateful", fr: "Reconnaissant" }, emoji: "🤲" },
  { key: "happy", label: { en: "Happy", fr: "Heureux" }, emoji: "😊" },
  { key: "reflective", label: { en: "Reflective", fr: "Méditatif" }, emoji: "🤔" },
  { key: "calm", label: { en: "Calm", fr: "Serein" }, emoji: "😌" },
  { key: "anxious", label: { en: "Anxious", fr: "Anxieux" }, emoji: "😟" },
  { key: "sad", label: { en: "Sad", fr: "Triste" }, emoji: "😢" },
];

export default function JournalScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const entries = useQuery(api.journal.getEntries as any, {});
  const createEntry = useMutation(api.journal.createEntry as any);

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!content.trim()) return;
    setSaving(true);
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      await createEntry({
        title: title.trim() || undefined,
        content: content.trim(),
        mood: mood ?? undefined,
        entryDate: today.getTime(),
        template: "free",
      });
      toast.success(t({ en: "Entry saved.", fr: "Entrée enregistrée." }));
      setShowModal(false);
      setTitle(""); setContent(""); setMood(null);
    } catch {
      toast.error(t({ en: "Failed to save.", fr: "Échec de la sauvegarde." }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-sans-semibold text-foreground flex-1">
          {t({ en: "Journal", fr: "Journal" })}
        </Text>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          className="bg-primary rounded-xl px-3 py-2 flex-row items-center gap-1.5"
        >
          <Plus size={14} color="white" />
          <Text className="text-white font-sans-semibold text-sm">{t({ en: "New", fr: "Nouveau" })}</Text>
        </TouchableOpacity>
      </View>

      {entries === undefined ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(e: any) => e._id}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          ItemSeparatorComponent={() => <View className="h-3" />}
          ListEmptyComponent={
            <View className="items-center py-20">
              <BookHeart size={40} color={Colors.mutedForeground} />
              <Text className="text-muted-foreground font-sans mt-3 text-center">
                {t({ en: "Your journal is empty.\nStart writing today.", fr: "Votre journal est vide.\nCommencez à écrire." })}
              </Text>
            </View>
          }
          renderItem={({ item }: { item: any }) => {
            const moodData = MOODS.find((m) => m.key === item.mood);
            const dateStr = new Date(item.entryDate).toLocaleDateString(undefined, {
              month: "short", day: "numeric", year: "numeric",
            });
            return (
              <View className="bg-white border border-border rounded-2xl p-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs text-muted-foreground font-sans">{dateStr}</Text>
                  {moodData && (
                    <Text className="text-base">{moodData.emoji}</Text>
                  )}
                </View>
                {item.title && (
                  <Text className="text-base font-sans-semibold text-foreground mb-1">{item.title}</Text>
                )}
                <Text className="text-sm text-muted-foreground font-sans leading-5" numberOfLines={3}>
                  {item.content}
                </Text>
              </View>
            );
          }}
        />
      )}

      {/* New entry modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView className="flex-1 bg-background">
          <View className="flex-row items-center px-4 py-3 border-b border-border">
            <TouchableOpacity onPress={() => setShowModal(false)} className="mr-3 p-1">
              <X size={22} color={Colors.foreground} />
            </TouchableOpacity>
            <Text className="text-lg font-sans-semibold text-foreground flex-1">
              {t({ en: "New Entry", fr: "Nouvelle entrée" })}
            </Text>
            <TouchableOpacity
              onPress={handleSave}
              disabled={!content.trim() || saving}
              className={`rounded-xl px-4 py-2 ${content.trim() ? "bg-primary" : "bg-muted"}`}
            >
              <Text className={`font-sans-semibold text-sm ${content.trim() ? "text-white" : "text-muted-foreground"}`}>
                {saving ? t({ en: "Saving…", fr: "Enregistrement…" }) : t({ en: "Save", fr: "Enregistrer" })}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 px-5 pt-5" keyboardShouldPersistTaps="handled">
            <TextInput
              className="text-xl font-sans-semibold text-foreground mb-4 border-b border-border pb-3"
              placeholder={t({ en: "Title (optional)", fr: "Titre (optionnel)" })}
              placeholderTextColor={Colors.placeholder}
              value={title}
              onChangeText={setTitle}
            />

            {/* Mood selector */}
            <Text className="text-sm font-sans-medium text-muted-foreground mb-2">
              {t({ en: "How are you feeling?", fr: "Comment vous sentez-vous ?" })}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
              <View className="flex-row gap-2">
                {MOODS.map((m) => (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setMood(mood === m.key ? null : m.key)}
                    className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
                      mood === m.key ? "border-primary bg-primary/10" : "border-border bg-white"
                    }`}
                  >
                    <Text className="text-base">{m.emoji}</Text>
                    <Text className={`text-xs font-sans-medium ${mood === m.key ? "text-primary" : "text-muted-foreground"}`}>
                      {t(m.label)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextInput
              className="text-base font-sans text-foreground leading-6"
              placeholder={t({ en: "Write your thoughts, reflections, du'a…", fr: "Vos pensées, réflexions, doua…" })}
              placeholderTextColor={Colors.placeholder}
              multiline
              value={content}
              onChangeText={setContent}
              style={{ minHeight: 240, textAlignVertical: "top" }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
