import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/services/auth/session-tokens";

describe("session tokens", () => {
  afterEach(() => clearAccessToken());

  it("mantém o access token apenas em memória", () => {
    expect(getAccessToken()).toBeNull();
    setAccessToken("abc");
    expect(getAccessToken()).toBe("abc");
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });
});
