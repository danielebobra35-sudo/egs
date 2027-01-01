# EGS Technical Audit (read-only baseline)

Date: 2026-12-24
Repository: danielebobra35-sudo/egs
Audited baseline commit: 3f9f39046fed92ede9ff58e1567b5e037c5a8887
Working branch: work/ai-tutor-translator-20261224

## Repository shape

The default branch contains four root files:
- `Ebobra's Guide to Success (1).html`
- `egs-server.js`
- `package.json`
- `render.yaml`

The running application is primarily packaged in `egs-server.js`. It embeds database migrations, server modules, and the browser files (`index.html`, `app.js`, `app.css`) inside a generated bundle. The `package.json` start script runs `node egs-server.js` and requires Node >=22.13.0.

There is no separate test directory, standalone source tree, service worker, or PWA manifest in the current GitHub root listing. This differs from the previously supplied frontend ZIP; that ZIP must not be used to replace the GitHub project.

## Existing server capabilities

The server contains routes for:
- Health/config and current-session information.
- Student signup, login, logout, logout-all, password change, password-reset request and password reset.
- Student dashboard, catalogue/resources, authorised resource downloads, goals and profile updates.
- Owner login, student administration, promo/access management, payment operations, resources, announcements and audit history.

Security controls visible in source include scrypt password hashing, hashed random session tokens, HttpOnly/SameSite cookies, optional Secure cookies, origin/Fetch Metadata checks on state-changing API requests, API no-store headers, security headers, request-size limits, rate limits, persistent owner-login lockouts, SQLite foreign-key enforcement, transactional migrations, and append-only audit-log triggers.

This is a source review, not a penetration test or proof that production environment settings are correct.

## Important gaps and checks

### AI tutor
- The browser tutor uses `TutorBackend.reply: async (msg, ctx) => localTutor(msg, ctx)`.
- The tutor UI itself says it is a rule-based demo.
- No server-side AI tutor route or configured model-provider key was found.
- The tutor should be upgraded through a server-side adapter; provider keys must never enter browser JavaScript.

### Translator
- No translation endpoint or built-in translator was found.
- Add it as a feature inside the existing EGS interface, not a separate app.
- Preserve equations, symbols, numbers and units; show original and translated text together.
- Do not promise offline translation until an actual offline translation model is packaged and tested.

### Account recovery email
- Password-reset tokens are random, stored as hashes, single-use and expire after one hour.
- Email delivery uses Resend only when both `RESEND_API_KEY` and `MAIL_FROM` are configured in the hosting environment.
- The checked-in Render blueprint does not define those two values. They may be set manually in the host dashboard; that has not been verified.
- The current mail helper catches network exceptions and does not check the provider's HTTP success status. The reset route still returns the generic success message. Add reliable delivery-result handling and a safe operational alert without revealing whether an account exists.
- Do not ask the user to paste API keys into chat or commit them to GitHub.

### Student progress and storage
- Browser learning state is saved under `egs_state_v1` in localStorage.
- This means learning progress can be lost if browser/app data is cleared or the device is lost. Server-side account authentication does not by itself guarantee that all learning progress is backed up or synced.
- Plan a privacy-conscious, authenticated progress-sync feature and backup/export path before relying on cloud recovery.

### Deployment and cost
- `render.yaml` describes a Render web service with a Starter plan and a 1 GB persistent disk.
- This is deployment configuration only; it does not prove that a live service exists or that it is currently healthy.
- Production configuration requires an HTTPS public URL and owner email/code values. The blueprint generates the session secret and promo pepper.
- No hosting dashboard, environment secrets, active service status, or actual live URL was inspected. No deployment or billing change was made.

## Next safe implementation sequence

1. Inspect the remaining tutor UI/action wiring and generated-bundle boundaries; capture baseline tests.
2. Improve password-reset email delivery reporting and operational checks without weakening account privacy.
3. Implement a configurable, server-only AI adapter with strict limits, timeout, cost controls, and graceful unavailable state.
4. Connect the existing tutor screen to the adapter, keeping local demo fallback clearly labelled.
5. Add the translator screen and server route with language validation, text-size limits, and equation-preservation tests.
6. Add durable student-progress sync/backup only after data model and privacy review.
7. Run syntax, regression, auth, reset, route, migration and manual mobile tests.
8. Ask for explicit approval before any production deployment or paid-provider activation.


