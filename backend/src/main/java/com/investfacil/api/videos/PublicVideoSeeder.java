package com.investfacil.api.videos;

import com.investfacil.api.config.AppProperties;
import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.content.Lesson;
import com.investfacil.api.content.LessonRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registra os vídeos públicos do Módulo 01 em `video_assets` após o seed de
 * conteúdo. Idempotente e restrito a ativos com prefixo `external/public/`:
 * um upload privado feito pelo admin nunca é sobrescrito.
 */
@Component
@Order(2)
public class PublicVideoSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PublicVideoSeeder.class);
    private static final String EXTERNAL_PREFIX = "external/public/";

    private final AppProperties properties;
    private final LessonRepository lessons;
    private final VideoAssetRepository assets;
    private final UserContext context;

    public PublicVideoSeeder(AppProperties properties, LessonRepository lessons,
                             VideoAssetRepository assets, UserContext context) {
        this.properties = properties;
        this.lessons = lessons;
        this.assets = assets;
        this.context = context;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.getVideos().isPublicCatalogEnabled()) {
            return;
        }
        context.clear();
        context.setSeed(true);
        context.setFlow("SEED");
        context.applyToCurrentTransaction();
        try {
            seed();
        } finally {
            context.clear();
        }
    }

    private void seed() {
        int created = 0;
        int updated = 0;
        for (PublicVideoCatalog.Entry entry : PublicVideoCatalog.entries()) {
            Lesson lesson = lessons.findBySlugAndPublishedTrue(entry.lessonSlug())
                    .orElse(null);
            if (lesson == null) {
                log.warn("Vídeo público sem aula publicada: {}", entry.lessonSlug());
                continue;
            }
            VideoAsset asset = assets.findByLessonId(lesson.getId()).orElse(null);
            if (asset == null) {
                asset = new VideoAsset();
                asset.setLessonId(lesson.getId());
                asset.setStoragePath(EXTERNAL_PREFIX + entry.fileName() + ".mp4");
                created++;
            } else if (!asset.getStoragePath().startsWith(EXTERNAL_PREFIX)) {
                // Ativo privado/upload do admin: preservar.
                continue;
            } else {
                updated++;
            }
            asset.setExternalUrl(entry.url());
            asset.setStatus("PUBLISHED");
            asset.setMime("video/mp4");
            asset.setSizeBytes(entry.sizeBytes());
            asset.setDurationSeconds(entry.durationSeconds());
            assets.save(asset);
        }
        log.info("Catálogo público de vídeos: {} criado(s), {} atualizado(s).",
                created, updated);
    }
}
