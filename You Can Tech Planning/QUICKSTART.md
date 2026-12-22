# Quickstart: run the editor on localhost

## Prerequisites

- Node.js (version in [.nvmrc](../.nvmrc), currently 24.x) and npm
- Git

## Steps

Run all commands from the repository root.

1. Install dependencies for every workspace, then run the GUI's asset download step:

    ```sh
    npm ci --ignore-scripts
    npm run prepare --workspace=packages/scratch-gui
    ```

    `--ignore-scripts` skips compiling the native `canvas` module (used only by tests), which fails on Windows
    without the Cairo toolchain. On macOS/Linux a plain `npm ci` also works and runs the prepare step for you.

2. Build the libraries the GUI depends on (it loads them from their `dist/` folders):

    ```sh
    npm run build --workspace=packages/task-herder --workspace=packages/scratch-storage --workspace=packages/scratch-svg-renderer --workspace=packages/scratch-paint --workspace=packages/scratch-render --workspace=packages/scratch-vm
    ```

3. Start the dev server:

    ```sh
    npm start
    ```

4. Wait for `compiled successfully` (the first compile takes a minute or two), then open
   <http://localhost:8601/> in your browser.

Steps 1–2 are one-time setup. Afterwards, only `npm start` is needed. Stop the server with `Ctrl+C`.

## After changing code

- Changes in `packages/scratch-gui` are picked up automatically by the dev server.
- Changes in any other package require rebuilding that package (step 2, with only that `--workspace`), then
  reloading the page.
