import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useEvent, useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { VideoOff } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { palette, radii, spacing } from "@/theme";

export function LessonVideo({
  url,
  initialPositionSec = 0,
  onProgress,
  onEnded,
  onError,
}: {
  url: string;
  initialPositionSec?: number;
  onProgress?: (seconds: number, duration: number) => void;
  onEnded?: (positionSeconds: number, durationSeconds: number) => void;
  onError?: () => void;
}) {
  const player = useVideoPlayer(url, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 1;
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const errorHandler = useRef(onError);
  const progressHandler = useRef(onProgress);
  const restored = useRef(false);
  errorHandler.current = onError;
  progressHandler.current = onProgress;

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    progressHandler.current?.(currentTime, player.duration);
  });
  useEventListener(player, "playToEnd", () => {
    onEnded?.(player.currentTime, player.duration);
  });

  useEffect(() => {
    if (status === "error") errorHandler.current?.();
    if (!restored.current && initialPositionSec > 1 && status === "readyToPlay") {
      restored.current = true;
      player.currentTime = initialPositionSec;
    }
  }, [status, initialPositionSec, player]);

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
        accessibilityLabel="Vídeo da aula"
      />
    </View>
  );
}

export function VideoUnavailable() {
  return (
    <View style={styles.unavailable}>
      <View style={styles.icon}>
        <VideoOff size={20} color={palette.textMuted} />
      </View>
      <AppText variant="title" align="center">
        Vídeo em preparação
      </AppText>
      <AppText variant="small" color={palette.textMuted} align="center" style={styles.text}>
        O vídeo é publicado após revisão editorial. O conteúdo escrito já está disponível.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.black,
    overflow: "hidden",
  },
  video: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  unavailable: {
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  text: {
    marginTop: spacing.xxs,
    maxWidth: 320,
  },
});
