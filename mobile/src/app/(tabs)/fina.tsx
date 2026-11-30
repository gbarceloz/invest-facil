import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Sparkles, Send } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";

type Insight = {
  id: string;
  severity: "INFO" | "POSITIVE" | "ATTENTION";
  title: string;
  body: string;
  status: "NEW" | "READ" | "DISMISSED";
};

type Message = {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
};

type Overview = {
  profile: { hasProfile: boolean; name: string };
  goals: {
    contributions90d: number;
    contributed90d: number;
    contributionMonths90d: number;
    progressPercent: number;
    active: number;
    total: number;
  };
  paper: { positions: number; equityAtCost: number; topSymbol: string | null; topPercent: number };
  learning: { completedLessons: number; totalLessons: number; percent: number };
  insights: Insight[];
  unreadInsights: number;
  conversations: Array<{ id: string; title: string }>;
};

type ChatResponse = {
  conversationId: string;
  userMessage: Message;
  message: Message;
};

const brl = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function FinaScreen() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<Overview>("/api/v1/fina/overview");
      setOverview(data);
      const latest = data.conversations[0];
      if (latest && !conversationId) {
        const detail = await api.get<{ messages: Message[] }>(
          `/api/v1/fina/conversations/${latest.id}`,
        );
        setConversationId(latest.id);
        setMessages(detail.messages);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível abrir a Fina.");
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    setInput("");
    try {
      const response = await api.post<ChatResponse>("/api/v1/fina/chat", {
        message: text,
        conversationId,
      });
      setConversationId(response.conversationId);
      setMessages((current) => [...current, response.userMessage, response.message]);
      const refreshed = await api.get<Overview>("/api/v1/fina/overview");
      setOverview(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível enviar a mensagem.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Screen refreshing={loading} onRefresh={load}>
      <ScreenHeader
        eyebrow="SUA ASSISTENTE"
        title="Fina"
        description="Uma leitura da sua jornada, com dados reais e sem julgamentos."
        right={
          <View style={styles.badge}>
            <Sparkles size={14} color={palette.accent} />
            <AppText variant="caption" color={palette.accent}>
              ONLINE
            </AppText>
          </View>
        }
      />

      {error ? (
        <View style={styles.alert}>
          <Alert tone="error">{error}</Alert>
        </View>
      ) : null}

      <Card tone="accent" style={styles.card}>
        <AppText variant="h2">Sua jornada</AppText>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <AppText variant="caption" color={palette.textMuted}>APORTES 90D</AppText>
            <AppText variant="h1">{overview?.goals.contributions90d ?? 0}</AppText>
            <AppText variant="caption" color={palette.textMuted}>
              {brl(overview?.goals.contributed90d ?? 0)} em {overview?.goals.contributionMonths90d ?? 0} mês(es)
            </AppText>
          </View>
          <View style={styles.metric}>
            <AppText variant="caption" color={palette.textMuted}>METAS</AppText>
            <AppText variant="h1">{overview?.goals.progressPercent ?? 0}%</AppText>
            <AppText variant="caption" color={palette.textMuted}>
              {overview?.goals.active ?? 0} ativa(s)
            </AppText>
          </View>
          <View style={styles.metric}>
            <AppText variant="caption" color={palette.textMuted}>SIMULAÇÃO</AppText>
            <AppText variant="h1">{overview?.paper.positions ?? 0}</AppText>
            <AppText variant="caption" color={palette.textMuted}>
              {brl(overview?.paper.equityAtCost ?? 0)} ao custo
            </AppText>
          </View>
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <AppText variant="h2">Insights</AppText>
          {(overview?.unreadInsights ?? 0) > 0 ? (
            <View style={styles.unread}>
              <AppText variant="caption" color={palette.black}>{overview?.unreadInsights}</AppText>
            </View>
          ) : null}
        </View>
        {(overview?.insights ?? []).slice(0, 3).map((insight) => (
          <View key={insight.id} style={styles.insight}>
            <AppText variant="title">{insight.title}</AppText>
            <AppText variant="small" color={palette.textSecondary} style={styles.insightBody}>
              {insight.body}
            </AppText>
            <Pressable
              onPress={() => void api.post(`/api/v1/fina/insights/${insight.id}/read`).then(load)}
              accessibilityRole="button"
              accessibilityLabel={`Marcar ${insight.title} como lido`}
            >
              <AppText variant="caption" color={palette.accent}>
                {insight.status === "NEW" ? "MARCAR COMO LIDO" : "LIDO"}
              </AppText>
            </Pressable>
          </View>
        ))}
        {(overview?.insights ?? []).length === 0 ? (
          <AppText variant="small" color={palette.textMuted}>
            Ainda não há insights. Registre aportes ou use a simulação para eu encontrar padrões.
          </AppText>
        ) : null}
      </Card>

      <Card style={styles.card}>
        <AppText variant="h2">Conversa</AppText>
        <View style={styles.messages}>
          {messages.length === 0 ? (
            <AppText variant="small" color={palette.textMuted}>
              Pergunte sobre seus aportes, sua carteira simulada, uma aula ou um conceito.
            </AppText>
          ) : (
            messages.slice(-6).map((message) => (
              <View
                key={message.id}
                style={[
                  styles.message,
                  message.role === "USER" ? styles.messageUser : styles.messageAssistant,
                ]}
              >
                <AppText
                  variant="small"
                  color={message.role === "USER" ? palette.black : palette.text}
                >
                  {message.content}
                </AppText>
              </View>
            ))
          )}
        </View>
        <TextField
          value={input}
          onChangeText={setInput}
          placeholder="Escreva para a Fina…"
          multiline
          maxLength={2000}
          containerStyle={styles.input}
        />
        <Button
          label="Enviar"
          onPress={send}
          loading={sending}
          disabled={!input.trim()}
          leftIcon={<Send size={16} color={palette.black} />}
        />
      </Card>

      <AppText variant="caption" color={palette.textFaint} style={styles.disclaimer}>
        A Fina é educacional. Não executa ordens, não garante retornos e não substitui uma
        recomendação profissional.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  alert: { marginBottom: spacing.md },
  card: { marginBottom: spacing.md },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  metrics: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  metric: { flex: 1, gap: 2 },
  unread: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: palette.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  insight: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    gap: 4,
  },
  insightBody: { lineHeight: 19 },
  messages: { gap: spacing.sm, marginVertical: spacing.md },
  message: { borderRadius: radii.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, maxWidth: "90%" },
  messageUser: { alignSelf: "flex-end", backgroundColor: palette.accent },
  messageAssistant: { alignSelf: "flex-start", backgroundColor: palette.surfaceRaised },
  input: { marginBottom: spacing.sm },
  disclaimer: { marginBottom: spacing.xl, lineHeight: 17 },
});
