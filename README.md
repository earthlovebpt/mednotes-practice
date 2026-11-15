# Mednotes Practice

A medical exam practice app with multiple-choice questions, hints, answer explanations, source references, flashcards, and a review queue. Questions are shuffled at the start of each practice or review session, with a stable order throughout that session.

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

## Project files

- `dist/`: static app files and the question bank.
- `server.js`: a small Node.js server for local use or hosting with `npm start`.
- `tests/`: regression checks using Node.js's built-in test runner.
- `.openai/hosting.json`: existing Sites deployment identifier and static-directory configuration; contains no credentials.

The app can also be hosted directly from `dist/` on a static hosting service. Progress and feedback are stored in the learner's browser on that device.

Study PDFs in `material/` and credentials are excluded from the repository. Questions are original practice content derived from the referenced study material and remain drafts for editor review, as labeled in the app.
