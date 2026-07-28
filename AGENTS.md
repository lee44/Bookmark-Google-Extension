# Repository Guidelines

## Project Structure & Module Organization
This repository contains a Chrome extension built with React, TypeScript, Vite, and Tailwind CSS. Main application code lives in `src/`. Use `src/components/` for UI pieces, grouped by concern such as `layout/`, `ui/`, `forms/`, and `CustomRules/`. Shared types live in `src/types/types.ts`. Extension-specific assets and metadata live in `public/`, including `public/manifest.json` and the icon files. Development helpers for hot reload live in `scripts/`. Build output is generated into `dist/` and should be treated as disposable.

## Build, Test, and Development Commands
- `npm install`: install dependencies.
- `npm run dev`: rebuild in watch mode and start the HMR helper server for extension development.
- `npm run build`: run TypeScript project checks with `tsc -b` and create a production bundle in `dist/`.
- `npm run lint`: run ESLint across the repository.
- `npm run preview`: preview the Vite app output locally.

For Chrome testing, load the unpacked `dist/` folder in `chrome://extensions` after a build.

## Coding Style & Naming Conventions
Use TypeScript with 2-space indentation and semicolon-free formatting, matching the existing codebase. Prefer React function components and keep component filenames in PascalCase, such as `ThemeSwitcher.tsx` or `CustomRuleCard.tsx`. Keep utility or browser integration code close to its feature, and use the `@` alias for imports rooted at `src/` when it improves readability. Linting is configured in `eslint.config.js`; run `npm run lint` before opening a PR.

## Testing Guidelines
There is no automated test runner configured yet. Until one is added, treat `npm run build` and `npm run lint` as the minimum verification step for every change. Manually test extension flows in Chrome, especially bookmark renaming, duplicate removal, folder cleanup, and custom rule persistence. If you add tests later, place them near the feature or under a dedicated `src/test/` file with names that match the feature being exercised.

## Commit & Pull Request Guidelines
Recent history favors short, imperative commit messages such as `Fixed ShowStatusMessage` and `Set default theme to dracula`. Keep commits narrowly scoped and easy to review. Pull requests should include a clear summary, manual test notes, and screenshots or recordings for UI changes. Call out any manifest, permissions, or background script changes explicitly.
