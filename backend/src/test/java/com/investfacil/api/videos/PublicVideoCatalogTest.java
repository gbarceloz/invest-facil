package com.investfacil.api.videos;

import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.content.Lesson;
import com.investfacil.api.content.LessonRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PublicVideoCatalogTest {

    @Test
    void seederRegistersPublicAssetWithRealUrlAndMetadata() {
        AppProperties properties = new AppProperties();
        LessonRepository lessons = mock(LessonRepository.class);
        VideoAssetRepository assets = mock(VideoAssetRepository.class);
        UUID lessonId = UUID.randomUUID();
        Lesson lesson = new Lesson();
        lesson.setId(lessonId);
        lesson.setSlug("o-que-e-dinheiro");
        when(lessons.findBySlugAndPublishedTrue(anyString()))
                .thenReturn(Optional.empty());
        when(lessons.findBySlugAndPublishedTrue("o-que-e-dinheiro"))
                .thenReturn(Optional.of(lesson));
        when(assets.findByLessonId(lessonId)).thenReturn(Optional.empty());

        new PublicVideoSeeder(properties, lessons, assets, mock(UserContext.class)).run(null);

        ArgumentCaptor<VideoAsset> saved = ArgumentCaptor.forClass(VideoAsset.class);
        verify(assets).save(saved.capture());
        VideoAsset asset = saved.getValue();
        assertEquals("PUBLISHED", asset.getStatus());
        assertEquals("video/mp4", asset.getMime());
        assertEquals(12_105_877L, asset.getSizeBytes());
        assertEquals(65, asset.getDurationSeconds());
        assertTrue(asset.getStoragePath().startsWith("external/public/"));
        assertTrue(asset.getExternalUrl().endsWith("o-que-e-dinheiro-v12.mp4"));
    }

    @Test
    void seederNeverOverwritesPrivateUpload() {
        AppProperties properties = new AppProperties();
        LessonRepository lessons = mock(LessonRepository.class);
        VideoAssetRepository assets = mock(VideoAssetRepository.class);
        UUID lessonId = UUID.randomUUID();
        Lesson lesson = new Lesson();
        lesson.setId(lessonId);
        lesson.setSlug("o-que-e-dinheiro");
        VideoAsset privateAsset = new VideoAsset();
        privateAsset.setLessonId(lessonId);
        privateAsset.setStoragePath("videos/private/upload.mp4");
        privateAsset.setStatus("PUBLISHED");
        when(lessons.findBySlugAndPublishedTrue(anyString()))
                .thenReturn(Optional.empty());
        when(lessons.findBySlugAndPublishedTrue("o-que-e-dinheiro"))
                .thenReturn(Optional.of(lesson));
        when(assets.findByLessonId(lessonId)).thenReturn(Optional.of(privateAsset));

        new PublicVideoSeeder(properties, lessons, assets, mock(UserContext.class)).run(null);

        verify(assets, never()).save(any());
        assertEquals("videos/private/upload.mp4", privateAsset.getStoragePath());
        assertEquals(null, privateAsset.getExternalUrl());
    }

    @Test
    void playbackPrefersExternalUrlOverSigning() {
        VideoAssetRepository assets = mock(VideoAssetRepository.class);
        SupabaseStorageClient storage = mock(SupabaseStorageClient.class);
        AppProperties properties = new AppProperties();
        UUID lessonId = UUID.randomUUID();
        VideoAsset asset = new VideoAsset();
        asset.setLessonId(lessonId);
        asset.setStoragePath("external/public/o-que-e-dinheiro-v12.mp4");
        asset.setExternalUrl(PublicVideoCatalog.BUCKET_BASE
                + "/o-que-e-dinheiro-v12.mp4");
        asset.setStatus("PUBLISHED");
        asset.setMime("video/mp4");
        asset.setDurationSeconds(65);
        when(assets.findByLessonId(lessonId)).thenReturn(Optional.of(asset));
        when(storage.isConfigured()).thenReturn(true);

        VideoService service = new VideoService(assets, storage, null, properties);
        VideoDtos.VideoView view = service.playback(lessonId);

        assertEquals("EXTERNAL", view.source());
        assertTrue(view.url().endsWith("o-que-e-dinheiro-v12.mp4"));
        assertEquals(65, view.durationSeconds());
        verify(storage, never()).signedUrl(anyString(), anyLong());
    }
}