## Work-branch implementation update (2026-12-24)

The isolated work branch now includes an initial, not-yet-deployed AI feature implementation:

- Added migration `003_ai_usage.sql` for per-user daily AI request accounting.
- Added `POST /api/learning/ai` for tutor and translation tasks.
- The endpoint requires a signed-in account and respects the existing subscription-enforcement setting.
- The endpoint reads `AI_API_KEY` (or `GROQ_API_KEY`) only from server environment variables. No provider key is stored in the repository.
- Added an application-wide daily cap (default 70), a per-user daily cap (20), and an IP burst limit (5 requests/minute).
- Added an AI tutor adapter to the existing tutor screen. When no server model is configured or the visitor is signed out, the old local rule-based demo remains clearly identified.
- Added a Translator section with source/target language selection, original text, translated result and copy action. Initial languages: English, French, Arabic, Portuguese, Spanish, Swahili, Hausa, Yoruba, Igbo, German, Chinese and Hindi.
- Added optional Render environment declarations for the AI key, base URL, model and daily cap. The key value is intentionally not supplied.
- Added `EGS_AI_PROVIDER_SETUP.md` with free-tier, privacy and activation instructions.

Validation performed on the work branch:
- The full generated server bundle passed JavaScript syntax parsing after the changes.
- The embedded browser application JavaScript passed JavaScript syntax parsing.
- These are static syntax checks only. The application has not been started against a test database, and no live provider request, browser test, account test, or production deployment has been performed.
- The AI provider is not active until a secret key is configured in the hosting dashboard and the updated branch is deployed.


Automated validation result: GitHub Actions run 51564801830 completed successfully on 2026-12-24. It ran `npm test`, including server/browser syntax checks, AI/translator wiring checks, and SQLite migration/usage-accounting tests. Live provider and browser tests are still pending.


## Work-branch verification update (2026-12-27)

### Isolated HTTP integration test

- Added `scripts/test-ai-http.js` and wired it into `.github/workflows/validate.yml`.
- GitHub Actions run 52029519828 completed successfully.
- The existing `npm test` validation passed.
- The isolated HTTP test passed signed-out access denial, test student signup/session, tutor and translator request flows, invalid task rejection, simulated provider 429 and empty-response handling, and confirmation that `/api/config` does not expose the provider key.
- Four calls were made to a local fake provider. No real provider, production database, live EGS service, or real API key was used.
- This is an isolated HTTP integration test, not a live AI quality test or mobile browser test.

### Tutor behaviour review — open issue

The current AI adapter sends only the latest message and selected mode:
`{ task: 'tutor', message: msg, mode: UI.tutorMode }`.

Although the frontend adapter accepts a `ctx` argument and the tutor stores a conversation log in `S.log`, neither the prior conversation nor the selected concept/course context is sent to the AI endpoint. The server prompt therefore cannot reliably answer follow-ups such as “explain step 3 again” using the earlier exchange. The local rule-based tutor still uses its own local context; this limitation applies to the server-backed AI path.

### Next required tutor work

1. Add a small, bounded conversation-history payload (recent turns only; validate role and text lengths on the server).
2. Pass only the relevant selected concept/course fields, with strict field and total-size limits.
3. Keep server instructions separate from student-supplied history/context so quoted student text cannot override tutor rules.
4. Add isolated tests proving history/context reach the model request, oversized or malformed history is rejected safely, and no provider key is exposed.
5. Evaluate teaching quality with a fixed set of university-level maths, physics and meteorology questions. Check workings, units, assumptions, correction of mistakes and follow-up continuity.
6. Separately test mathematical notation rendering and the mobile tutor interface.

No tutor-context code change, live AI request, provider activation, merge, or production deployment has been performed in this verification step.

## Tutor-context implementation reconciliation (2026-12-27)

A follow-up inspection of the current work-branch files found that the tutor-context implementation and its isolated HTTP assertions are already present in the branch, despite the earlier section above describing them as unfinished. This section supersedes that earlier “open issue” status.

### Implemented in the current work-branch bundle

