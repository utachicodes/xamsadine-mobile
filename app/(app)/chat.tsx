import { useState, useRef, useCallback, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAction, useMutation, useQuery } from "convex/react";
import { Send, Bot, User, Eye, EyeOff } from "lucide-react-native";
import Markdown from "react-native-markdown-display";
import { api } from "../../convex/_generated/api";
import { useLocalSearchParams } from "expo-router";
import { useLanguage } from "@/contexts/language";
import { Colors } from "@/constants/colors";

type Source = { n: number; label: string; excerpt: string };
type Message = { id: string; role: "user" | "assistant"; content: string; sources?: Source[] };

// Parse the server-appended Sources block ("[CITE:n] label | excerpt") so the
// bubble shows the answer body plus a clean sources list (#4 parity with web).
function parseSources(content: string): { body: string; sources: Source[] } {
  const marker = "\n---\n**Sources:**\n";
  const idx = content.indexOf(marker);
  if (idx === -1) return { body: content, sources: [] };
  const body = content.slice(0, idx);
  const sources: Source[] = [];
  for (const line of content.slice(idx + marker.length).split("\n")) {
    const m = line.match(/^\[CITE:(\d+)\]\s*(.+)$/);
    if (!m) continue;
    const rest = m[2];
    const sep = rest.indexOf(" | ");
    sources.push({
      n: Number(m[1]),
      label: sep === -1 ? rest : rest.slice(0, sep),
      excerpt: sep === -1 ? "" : rest.slice(sep + 3),
    });
  }
  return { body, sources };
}

export default function ChatScreen() {
  const { language, t } = useLanguage();
  const generate = useAction(api.llm.generate);
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  // Prefill from the dashboard ask bar (?q=...) so the first question is ready to send.
  const [input, setInput] = useState(q ?? "");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [incognito, setIncognito] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const createConversation = useMutation(api.conversations.create);
  const addMessage = useMutation(api.conversations.addMessage);
  const serverMessages = useQuery(
    api.conversations.getMessages,
    conversationId ? { conversationId: conversationId as any } : "skip",
  );

  // Server is source of truth once a conversation exists (streaming patches
  // to the placeholder assistant message arrive through this query).
  useEffect(() => {
    if (serverMessages) {
      setMessages(
        serverMessages.map((m: any) => ({
          id: m._id,
          role: m.role,
          content: m.content,
          sources: m.citations ?? parseSources(m.content).sources,
        })),
      );
    }
  }, [serverMessages]);

  const toggleIncognito = () => {
    if (!incognito) {
      setConversationId(null);
      setMessages([]);
    }
    setIncognito((v) => !v);
  };

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(({ role, content }) => ({ role, content }));
      if (incognito) {
        // Ephemeral path (parity with web incognito): nothing persisted.
        const response = await generate({ messages: history, language });
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: "assistant" as const,
            content: response,
            sources: parseSources(response).sources,
          },
        ]);
      } else {
        // Persisted + streaming path (#85 server-side): ensure conversation,
        // save the user turn, then stream into the server placeholder which
        // arrives here via the serverMessages subscription above.
        let cid = conversationId;
        if (!cid) {
          cid = await createConversation({ title: text.slice(0, 60) });
          setConversationId(cid);
        }
        await addMessage({ conversationId: cid as any, role: "user", content: text });
        await generate({ messages: history, language, streamConversationId: cid } as any);
      }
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
  }, [input, messages, loading, generate, language, incognito, conversationId, createConversation, addMessage]);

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
              <>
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
                  {(item.sources && item.sources.length > 0 ? parseSources(item.content).body : item.content)}
                </Markdown>
                {item.sources && item.sources.length > 0 && (
                  <View className="mt-2 border-t border-border pt-2">
                    {item.sources.map((s) => (
                      <Text key={s.n} className="text-xs text-muted-foreground font-sans leading-relaxed">
                        {s.n}. {s.label}
                        {s.excerpt ? ` — ${s.excerpt}` : ""}
                      </Text>
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </View>
    );
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <View className="px-5 py-4 border-b border-border bg-white flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-sans-bold text-foreground">{t({ en: "The Council", fr: "Le Conseil" })}</Text>
          <Text className="text-xs text-muted-foreground font-sans">
            {incognito
              ? t({ en: "Private — this chat is not saved", fr: "Privé — discussion non enregistrée" })
              : t({ en: "Islamic knowledge assistant", fr: "Assistant de connaissances islamiques" })}
          </Text>
        </View>
        <TouchableOpacity
          onPress={toggleIncognito}
          accessibilityLabel={t({ en: "Incognito mode", fr: "Mode navigation privée" })}
          accessibilityState={{ selected: incognito }}
          className={`h-9 w-9 rounded-full items-center justify-center border ${incognito ? "border-primary bg-emerald-50" : "border-border"}`}
        >
          {incognito ? <EyeOff size={17} color={Colors.primary} /> : <Eye size={17} color={Colors.mutedForeground ?? Colors.primary} />}
        </TouchableOpacity>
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
