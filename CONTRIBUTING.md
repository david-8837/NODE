# Contributing to NODE Studio

Thanks for your interest in contributing! Here's how to get started.

## Setup

```sh
git clone https://github.com/david-8837/NODE.git
cd NODE
npm ci
npm run dev        # browser dev server at http://localhost:5173
npm run desktop:dev  # Electron + Vite together
```

Requires **Node.js 22+** and npm. Windows packaging also requires Rust.

## Development Checks

Before submitting a PR, make sure everything passes:

```sh
npm run lint       # TypeScript type-check + ESLint
npm test           # Unit and integration tests (Vitest)
npm run build      # Production build
```

## Platform Support & Architecture

- **Desktop Target:** The packaged Electron desktop app (`npm run build:win`) targets **Windows x64**. Features such as the native rounded blur HUD (`native/rounded-blur`), Windows Startup/tray integration, and active-window profile auto-switching are Windows-specific; browser dev mode (`npm run dev`) works cross-platform.
- **Code Signing (CI):** `.github/workflows/windows-installer.yml` builds unsigned by default and automatically signs binaries when `WIN_CSC_LINK` (base64 PFX) and `WIN_CSC_KEY_PASSWORD` repository secrets are configured.
- **Project Layout:** React UI & hooks live in `src/` (`src/hooks/`, `src/presets/`, `src/components/`), Electron main/IPC/tray/smoke modules live in `electron/`, and QMK/VIA firmware lives in `qmk_firmware/`.

## Pull Request Guidelines

1. **Branch** off `main` and use a descriptive branch name (`fix/encoder-sync`, `feat/icon-search`).
2. **Test** your changes — add or update tests for any new logic.
3. **Keep PRs focused** — one feature or fix per PR.
4. **Describe** what your PR does and why.

## Code Style

- TypeScript for all source code in `src/`.
- Use meaningful variable and function names.
- Add comments for non-obvious logic, especially around HID protocol and native execution.

## Reporting Issues

Open an issue on GitHub with:
- Steps to reproduce
- Expected vs actual behavior
- Your OS and app version

## License

By contributing, you agree that your contributions are provided under the [NODE Studio Source Available License](LICENSE).
