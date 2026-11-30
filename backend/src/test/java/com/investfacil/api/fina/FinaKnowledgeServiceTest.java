package com.investfacil.api.fina;

import com.investfacil.api.content.ArticleRepository;
import com.investfacil.api.content.CourseModuleRepository;
import com.investfacil.api.content.Lesson;
import com.investfacil.api.content.LessonRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FinaKnowledgeServiceTest {

    @Test
    void retrievesPlatformLessonContentForAConcept() {
        LessonRepository lessons = mock(LessonRepository.class);
        ArticleRepository articles = mock(ArticleRepository.class);
        CourseModuleRepository modules = mock(CourseModuleRepository.class);

        Lesson lesson = new Lesson();
        lesson.setId(UUID.randomUUID());
        lesson.setModuleId(UUID.randomUUID());
        lesson.setSlug("o-que-e-blockchain");
        lesson.setTitle("O que é blockchain");
        lesson.setDescription("Uma introdução simples ao registro distribuído.");
        lesson.setContentMd("Blockchain é um registro distribuído que organiza "
                + "informações em blocos encadeados. Cada bloco aponta para o anterior.");
        lesson.setConcepts(List.of("blockchain", "registro distribuído"));

        when(lessons.findByPublishedTrueOrderByDisplayOrderAsc())
                .thenReturn(List.of(lesson));
        when(articles.findByPublishedTrueOrderByPublishedAtDesc()).thenReturn(List.of());
        when(modules.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());

        FinaKnowledgeService service = new FinaKnowledgeService(lessons, articles, modules);
        var hits = service.search("o que é blockchain?", 3);

        assertFalse(hits.isEmpty());
        assertTrue(hits.get(0).title().contains("blockchain"));
        assertTrue(hits.get(0).excerpt().contains("registro distribuído"));
        assertTrue(service.promptContext("blockchain").contains("CONTEÚDO DA PLATAFORMA"));
    }

    @Test
    void returnsEmptyWhenThemeIsNotInTheCatalog() {
        LessonRepository lessons = mock(LessonRepository.class);
        ArticleRepository articles = mock(ArticleRepository.class);
        CourseModuleRepository modules = mock(CourseModuleRepository.class);
        when(lessons.findByPublishedTrueOrderByDisplayOrderAsc()).thenReturn(List.of());
        when(articles.findByPublishedTrueOrderByPublishedAtDesc()).thenReturn(List.of());
        when(modules.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());

        FinaKnowledgeService service = new FinaKnowledgeService(lessons, articles, modules);
        assertTrue(service.search("fotossíntese", 3).isEmpty());
    }
}
