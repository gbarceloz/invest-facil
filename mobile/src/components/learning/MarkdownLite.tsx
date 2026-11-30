import { Linking, StyleSheet, Text, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { fonts, palette, radii, spacing } from "@/theme";

interface MarkdownLiteProps {
  content: string;
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(INLINE_PATTERN).filter((part) => part.length > 0);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <Text key={key} style={styles.bold}>
          {part.slice(2, -2)}
        </Text>
      );
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <Text key={key} style={styles.italic}>
          {part.slice(1, -1)}
        </Text>
      );
    }

    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Text
          key={key}
          accessibilityRole="link"
          style={styles.link}
          onPress={() => {
            if (link[2]) void Linking.openURL(link[2]);
          }}
        >
          {link[1]}
        </Text>
      );
    }

    return part;
  });
}

/**
 * Renderizador enxuto para o markdown editorial do Invest Fácil.
 * Cobre títulos nível 2, parágrafos, listas, negrito, itálico, links e citações.
 * O conteúdo do seed não usa tabelas, código ou HTML.
 */
export function MarkdownLite({ content }: MarkdownLiteProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <View style={styles.container}>
      {blocks.map((block, blockIndex) => {
        const key = `block-${blockIndex}`;

        if (block.startsWith("## ")) {
          return (
            <AppText key={key} variant="h2" style={styles.h2}>
              {renderInline(block.slice(3).trim(), key)}
            </AppText>
          );
        }

        if (block.startsWith("### ")) {
          return (
            <AppText key={key} variant="title" style={styles.h3}>
              {renderInline(block.slice(4).trim(), key)}
            </AppText>
          );
        }

        if (block.startsWith(">")) {
          const quote = block
            .split("\n")
            .map((line) => line.replace(/^>\s?/, ""))
            .join(" ");
          return (
            <View key={key} style={styles.quote}>
              <AppText variant="small" color={palette.textSecondary} style={styles.quoteText}>
                {renderInline(quote, key)}
              </AppText>
            </View>
          );
        }

        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        const isBulletList = lines.length > 0 && lines.every((line) => /^[-*]\s+/.test(line));
        const isNumberedList = lines.length > 0 && lines.every((line) => /^\d+\.\s+/.test(line));

        if (isBulletList) {
          return (
            <View key={key} style={styles.list}>
              {lines.map((line, lineIndex) => (
                <View key={`${key}-${lineIndex}`} style={styles.listItem}>
                  <View style={styles.bullet} />
                  <AppText variant="body" color={palette.textSecondary} style={styles.listText}>
                    {renderInline(line.replace(/^[-*]\s+/, ""), `${key}-${lineIndex}`)}
                  </AppText>
                </View>
              ))}
            </View>
          );
        }

        if (isNumberedList) {
          return (
            <View key={key} style={styles.list}>
              {lines.map((line, lineIndex) => {
                const match = /^(\d+)\.\s+(.*)$/.exec(line);
                return (
                  <View key={`${key}-${lineIndex}`} style={styles.listItem}>
                    <AppText variant="label" color={palette.accent} style={styles.number}>
                      {match?.[1] ?? lineIndex + 1}.
                    </AppText>
                    <AppText variant="body" color={palette.textSecondary} style={styles.listText}>
                      {renderInline(match?.[2] ?? line, `${key}-${lineIndex}`)}
                    </AppText>
                  </View>
                );
              })}
            </View>
          );
        }

        return (
          <AppText key={key} variant="body" color={palette.textSecondary} style={styles.paragraph}>
            {renderInline(block.replace(/\n/g, " "), key)}
          </AppText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  h2: {
    fontSize: 19,
    lineHeight: 25,
    marginTop: spacing.xs,
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    marginTop: spacing.xs,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 23,
  },
  bold: {
    fontFamily: fonts.bold,
    color: palette.text,
  },
  italic: {
    fontStyle: "italic",
  },
  link: {
    color: palette.accent,
    textDecorationLine: "underline",
  },
  quote: {
    borderLeftWidth: 2,
    borderLeftColor: palette.accent,
    backgroundColor: palette.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  quoteText: {
    fontStyle: "italic",
    lineHeight: 20,
  },
  list: {
    gap: spacing.xs,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.accent,
    marginTop: 8,
  },
  number: {
    minWidth: 18,
    lineHeight: 23,
  },
  listText: {
    flex: 1,
  },
});
