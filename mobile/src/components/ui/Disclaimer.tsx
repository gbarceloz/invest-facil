import { AppText } from "./AppText";
import { palette, spacing } from "@/theme";

export const DEFAULT_DISCLAIMER =
  "Conteúdo educativo. Não constitui recomendação de investimento. Simulações usam taxas hipotéticas e não representam garantia de retorno.";

export function Disclaimer({ text = DEFAULT_DISCLAIMER }: { text?: string }) {
  return (
    <AppText
      variant="small"
      color={palette.textFaint}
      style={{ marginTop: spacing.xl, fontSize: 11, lineHeight: 17 }}
    >
      {text}
    </AppText>
  );
}
