# Mednotes Practice

A medical exam practice app with multiple-choice questions, hints, answer explanations, source references, flashcards, and a review queue. Questions are shuffled at the start of each practice or review session, with a stable order throughout that session.

## Question bank

The app contains 310 practice questions across sixteen selectable topics:

| Topic | Questions |
| --- | ---: |
| Congenital heart disease | 12 |
| Pediatrics essentials | 10 |
| Convulsive disorders | 24 |
| Common skin infections | 36 |
| Allergic dermatoses | 20 |
| Urticaria and angioedema | 16 |
| Acute diarrhea | 24 |
| Common allergic disease | 20 |
| Common liver disease | 24 |
| PEM, obesity and growth | 20 |
| Neonatal jaundice | 24 |
| Fever without source | 16 |
| Dengue | 16 |
| Infectious disease and tropical infection | 16 |
| Pediatric hematologic malignancy | 16 |
| Transfusion medicine | 16 |

The lecture-based sets are derived from their corresponding PDF documents. Questions cite PDF pages; conflicting or older clinical details are checked against current professional guidance. All content retains the app's draft-for-editor-review label.

## Run locally

Requires Node.js 20 or newer. No dependencies need to be installed.

```sh
npm start
```

Open <http://localhost:3000>. Set the `PORT` environment variable to use another port.

## Check the app

```sh
node --test tests/session.test.cjs
```

The checks cover question integrity, shuffled attempts, topic filtering, stable session order, answer tracking, feedback, and review behavior.

## Deploy to Railway

Production app: [mednotes-practice-production.up.railway.app](https://mednotes-practice-production.up.railway.app/).

Railway hosts the app used on mobile. The ChatGPT Sites URL is a separate deployment. Updating Sites does not update Railway.

The Railway service currently uses manual CLI uploads and has no GitHub source connected. Pushing to GitHub alone does not deploy this service.

Run these commands from the repository root, which contains `package.json`, `server.js`, and `dist/`. Railway runs `npm start`; the server listens on Railway's `PORT` environment variable.

### First-time setup

Sign in through the official Railway CLI, then link the existing production service:

```sh
npx --yes @railway/cli login
npx --yes @railway/cli link \
  --project fc9314f8-fef5-4db1-9faa-6c3aaadafa1d \
  --service mednotes-practice \
  --environment production
```

CLI authentication stays outside the repository. Do not copy credentials or the `material/` folder into the deployment. The CLI respects `.gitignore` and `.railwayignore`.

### Publish an update

```sh
node --test tests/session.test.cjs
npx --yes @railway/cli up \
  --service mednotes-practice \
  --environment production \
  --message "Describe the update"
```

This uploads the local code and waits for deployment to finish. Commit and push the same changes to GitHub so the repository matches the deployed code.

### Verify the deployment

```sh
npx --yes @railway/cli deployment list \
  --service mednotes-practice \
  --environment production \
  --limit 1 --json
```

Confirm the latest deployment has status `SUCCESS`, then refresh the production URL on a phone. All sixteen topic cards in the question bank above should be accessible under **Find your focus**. Open each changed topic, confirm its question count, and check that starting a new session uses a shuffled question order.

If using `up --detach`, the upload returning successfully only means the deployment was queued. Check the deployment status before reporting it as live.

See the official [Railway deployment documentation](https://docs.railway.com/cli/up).

## Project files

- `dist/`: static app files and the question bank.
- `server.js`: a small Node.js server for local use or hosting with `npm start`.
- `tests/`: regression checks using Node.js's built-in test runner.
- `.openai/hosting.json`: existing Sites deployment identifier and static-directory configuration; contains no credentials.

The app can also be hosted directly from `dist/` on a static hosting service. Progress and feedback are stored in the learner's browser on that device.

Study PDFs in `material/` and credentials are excluded from the repository. Questions are original practice content derived from the referenced study material and remain drafts for editor review, as labeled in the app.
