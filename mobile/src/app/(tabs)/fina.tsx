import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert as NativeAlert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { History, Plus, Send, Sparkles, Trash2, X } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { api, ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";

type Message = {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt?: string;
  intent?: string | null;
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
};

type ConversationDetail = {
  messages: Message[];
};

type ChatResponse = {
  conversationId: string;
  userMessage: Message;
  message: Message;
};

const SUGGESTIONS = [
  "Como estão meus aportes?",
  "O que você percebe na minha carteira?",
  "Me explica CDI",
];

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Não foi possível falar com a Fina agora.";
}

function cleanText(content: string) {
  return content.replace(/\*\*/g, "");
}

export default function FinaScreen() {
  const user = useAuthStore((state) => state.user);
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const scrollToEnd = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated });
    });
  }, []);

  const loadConversations = useCallback(async () => {
    const list = await api.get<Conversation[]>("/api/v1/fina/conversations");
    setConversations(list);
    return list;
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    setError(null);
    try {
      const detail = await api.get<ConversationDetail>(
        `/api/v1/fina/conversations/${id}`,
      );
      setConversationId(id);
      setMessages(detail.messages);
      setHistoryOpen(false);
      setTimeout(() => scrollToEnd(false), 50);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [scrollToEnd]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const list = await loadConversations();
        if (!active) return;
        if (list[0]) await loadConversation(list[0].id);
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadConversation, loadConversations]);

  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setInput("");
    setError(null);
    setHistoryOpen(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  async function send(raw?: string) {
    const text = (raw ?? input).trim();
    if (!text || sending) return;
    const optimisticId = `temp-${Date.now()}`;
    const optimistic: Message = {
      id: optimisticId,
      role: "USER",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setInput("");
    setSending(true);
    setError(null);
    scrollToEnd();
    try {
      const response = await api.post<ChatResponse>("/api/v1/fina/chat", {
        message: text,
        conversationId,
      });
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimisticId),
        response.userMessage,
        response.message,
      ]);
      setConversationId(response.conversationId);
      try {
        await loadConversations();
      } catch {
        // A conversa já foi salva; a lista pode ser atualizada depois.
      }
      scrollToEnd();
    } catch (err) {
      setMessages((current) => current.filter((message) => message.id !== optimisticId));
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  function confirmDelete(conversation: Conversation) {
    NativeAlert.alert(
      "Excluir conversa?",
      "As mensagens dessa conversa serão removidas.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await api.delete(`/api/v1/fina/conversations/${conversation.id}`);
                const remaining = conversations.filter((item) => item.id !== conversation.id);
                setConversations(remaining);
                if (conversationId === conversation.id) {
                  if (remaining[0]) await loadConversation(remaining[0].id);
                  else newConversation();
                }
              } catch (err) {
                setError(errorMessage(err));
              }
            })();
          },
        },
      ],
    );
  }

  const canSend = input.trim().length > 0 && !sending;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={styles.header}>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Sparkles size={20} color={palette.accent} />
            </View>
            <View style={styles.identityText}>
              <AppText variant="title">Fina</AppText>
              <View style={styles.onlineRow}>
                <View style={styles.onlineDot} />
                <AppText variant="caption" color={palette.textMuted}>
                  ONLINE
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setHistoryOpen(true)}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel="Abrir histórico de conversas"
            >
              <History size={18} color={palette.textSecondary} />
            </Pressable>
            <Pressable
              onPress={newConversation}
              style={styles.newButton}
              accessibilityRole="button"
              accessibilityLabel="Nova conversa"
            >
              <Plus size={16} color={palette.black} />
              <AppText variant="label" color={palette.black}>
                Nova
              </AppText>
            </Pressable>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <AppText variant="small" color={palette.danger}>
              {error}
            </AppText>
          </View>
        ) : null}

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollToEnd(false)}
        >
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={palette.accent} />
              <AppText variant="small" color={palette.textMuted}>
                Abrindo a conversa...
              </AppText>
            </View>
          ) : messages.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyAvatar}>
                <Sparkles size={34} color={palette.accent} />
              </View>
              <AppText variant="h1" style={styles.emptyTitle}>
                {firstName ? `Oi, ${firstName}.` : "Oi."} Tudo bem?
              </AppText>
              <AppText variant="small" color={palette.textSecondary} style={styles.emptyBody}>
                Pode me perguntar sobre seus aportes, suas metas, a simulação ou qualquer
                conceito de investimentos. Sem julgamentos e sem promessas.
              </AppText>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    onPress={() => void send(suggestion)}
                    style={styles.suggestion}
                    accessibilityRole="button"
                  >
                    <AppText variant="small" color={palette.textSecondary}>
                      {suggestion}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            messages.map((message) => {
              const isUser = message.role === "USER";
              return (
                <View
                  key={message.id}
                  style={[styles.messageRow, isUser ? styles.rowUser : styles.rowAssistant]}
                >
                  {!isUser ? (
                    <View style={styles.messageAvatar}>
                      <Sparkles size={14} color={palette.accent} />
                    </View>
                  ) : null}
                  <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
                    <AppText
                      variant="small"
                      color={isUser ? palette.black : palette.text}
                      style={styles.messageText}
                    >
                      {cleanText(message.content)}
                    </AppText>
                  </View>
                </View>
              );
            })
          )}

          {sending ? (
            <View style={[styles.messageRow, styles.rowAssistant]}>
              <View style={styles.messageAvatar}>
                <Sparkles size={14} color={palette.accent} />
              </View>
              <View style={[styles.bubble, styles.bubbleAssistant, styles.typing]}>
                <ActivityIndicator size="small" color={palette.accent} />
                <AppText variant="small" color={palette.textMuted}>
                  Fina está digitando...
                </AppText>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.composerArea}>
          <View style={styles.composer}>
            <TextInput
              ref={inputRef}
              value={input}
              onChangeText={setInput}
              placeholder="Pergunte algo à Fina..."
              placeholderTextColor={palette.textFaint}
              multiline
              maxLength={2000}
              style={styles.input}
              accessibilityLabel="Mensagem para a Fina"
            />
            <Pressable
              onPress={() => void send()}
              disabled={!canSend}
              style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
            >
              {sending ? (
                <ActivityIndicator size="small" color={palette.black} />
              ) : (
                <Send size={18} color={palette.black} />
              )}
            </Pressable>
          </View>
          <AppText variant="caption" color={palette.textFaint} style={styles.disclaimer}>
            A Fina é educacional. Não executa ordens, não garante retornos e não substitui uma
            recomendação profissional.
          </AppText>
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={historyOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setHistoryOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setHistoryOpen(false)}
            accessibilityLabel="Fechar histórico"
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <AppText variant="h2">Conversas</AppText>
              <Pressable
                onPress={() => setHistoryOpen(false)}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel="Fechar histórico"
              >
                <X size={18} color={palette.textSecondary} />
              </Pressable>
            </View>
            <Pressable
              onPress={newConversation}
              style={styles.sheetNew}
              accessibilityRole="button"
            >
              <Plus size={16} color={palette.black} />
              <AppText variant="label" color={palette.black}>
                Nova conversa
              </AppText>
            </Pressable>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.sheetList}>
              {conversations.length === 0 ? (
                <AppText variant="small" color={palette.textMuted} style={styles.sheetEmpty}>
                  Nenhuma conversa ainda. Comece com uma pergunta.
                </AppText>
              ) : (
                conversations.map((conversation) => (
                  <View key={conversation.id} style={styles.sheetRow}>
                    <Pressable
                      onPress={() => void loadConversation(conversation.id)}
                      style={styles.sheetRowText}
                    >
                      <AppText
                        variant="small"
                        color={
                          conversation.id === conversationId
                            ? palette.accent
                            : palette.text
                        }
                        numberOfLines={1}
                      >
                        {conversation.title}
                      </AppText>
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDelete(conversation)}
                      style={styles.deleteButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Excluir ${conversation.title}`}
                    >
                      <Trash2 size={15} color={palette.textMuted} />
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  identityText: {
    gap: 2,
  },
  onlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.success,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
  },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: 10,
    backgroundColor: palette.accent,
  },
  errorBox: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    backgroundColor: palette.dangerWash,
  },
  messages: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xxxl,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl,
  },
  emptyAvatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: palette.accent,
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  emptyTitle: {
    marginTop: spacing.md,
    textAlign: "center",
  },
  emptyBody: {
    marginTop: spacing.xs,
    textAlign: "center",
    lineHeight: 20,
  },
  suggestions: {
    marginTop: spacing.lg,
    gap: spacing.xs,
    width: "100%",
  },
  suggestion: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.xs,
    maxWidth: "92%",
  },
  rowUser: {
    alignSelf: "flex-end",
    justifyContent: "flex-end",
  },
  rowAssistant: {
    alignSelf: "flex-start",
  },
  messageAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  bubble: {
    borderRadius: radii.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    maxWidth: "100%",
    flexShrink: 1,
  },
  bubbleUser: {
    backgroundColor: palette.accent,
    borderBottomRightRadius: radii.sm,
  },
  bubbleAssistant: {
    backgroundColor: palette.surfaceRaised,
    borderWidth: 1,
    borderColor: palette.border,
    borderBottomLeftRadius: radii.sm,
  },
  messageText: {
    lineHeight: 20,
  },
  typing: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  composerArea: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: palette.background,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    borderRadius: radii.xl,
    padding: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 120,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    color: palette.text,
    fontFamily: "PlusJakartaSans_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.35,
  },
  disclaimer: {
    marginTop: spacing.xs,
    textAlign: "center",
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    maxHeight: "72%",
    backgroundColor: palette.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sheetNew: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    backgroundColor: palette.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  sheetList: {
    maxHeight: 360,
  },
  sheetEmpty: {
    paddingVertical: spacing.lg,
    textAlign: "center",
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  sheetRowText: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  deleteButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});
