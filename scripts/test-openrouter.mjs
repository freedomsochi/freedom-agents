// Safe one-request connectivity check for OpenRouter.
// Usage: OPENROUTER_API_KEY=... node scripts/test-openrouter.mjs
// Optional: OPENROUTER_MODEL=openrouter/free
// Sends only a fixed, non-sensitive test prompt. Never prints the API key.
const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) {
  console.error("Missing OPENROUTER_API_KEY. Add it as an environment secret; do not put it in source code.");
  process.exit(2);
}

const model = process.env.OPENROUTER_MODEL || "openrouter/free";
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 30_000);

try {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "FreeDom Agents smoke test"
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: "This is a connectivity test. Reply with exactly: FREEDOM_AGENT_API_OK"
        }
      ],
      max_tokens: 40,
      temperature: 0
    }),
    signal: controller.signal
  });

  if (!response.ok) {
    console.error(`OpenRouter request failed with HTTP ${response.status}.`);
    if (response.status === 401 || response.status === 403) {
      console.error("Check the API key and account access.");
    } else if (response.status === 429) {
      console.error("Free-tier rate limit reached. Stop; do not retry automatically.");
    }
    process.exitCode = 1;
  } else {
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || answer.length === 0) {
      console.error("The provider returned no text response.");
      process.exitCode = 1;
    } else {
      console.log("API connectivity: OK");
      console.log(`Model returned: ${answer.slice(0, 300)}`);
    }
  }
} catch (error) {
  console.error(error?.name === "AbortError" ? "Request timed out after 30 seconds." : "Network or API error. Check connectivity and provider availability.");
  process.exitCode = 1;
} finally {
  clearTimeout(timeout);
}