- The browser tutor sends up to 10 previous messages from the local conversation log, excluding the just-submitted question. Local roles `u` and `b` are mapped to provider roles `user` and `assistant`.
- The browser sends only an allowlisted selection of lesson fields: `title`, `course`, `topic`, `l1`, `l2`, `l3`, `f`, `ex` and `chk`.
- The server accepts no more than 10 history entries, permits only `user` and `assistant` roles, validates each message as text (maximum 2,000 characters), and limits aggregate history text to 8,000 characters.
- The server validates lesson-context fields as strings, applies per-field limits, and caps combined lesson context at 5,000 characters.
- Trusted tutor instructions remain in the provider's separate system message. History and lesson context are supplied as data in the user request, and the system prompt explicitly says not to treat them as instructions.
- No student email, account profile, password, provider key or full mastery map is intentionally included in this tutor context payload.
- This is request-scoped context sent with each tutor request; it is not durable server-side conversation memory.

### Existing isolated test coverage

The current `scripts/test-ai-http.js` asserts that:
- prior user/assistant messages reach the local fake provider in the expected order;
- selected lesson context and course code reach the provider;
- an unsupported `system` history role is rejected with HTTP 422;
- history exceeding 10 messages is rejected with HTTP 422;
- tutor and translator HTTP requests work against the local fake provider;
- signed-out access is blocked and the public config response does not expose the fake provider key.

The fake provider is local to the test process. These checks do not use Groq, a real API key, production data or the live EGS service.

### Remaining verification

- The current test does not yet explicitly cover aggregate history-size rejection, malformed lesson-context fields, lesson-context aggregate-size rejection, or browser/mobile UI behavior.
- The automated workflow is configured to run both `npm test` and `node scripts/test-ai-http.js` on pushes and pull requests. A fresh run for this reconciliation has not yet been observed.
- Real model teaching quality, maths notation rendering, provider compatibility, privacy-notice review and mobile tutor usability remain unverified.
- No merge, deployment, provider-key configuration or live AI activation is authorised or performed by this update.

## Tutor UI and mathematics-formatting review (2026-12-28)

### Findings from the current embedded browser app

- The tutor page displays the latest 24 local conversation entries in a scrollable message panel.
- Tutor message content is HTML-escaped before display. This is a useful protection against student/model text being interpreted as HTML.
- No KaTeX, MathJax, or other dedicated mathematical notation renderer was found in the current app bundle.
- As a result, mathematical expressions returned as plain text may display, but LaTeX-style expressions are not guaranteed to render as readable equations. Fractions, roots, matrices, aligned multi-line workings and some symbols need a deliberate rendering solution.
- The tutor screen is responsive in its existing layout, but this source inspection is not a substitute for testing on actual Android screen sizes and keyboards.
- Tutor replies are stored in the existing local app state log. The AI provider receives only the bounded recent context described above; this does not establish server-side durable conversation memory.

### Next recommended work

1. Choose a safe, lightweight math-rendering approach compatible with the current Content Security Policy and offline/local app behavior.
2. Preserve HTML escaping and sanitize/strictly constrain any rendered math input. Do not insert raw model HTML into the page.
3. Add tests and sample expressions for inline math, fractions, roots, powers, subscripts, Greek letters and multi-step calculations.
4. Test the tutor page on narrow Android screens, including long equations and the on-screen keyboard.
5. Keep the local tutor functional and provide a readable plain-text fallback if mathematical rendering is unavailable.

No UI or rendering code was changed as part of this review. No external scripts, new dependencies, provider activation, merge or deployment were performed.


## Local tutor maths rendering implementation (2026-12-28)

- Added a small local renderer inside the existing embedded browser app. It converts supported LaTeX-style delimiters into browser-native MathML; it does not load scripts, stylesheets, fonts or services from a third-party CDN.
- Tutor messages continue to pass through the existing escaping helper. Only the renderer's own constrained MathML elements are emitted for matched maths expressions; ordinary text remains escaped.
- Initial supported notation includes inline/display delimiters, fractions, square roots, powers, subscripts, common Greek letters and selected operators. Unsupported commands are shown as escaped text/symbols rather than interpreted as HTML.
- Added responsive overflow styling for long equations and retained the existing tutor message layout.
- Static JavaScript syntax checks passed for the complete server bundle and embedded browser app after this change. A focused in-memory check produced MathML output for powers, fractions, roots, subscripts and Greek letters.
- This is a lightweight first renderer, not full KaTeX/MathJax compatibility. Matrices, aligned equation environments, complex nested LaTeX and all TeX commands are not yet supported. Native MathML display varies by browser; Android device/browser testing remains outstanding.
- No external dependency, CSP relaxation, provider activation, merge or production deployment was made. Automated GitHub Actions results for this new commit have not yet been confirmed.


