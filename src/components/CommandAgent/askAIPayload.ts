export type AskAIHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AskAIRequest = {
  query: string;
  history: AskAIHistoryMessage[];
};

const toPayloadTurn = ({ role, content }: AskAIHistoryMessage): AskAIHistoryMessage => ({
  role,
  content,
});

// Prior turns only. The server appends the current turn from `query`, so the
// history must not repeat it. A tail that already holds the current question is
// dropped, so a caller that appends the turn first still sends it once.
export function buildAskAIRequest(
  turns: AskAIHistoryMessage[],
  question: string,
  limit: number,
): AskAIRequest {
  const history = turns.slice(-limit).map(toPayloadTurn);
  const tail = history[history.length - 1];
  if (tail?.role === "user" && tail.content === question) history.pop();
  return { query: question, history };
}
