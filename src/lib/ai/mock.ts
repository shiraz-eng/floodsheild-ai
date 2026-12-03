import type { AIProvider, ProviderRequest, ProviderResult } from "./types";

/** Test provider: returns whatever the handler returns (object or JSON string) or throws what it throws. Never used with real data. */
export class MockProvider implements AIProvider {
  readonly name = "mock";
  readonly mode = "mock" as const;
  calls: ProviderRequest[] = [];
  constructor(private readonly handler: (req: ProviderRequest) => unknown | Promise<unknown>) {}
  async generate(req: ProviderRequest): Promise<ProviderResult> {
    this.calls.push(req);
    const raw = await this.handler(req);
    return { raw, usage: { inputTokens: req.prompt.length >> 2, outputTokens: 100 }, model: "mock-model" };
  }
}
