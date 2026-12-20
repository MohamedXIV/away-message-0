# Gemini Project Entry

Before making changes, read AGENTS.md and README.md, then read the relevant documents under docs/.

The authoritative product and architecture decisions live in docs/DECISIONS.md, docs/ARCHITECTURE.md, and the relevant domain documents. docs/OPEN_DECISIONS.md lists details that must not be invented.

The current app is only a React and Babylon.js bootstrap. Implement the user's requested task incrementally. Preserve the engine-agnostic simulation boundary, React-owned interface, Babylon presentation runtime, and first-class 2D visual-novel presentation.

Run npm run lint, npm run typecheck, and npm run build before reporting completion. Do not claim verification that was not run.
