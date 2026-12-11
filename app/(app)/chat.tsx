import { useState, useRef, useCallback } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAction } from "convex/react";
import { Send, Bot, User } from "lucide-react-native";
import Markdown from "react-native-markdown-display";
import { api } from "../../convex/_generated/api";
import { useLocalSearchParams } from "expo-router";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

type Message = { id: string; role: "user" | "assistant"; content: string };

export default function ChatScreen() {
  const { language, t } = useLanguage();
  const generate = useAction(api.llm.generate);
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  // Prefill from the dashboard ask bar (?q=...) so the first question is ready to send.
  const [input, setInput] = useState(q ?? "");
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(({ role, content }) => ({ role, content }));
      const response = await generate({ messages: history, language });
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err: any) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: err?.data ?? "I'm unable to respond right now. Please try again.",
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading, generate, language]);

  const renderItem = useCallback(({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View className={`flex-row gap-3 px-4 py-3 ${isUser ? "flex-row-reverse" : ""}`}>
        <View className={`w-8 h-8 rounded-full items-center justify-center flex-shrink-0 ${isUser ? "bg-primary" : "bg-emerald-50"}`}>
          {isUser
            ? <User size={16} color="white" />
            : <Bot size={16} color={Colors.primary} />}
        </View>
        <View className={`flex-1 max-w-[80%] ${isUser ? "items-end" : ""}`}>
          <View className={`rounded-2xl px-4 py-3 ${isUser ? "bg-primary rounded-tr-sm" : "bg-white border border-border rounded-tl-sm"}`}>
            {isUser ? (
              <Text className="text-white font-sans text-base leading-relaxed">{item.content}</Text>
            ) : (
              <Markdown
                style={{
                  body: { color: Colors.foreground, fontSize: 15, lineHeight: 22, fontFamily: "Outfit_400Regular" },
                  strong: { fontFamily: "Outfit_600SemiBold" },
                  em: { fontStyle: "italic" },
                  bullet_list: { marginLeft: 8 },
                  code_inline: { backgroundColor: "#f5f5f4", fontFamily: "monospace", fontSize: 13 },
                  blockquote: { borderLeftWidth: 3, borderLeftColor: Colors.primary, paddingLeft: 12, marginLeft: 0 },
                }}
              >
                {item.content}
              </Markdown>
            )}
          </View>
        </View>
      </View>
    );
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <View className="px-5 py-4 border-b border-border bg-white">
        <Text className="text-lg font-sans-bold text-foreground">{t({ en: "The Council", fr: "Le Conseil" })}</Text>
        <Text className="text-xs text-muted-foreground font-sans">{t({ en: "Islamic knowledge assistant", fr: "Assistant de connaissances islamiques" })}</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
        keyboardVerticalOffset={0}
      >
        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <View className="w-16 h-16 rounded-2xl bg-emerald-50 items-center justify-center mb-4">
              <Bot size={32} color={Colors.primary} />
            </View>
            <Text className="text-xl font-sans-bold text-foreground text-center mb-2">
              {t({ en: "Ask the Council", fr: "Interrogez le Conseil" })}
            </Text>
            <Text className="text-muted-foreground font-sans text-center text-base leading-relaxed">
              {t({
                en: "Get answers to your Islamic questions grounded in Quran, Sunnah and scholarly consensus.",
                fr: "Obtenez des réponses à vos questions islamiques fondées sur le Coran, la Sunna et le consensus des savants."
              })}
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingVertical: 12 }}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        {loading && (
          <View className="flex-row gap-3 px-4 py-3 items-center">
            <View className="w-8 h-8 rounded-full bg-emerald-50 items-center justify-center">
              <Bot size={16} color={Colors.primary} />
            </View>
            <View className="bg-white border border-border rounded-2xl rounded-tl-sm px-4 py-3">
              <ActivityIndicator size="small" color={Colors.primary} />
            </View>
          </View>
        )}

        {/* Input */}
        <View className="px-4 py-3 border-t border-border bg-white flex-row items-end gap-3">
          <TextInput
            className="flex-1 bg-muted rounded-xl px-4 py-3 text-foreground font-sans text-base max-h-28"
            placeholder={t({ en: "Ask an Islamic question…", fr: "Posez une question islamique…" })}
            placeholderTextColor={Colors.placeholder}
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            onSubmitEditing={sendMessage}
            blurOnSubmit
          />
          <TouchableOpacity
            onPress={sendMessage}
            disabled={!input.trim() || loading}
            className="w-11 h-11 rounded-xl bg-primary items-center justify-center"
            style={{ opacity: !input.trim() || loading ? 0.5 : 1 }}
          >
            <Send size={18} color="white" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
