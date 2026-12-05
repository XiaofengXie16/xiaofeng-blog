import { createServerFn } from "@tanstack/react-start";
import { chat } from "@tanstack/ai";
import {
  askAIInputSchema,
  askAISchema,
  buildSystemPrompt,
  createSiteAssistantAdapter,
  normalizeActions,
  type AssistantReply,
} from "~/server/assistant";
import { TOOLS } from "~/constants/tool";
import { BOOKS } from "~/constants/book";
import { getSiteUrl } from "~/constants/site";
import { getAllBlogPosts } from "~/utils/blogData";
import { AI_MODEL } from "~/constants/ai";
import { logError, logInfo } from "~/utils/logger";

// The prompt only depends on content baked into the build, so build it once.
let systemPrompt: string | undefined;
const getSystemPrompt = () =>
  (systemPrompt ??= buildSystemPrompt({
    siteUrl: getSiteUrl(),
    tools: TOOLS,
    books: BOOKS,
    posts: getAllBlogPosts(),
  }));

/** Answers a command-palette question about the site with Groq. */
export const askAI = createServerFn({ method: "POST" })
  .validator(askAIInputSchema)
  .handler(async ({ data }): Promise<AssistantReply> => {
    const startedAt = Date.now();
    // Fields every outcome carries, so the three terminal paths below are one
    // wide event with a different `outcome` rather than three log shapes.
    const eventFields = {
      model: AI_MODEL,
      queryLength: data.query.length,
      historyCount: data.history.length,
    };
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      // Serving the canned "not configured" answer used to be invisible to
      // operators: a missing secret looked identical to a healthy assistant.
      logError("ai.ask", {
        ...eventFields,
        outcome: "unconfigured",
        durationMs: Date.now() - startedAt,
      });
      return {
        response:
          "AI not configured. Set GROQ_API_KEY environment variable to enable the AI assistant.",
        actions: [],
      };
    }

    try {
      // With an outputSchema and no tools, TanStack AI skips the agent loop
      // and makes a single schema-constrained Groq request.
      const output = await chat({
        adapter: createSiteAssistantAdapter(apiKey),
        threadId: crypto.randomUUID(),
        systemPrompts: [getSystemPrompt()],
        messages: [...data.history, { role: "user", content: data.query }],
        modelOptions: { temperature: 0.7, max_completion_tokens: 300 },
        outputSchema: askAISchema,
      });

      const response = output.response.trim();
      const actions = normalizeActions(output.actions);

      // Latency and reply shape per request: enough to see the provider slow
      // down or start returning empty or unactionable answers before a user does.
      logInfo("ai.ask", {
        ...eventFields,
        outcome: "ok",
        durationMs: Date.now() - startedAt,
        responseLength: response.length,
        actionCount: actions.length,
      });

      // Still normalize: the schema constrains shape, not whether a path is
      // internal or a URL is http(s).
      return { response, actions };
    } catch (err) {
      // The model name and request shape are event fields now, not message
      // text: interpolating them fragmented the template the llama-3.1
      // shutdown needed to be found under.
      logError(
        "ai.ask",
        { ...eventFields, outcome: "error", durationMs: Date.now() - startedAt },
        err,
      );

      const detail = err instanceof Error ? err.message : String(err);
      return { response: `AI request failed (${detail}). Try again.`, actions: [] };
    }
  });
