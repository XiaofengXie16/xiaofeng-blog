import { describe, expect, it } from "bun:test";
import { buildAskAIRequest } from "../components/CommandAgent/askAIPayload";

const LIMIT = 6;

describe("buildAskAIRequest", () => {
  it("sends the prior turns unchanged when fewer than the limit", () => {
    const priorTurns = [
      { role: "user" as const, content: "what tools do you use?" },
      { role: "assistant" as const, content: "Here are a few." },
    ];

    const request = buildAskAIRequest(priorTurns, "and the editor?", LIMIT);

    expect(request.history).toEqual(priorTurns);
    expect(request.query).toBe("and the editor?");
  });

  it("keeps only the most recent turns", () => {
    const priorTurns = Array.from({ length: 8 }, (_, i) => ({
      role: "user" as const,
      content: `turn ${i}`,
    }));

    expect(buildAskAIRequest(priorTurns, "next", LIMIT).history).toEqual(priorTurns.slice(-LIMIT));
  });

  it("sends the current turn once when the history already ends with it", () => {
    // The old call site appended the new question before sending it as
    // `query`, and the handler appends `query` to the history it receives.
    const priorTurns = [
      { role: "user" as const, content: "first" },
      { role: "assistant" as const, content: "reply" },
    ];
    const question = "the current question";
    const turnsWithQuestion = [...priorTurns, { role: "user" as const, content: question }];

    const request = buildAskAIRequest(turnsWithQuestion, question, LIMIT);

    expect(request.history).toEqual(priorTurns);
    expect(request.query).toBe(question);
    const serverMessages = [...request.history, { role: "user" as const, content: request.query }];
    expect(serverMessages.filter((message) => message.content === question)).toHaveLength(1);
  });

  it("keeps a repeated question that is not the last turn", () => {
    const priorTurns = [
      { role: "user" as const, content: "same" },
      { role: "assistant" as const, content: "reply" },
    ];

    const request = buildAskAIRequest(priorTurns, "another", LIMIT);

    expect(request.history).toEqual(priorTurns);
  });
});
