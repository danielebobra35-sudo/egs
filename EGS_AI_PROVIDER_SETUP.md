# EGS AI Provider Setup (No Key Stored in Git)

Date: 2026-12-24
Working branch: work/ai-tutor-translator-20261224

## Selected pilot provider

The current code is prepared for Groq's OpenAI-compatible chat-completions API:
- Base URL: `https://api.groq.com/openai/v1`
- Pilot model: `openai/gpt-oss-120b`
- API endpoint used by EGS: `/chat/completions`
- The same configured model powers the tutor and translator.

The provider's published free-plan limits for this model currently list 10 requests/minute, 100 requests/day, 8,000 tokens/minute and 200,000 tokens/day. EGS applies a lower application-wide daily cap (70), a 20-request daily cap per user, and a 5-request/minute IP limit. Provider limits and free availability can change; the exact limits shown in the provider account take precedence.

The model supports reasoning and is documented by the provider for competitive mathematics and coding tasks, but it can still make mistakes. EGS asks it to show educational workings; students must verify important answers with course materials, a lecturer, or a calculator.

## Privacy notes

The provider states that inference inputs and outputs are not retained by default, but may be temporarily logged for reliability or abuse monitoring for up to 30 days. A Zero Data Retention setting is available in the provider's Data Controls. Do not send passwords, payment information, private student records, or other sensitive personal data to the AI service. EGS should disclose third-party AI processing in its privacy notice before public rollout.

## Environment variables

These are supported by the server:
- `AI_API_KEY`: provider API key (secret; add only in the hosting dashboard).
- `GROQ_API_KEY`: accepted as an alternative secret environment variable.
- `AI_BASE_URL`: defaults to the Groq base URL above.
- `AI_MODEL`: defaults to `openai/gpt-oss-120b`.
- `AI_DAILY_LIMIT`: defaults to 70 and is clamped to 1–90.

The production Render blueprint intentionally does not declare AI provider settings, so synchronising the blueprint cannot silently introduce AI configuration to the existing production service. If AI is approved later, configure the provider variables separately in the hosting dashboard after a privacy and cost review. No API key has been created, requested, copied, or committed as part of this code change.

## Activation steps (not yet performed)

1. Create a Groq account and create an API key from the official Groq console.
2. Keep the account on the Free plan. Do not add a payment method or upgrade to a paid tier unless separately approved.
3. Add the key as `AI_API_KEY` in the EGS hosting service's environment settings. Never paste the key into ChatGPT, GitHub files, browser JavaScript, or screenshots.
4. Confirm the service's current URL and deployment status.
5. Review privacy wording and run tutor/translator tests before enabling it for students.
6. Deploy only after explicit owner approval.

## Current status

The code is committed only to the isolated work branch. The main branch and any live deployment have not been changed. Without `AI_API_KEY` on the server, the existing local rule-based tutor remains available and the translator displays a clear not-configured message; no paid API calls are made.
