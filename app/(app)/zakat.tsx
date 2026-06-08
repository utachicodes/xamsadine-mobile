import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Calculator } from "lucide-react-native";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

// Nisab in grams of gold (87.48g) — commonly used threshold
const NISAB_GOLD_GRAMS = 87.48;
// Approximate gold price in XOF per gram (varies — user should verify)
const GOLD_PRICE_XOF_PER_GRAM = 45000;
const NISAB_XOF = NISAB_GOLD_GRAMS * GOLD_PRICE_XOF_PER_GRAM;
const ZAKAT_RATE = 0.025;

export default function ZakatScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [cash, setCash] = useState("");
  const [savings, setSavings] = useState("");
  const [gold, setGold] = useState("");
  const [silver, setSilver] = useState("");
  const [receivables, setReceivables] = useState("");
  const [investments, setInvestments] = useState("");
  const [debts, setDebts] = useState("");

  const num = (v: string) => parseFloat(v.replace(/\s/g, "").replace(",", ".")) || 0;

  const totalAssets = num(cash) + num(savings) + num(gold) + num(silver) + num(receivables) + num(investments);
  const netWealth = totalAssets - num(debts);
  const meetsNisab = netWealth >= NISAB_XOF;
  const zakatDue = meetsNisab ? netWealth * ZAKAT_RATE : 0;

  const fmt = (n: number) => new Intl.NumberFormat("fr-SN", { style: "currency", currency: "XOF", maximumFractionDigits: 0 }).format(n);

  const Field = ({ label, value, onChangeText }: { label: string; value: string; onChangeText: (v: string) => void }) => (
    <View className="mb-4">
      <Text className="text-sm font-sans-medium text-foreground mb-1.5">{label}</Text>
      <View className="flex-row items-center bg-white border border-border rounded-xl px-4">
        <TextInput
          className="flex-1 py-3 text-foreground font-sans text-base"
          placeholder="0"
          placeholderTextColor={Colors.placeholder}
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
        />
        <Text className="text-muted-foreground font-sans text-sm">XOF</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-white">
        <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
          <ChevronLeft size={24} color={Colors.foreground} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-sans-semibold text-foreground">
            {t({ en: "Zakat Calculator", fr: "Calculateur de Zakat" })}
          </Text>
          <Text className="text-xs text-muted-foreground font-sans">
            {t({ en: "Annual obligation on wealth", fr: "Obligation annuelle sur la richesse" })}
          </Text>
        </View>
        <Calculator size={20} color={Colors.primary} />
      </View>

      <ScrollView className="flex-1 px-5 pt-5" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Nisab reference */}
        <View className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-6">
          <Text className="text-sm font-sans-medium text-primary mb-1">
            {t({ en: "Nisab threshold (Gold)", fr: "Seuil du Nisab (Or)" })}
          </Text>
          <Text className="text-base font-sans-semibold text-foreground">{fmt(NISAB_XOF)}</Text>
          <Text className="text-xs text-muted-foreground font-sans mt-1">
            {t({ en: "≈ 87.48g of gold · Rate: 2.5%", fr: "≈ 87,48g d'or · Taux : 2,5 %" })}
          </Text>
        </View>

        <Text className="text-xs font-sans-semibold uppercase tracking-widest text-muted-foreground mb-3">
          {t({ en: "Assets", fr: "Actifs" })}
        </Text>

        <Field label={t({ en: "Cash & bank accounts", fr: "Espèces & comptes bancaires" })} value={cash} onChangeText={setCash} />
        <Field label={t({ en: "Savings", fr: "Épargne" })} value={savings} onChangeText={setSavings} />
        <Field label={t({ en: "Gold value", fr: "Valeur en or" })} value={gold} onChangeText={setGold} />
        <Field label={t({ en: "Silver value", fr: "Valeur en argent" })} value={silver} onChangeText={setSilver} />
        <Field label={t({ en: "Receivables (money owed to you)", fr: "Créances (argent dû)" })} value={receivables} onChangeText={setReceivables} />
        <Field label={t({ en: "Investments", fr: "Investissements" })} value={investments} onChangeText={setInvestments} />

        <Text className="text-xs font-sans-semibold uppercase tracking-widest text-muted-foreground mb-3 mt-2">
          {t({ en: "Liabilities", fr: "Passifs" })}
        </Text>
        <Field label={t({ en: "Debts due this year", fr: "Dettes exigibles cette année" })} value={debts} onChangeText={setDebts} />

        {/* Result */}
        <View className={`rounded-2xl p-5 mt-4 ${meetsNisab ? "bg-primary" : "bg-muted"}`}>
          <Text className={`text-sm font-sans-medium mb-1 ${meetsNisab ? "text-white/80" : "text-muted-foreground"}`}>
            {t({ en: "Zakat Due", fr: "Zakat à payer" })}
          </Text>
          <Text className={`text-3xl font-sans-bold ${meetsNisab ? "text-white" : "text-muted-foreground"}`}>
            {fmt(zakatDue)}
          </Text>
          <Text className={`text-xs mt-2 font-sans ${meetsNisab ? "text-white/70" : "text-muted-foreground"}`}>
            {meetsNisab
              ? t({ en: `Net wealth ${fmt(netWealth)} × 2.5%`, fr: `Richesse nette ${fmt(netWealth)} × 2,5 %` })
              : t({ en: "Net wealth is below the Nisab threshold.", fr: "La richesse nette est sous le seuil du Nisab." })}
          </Text>
        </View>

        <Text className="text-xs text-muted-foreground font-sans text-center mt-5 leading-4">
          {t({
            en: "This is an estimate. Gold price fluctuates — verify with a trusted scholar.",
            fr: "Ceci est une estimation. Le prix de l'or fluctue — vérifiez avec un érudit de confiance.",
          })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