## Extended tutor maths layouts and automated checks (2026-12-28)

- Extended the local MathML renderer with matrix, parenthesized/bracketed matrix, aligned/align, and cases environments using table-based MathML.
- Added `scripts/test-math-renderer.js` to exercise powers, subscripts, fractions, square roots, Greek letters, matrices, aligned workings, cases and ordinary-text HTML escaping.
- Added the renderer test script to the GitHub Actions validation workflow.
- Focused in-memory checks against the embedded renderer confirmed expected MathML structures for matrix, pmatrix, aligned and cases examples, as well as existing fraction/root/power/subscript/Greek notation.
- The committed Node test script's syntax and test-case escaping were inspected. It has not yet been executed by GitHub Actions in this session; CI result is pending.
- Still outstanding: actual Android browser rendering, broader TeX coverage (including robust nested environments and complex arrays), accessibility review and performance review on low-end devices.



## Follow-up maths renderer verification (2026-12-28)

This section supersedes the earlier pending-CI statement in “Extended tutor maths layouts and automated checks”.

- The current pull-request head is `f56ffd43cce1ca148a8dcb6e5600b4e141724da1`.
- GitHub Actions push run `52255510978` and pull-request run `52255518548` both completed successfully on that head.
- In both runs, the `npm test` validation, `node scripts/test-math-renderer.js`, and isolated AI HTTP integration test steps completed successfully.
- The renderer test file includes nested fractions, scripts inside fractions, display equations, math inside matrix cells, escaped text inside math, and malformed matrix input in addition to the basic notation cases.
- The tutor equation CSS applies responsive maximum width, horizontal overflow for display equations, and word wrapping in message containers. This is source-level evidence only; it does not prove correct rendering on every Android browser or viewport.
- Remaining limitations: this is a lightweight subset of TeX, not full LaTeX support. Complex/nested environments, advanced arrays, accessibility behavior and performance on lower-end devices still need review.
- Actual Android-device testing remains outstanding. No merge, deployment, provider-key configuration or live AI activation was performed.



## Cross-device compatibility review (2026-12-28)

### Source-level review

- The renderer emits MathML elements (`math`, `mrow`, `mi`, `mn`, `mo`, `mfrac`, `msqrt`, `msup`, `msub`, `mtable`, `mtr`, and `mtd`) rather than relying on an external rendering service.
- Equation containers have a maximum width and horizontal overflow styling; display equations are block-level and centered. Tutor message text can wrap.
- The page includes a mobile viewport declaration and safe-area spacing for the bottom navigation. The tutor layout remains part of the existing responsive app.
- No explicit MathML accessibility label or dedicated assistive-technology test was found in the renderer. Native MathML semantics may be exposed differently by browser/screen-reader combinations, so accessibility must be tested rather than assumed.
- The renderer handles a useful subset of notation but is not a full TeX parser. In particular, advanced array alignment, nested environments, and combinations of scripts on an already-scripted base are not established as supported.

### Device/browser test matrix — not yet executed

| Target | What to check | Status |
| --- | --- | --- |
| User's Android phone, current browser | Inline/display equations, fractions, roots, matrices, scrolling, keyboard overlap | Pending hands-on test |
| Android Chrome | Same equation set and screen rotation | Pending |
| Android Firefox | MathML display and screen-reader behavior | Pending |
| Android WebView / installed-app context, if used | Embedded MathML support and offline behavior | Pending |
| Desktop Chrome, Firefox and Safari | Layout, equation overflow and copy/read behavior | Pending |
| Tablet / wide viewport | Tutor panel sizing and navigation layout | Pending |

### Verification boundary

- GitHub Actions push run `52255984656` and pull-request run `52255995339` both completed successfully for the documentation-updated branch head. Each run completed the project validation, maths renderer test, and isolated AI HTTP integration test steps.
- These are automated code/integration checks on GitHub's Linux runner. They do not emulate Android Chrome, Android WebView, mobile keyboards, touch interaction, screen readers or real device performance.
- No physical Android device has been controlled or tested remotely in this review. A hands-on test on the user's phone remains required before describing Android compatibility as verified.
- No code behavior was changed in this compatibility review. No dependency, paid service, provider key, deployment or merge was introduced.
