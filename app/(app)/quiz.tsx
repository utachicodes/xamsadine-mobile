import { useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, ChevronLeft, Star, Trophy, X } from "lucide-react-native";
import { api } from "../../convex/_generated/api";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

// Mirrors the XP awarded by submitAnswer in the web app's
// convex/quizzes.ts (source of truth) — display only, the server decides.
function xpForDifficulty(difficulty: string): number {
  return difficulty === "hard" ? 50 : difficulty === "medium" ? 25 : 10;
}

export default function QuizScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const todayQuiz = useQuery(api.quizzes.getTodayQuiz, {});
  const todayAttempt = useQuery(api.quizzes.getTodaysAttempt, {});
  const submitAnswer = useMutation(api.quizzes.submitAnswer);
  type SubmitResult = Awaited<ReturnType<typeof submitAnswer>>;

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Result already submitted this session, else today's persisted attempt
  // (revisit). correctIndex/explanation come from the submit response; on
  // revisit they come from getTodaysAttempt (post-answer reveal — the
  // backend strips correctIndex from getTodayQuiz pre-answer).
  // Transitional fallback to todayQuiz.* until that backend deploys
  // (CONVEX_DEPLOYMENT missing locally); drop it after deploy.
  const completed = result ?? (todayAttempt && todayQuiz
    ? {
        correct: todayAttempt.correct,
        xpEarned: todayAttempt.xpEarned,
        correctIndex: todayAttempt.correctIndex ?? todayQuiz.correctIndex,
        explanation: todayAttempt.explanation ?? todayQuiz.explanation,
      }
    : null);
  const answeredIndex = result ? selectedIndex : todayAttempt?.selectedIndex ?? null;

  const isLoading = todayQuiz === undefined || (todayQuiz !== null && todayAttempt === undefined);

  async function handleSubmit() {
    if (selectedIndex === null || !todayQuiz || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitAnswer({ quizId: todayQuiz._id, selectedIndex });
      setResult(res);
    } catch {
      setError(t({ en: "Could not submit your answer. Please try again.", fr: "Impossible d’envoyer votre réponse. Réessayez." }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-sans-semibold text-foreground">
            {t({ en: "Daily Quiz", fr: "Quiz du jour" })}
          </Text>
          <Text className="text-xs text-muted-foreground font-sans">
            {t({ en: "One question a day", fr: "Une question par jour" })}
          </Text>
        </View>
        <Trophy size={20} color={Colors.primary} />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : !todayQuiz ? (
        <View className="flex-1 items-center justify-center px-8">
          <Star size={40} color={Colors.mutedForeground} />
          <Text className="text-base font-sans-semibold text-foreground mt-4 text-center">
            {t({ en: "No quiz available today", fr: "Aucun quiz disponible aujourd’hui" })}
          </Text>
          <Text className="text-sm text-muted-foreground font-sans mt-2 text-center">
            {t({ en: "Check back tomorrow for a new question.", fr: "Revenez demain pour une nouvelle question." })}
          </Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-5 pt-5" contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="flex-row items-center gap-2 mb-1">
            <Text className="text-xs font-sans-semibold text-primary uppercase tracking-widest">
              {todayQuiz.category}
            </Text>
            <Text className="text-xs font-sans-medium text-muted-foreground">
              {new Date(todayQuiz.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            </Text>
          </View>

          <Text className="text-xl font-sans-semibold text-foreground leading-8 mb-2">
            {todayQuiz.question}
          </Text>
          <Text className="text-xs font-sans-medium text-muted-foreground mb-5">
            {todayQuiz.difficulty} · +{xpForDifficulty(todayQuiz.difficulty)} XP
          </Text>

          <View className="gap-3 mb-5">
            {todayQuiz.options.map((option: string, index: number) => {
              const isSelected = index === selectedIndex || index === answeredIndex;
              const isCorrectAnswer = completed !== null && index === completed.correctIndex;
              const isWrongPick = completed !== null && isSelected && !completed.correct;

              const rowClass = isCorrectAnswer
                ? "border-primary bg-primary/10"
                : isWrongPick
                  ? "border-destructive bg-destructive/10"
                  : isSelected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-white";

              const content = (
                <>
                  <View
                    className={`w-6 h-6 rounded-full border items-center justify-center mr-3 ${
                      isSelected || isCorrectAnswer ? "border-primary bg-primary" : "border-border bg-white"
                    }`}
                  >
                    {isCorrectAnswer ? (
                      <CheckCircle2 size={14} color="white" />
                    ) : isWrongPick ? (
                      <X size={14} color="white" />
                    ) : isSelected ? (
                      <View className="w-2.5 h-2.5 rounded-full bg-white" />
                    ) : null}
                  </View>
                  <Text className="flex-1 text-sm font-sans-medium text-foreground">{option}</Text>
                </>
              );

              return completed ? (
                <View key={index} className={`flex-row items-center border rounded-2xl px-4 py-4 ${rowClass}`}>
                  {content}
                </View>
              ) : (
                <TouchableOpacity
                  key={index}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected, disabled: submitting }}
                  disabled={submitting}
                  onPress={() => setSelectedIndex(index)}
                  className={`flex-row items-center border rounded-2xl px-4 py-4 ${rowClass}`}
                >
                  {content}
                </TouchableOpacity>
              );
            })}
          </View>

          {completed ? (
            <View className={`rounded-2xl p-5 ${completed.correct ? "bg-primary" : "bg-muted"}`}>
              <Text className={`text-base font-sans-bold mb-1 ${completed.correct ? "text-white" : "text-foreground"}`}>
                {completed.correct
                  ? t({ en: "Correct, mashaAllah!", fr: "Correct, mashallah !" })
                  : t({ en: "Not quite", fr: "Pas tout à fait" })}
              </Text>
              {completed.xpEarned > 0 && (
                <Text className={`text-sm font-sans-medium ${completed.correct ? "text-white/80" : "text-muted-foreground"}`}>
                  +{completed.xpEarned} XP
                </Text>
              )}
              {completed.explanation ? (
                <Text className={`text-sm font-sans leading-5 mt-2 ${completed.correct ? "text-white/80" : "text-muted-foreground"}`}>
                  {completed.explanation}
                </Text>
              ) : null}
            </View>
          ) : (
            <>
              {error ? (
                <Text className="text-sm font-sans-medium text-destructive mb-3">{error}</Text>
              ) : null}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ disabled: selectedIndex === null || submitting }}
                disabled={selectedIndex === null || submitting}
                onPress={handleSubmit}
                className={`rounded-2xl py-4 items-center ${selectedIndex !== null && !submitting ? "bg-primary" : "bg-muted"}`}
              >
                <Text className={`text-sm font-sans-semibold ${selectedIndex !== null && !submitting ? "text-white" : "text-muted-foreground"}`}>
                  {submitting
                    ? t({ en: "Submitting…", fr: "Envoi…" })
                    : t({ en: "Submit answer", fr: "Envoyer la réponse" })}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
