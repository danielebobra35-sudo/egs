# EGS temporary preview setup

This file describes a separate, disposable preview service. It is not the production service configuration.

## Safety built into render.preview.yaml
- Uses a separate service name: egs-preview.
- Requests Render's Free web-service plan.
- Does not attach a disk and does not reuse the production data directory.
- Uses temporary directories for its database and uploaded files. Render Free services have ephemeral filesystems, so preview accounts and files can disappear after a restart, redeploy, or sleep.
- Turns payments off with PAYMENTS_DISABLED=true.
- Does not configure an AI provider key, Flutterwave credentials, email credentials, or production owner details.
- Generates separate preview-only session, promo, and owner-code secrets.
- Uses a reserved .invalid email address for the preview-only owner account.

## Before creating anything in Render
1. Confirm the account can create a Free web service without adding a payment method or accepting paid usage.
2. In Render, create a separate Blueprint/service using the file path render.preview.yaml from this work branch. Do not use the existing render.yaml for the preview.
3. Confirm the service name is egs-preview and the plan shown is Free.
4. Confirm no persistent disk is attached and no production environment variables or secrets are copied.
5. Stop if Render asks for a paid plan, payment method, or any change to the existing egs service.
6. Do not promote, merge, or deploy this branch to the existing production service.

## Limitations
The free preview may sleep after inactivity, restart, and lose all preview data. It is for temporary interface and basic workflow checks only, not real student records, permanent storage, payments, or live AI translation/tutoring.

Creating this configuration file does not create a Render service or change any Render account setting.
