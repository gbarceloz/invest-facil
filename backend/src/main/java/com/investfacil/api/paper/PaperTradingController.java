package com.investfacil.api.paper;

import com.investfacil.api.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/paper/portfolios")
public class PaperTradingController {

    private final PaperTradingService paper;

    public PaperTradingController(PaperTradingService paper) {
        this.paper = paper;
    }

    @GetMapping
    public List<PaperDtos.PortfolioView> list(@AuthenticationPrincipal CurrentUser principal) {
        return paper.list(principal.id());
    }

    @GetMapping("/{id}")
    public PaperDtos.PortfolioView get(@AuthenticationPrincipal CurrentUser principal,
                                       @PathVariable UUID id) {
        return paper.get(principal.id(), id);
    }

    @PostMapping
    public ResponseEntity<PaperDtos.PortfolioView> create(
            @AuthenticationPrincipal CurrentUser principal,
            @Valid @RequestBody PaperDtos.CreatePortfolioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paper.create(principal.id(), request));
    }

    @PostMapping("/{id}/orders")
    public ResponseEntity<PaperDtos.PortfolioView> trade(
            @AuthenticationPrincipal CurrentUser principal,
            @PathVariable UUID id,
            @Valid @RequestBody PaperDtos.TradeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paper.trade(principal.id(), id, request));
    }

    @PostMapping("/{id}/reset")
    public PaperDtos.PortfolioView reset(@AuthenticationPrincipal CurrentUser principal,
                                         @PathVariable UUID id) {
        return paper.reset(principal.id(), id);
    }
}
