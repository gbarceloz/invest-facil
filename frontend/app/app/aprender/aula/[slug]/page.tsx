"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Loader2,
  Lock,
  Target,
  VideoOff,
} from "lucide-react";
import { useAppData } from "@/lib/app-data";
import { api, ApiError } from "@/lib/api";
import type {
  LessonDetail,
  LessonStatus,
  ModuleDetail,
  VideoProgressResponse,
} from "@/lib/types";
import {
  canContinueLesson,
  module01VideoAssets,
  oneLineSummary,
  videoRegisterMessage,
  type Module01VideoAssets,
} from "@/lib/learning";
import { cn } from "@/lib/format";
import { Badge } from "@/components/page";
import { Alert, Spinner } from "@/components/ui";
import { PracticeExercises } from "@/components/learning/practice-exercises";
import { Markdown } from "@/components/markdown";

/** Aulas com composição própria: legenda disponível, mas sem cobrir o desenho. */
const CAPTIONS_OPT_IN = new Set(["o-que-e-dinheiro"]);

function VideoPlaceholder() {
  return (
    <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.07] bg-[#0d0d0d] text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-neutral-500">
        <VideoOff className="h-5 w-5" />
      </div>
      <div>
        <p className="text-[13px] font-medium text-neutral-300">Vídeo em preparação</p>
        <p className="mt-1 max-w-sm px-6 text-[11px] leading-5 text-neutral-500">
          O vídeo é publicado após revisão editorial. O CONTINUAR será liberado quando ele estiver
          disponível e você assistir até o fim.
        </p>
      </div>
    </div>
  );
}

function LessonVideo({
  slug,
  local,
  checked,
  remoteUrl,
  onEnded,
}: {
  slug: string;
  local: Module01VideoAssets | null;
  checked: boolean;
  remoteUrl: string | null;
  onEnded: (positionSeconds: number, durationSeconds: number) => void;
}) {
  const source = local?.mp4 ?? remoteUrl ?? null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [source]);

  if (!checked && !local) {
    return (
      <div
        className="aspect-video animate-pulse rounded-xl border border-white/[0.06] bg-[#111111]"
        role="status"
        aria-label="Carregando vídeo da aula"
      />
    );
  }

  if (!source) return <VideoPlaceholder />;

  if (failed && local) {
    // Ambiente sem os arquivos locais (CI/preview sem Storage): mantém o
    // placeholder editorial em vez de expor uma mensagem de infraestrutura.
    return <VideoPlaceholder />;
  }

  if (failed) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full border border-red-500/30 bg-red-500/10 text-red-300">
          <VideoOff className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[13px] font-medium text-red-200">
            {local ? "Não foi possível carregar o vídeo local do Módulo 01." : "Não foi possível reproduzir o vídeo desta aula."}
          </p>
          <p className="mt-1 max-w-md px-6 text-[11px] leading-5 text-neutral-400">
            {local
              ? `Verifique se public/videos/module-01/${slug}.mp4 existe e rode o script de sincronização do Módulo 01.`
              : "Tente recarregar a página. Se o problema continuar, o vídeo pode estar indisponível."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-black" data-reveal-auto="zoom">
      <video
        key={source}
        controls
        preload="metadata"
        playsInline
        crossOrigin="anonymous"
        className="aspect-video w-full"
        src={source}
        poster={local?.poster}
        aria-label="Vídeo da aula"
        onError={() => setFailed(true)}
        onEnded={(event) => {
          const element = event.currentTarget;
          const position = Number.isFinite(element.currentTime) ? element.currentTime : 0;
          const duration = Number.isFinite(element.duration) ? element.duration : 0;
          onEnded(position, duration);
        }}
      >
        {local && (
          <track
            {...({ type: "text/vtt" } as Record<string, string>)}
            kind="captions"
            src={local.captions}
            srcLang="pt-BR"
            label="Português"
            default={!CAPTIONS_OPT_IN.has(slug)}
          />
        )}
        Seu navegador não suporta a reprodução de vídeo.
      </video>
    </div>
  );
}

