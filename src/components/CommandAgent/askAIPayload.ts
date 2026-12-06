export type AskAIHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

// Prior turns only. The current turn travels in `query` and the server appends
// it, so `history` must not repeat it at the tail.
export function buildAskAIHistory(
  priorTurns: AskAIHistoryMessage[],
  limit: number,
): AskAIHistoryMessage[] {
  return priorTurns.slice(-limit).map((turn) => ({ role: turn.role, content: turn.content }));
}
