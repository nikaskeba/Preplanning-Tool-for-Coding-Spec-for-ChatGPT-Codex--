# Spec Builder Wizard

A React + TypeScript SPA that helps non-coders define an app spec in 8 guided steps, using an OpenAI-compatible LLM endpoint (Ollama proxy) and producing a final Codex-ready Build Pack.

## Features

- Multi-step wizard with guided input fields per step
- LLM-assisted suggestions, clarifying questions, and draft artifact generation
- Draft versions per step (never overwrite silently)
- Step locking + next-step gating
- Completeness checks before lock
- Unlock flow that flags later steps for review
- Final export page with:
  - Build pack markdown
  - Build pack JSON
  - acceptance checklist
  - copy + download actions
- Local persistence via `localStorage`
- Save/Load progress via JSON file in header controls
- Invalid LLM JSON recovery with raw-output view + strict retry

## Tech Stack

- React 19
- TypeScript
- Vite
- React Router

## Environment Configuration

Set LLM endpoint/model/api key in env.

1. Copy `.env.example` to `.env`.
2. Fill values.

```bash
cp .env.example .env
```

Required env vars:

- `VITE_OLLAMA_BASE_URL`
  - Example: `https://ollama.skeba.info`
  - The app calls `${VITE_OLLAMA_BASE_URL}/v1/chat/completions`
- `VITE_OLLAMA_MODEL`
  - Example: `glm-4.7-flash:latest`
- `VITE_OLLAMA_API_KEY`
  - Bearer token used in `Authorization: Bearer <API_KEY>`
- `VITE_BUILDER_PASSCODE`
  - Passcode required to unlock access to the builder UI

Compatibility fallbacks are supported:

- `REACT_APP_OLLAMA_BASE_URL`
- `REACT_APP_OLLAMA_MODEL`
- `REACT_APP_API_KEY`
- `REACT_APP_BUILDER_PASSCODE`

## Local Setup

```bash
npm install
npm run dev
```

App URL (default): [http://localhost:5173](http://localhost:5173)

## Build & Lint

```bash
npm run lint
npm run build
npm run preview
```

## Project Structure

```text
src/
  app/
    App.tsx
    routes.tsx
    types.ts
    storage/
      projectStore.ts
    llm/
      config.ts
      llmClient.ts
      prompts.ts
    steps/
      schemas.ts
      stepsConfig.ts
      stepUtils.ts
    components/
      AppShell.tsx
      ProjectHomePage.tsx
      StepPage.tsx
      ExportPage.tsx
      GuidedInputsPanel.tsx
      AssistantPanel.tsx
      ArtifactPanel.tsx
      StepFooterBar.tsx
      CompletenessMeter.tsx
      ModalConfirm.tsx
```

## How The Wizard Works

1. Create a project on `/` (title only; LLM config is read from `.env`).
2. Complete each step by filling guided inputs and generating drafts.
3. Refine/regenerate/edit artifacts.
4. Save draft and lock step.
5. Move to next step only when locked.
6. At step 8, generate/lock build pack and export from `/project/:projectId/export`.

## LLM Request Contract

The app sends OpenAI-style chat requests:

- endpoint: `/v1/chat/completions`
- model: from env (`VITE_OLLAMA_MODEL`)
- `stream: false`
- `temperature`: fixed to `0.7` in the current MVP client

The client expects `choices[0].message.content` to be a strict JSON object with keys:

- `understanding_summary`
- `questions`
- `suggested_options`
- `artifact`
- `artifact_human_md`
- `consistency_warnings`

## Persistence

All project data is stored in browser `localStorage` under:

- `spec_builder_wizard_projects_v1`

No backend is required for MVP.

Progress portability:

- `Save Progress` downloads the active project as JSON.
- `Load Progress` imports that JSON and resumes at the first unlocked step.

## Notes

- If the LLM returns invalid JSON, the UI shows a recoverable error and a strict-format retry option.
- Unlocking an earlier locked step marks later steps as `needsReview` but does not delete data.