export default function LessonPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;
  const { progress, reload } = useAppData();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [status, setStatus] = useState<LessonStatus | null>(null);
  const [videoChecked, setVideoChecked] = useState(false);
  const [remoteVideoUrl, setRemoteVideoUrl] = useState<string | null>(null);
  const [watchedLocally, setWatchedLocally] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [videoWarning, setVideoWarning] = useState<string | null>(null);
  const [pendingVideo, setPendingVideo] = useState<{
    positionSeconds: number;
    durationSeconds: number;
  } | null>(null);
  const [locked, setLocked] = useState<boolean | null>(null);
  const [previous, setPrevious] = useState<{ slug: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLesson(null);
    setStatus(null);
    setVideoChecked(false);
    setWatchedLocally(false);
    setSummaryOpen(false);
    setVideoWarning(null);
    setPendingVideo(null);
    setLocked(null);
    setPrevious(null);
    setError(null);

    api
      .get<LessonDetail>(`/api/v1/content/lessons/${slug}`)
      .then(async (data) => {
        if (!active) return;
        setLesson(data);

        const [statusResult, moduleResult] = await Promise.allSettled([
          api.get<LessonStatus>(`/api/v1/progress/lessons/${data.id}`),
          data.order > 1
            ? api.get<ModuleDetail>(`/api/v1/content/modules/${data.moduleSlug}`)
            : Promise.resolve(null),
        ]);
        if (!active) return;

        if (statusResult.status === "fulfilled") setStatus(statusResult.value);
        setVideoChecked(true);

        if (data.order <= 1) {
          setLocked(false);
          return;
        }

        const moduleData = moduleResult.status === "fulfilled" ? moduleResult.value : null;
        const previousLesson =
          moduleData?.lessons.find((item) => item.order === data.order - 1) ??
          moduleData?.lessons[data.order - 2];
        if (!previousLesson) {
          // Sem a lista do módulo não há como provar o bloqueio no cliente.
          setLocked(false);
          return;
        }
        setPrevious({ slug: previousLesson.slug, title: previousLesson.title });

        try {
          const previousStatus = await api.get<LessonStatus>(
            `/api/v1/progress/lessons/${previousLesson.id}`,
          );
          if (active) setLocked(previousStatus.completed !== true);
        } catch {
          if (!active) return;
          // Progresso desconhecido: não bloqueia no cliente; o servidor decide.
          setLocked(false);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : "Aula não encontrada.");
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!lesson?.id) return;
    void api
      .post("/api/v1/learning/events", {
        eventType: "LESSON_STARTED",
        lessonId: lesson.id,
      })
      .catch(() => {
        // Analytics é melhor esforço; não bloqueia a aula.
      });
  }, [lesson?.id]);

  useEffect(() => {
    let active = true;
    setRemoteVideoUrl(null);
    api
      .get<{ url: string }>(`/api/v1/content/lessons/${slug}/video`)
      .then((data) => {
        if (active) setRemoteVideoUrl(data.url);
      })
      .catch(() => {
        // O fallback local (NEXT_PUBLIC_VIDEO_BASE_URL) continua valendo.
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const completedFromProgress = lesson
    ? (progress?.completedLessonIds ?? []).includes(lesson.id)
    : false;
  const completed = status?.completed ?? completedFromProgress;
  const videoWatched = watchedLocally || status?.videoWatched === true || completed;
  const requiresVideo = lesson ? lesson.contentType === "VIDEO" : true;
  const canContinue = canContinueLesson({ videoWatched, completed, requiresVideo });
  const localVideo = module01VideoAssets(slug);

  async function registerVideo(positionSeconds: number, durationSeconds: number) {
    if (!lesson) return;
    setRegistering(true);
    setVideoWarning(null);
    setPendingVideo({ positionSeconds, durationSeconds });
    try {
      await api.post<VideoProgressResponse>(`/api/v1/progress/lessons/${lesson.id}/video`, {
        watched: true,
        positionSeconds: Math.max(0, Math.round(positionSeconds)),
        durationSeconds: Math.max(0, Math.round(durationSeconds)),
      });
      setWatchedLocally(true);
      setPendingVideo(null);
      try {
        const fresh = await api.get<LessonStatus>(`/api/v1/progress/lessons/${lesson.id}`);
        setStatus(fresh);
      } catch {
        // `watchedLocally` mantém o CONTINUAR liberado para o evento já ocorrido.
      }
      await reload();
    } catch (err) {
      setVideoWarning(videoRegisterMessage(err));
    } finally {
      setRegistering(false);
    }
  }

  if (error && !lesson) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center text-[12px] text-red-200">
        {error}
        <Link href="/app/aprender" className="btn-secondary mt-4 inline-flex">
          Voltar ao mapa
        </Link>
      </div>
    );
  }

  if (!lesson) return <Spinner label="Carregando aula" />;
  const objectives = lesson.objectives ?? [];
  const resources = lesson.resources ?? [];
  const exercises = lesson.exercises ?? [];

  if (locked === null) return <Spinner label="Verificando liberação da aula" />;

  if (locked) {
    return (
      <div className="mx-auto max-w-xl">
        <div data-reveal-auto="up" className="card p-6 text-center sm:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/[0.05] text-neutral-300">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
            Aula bloqueada
          </p>
          <h1 className="mt-2 text-[26px] font-medium tracking-[-0.035em] text-neutral-100">
            Conclua a aula anterior primeiro.
          </h1>
          <p className="mt-3 text-[12px] leading-6 text-neutral-400">
            A trilha é sequencial: cada aula prepara a próxima. Você poderá abrir esta aula assim que
            concluir
            {previous ? ` “${previous.title}”` : " a aula anterior"}.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            {previous && (
              <Link href={`/app/aprender/aula/${previous.slug}`} className="btn-primary">
                Ir para a aula anterior <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link href="/app/aprender" className="btn-secondary">
              Voltar ao mapa
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header data-reveal-auto="up">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-accent">
          {lesson.categoryName} · Aula {lesson.order}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="max-w-2xl text-[30px] font-medium leading-[1.15] tracking-[-0.04em] text-neutral-100 sm:text-[36px]">
            {lesson.title}
          </h1>
          {completed ? (
            <span key="completed" className="animate-badge-in motion-reduce:animate-none">
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" /> Concluída
              </Badge>
            </span>
          ) : canContinue ? (
            <span key="watched" className="animate-badge-in motion-reduce:animate-none">
              <Badge tone="accent">
                <CheckCircle2 className="h-3 w-3" /> {requiresVideo ? "Vídeo assistido" : "Pronto para o quiz"}
              </Badge>
            </span>
          ) : null}
        </div>
      </header>

      {lesson.description && (
        <p className="max-w-3xl text-[13px] leading-6 text-neutral-400">{lesson.description}</p>
      )}

      {objectives.length > 0 && (
        <section className="rounded-xl border border-white/[0.07] bg-[#111111] p-4 sm:p-5" aria-labelledby="objetivos">
          <div className="flex items-center gap-2 text-accent">
            <Target className="h-4 w-4" aria-hidden="true" />
            <h2 id="objetivos" className="text-[10px] font-semibold uppercase tracking-[0.16em]">
              Objetivos desta aula
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-[12px] leading-5 text-neutral-300">
            {objectives.map((objective) => (
              <li key={objective} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {objective}
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && <Alert>{error}</Alert>}

      {requiresVideo ? (
        <LessonVideo
          slug={slug}
          local={localVideo}
          remoteUrl={remoteVideoUrl}
          checked={videoChecked || localVideo !== null}
          onEnded={(position, duration) => void registerVideo(position, duration)}
        />
      ) : (
        <div className="rounded-xl border border-accent/20 bg-accent/[0.04] px-4 py-3 text-[12px] leading-5 text-neutral-300">
          Esta é uma aula de leitura e prática. O quiz fica disponível abaixo; concluir o quiz
          registra a aula e o XP.
        </div>
      )}

      {videoWarning && (
        <Alert tone="warning">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>{videoWarning}</span>
            {pendingVideo && (
              <button
                type="button"
                onClick={() => void registerVideo(pendingVideo.positionSeconds, pendingVideo.durationSeconds)}
                className="btn-secondary px-3 py-1.5 text-[11px]"
                disabled={registering}
              >
                {registering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Tentar registrar novamente
              </button>
            )}
          </div>
        </Alert>
      )}
      {lesson.contentMd && (
        <div className="rounded-xl border border-white/[0.07] bg-[#0d0d0d] p-5 sm:p-7">
          <Markdown content={lesson.contentMd} />
        </div>
      )}

      {resources.length > 0 && (
        <section className="rounded-xl border border-white/[0.07] bg-[#111111] p-4 sm:p-5" aria-labelledby="fontes">
          <h2 id="fontes" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
            Fontes e materiais
          </h2>
          <ul className="mt-3 space-y-2.5">
            {resources.map((resource) => (
              <li key={resource.id} className="text-[11px] leading-5 text-neutral-400">
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 font-medium text-neutral-200 underline decoration-white/20 underline-offset-4 hover:text-accent"
                >
                  {resource.title} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <span className="block">
                  {resource.institution ?? "Fonte"}
                  {resource.reviewedAt ? ` · revisado em ${resource.reviewedAt}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            if (canContinue) router.push(`/app/aprender/quiz/${slug}`);
          }}
          className={cn(
            "w-full text-[11px] sm:w-auto",
            canContinue ? "btn-primary" : "btn-secondary",
          )}
          disabled={!canContinue || registering}
          title={canContinue ? undefined : "Assista ao vídeo até o fim para continuar."}
        >
          {registering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          {requiresVideo ? "Continuar" : "Ir para o quiz"} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div data-reveal-auto="fade" className="overflow-hidden rounded-xl border border-accent/20 bg-accent/[0.04]">
        <button
          type="button"
          onClick={() => setSummaryOpen((open) => !open)}
          aria-expanded={summaryOpen}
          aria-controls="lesson-summary"
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-accent/[0.03]"
        >
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
            Em uma frase
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-accent/70 transition-transform duration-300",
              summaryOpen && "rotate-180",
            )}
          />
        </button>
        {summaryOpen && (
          <p
            id="lesson-summary"
            className="animate-fade-up px-4 pb-3.5 text-[12px] leading-6 text-neutral-300 motion-reduce:animate-none"
          >
            {oneLineSummary(lesson.contentMd)}
          </p>
        )}
      </div>

      <PracticeExercises
        lessonId={lesson.id}
        lessonSlug={lesson.slug}
        exercises={exercises}
        completedExerciseIds={status?.completedExerciseIds ?? []}
        onCompleted={async () => {
          try {
            const fresh = await api.get<LessonStatus>(`/api/v1/progress/lessons/${lesson.id}`);
            setStatus(fresh);
          } catch {
            // O progresso agregado ainda é atualizado por reload().
          }
          await reload();
        }}
      />
    </div>
  );
}
