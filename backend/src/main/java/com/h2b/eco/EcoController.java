package com.h2b.eco;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/eco")
@RequiredArgsConstructor
public class EcoController {

    private final OnnxEcoAnalyzerService analyzerService;

    @PostMapping("/analyze")
    public EcoAnalysisResponse analyze(@Valid @RequestBody EcoAnalyzeRequest request) {
        return analyzerService.analyze(request.title(), request.description(), request.priceKgs());
    }
}
