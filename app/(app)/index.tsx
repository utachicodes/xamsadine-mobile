import { useState } from "react";
import { ScrollView, View, Text, TextInput, TouchableOpacity, ActivityIndicator } from "react-native";
import { useQuery } from "convex/react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  BookOpenText, MessageSquare, Clock, ChevronRight, Star, Flame, Trophy,
  BookMarked, CalendarDays, BookHeart, Calculator, Calendar, Heart,
  Send, ShieldCheck, Coins, MoonStar,
} from "lucide-react-native";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/contexts/auth";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

const RANKS = [
  { name: "Talib", min: 0 },
  { name: "Murid", min: 100 },
  { name: "Bahith", min: 500 },
  { name: "Alim", min: 1000 },
  { name: "Faqih", min: 2500 },
];

function getRank(xp: number) {
  return [...RANKS].reverse().find((r) => xp >= r.min) ?? RANKS[0];
}

export default function DashboardScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const daily = useQuery(api.daily.getDaily);
  const stats = useQuery(api.gamification.myStats);
  const todayQuiz = useQuery(api.quizzes.getTodayQuiz);
  const todayAttempt = useQuery(api.quizzes.getTodaysAttempt);

  const rank = stats ? getRank(stats.xp ?? 0) : RANKS[0];

  const quickActions = [
    { icon: BookOpenText, label: t({ en: "Quran", fr: "Coran" }),      href: "/(app)/quran/index" as const },
    { icon: MessageSquare, label: t({ en: "Council", fr: "Conseil" }), href: "/(app)/chat" as const },
    { icon: Clock, label: t({ en: "Prayer", fr: "Prière" }),           href: "/(app)/prayer-times" as const },
  ];

  // Chat-first: ask the Council before browsing tiles (mirrors the web hero).
  const [askText, setAskText] = useState("");
  const askCouncil = (question: string) => {
    const text = question.trim();
    router.push((text ? `/(app)/chat?q=${encodeURIComponent(text)}` : "/(app)/chat") as never);
  };

  const councilTools = [
    {
      icon: BookOpenText,
      label: t({ en: "Explain verse", fr: "Expliquer un verset" }),
      prompt: t({
        en: "Explain verse 2:255 (Ayat al-Kursi) in simple words",
        fr: "Explique simplement le verset 2:255 (Ayat al-Kursi)",
      }),
    },
    {
      icon: ShieldCheck,
      label: t({ en: "Verify hadith", fr: "Vérifier un hadith" }),
      prompt: t({
        en: "How can I verify the authenticity of the hadith 'Actions are but by intentions'?",
        fr: "Comment vérifier l'authenticité du hadith « Les actes ne valent que par leurs intentions » ?",
      }),
    },
    {
      icon: MoonStar,
      label: t({ en: "Maghrib sunnahs", fr: "Sunnahs du Maghrib" }),
      prompt: t({
        en: "How many sunnah prayers are prayed after Maghrib?",
        fr: "Combien de prières sunnah après le Maghrib ?",
      }),
    },
    {
      icon: Coins,
      label: t({ en: "Zakat nisab", fr: "Seuil de la zakat" }),
      prompt: t({
        en: "What is the zakat nisab today and how is it calculated?",
        fr: "Quel est le seuil (nisab) de la zakat aujourd'hui et comment est-il calculé ?",
      }),
    },
  ];

  const moreActions = [
    { icon: BookMarked,  label: t({ en: "Library", fr: "Bibliothèque" }),  href: "/(app)/library" as const },
    { icon: CalendarDays, label: t({ en: "Events", fr: "Événements" }),    href: "/(app)/events" as const },
    { icon: BookHeart,   label: t({ en: "Journal", fr: "Journal" }),       href: "/(app)/journal" as const },
    { icon: Calculator,  label: t({ en: "Zakat", fr: "Zakat" }),           href: "/(app)/zakat" as const },
    { icon: Calendar,    label: t({ en: "Calendar", fr: "Calendrier" }),   href: "/(app)/calendar" as const },
    { icon: Heart,       label: t({ en: "Cycle", fr: "Cycle" }),           href: "/(app)/period-tracker" as const },
  ];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="px-5 pt-4 pb-6">
          <Text className="text-sm text-muted-foreground font-sans">
            {t({ en: "As-Salamu Alaykum,", fr: "As-Salamu Alaykum," })}
          </Text>
          <Text className="text-2xl font-sans-bold text-foreground">
            {profile?.full_name?.split(" ")[0] ?? t({ en: "Welcome", fr: "Bienvenue" })}
          </Text>
        </View>

        {/* Ask the Council — chat-first entry (question is prefilled in chat) */}
        <View className="mx-5 mb-3 flex-row items-center bg-white border border-border rounded-full pl-4 pr-1.5 py-1.5">
          <TextInput
            value={askText}
            onChangeText={setAskText}
            placeholder={t({ en: "Ask the Council… e.g. Why do we pray?", fr: "Posez une question au Conseil… ex. Pourquoi prier ?" })}
            placeholderTextColor={Colors.placeholder}
            returnKeyType="search"
            onSubmitEditing={() => askCouncil(askText)}
            className="flex-1 text-sm text-foreground"
          />
          <TouchableOpacity
            onPress={() => askCouncil(askText)}
            className="bg-primary rounded-full px-4 py-2.5 flex-row items-center gap-1.5"
          >
            <Send size={14} color="white" />
            <Text className="text-white text-sm font-sans-medium">{t({ en: "Ask", fr: "Demander" })}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        >
          {councilTools.map((tool) => (
            <TouchableOpacity
              key={tool.label}
              onPress={() => askCouncil(tool.prompt)}
              className="flex-row items-center gap-1.5 border border-border bg-white rounded-full px-3.5 py-2"
            >
              <tool.icon size={14} color={Colors.primary} />
              <Text className="text-xs font-sans-medium text-foreground">{tool.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Gamification Card */}
        {stats && (
          <View className="mx-5 mb-5 bg-primary rounded-2xl p-5">
            <View className="flex-row justify-between items-start">
              <View>
                <Text className="text-white/70 text-xs font-sans-medium mb-0.5">{t({ en: "Your Rank", fr: "Votre Rang" })}</Text>
                <Text className="text-white text-xl font-sans-bold">{rank.name}</Text>
              </View>
              <View className="items-end">
                <Text className="text-white/70 text-xs font-sans-medium mb-0.5">XP</Text>
                <Text className="text-white text-xl font-sans-bold">{stats.xp ?? 0}</Text>
              </View>
            </View>
            <View className="flex-row gap-4 mt-4 pt-4 border-t border-white/20">
              <View className="flex-row items-center gap-1.5">
                <Flame size={14} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-sm font-sans">{stats.streak ?? 0} {t({ en: "day streak", fr: "jours de suite" })}</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Trophy size={14} color="rgba(255,255,255,0.8)" />
                <Text className="text-white/80 text-sm font-sans">{stats.quizzesTaken ?? 0} {t({ en: "quizzes", fr: "quiz" })}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View className="px-5 mb-5">
          <Text className="text-base font-sans-semibold text-foreground mb-3">{t({ en: "Quick Actions", fr: "Accès rapide" })}</Text>
          <View className="flex-row gap-3">
            {quickActions.map(({ icon: Icon, label, href }) => (
              <TouchableOpacity
                key={label}
                onPress={() => router.push(href)}
                className="flex-1 bg-white border border-border rounded-xl py-4 items-center gap-2"
              >
                <Icon size={22} color={Colors.primary} />
                <Text className="text-xs font-sans-medium text-foreground">{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* More Actions */}
        <View className="px-5 mb-5">
          <Text className="text-base font-sans-semibold text-foreground mb-3">{t({ en: "Explore", fr: "Explorer" })}</Text>
          <View className="bg-white border border-border rounded-2xl overflow-hidden">
            {moreActions.map(({ icon: Icon, label, href }, i) => (
              <TouchableOpacity
                key={label}
                onPress={() => router.push(href)}
                className={`flex-row items-center px-4 py-4 gap-3 ${i < moreActions.length - 1 ? "border-b border-border/60" : ""}`}
              >
                <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center">
                  <Icon size={16} color={Colors.primary} />
                </View>
                <Text className="flex-1 text-sm font-sans-medium text-foreground">{label}</Text>
                <ChevronRight size={16} color={Colors.mutedForeground} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Daily Content */}
        {daily === undefined ? (
          <View className="mx-5 bg-white border border-border rounded-2xl p-5 items-center">
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : daily ? (
          <View className="mx-5 mb-5">
            <Text className="text-base font-sans-semibold text-foreground mb-3">{t({ en: "Daily Guidance", fr: "Guidance quotidienne" })}</Text>
            <View className="bg-white border border-border rounded-2xl p-5">
              <View className="flex-row items-center gap-2 mb-3">
                <View className="w-7 h-7 rounded-lg bg-emerald-50 items-center justify-center">
                  <Star size={14} color={Colors.primary} />
                </View>
                <Text className="text-xs font-sans-semibold text-primary uppercase tracking-widest">
                  {daily.contentType}
                </Text>
              </View>
              <Text className="text-foreground font-sans text-base leading-relaxed mb-2">{daily.content}</Text>
              {daily.translation && (
                <Text className="text-muted-foreground font-sans text-sm italic leading-relaxed">{daily.translation}</Text>
              )}
              <Text className="text-muted-foreground font-sans text-xs mt-3">— {daily.source}</Text>
            </View>
          </View>
        ) : null}

        {/* Daily Quiz */}
        {todayQuiz && !todayAttempt && (
          <View className="mx-5 mb-5">
            <Text className="text-base font-sans-semibold text-foreground mb-3">{t({ en: "Daily Quiz", fr: "Quiz du jour" })}</Text>
            <TouchableOpacity
              className="bg-white border border-border rounded-2xl p-5"
              onPress={() => router.push("/(app)/quiz")}
            >
              <View className="flex-row justify-between items-center">
                <View className="flex-1 mr-3">
                  <Text className="text-xs font-sans-medium text-primary uppercase tracking-widest mb-1">
                    +{todayQuiz.difficulty === "hard" ? 50 : todayQuiz.difficulty === "medium" ? 25 : 10} XP
                  </Text>
                  <Text className="text-foreground font-sans-medium text-base" numberOfLines={2}>
                    {todayQuiz.question}
                  </Text>
                </View>
                <ChevronRight size={20} color={Colors.mutedForeground} />
              </View>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
