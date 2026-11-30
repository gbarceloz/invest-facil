package com.investfacil.api.content;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.progress.QuizQuestion;
import com.investfacil.api.progress.QuizQuestionRepository;
import com.investfacil.api.videos.PublicVideoCatalog;
import com.investfacil.api.videos.VideoAsset;
import com.investfacil.api.videos.VideoAssetRepository;
import org.springframework.http.HttpStatus;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ContentAdminService {

    private final LessonRepository lessons;
    private final CourseModuleRepository modules;
    private final UnitRepository units;
    private final LessonResourceRepository resources;
    private final LessonExerciseRepository exercises;
    private final QuizQuestionRepository questions;
    private final VideoAssetRepository videos;

    public ContentAdminService(LessonRepository lessons, CourseModuleRepository modules,
                               UnitRepository units, LessonResourceRepository resources,
                               LessonExerciseRepository exercises, QuizQuestionRepository questions,
                               VideoAssetRepository videos) {
        this.lessons = lessons;
        this.modules = modules;
        this.units = units;
        this.resources = resources;
        this.exercises = exercises;
        this.questions = questions;
        this.videos = videos;
    }

    @Transactional(readOnly = true)
    public List<ContentAdminDtos.AdminLessonView> list() {
        Map<UUID, CourseModule> moduleById = modules.findAll().stream()
                .collect(Collectors.toMap(CourseModule::getId, Function.identity()));
        Map<UUID, Unit> unitById = units.findAll().stream()
                .collect(Collectors.toMap(Unit::getId, Function.identity()));
        return lessons.findAllByOrderByModuleIdAscDisplayOrderAsc().stream()
                .map(lesson -> view(lesson, moduleById.get(lesson.getModuleId()),
                        lesson.getUnitId() == null ? null : unitById.get(lesson.getUnitId())))
                .toList();
    }

    @Transactional
    @CacheEvict(cacheNames = "content", allEntries = true)
    public ContentAdminDtos.AdminLessonView update(UUID id,
                                                   ContentAdminDtos.UpdateLessonRequest request) {
        Lesson lesson = lessons.findById(id)
                .orElseThrow(() -> BusinessException.notFound("Aula não encontrada."));
        boolean changed = false;
        if (request.title() != null && !request.title().isBlank()
                && !request.title().equals(lesson.getTitle())) {
            lesson.setTitle(request.title().trim());
            changed = true;
        }
        if (request.description() != null) {
            lesson.setDescription(request.description().trim());
            changed = true;
        }
        if (request.contentMd() != null) {
            lesson.setContentMd(request.contentMd());
            changed = true;
        }
        if (request.objectives() != null) {
            lesson.setObjectives(request.objectives());
            changed = true;
        }
        if (request.concepts() != null) {
            lesson.setConcepts(request.concepts());
            changed = true;
        }
        if (request.prerequisites() != null) {
            lesson.setPrerequisites(request.prerequisites());
            changed = true;
        }
        if (request.level() != null) {
            lesson.setLevel(parseLevel(request.level()));
        }
        if (request.contentType() != null) {
            lesson.setContentType(parseType(request.contentType()));
            changed = true;
        }
        if (request.estimatedMin() != null) {
            lesson.setEstimatedMin(request.estimatedMin());
            changed = true;
        }

        ContentStatus target = request.contentStatus() == null
                ? lesson.getContentStatus() : parseStatus(request.contentStatus());
        if (target != lesson.getContentStatus()) {
            validateTransition(lesson.getContentStatus(), target);
            lesson.setContentStatus(target);
        }
        if (Boolean.TRUE.equals(request.reviewed())
                || target == ContentStatus.APPROVED
                || target == ContentStatus.PUBLISHED) {
            lesson.setReviewedAt(Instant.now());
        }

        List<String> issues = validationIssues(lesson);
        if (target == ContentStatus.PUBLISHED && !issues.isEmpty()) {
            throw new BusinessException(HttpStatus.CONFLICT, "CONTENT_NOT_READY",
                    "A aula ainda não atende aos requisitos de publicação.",
                    Map.of("issues", issues));
        }
        if (changed) {
            lesson.setVersion(lesson.getVersion() + 1);
        }
        lessons.save(lesson);

        CourseModule module = modules.findById(lesson.getModuleId()).orElse(null);
        Unit unit = lesson.getUnitId() == null ? null
                : units.findById(lesson.getUnitId()).orElse(null);
        return view(lesson, module, unit);
    }

    private ContentAdminDtos.AdminLessonView view(Lesson lesson, CourseModule module, Unit unit) {
        boolean hasVideo = hasVideo(lesson);
        long quizCount = questions.countByLessonId(lesson.getId());
        return new ContentAdminDtos.AdminLessonView(
                lesson.getId(), lesson.getSlug(), lesson.getTitle(),
                module != null ? module.getSlug() : null,
                module != null ? module.getTitle() : null,
                unit != null ? unit.getSlug() : null,
                lesson.getContentType().name(), lesson.getLevel().name(),
                lesson.getContentStatus().name(), lesson.getVersion(),
                lesson.getEstimatedMin() == null ? 0 : lesson.getEstimatedMin(),
                lesson.getUpdatedAt(), lesson.getReviewedAt(), lesson.getPublishedAt(),
                hasVideo, quizCount > 0,
                (int) resources.countByLessonId(lesson.getId()),
                (int) exercises.countByLessonId(lesson.getId()),
                validationIssues(lesson));
    }

    private boolean hasVideo(Lesson lesson) {
        if (PublicVideoCatalog.entries().stream()
                .anyMatch(entry -> entry.lessonSlug().equals(lesson.getSlug()))) {
            return true;
        }
        return videos.findByLessonId(lesson.getId())
                .map(VideoAsset::getStatus)
                .map("PUBLISHED"::equals)
                .orElse(false);
    }

    private List<String> validationIssues(Lesson lesson) {
        List<String> issues = new ArrayList<>();
        if (lesson.getTitle() == null || lesson.getTitle().isBlank()) {
            issues.add("Título obrigatório.");
        }
        if (lesson.getDescription() == null || lesson.getDescription().isBlank()) {
            issues.add("Descrição obrigatória.");
        }
        if (lesson.getContentMd() == null || lesson.getContentMd().isBlank()) {
            issues.add("Conteúdo textual obrigatório.");
        }
        if (lesson.getObjectives() == null || lesson.getObjectives().isEmpty()) {
            issues.add("Inclua ao menos um objetivo de aprendizagem.");
        }
        if (lesson.getConcepts() == null || lesson.getConcepts().isEmpty()) {
            issues.add("Inclua ao menos um conceito avaliável.");
        }
        if (lesson.getEstimatedMin() == null || lesson.getEstimatedMin() < 1) {
            issues.add("Duração estimada obrigatória.");
        }
        if (lesson.getContentType() == LessonContentType.VIDEO && !hasVideo(lesson)) {
            issues.add("Vídeo ainda não publicado para esta aula.");
        }
        if (resources.countByLessonId(lesson.getId()) == 0) {
            issues.add("Inclua ao menos uma fonte ou material de referência.");
        }
        if (lesson.getReviewedAt() == null) {
            issues.add("Registre a data de revisão editorial.");
        }
        long quizCount = questions.countByLessonId(lesson.getId());
        if (quizCount > 0) {
            for (QuizQuestion question : questions.findByLessonIdOrderByPositionAsc(
                    lesson.getId())) {
                if (question.getOptions() == null || question.getOptions().size() < 2) {
                    issues.add("Questão " + question.getPosition() + " precisa de 2+ alternativas.");
                }
                if (question.getExplanation() == null
                        || question.getExplanation().isBlank()) {
                    issues.add("Questão " + question.getPosition() + " precisa de explicação.");
                }
            }
        }
        return issues;
    }

    private static void validateTransition(ContentStatus from, ContentStatus to) {
        if (from == to) return;
        boolean allowed = switch (from) {
            case DRAFT -> to == ContentStatus.IN_REVIEW || to == ContentStatus.ARCHIVED;
            case IN_REVIEW -> to == ContentStatus.APPROVED || to == ContentStatus.DRAFT
                    || to == ContentStatus.ARCHIVED;
            case APPROVED -> to == ContentStatus.PUBLISHED || to == ContentStatus.IN_REVIEW
                    || to == ContentStatus.ARCHIVED;
            case PUBLISHED -> to == ContentStatus.ARCHIVED || to == ContentStatus.IN_REVIEW;
            case ARCHIVED -> to == ContentStatus.DRAFT;
        };
        if (!allowed) {
            throw new BusinessException(HttpStatus.CONFLICT, "INVALID_CONTENT_TRANSITION",
                    "Transição editorial não permitida: " + from + " → " + to + ".");
        }
    }

    private static LessonLevel parseLevel(String value) {
        try {
            return LessonLevel.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw BusinessException.badRequest("INVALID_LEVEL", "Nível inválido.");
        }
    }

    private static LessonContentType parseType(String value) {
        try {
            return LessonContentType.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw BusinessException.badRequest("INVALID_CONTENT_TYPE", "Tipo de aula inválido.");
        }
    }

    private static ContentStatus parseStatus(String value) {
        try {
            return ContentStatus.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw BusinessException.badRequest("INVALID_CONTENT_STATUS", "Status editorial inválido.");
        }
    }
}
