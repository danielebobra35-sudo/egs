# EGS Upgrade Work Plan

Date: 2026-12-24
Repository: danielebobra35-sudo/egs
Baseline branch: main
Baseline commit: 3f9f39046fed92ede9ff58e1567b5e037c5a8887

## Safety and scope

- The `main` branch is preserved unchanged.
- Work is isolated on `work/ai-tutor-translator-20261224`.
- A point-in-time backup branch exists: `backup/pre-ai-translator-20261224`.
- No production deployment, billing change, secret change, database migration, or destructive edit is authorized by this plan.
- Keep all provider credentials on the server; never put secrets in browser code or Git.

## Repository baseline discovered

- `package.json`: EGS 2.0.0, Node.js >=22.13.0, start command `node egs-server.js`.
- `egs-server.js`: generated single-file server bundle containing the website, embedded frontend assets, database migrations, and server modules.
- `render.yaml`: Render Node web service configuration; Starter plan and 1 GB persistent disk are declared.
- Production configuration expects an HTTPS public URL, owner email, and owner code/hash.
- Email password recovery is implemented using Resend when `RESEND_API_KEY` and `MAIL_FROM` are configured. The repository configuration does not set these values itself.
- The current tutor page explicitly identifies itself as a rule-based demo. No tutor-model or translation API route was found in the server route list.
- The existing tutor UI is in the embedded frontend JavaScript, so changes must be made to the generated bundle carefully and validated.
- The earlier uploaded `EGS-ready-to-upload.zip` is a different frontend-only snapshot; do not overwrite this GitHub version with that archive.

## Planned phases

1. Establish a clean baseline and inspect existing authentication, account recovery, storage, deployment and tutor flows.
2. Add a server-side AI provider adapter with configurable provider/model, request limits, safe error handling, and server-only secrets.
3. Add an EGS study tutor that supports source-grounded explanations and clear worked solutions (given, required, formula, substitution, steps, answer and units). Add calculation verification where feasible.
4. Add an integrated translator with language selection, side-by-side text, equation/unit preservation, and clear limits for offline use.
5. Add automated/static tests and manual test instructions; verify that existing sign-in, password reset, learning progress, courses and offline behaviour are not broken.
6. Review cost controls, privacy, retention and hosting requirements before any live deployment.

## Important open checks

- Confirm whether a live Render service exists and whether it is currently serving this repository.
- Confirm whether production email recovery credentials are configured in the hosting dashboard; never request or commit the secret itself.
- Confirm the actual deployed app URL and test health/auth flows only with permission.
- Confirm the user's preferred initial translator languages and AI budget before enabling paid model calls.

## Acceptance principles

- Existing student accounts and data must be preserved.
- No API key in frontend files, Git history, logs, or browser storage.
- No unapproved paid service or plan change.
- Complex maths answers should show steps and units and state uncertainty; do not claim perfect accuracy.
- No deployment to production until the user reviews and approves the change.


## Progress checkpoint — 2026-12-24

- [x] Preserve the original main commit with a dedicated backup branch.
- [x] Create an isolated feature branch; main remains unchanged.
- [x] Add the initial server-side tutor/translation API, quota migration and browser UI.
- [x] Add the built-in translator to the existing navigation.
- [x] Add server-only provider configuration; no key is stored in Git.
- [x] Add a validation script and GitHub Actions workflow.
- [x] Open draft PR #2 for review: https://github.com/danielebobra35-sudo/egs/pull/2
- [x] GitHub Actions validation passed (run 51564801830).
- [ ] Run the application and exercise the API against a test database.
- [ ] Confirm hosting provider and live URL; configure the secret privately only after owner review.
- [ ] Complete mobile/browser, account, privacy and provider tests.
- [ ] Obtain explicit approval before merging or deploying.
