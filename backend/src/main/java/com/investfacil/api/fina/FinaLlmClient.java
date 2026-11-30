package com.investfacil.api.fina;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface FinaLlmClient {

    Optional<String> complete(String systemPrompt, List<Map<String, String>> messages);

    boolean configured();
}
