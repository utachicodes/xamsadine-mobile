import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useMutation } from "convex/react";
import {
  ChevronLeft, Heart, Droplets, Moon, Info, Check,
} from "lucide-react-native";
import { toast } from "sonner-native";
import { api } from "../../convex/_generated/api";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

// ── helpers ───────────────────────────────────────────────────────────────────

function startOfDayUTC(ts: number): number {
  const d = new Date(ts);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

function fmt(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    day: "numeric", month: "short", timeZone: "UTC",
  });
}

// ── constants ─────────────────────────────────────────────────────────────────

const FLOW_OPTIONS = [
  { key: "none",     en: "None",     fr: "Aucun" },
  { key: "spotting", en: "Spotting", fr: "Léger" },
  { key: "light",    en: "Light",    fr: "Faible" },
  { key: "medium",   en: "Medium",   fr: "Moyen" },
  { key: "heavy",    en: "Heavy",    fr: "Abondant" },
] as const;

const SYMPTOMS = [
  { key: "cramps",     en: "Cramps",      fr: "Crampes",    emoji: "⚡" },
  { key: "headache",   en: "Headache",    fr: "Mal de tête", emoji: "🤕" },
  { key: "fatigue",    en: "Fatigue",     fr: "Fatigue",    emoji: "😴" },
  { key: "bloating",   en: "Bloating",    fr: "Ballonnements", emoji: "💨" },
  { key: "nausea",     en: "Nausea",      fr: "Nausée",     emoji: "🤢" },
  { key: "backpain",   en: "Back pain",   fr: "Mal de dos", emoji: "🔙" },
  { key: "moodswings", en: "Mood swings", fr: "Sautes d'humeur", emoji: "🎭" },
  { key: "insomnia",   en: "Insomnia",    fr: "Insomnie",   emoji: "🌙" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type TabId = "overview" | "log" | "qadaa";

// Return shapes of convex/periodTracker.ts (server repo; tables in convex/schema.ts).
// This mobile repo only carries convex/_generated/, whose api.d.ts imports the
// absent server modules, so useQuery does not infer these types here.
type PeriodCycle = {
  _id: string;
  startDate: number;
  endDate?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
};
type SawmQadaaRow = {
  _id: string;
  ramadanDate: number;
  ramadanYear: number;
  completedAt?: number;
  createdAt: number;
};
type QadaaYearSummary = { owed: number; completed: number; dates: number[] };
type QadaaSummary = {
  totalOwed: number;
  totalCompleted: number;
  byYear: Record<string, QadaaYearSummary>;
  rows: SawmQadaaRow[];
};
const TABS: { id: TabId; en: string; fr: string }[] = [
  { id: "overview", en: "Overview", fr: "Aperçu" },
  { id: "log",      en: "Log",      fr: "Journal" },
  { id: "qadaa",    en: "Sawm Qadaa", fr: "Sawm Qadaa" },
];

// ── screen ────────────────────────────────────────────────────────────────────

export default function PeriodTrackerScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [tab, setTab] = useState<TabId>("overview");

  // ── queries ──────────────────────────────────────────────────────────────
  const settings     = useQuery(api.periodTracker.getSettings);
  const activeCycle  = useQuery(api.periodTracker.getActiveCycle);
  const cycles       = useQuery(api.periodTracker.getCycles, { limit: 6 }) as unknown as PeriodCycle[] | undefined;
  const todayLog     = useQuery(api.periodTracker.getTodayLog);
  const qadaaSummary = useQuery(api.periodTracker.getQadaaSummary) as unknown as QadaaSummary | null | undefined;

  // ── mutations ─────────────────────────────────────────────────────────────
  const startCycle          = useMutation(api.periodTracker.startCycle);
  const endCycle            = useMutation(api.periodTracker.endCycle);
  const logDay              = useMutation(api.periodTracker.logDay);
  const markQadaaCompleted  = useMutation(api.periodTracker.markQadaaCompleted);
  const unmarkQadaaCompleted = useMutation(api.periodTracker.unmarkQadaaCompleted);
  const backfillQadaa       = useMutation(api.periodTracker.backfillQadaaFromHistory);
  const updateSettings      = useMutation(api.periodTracker.updateSettings);

  // ── log form state ────────────────────────────────────────────────────────
  const [logFlow, setLogFlow] = useState<string>("none");
  const [logSymptoms, setLogSymptoms] = useState<string[]>([]);
  const [logNotes, setLogNotes] = useState("");
  const [savingLog, setSavingLog] = useState(false);

  // ── qadaa schedule state ──────────────────────────────────────────────────
  const [qadaaDays, setQadaaDays] = useState(2);
  const [qadaaPreferred, setQadaaPreferred] = useState<number[]>([1, 4]);
  const [qadaaReminder, setQadaaReminder] = useState(false);

  // sync today's log into form
  if (todayLog && logFlow === "none" && !logSymptoms.length) {
    if (todayLog.flow) setLogFlow(todayLog.flow);
    if (todayLog.symptoms?.length) setLogSymptoms(todayLog.symptoms);
    if (todayLog.notes) setLogNotes(todayLog.notes);
  }

  // derived
  const avgCycleLen = settings?.avgCycleLength ?? 28;
  const cycleDay = activeCycle
    ? Math.floor((startOfDayUTC(Date.now()) - activeCycle.startDate) / 86_400_000) + 1
    : null;
  const lastCycle = cycles?.[0];
  const nextPeriod = lastCycle
    ? new Date(lastCycle.startDate + avgCycleLen * 86_400_000)
    : null;

  // ── handlers ──────────────────────────────────────────────────────────────

  async function handleStartCycle() {
    Alert.alert(
      t({ en: "Start period?", fr: "Démarrer la période ?" }),
      t({ en: "This will mark today as day 1 of your cycle.", fr: "Ceci marquera aujourd'hui comme jour 1 de votre cycle." }),
      [
        { text: t({ en: "Cancel", fr: "Annuler" }), style: "cancel" },
        {
          text: t({ en: "Start", fr: "Démarrer" }),
          onPress: async () => {
            try { await startCycle({}); toast.success(t({ en: "Cycle started.", fr: "Cycle démarré." })); }
            catch { toast.error(t({ en: "Could not start cycle.", fr: "Impossible de démarrer." })); }
          },
        },
      ]
    );
  }

  async function handleEndCycle() {
    if (!activeCycle) return;
    Alert.alert(
      t({ en: "End period?", fr: "Terminer la période ?" }),
      t({ en: "Mark today as the last day.", fr: "Marquer aujourd'hui comme dernier jour." }),
      [
        { text: t({ en: "Cancel", fr: "Annuler" }), style: "cancel" },
        {
          text: t({ en: "End", fr: "Terminer" }),
          onPress: async () => {
            try { await endCycle({ cycleId: activeCycle._id }); toast.success(t({ en: "Cycle ended.", fr: "Cycle terminé." })); }
            catch { toast.error(t({ en: "Could not end cycle.", fr: "Impossible de terminer." })); }
          },
        },
      ]
    );
  }

  async function handleSaveLog() {
    setSavingLog(true);
    try {
      await logDay({ flow: logFlow as any, symptoms: logSymptoms, notes: logNotes || undefined });
      toast.success(t({ en: "Day logged.", fr: "Journée enregistrée." }));
    } catch {
      toast.error(t({ en: "Could not save log.", fr: "Impossible d'enregistrer." }));
    } finally {
      setSavingLog(false);
    }
  }

  async function handleBackfill() {
    try {
      const r = await backfillQadaa({});
      if (r.inserted > 0)
        toast.success(t({ en: `Found ${r.inserted} new day(s) to make up.`, fr: `${r.inserted} nouveau(x) jour(s) à rattraper.` }));
      else
        toast.success(t({ en: "No new days found.", fr: "Aucun nouveau jour trouvé." }));
    } catch {
      toast.error(t({ en: "Scan failed.", fr: "Analyse échouée." }));
    }
  }

  async function handleSaveSchedule() {
    try {
      await updateSettings({ qadaaDaysPerWeek: qadaaDays, qadaaPreferredDays: qadaaPreferred, qadaaReminderEnabled: qadaaReminder });
      toast.success(t({ en: "Schedule saved.", fr: "Calendrier enregistré." }));
    } catch {
      toast.error(t({ en: "Could not save.", fr: "Impossible de sauvegarder." }));
    }
  }

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
          <ChevronLeft size={22} color={Colors.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: Colors.foreground }}>
            {t({ en: "Cycle Tracker", fr: "Suivi du cycle" })}
          </Text>
          <Text style={{ fontSize: 12, color: Colors.mutedForeground, marginTop: 1 }}>
            {t({ en: "Period & Sawm Qadaa", fr: "Règles & Sawm Qadaa" })}
          </Text>
        </View>
      </View>

      {/* Tab bar */}
      <View style={{ flexDirection: "row", backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        {TABS.map((tb) => (
          <TouchableOpacity
            key={tb.id}
            onPress={() => setTab(tb.id)}
            style={{ flex: 1, paddingVertical: 11, alignItems: "center", borderBottomWidth: 2, borderBottomColor: tab === tb.id ? Colors.primary : "transparent" }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: tab === tb.id ? Colors.primary : Colors.mutedForeground }}>
              {t({ en: tb.en, fr: tb.fr })}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

        {/* ── OVERVIEW ──────────────────────────────────────────────────── */}
        {tab === "overview" && (
          <View style={{ gap: 12 }}>
            {/* Status card */}
            <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1, color: Colors.mutedForeground, marginBottom: 6 }}>
                {t({ en: "Current status", fr: "Statut actuel" })}
              </Text>
              {activeCycle ? (
                <>
                  <Text style={{ fontSize: 32, fontWeight: "800", color: Colors.foreground }}>
                    {t({ en: `Day ${cycleDay}`, fr: `Jour ${cycleDay}` })}
                  </Text>
                  <Text style={{ fontSize: 13, color: Colors.mutedForeground, marginTop: 4 }}>
                    {t({ en: "Period started", fr: "Règles débutées" })} {fmt(activeCycle.startDate)}
                  </Text>
                  <TouchableOpacity
                    onPress={handleEndCycle}
                    style={{ marginTop: 14, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignSelf: "flex-start" }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: "600", color: Colors.mutedForeground }}>
                      {t({ en: "End period", fr: "Terminer la période" })}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={{ fontSize: 16, color: Colors.mutedForeground, marginBottom: 14 }}>
                    {t({ en: "No active cycle", fr: "Aucun cycle actif" })}
                  </Text>
                  <TouchableOpacity
                    onPress={handleStartCycle}
                    style={{ paddingVertical: 11, paddingHorizontal: 24, borderRadius: 12, backgroundColor: Colors.primary, alignSelf: "flex-start" }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#fff" }}>
                      {t({ en: "Start period", fr: "Démarrer la période" })}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Upcoming */}
            {nextPeriod && !activeCycle && (
              <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border, flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#fff1f2", justifyContent: "center", alignItems: "center" }}>
                  <Droplets size={20} color="#e11d48" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, color: Colors.mutedForeground }}>
                    {t({ en: "Next period expected", fr: "Prochaines règles prévues" })}
                  </Text>
                  <Text style={{ fontSize: 15, fontWeight: "700", color: Colors.foreground, marginTop: 2 }}>
                    {nextPeriod.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </Text>
                </View>
              </View>
            )}

            {/* Qadaa nudge */}
            {qadaaSummary && qadaaSummary.totalOwed > 0 && (
              <TouchableOpacity
                onPress={() => setTab("qadaa")}
                style={{ backgroundColor: "#fffbeb", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#fde68a", flexDirection: "row", alignItems: "center", gap: 12 }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#fef3c7", justifyContent: "center", alignItems: "center" }}>
                  <Moon size={20} color="#d97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: "#92400e" }}>
                    {qadaaSummary.totalOwed} {t({ en: "Sawm Qadaa day(s) owed", fr: "jour(s) de Sawm Qadaa à rattraper" })}
                  </Text>
                  <Text style={{ fontSize: 12, color: "#b45309", marginTop: 2 }}>
                    {t({ en: "Tap to view and track", fr: "Appuyer pour suivre" })}
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Past cycles */}
            {(cycles ?? []).length > 0 && (
              <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground, marginBottom: 12 }}>
                  {t({ en: "Past cycles", fr: "Cycles passés" })}
                </Text>
                {(cycles ?? []).filter((c) => c.endDate !== undefined).slice(0, 5).map((c) => {
                  const len = c.endDate
                    ? Math.round((c.endDate - c.startDate) / 86_400_000) + 1
                    : null;
                  return (
                    <View key={c._id} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                      <Text style={{ fontSize: 13, color: Colors.foreground }}>
                        {fmt(c.startDate)} — {c.endDate ? fmt(c.endDate) : "…"}
                      </Text>
                      {len != null && (
                        <Text style={{ fontSize: 13, color: Colors.mutedForeground }}>
                          {len} {t({ en: "days", fr: "jours" })}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ── LOG TODAY ─────────────────────────────────────────────────── */}
        {tab === "log" && (
          <View style={{ gap: 16 }}>
            {/* Flow */}
            <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground, marginBottom: 12 }}>
                {t({ en: "Flow today", fr: "Flux aujourd'hui" })}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {FLOW_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setLogFlow(opt.key)}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5,
                      borderColor: logFlow === opt.key ? Colors.primary : Colors.border,
                      backgroundColor: logFlow === opt.key ? Colors.primary + "18" : Colors.muted,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "600", color: logFlow === opt.key ? Colors.primary : Colors.mutedForeground }}>
                      {t({ en: opt.en, fr: opt.fr })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Symptoms */}
            <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground, marginBottom: 12 }}>
                {t({ en: "Symptoms", fr: "Symptômes" })}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {SYMPTOMS.map((s) => {
                  const active = logSymptoms.includes(s.key);
                  return (
                    <TouchableOpacity
                      key={s.key}
                      onPress={() => setLogSymptoms((prev) => active ? prev.filter((k) => k !== s.key) : [...prev, s.key])}
                      style={{
                        flexDirection: "row", alignItems: "center", gap: 5,
                        paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1.5,
                        borderColor: active ? Colors.primary : Colors.border,
                        backgroundColor: active ? Colors.primary + "18" : Colors.muted,
                      }}
                    >
                      <Text style={{ fontSize: 14 }}>{s.emoji}</Text>
                      <Text style={{ fontSize: 12, fontWeight: "600", color: active ? Colors.primary : Colors.mutedForeground }}>
                        {t({ en: s.en, fr: s.fr })}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Notes */}
            <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground, marginBottom: 10 }}>
                {t({ en: "Notes", fr: "Notes" })}
              </Text>
              <TextInput
                value={logNotes}
                onChangeText={setLogNotes}
                placeholder={t({ en: "How are you feeling?", fr: "Comment vous sentez-vous ?" })}
                placeholderTextColor={Colors.placeholder}
                multiline
                numberOfLines={3}
                style={{
                  borderWidth: 1, borderColor: Colors.border, borderRadius: 10,
                  padding: 12, fontSize: 14, color: Colors.foreground,
                  minHeight: 80, textAlignVertical: "top",
                }}
              />
            </View>

            <TouchableOpacity
              onPress={handleSaveLog}
              disabled={savingLog}
              style={{ backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: "center", opacity: savingLog ? 0.6 : 1 }}
            >
              {savingLog
                ? <ActivityIndicator color="#fff" />
                : <Text style={{ fontSize: 15, fontWeight: "700", color: "#fff" }}>{t({ en: "Save log", fr: "Enregistrer" })}</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ── SAWM QADAA ────────────────────────────────────────────────── */}
        {tab === "qadaa" && (
          <View style={{ gap: 14 }}>
            {/* Info banner */}
            <View style={{ backgroundColor: "#fffbeb", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#fde68a", flexDirection: "row", gap: 10 }}>
              <Info size={16} color="#d97706" style={{ marginTop: 1, flexShrink: 0 }} />
              <Text style={{ flex: 1, fontSize: 12, color: "#92400e", lineHeight: 18 }}>
                {t({
                  en: "Period days overlapping Ramadan are tracked here. Mark each day complete as you make it up.",
                  fr: "Les jours de règles chevauchant le Ramadan sont suivis ici. Marquez chaque jour accompli au fur et à mesure.",
                })}
              </Text>
            </View>

            {/* Summary card */}
            {qadaaSummary != null && (
              <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground }}>
                    {t({ en: "Qadaa summary", fr: "Résumé Qadaa" })}
                  </Text>
                  <TouchableOpacity onPress={handleBackfill}>
                    <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: "600" }}>
                      {t({ en: "Scan past cycles", fr: "Analyser les cycles" })}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1, backgroundColor: "#fffbeb", borderRadius: 12, padding: 14, alignItems: "center", borderWidth: 1, borderColor: "#fde68a" }}>
                    <Text style={{ fontSize: 26, fontWeight: "800", color: "#b45309" }}>{qadaaSummary.totalOwed}</Text>
                    <Text style={{ fontSize: 11, color: "#d97706", marginTop: 2 }}>{t({ en: "Days owed", fr: "À rattraper" })}</Text>
                  </View>
                  <View style={{ flex: 1, backgroundColor: "#f0fdf4", borderRadius: 12, padding: 14, alignItems: "center", borderWidth: 1, borderColor: "#bbf7d0" }}>
                    <Text style={{ fontSize: 26, fontWeight: "800", color: "#16a34a" }}>{qadaaSummary.totalCompleted}</Text>
                    <Text style={{ fontSize: 11, color: "#22c55e", marginTop: 2 }}>{t({ en: "Completed", fr: "Accomplis" })}</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Empty state */}
            {qadaaSummary != null && Object.keys(qadaaSummary.byYear).length === 0 && (
              <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 32, alignItems: "center", borderWidth: 1, borderColor: Colors.border }}>
                <Moon size={36} color={Colors.mutedForeground} />
                <Text style={{ fontSize: 13, color: Colors.mutedForeground, textAlign: "center", marginTop: 12, lineHeight: 20 }}>
                  {t({ en: "No Sawm Qadaa days tracked yet.\nLog a cycle overlapping Ramadan to get started.", fr: "Aucun jour de Sawm Qadaa suivi.\nEnregistrez un cycle chevauchant le Ramadan." })}
                </Text>
              </View>
            )}

            {/* Per-year breakdown */}
            {qadaaSummary != null && Object.entries(qadaaSummary.byYear)
              .sort(([a], [b]) => Number(b) - Number(a))
              .map(([yearStr, data]) => {
                const year = Number(yearStr);
                const owedRows = qadaaSummary.rows.filter((r) => r.ramadanYear === year && r.completedAt === undefined);
                const doneRows = qadaaSummary.rows.filter((r) => r.ramadanYear === year && r.completedAt !== undefined);
                const total = data.owed + data.completed;
                const pct = total > 0 ? data.completed / total : 0;
                return (
                  <View key={year} style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 12 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={{ fontSize: 15, fontWeight: "700", color: Colors.foreground }}>
                        {t({ en: `Ramadan ${year}`, fr: `Ramadan ${year}` })}
                      </Text>
                      <Text style={{ fontSize: 12, color: Colors.mutedForeground }}>
                        {data.completed}/{total} {t({ en: "done", fr: "faits" })}
                      </Text>
                    </View>
                    {/* Progress bar */}
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: Colors.muted, overflow: "hidden" }}>
                      <View style={{ height: 6, borderRadius: 3, backgroundColor: "#22c55e", width: `${Math.round(pct * 100)}%` as any }} />
                    </View>
                    {/* Owed */}
                    {owedRows.map((row) => (
                      <View key={row._id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#fffbeb", borderWidth: 1, borderColor: "#fde68a" }}>
                        <Text style={{ fontSize: 13, color: Colors.foreground }}>{fmt(row.ramadanDate)}</Text>
                        <TouchableOpacity
                          onPress={async () => {
                            try { await markQadaaCompleted({ qadaaId: row._id }); }
                            catch { toast.error(t({ en: "Could not save.", fr: "Impossible." })); }
                          }}
                          style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: "#f0fdf4" }}
                        >
                          <Check size={14} color="#16a34a" />
                          <Text style={{ fontSize: 12, fontWeight: "600", color: "#16a34a" }}>
                            {t({ en: "Done", fr: "Fait" })}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                    {/* Done */}
                    {doneRows.map((row) => (
                      <View key={row._id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#f0fdf4", borderWidth: 1, borderColor: "#bbf7d0" }}>
                        <Text style={{ fontSize: 13, color: "#166534", textDecorationLine: "line-through" }}>
                          {fmt(row.ramadanDate)}
                        </Text>
                        <TouchableOpacity
                          onPress={async () => {
                            try { await unmarkQadaaCompleted({ qadaaId: row._id }); }
                            catch { toast.error(t({ en: "Could not update.", fr: "Impossible." })); }
                          }}
                        >
                          <Text style={{ fontSize: 12, color: Colors.mutedForeground }}>
                            {t({ en: "Undo", fr: "Annuler" })}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                );
              })
            }

            {/* Schedule settings */}
            <View style={{ backgroundColor: Colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: Colors.foreground }}>
                {t({ en: "Make-up schedule", fr: "Calendrier de rattrapage" })}
              </Text>

              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 13, color: Colors.foreground }}>{t({ en: "Days per week", fr: "Jours par semaine" })}</Text>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: Colors.primary }}>{qadaaDays}</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <TouchableOpacity
                      key={n}
                      onPress={() => setQadaaDays(n)}
                      style={{
                        flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center",
                        borderWidth: 1.5,
                        borderColor: qadaaDays === n ? Colors.primary : Colors.border,
                        backgroundColor: qadaaDays === n ? Colors.primary + "18" : Colors.muted,
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: "700", color: qadaaDays === n ? Colors.primary : Colors.mutedForeground }}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {qadaaSummary && qadaaSummary.totalOwed > 0 && (
                  <Text style={{ fontSize: 12, color: Colors.mutedForeground }}>
                    {t({
                      en: `~${Math.ceil(qadaaSummary.totalOwed / qadaaDays)} week(s) to complete`,
                      fr: `~${Math.ceil(qadaaSummary.totalOwed / qadaaDays)} semaine(s) pour terminer`,
                    })}
                  </Text>
                )}
              </View>

              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 13, color: Colors.foreground }}>{t({ en: "Preferred days", fr: "Jours préférés" })}</Text>
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                  {WEEKDAYS.map((day, i) => {
                    const active = qadaaPreferred.includes(i);
                    return (
                      <TouchableOpacity
                        key={i}
                        onPress={() => setQadaaPreferred((prev) => active ? prev.filter((d) => d !== i) : [...prev, i])}
                        style={{
                          paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1.5,
                          borderColor: active ? Colors.primary : Colors.border,
                          backgroundColor: active ? Colors.primary + "18" : Colors.muted,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "600", color: active ? Colors.primary : Colors.mutedForeground }}>{day}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: Colors.foreground }}>{t({ en: "Reminders", fr: "Rappels" })}</Text>
                  <Text style={{ fontSize: 12, color: Colors.mutedForeground, marginTop: 2 }}>{t({ en: "Notify on qadaa days", fr: "Notifier les jours de qadaa" })}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setQadaaReminder(!qadaaReminder)}
                  style={{
                    width: 44, height: 24, borderRadius: 12,
                    backgroundColor: qadaaReminder ? Colors.primary : Colors.mutedForeground,
                    justifyContent: "center", padding: 2,
                  }}
                >
                  <View style={{
                    width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff",
                    alignSelf: qadaaReminder ? "flex-end" : "flex-start",
                  }} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleSaveSchedule}
                style={{ backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: "#fff" }}>
                  {t({ en: "Save schedule", fr: "Enregistrer le calendrier" })}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
