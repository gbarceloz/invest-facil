package com.investfacil.api.content;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/content")
public class ContentAdminController {

    private final ContentAdminService content;

    public ContentAdminController(ContentAdminService content) {
        this.content = content;
    }

    @GetMapping("/lessons")
    public List<ContentAdminDtos.AdminLessonView> lessons() {
        return content.list();
    }

    @PatchMapping("/lessons/{id}")
    public ContentAdminDtos.AdminLessonView update(
            @PathVariable UUID id,
            @Valid @RequestBody ContentAdminDtos.UpdateLessonRequest request) {
        return content.update(id, request);
    }
}
