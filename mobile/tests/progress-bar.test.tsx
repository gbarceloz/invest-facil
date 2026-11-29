import { render } from "@testing-library/react-native";
import { ProgressBar } from "@/components/ui/ProgressBar";

describe("ProgressBar", () => {
  it("limita o valor máximo em 100", async () => {
    const { getByLabelText } = await render(<ProgressBar value={150} />);
    const bar = getByLabelText("Progresso");

    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
  });

  it("limita o valor mínimo em 0", async () => {
    const { getByLabelText } = await render(<ProgressBar value={-20} />);
    const bar = getByLabelText("Progresso");

    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 0 });
  });
});
