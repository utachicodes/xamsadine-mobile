import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

// Key Islamic dates (Hijri month/day → Gregorian approximate label)
const ISLAMIC_EVENTS: { month: number; day: number; label: { en: string; fr: string } }[] = [
  { month: 1,  day: 1,  label: { en: "Islamic New Year", fr: "Nouvel An islamique" } },
  { month: 1,  day: 10, label: { en: "Day of Ashura", fr: "Jour d'Achoura" } },
  { month: 3,  day: 12, label: { en: "Mawlid an-Nabi", fr: "Mawlid an-Nabi" } },
  { month: 7,  day: 27, label: { en: "Isra & Mi'raj", fr: "Isrâ et Mi'rây" } },
  { month: 8,  day: 15, label: { en: "Mid-Sha'ban", fr: "Mi-Sha'ban" } },
  { month: 9,  day: 1,  label: { en: "Ramadan begins", fr: "Début du Ramadan" } },
  { month: 9,  day: 27, label: { en: "Laylat al-Qadr (est.)", fr: "Laylat al-Qadr (est.)" } },
  { month: 10, day: 1,  label: { en: "Eid al-Fitr", fr: "Aïd el-Fitr" } },
  { month: 12, day: 9,  label: { en: "Day of Arafah", fr: "Jour d'Arafat" } },
  { month: 12, day: 10, label: { en: "Eid al-Adha", fr: "Aïd el-Adha" } },
  { month: 12, day: 11, label: { en: "Days of Tashreeq", fr: "Jours du Tashreeq" } },
  { month: 12, day: 12, label: { en: "Days of Tashreeq", fr: "Jours du Tashreeq" } },
  { month: 12, day: 13, label: { en: "Days of Tashreeq", fr: "Jours du Tashreeq" } },
];

// Simple Gregorian calendar helper
function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}

const MONTH_NAMES_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_NAMES_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const DAY_LABELS_EN = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const DAY_LABELS_FR = ["Di","Lu","Ma","Me","Je","Ve","Sa"];

export default function CalendarScreen() {
  const router = useRouter();
  const { t, language } = useLanguage();

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(today.getDate());

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const dayLabels = language === "fr" ? DAY_LABELS_FR : DAY_LABELS_EN;
  const monthName = language === "fr" ? MONTH_NAMES_FR[month] : MONTH_NAMES_EN[month];

  // Build calendar grid (weeks × 7)
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  function prev() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
    setSelectedDay(null);
  }
  function next() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
    setSelectedDay(null);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-sans-semibold text-foreground flex-1">
          {t({ en: "Islamic Calendar", fr: "Calendrier islamique" })}
        </Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Month navigation */}
        <View className="flex-row items-center justify-between px-6 py-4">
          <TouchableOpacity onPress={prev} className="p-2">
            <ChevronLeft size={20} color={Colors.foreground} />
          </TouchableOpacity>
          <Text className="text-lg font-sans-semibold text-foreground">
            {monthName} {year}
          </Text>
          <TouchableOpacity onPress={next} className="p-2">
            <ChevronRight size={20} color={Colors.foreground} />
          </TouchableOpacity>
        </View>

        {/* Day headers */}
        <View className="flex-row px-3 mb-1">
          {dayLabels.map((d) => (
            <View key={d} className="flex-1 items-center">
              <Text className="text-xs font-sans-semibold text-muted-foreground">{d}</Text>
            </View>
          ))}
        </View>

        {/* Grid */}
        <View className="px-3">
          {Array.from({ length: cells.length / 7 }, (_, week) => (
            <View key={week} className="flex-row mb-1">
              {cells.slice(week * 7, week * 7 + 7).map((day, i) => {
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const isSelected = day === selectedDay;
                return (
                  <TouchableOpacity
                    key={i}
                    onPress={() => day && setSelectedDay(day)}
                    disabled={!day}
                    className="flex-1 items-center py-1"
                  >
                    <View
                      className={`w-9 h-9 rounded-full items-center justify-center ${
                        isSelected ? "bg-primary" : isToday ? "bg-primary/15" : ""
                      }`}
                    >
                      <Text className={`text-sm font-sans-medium ${
                        !day ? "text-transparent" :
                        isSelected ? "text-white" :
                        isToday ? "text-primary" : "text-foreground"
                      }`}>
                        {day ?? "·"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {/* Islamic events section */}
        <View className="px-5 mt-6">
          <Text className="text-xs font-sans-semibold uppercase tracking-widest text-muted-foreground mb-3">
            {t({ en: "Islamic Occasions", fr: "Occasions islamiques" })}
          </Text>
          <Text className="text-xs text-muted-foreground font-sans mb-4">
            {t({
              en: "Hijri dates are approximate. Confirm with local moon sighting.",
              fr: "Les dates hégirien sont approximatives. Confirmez avec l'observation locale de la lune.",
            })}
          </Text>
          {ISLAMIC_EVENTS.map((ev, i) => (
            <View key={i} className="flex-row items-center py-3 border-b border-border/50 gap-3">
              <View className="w-9 h-9 rounded-xl bg-primary/10 items-center justify-center flex-shrink-0">
                <Text className="text-primary text-xs font-sans-semibold">{ev.month}/{ev.day}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-sans-medium text-foreground">{t(ev.label)}</Text>
                <Text className="text-xs text-muted-foreground font-sans">
                  {t({ en: `Hijri month ${ev.month}, day ${ev.day}`, fr: `Mois hégirien ${ev.month}, jour ${ev.day}` })}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
