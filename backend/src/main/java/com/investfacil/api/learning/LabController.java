package com.investfacil.api.learning;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/labs")
public class LabController {

    private final LabService labs;

    public LabController(LabService labs) {
        this.labs = labs;
    }

    @PostMapping("/budget/evaluate")
    public LabDtos.BudgetResult budget(@Valid @RequestBody LabDtos.BudgetRequest request) {
        return labs.budget(request);
    }

    @PostMapping("/reserve/evaluate")
    public LabDtos.ReserveResult reserve(@Valid @RequestBody LabDtos.ReserveRequest request) {
        return labs.reserve(request);
    }
}
