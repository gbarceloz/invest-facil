import { useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CheckCircle2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/services/api/client";
import { palette, spacing } from "@/theme";
import type { LessonDetail, PracticeCompleteResult } from "@/types/api";

export function LabCompletion({ ready }: { ready: boolean }) {
  const params = useLocalSearchParams<{ lesson?: string; exercise?: string }>();
  const lessonSlug = Array.isArray(params.lesson) ? params.lesson[0] : params.lesson;
  const exercise = Array.isArray(params.exercise) ? params.exercise[0] : params.exercise;
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<PracticeCompleteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!lessonSlug) return;
    void api
      .get<LessonDetail>(`/api/v1/content/lessons/${lessonSlug}`)
      .then((lesson) => setLessonId(lesson.id))
      .catch(() => setLessonId(null));
  }, [lessonSlug]);

  if (!ready || !lessonId || !exercise) return null;

  async function complete() {
    if (!lessonId || !exercise) return;
    setBusy(true);
    setError(null);
    try {
      setDone(
        await api.post<PracticeCompleteResult>(
          `/api/v1/learning/lessons/${lessonId}/exercises/${exercise}/complete`,
          { result: "COMPLETED" },
        ),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a atividade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
      {done ? (
        <AppText variant="caption" color={palette.success}>
          Atividade registrada{done.xpAwarded > 0 ? ` · +${done.xpAwarded} XP` : ""}.
        </AppText>
      ) : (
        <Button
          label="Concluir atividade"
          size="sm"
          onPress={() => void complete()}
          loading={busy}
          leftIcon={<CheckCircle2 size={14} color={palette.black} />}
        />
      )}
      {error ? (
        <AppText variant="caption" color={palette.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
