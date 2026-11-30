package com.investfacil.api.videos;

import java.util.List;

/**
 * Catálogo dos vídeos públicos já publicados no Storage do website.
 *
 * <p>É a mesma mídia usada por `NEXT_PUBLIC_VIDEO_BASE_URL` no frontend. O
 * backend registra a URL em `video_assets.external_url` para que website e
 * aplicativo consumam a mesma referência, sem service role no cliente.</p>
 */
public final class PublicVideoCatalog {

    public static final String BUCKET_BASE =
            "https://asxtzihbzwofbcxeoevv.supabase.co/storage/v1/object/public/"
                    + "module01-videos/module-01";

    private PublicVideoCatalog() {
    }

    public record Entry(String lessonSlug, String fileName, long sizeBytes,
                        int durationSeconds) {
        public String url() {
            return BUCKET_BASE + "/" + fileName + ".mp4";
        }
    }

    public static List<Entry> entries() {
        return List.of(
                new Entry("o-que-e-dinheiro", "o-que-e-dinheiro-v12", 12_105_877, 65),
                new Entry("por-que-o-dinheiro-tem-valor",
                        "por-que-o-dinheiro-tem-valor-v4", 13_512_432, 68),
                new Entry("como-o-dinheiro-surgiu", "como-o-dinheiro-surgiu-v4",
                        32_127_941, 113),
                new Entry("o-que-e-inflacao", "o-que-e-inflacao-v6", 28_408_411, 108),
                new Entry("por-que-100-hoje-nao-vale-o-mesmo-no-futuro",
                        "por-que-100-hoje-nao-vale-o-mesmo-no-futuro-v5",
                        24_578_828, 102),
                new Entry("o-que-e-poder-de-compra", "o-que-e-poder-de-compra-v4",
                        15_644_829, 97),
                new Entry("o-que-sao-juros", "o-que-sao-juros-v3", 17_086_199, 106),
                new Entry("juros-simples-vs-compostos",
                        "juros-simples-vs-compostos", 46_690_091, 120));
    }
}
