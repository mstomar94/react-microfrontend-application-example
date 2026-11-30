# React Microfrontend Application Example

React microfrontend examples using Webpack 5 Module Federation, with separate JavaScript and TypeScript implementations.

Each implementation contains a container application and a remote application. The examples demonstrate loading a remote React component at runtime; the JavaScript version also demonstrates mounting the complete remote application.

## Stack

- React 18
- Webpack 5 and Webpack Dev Server
- Babel for JavaScript and JSX
- TypeScript 5 and `ts-loader` for TypeScript and TSX
- Sass and CSS loaders

## Repository structure

```text
javascript/
├── app1/          # Remote application
└── container/     # Host application
typescript/
├── app1/          # Remote application
└── container/     # Host application
```

Each application has its own `package.json`, lockfile, source directory, and Webpack configuration. Install and run the applications individually; there is no root workspace or startup script.

## Architecture

```text
Container — http://localhost:3000
    |
    | Loads the App1 federation container
    v
http://localhost:3001/remoteEntry.js
    |
    ├── App1/ChildComp → React component rendered by the host
    └── App1/root      → Explicit mount(element) / unmount lifecycle
```

### Remote: `app1`

The remote registers itself as `App1` and generates `remoteEntry.js`.

| Exposed module | Source | Behavior |
|---|---|---|
| `App1/ChildComp` | `src/ChildComp.js` or `.tsx` | Exports a component displaying “Child App Exposed Component” |
| `App1/root` | `src/mount.js` or `.tsx` | Exports `mount(element)`, returning an idempotent unmount callback |

Importing `App1/root` has no DOM side effects. Call `mount(element)` with a dedicated element, and call the returned cleanup function before removing it. Mounting twice into an active element throws an error. After cleanup, the element can be mounted again.

Each mounted root contains its own error boundary. If `App` throws during rendering or a React lifecycle, that root displays an alert and **Reload application**; the host and independently rendered `ChildComp` remain usable. A failed root still requires its returned cleanup callback before the same element can be mounted again. This boundary does not catch event-handler exceptions or unrelated asynchronous errors.

### Host: `container`

The host maps `App1` to:

```text
App1@http://localhost:3001/remoteEntry.js
```

Its `App` component uses `React.lazy` and `Suspense` to render `App1/ChildComp` beneath the “Container App” heading. Expected load failures render recovery UI; an error boundary also isolates component render failures. Initial HTML keeps the heading and loading status visible while shared dependencies initialize.

| Behavior | JavaScript | TypeScript |
|---|---|---|
| Load `App1/ChildComp` | Enabled | Enabled |
| Mount `App1/root` | Managed by `src/RemoteMount.js` | Not used by the host; the API remains exposed |
| Remote module declaration | Not applicable | `src/remote_declarations.ts` declares `App1/ChildComp` |

The JavaScript host loads `RemoteContent` lazily, then mounts both examples after the remote component is available. It owns a dedicated element inside `RemoteMount` and cleans up the remote root on teardown. It ignores late load completions after teardown. The TypeScript host demonstrates component-only integration.

All four builds share React, React DOM, and the React DOM client entry as singletons, using the existing React 18 version range. Async bootstrap entry points allow Webpack to initialize shared dependencies before React starts. Each build has a distinct `output.uniqueName`, and chunk URLs resolve from the loaded script location.

## Local setup

### Prerequisites

- Node.js and npm compatible with the dependencies in the package manifests. The repository does not pin a Node.js version.
- Available ports `3000` and `3001`.

No database, backend service, API key, or environment file is required by these examples.

### Clone

```bash
git clone https://github.com/mstomar94/react-microfrontend-application-example.git
cd react-microfrontend-application-example
```

Choose one variant at a time. Both variants use the same ports.

### Run the JavaScript example

In terminal 1, from the repository root:

```bash
cd javascript/app1
npm ci
npm start
```

In terminal 2, from the repository root:

```bash
cd javascript/container
npm ci
npm start
```

### Run the TypeScript example

Stop the JavaScript servers first if they are running.

In terminal 1, from the repository root:

```bash
cd typescript/app1
npm ci
npm start
```

In terminal 2, from the repository root:

```bash
cd typescript/container
npm ci
npm start
```

### Open the applications

- Host: [http://localhost:3000](http://localhost:3000)
- Standalone remote: [http://localhost:3001](http://localhost:3001)
- Federation entry: [http://localhost:3001/remoteEntry.js](http://localhost:3001/remoteEntry.js)

Start the remote before opening the host.

The host should display “Container App” and “Child App Exposed Component.” The JavaScript host additionally displays “Child App” through its `App1/root` import.

## Commands

Run these commands inside an individual `app1` or `container` directory.

| Command | Purpose |
|---|---|
| `npm ci` | Install dependencies from that application's lockfile |
| `npm start` | Start Webpack Dev Server in development mode |
| `npm run build` | Build production assets into that application's `dist/` directory |

Build the host and remote separately. Root-level lint and browser verification commands are described below.

## Configuration

Each application's settings are in its `webpack.config.js`.

| Setting | Default |
|---|---|
| Host development port | `3000` |
| Remote development port | `3001` |
| Remote federation name | `App1` |
| Remote entry filename | `remoteEntry.js` |
| Host remote URL | `App1@http://localhost:3001/remoteEntry.js` |

If you change the remote port or deployment address, update the host's `remotes.App1` value as well.

Production builds retain the configured localhost remote URL. Before deploying, set it to the hosted remote entry address and serve each application's complete build output, including generated chunks.

## Troubleshooting

- **Remote fails to load:** Confirm that the remote server is running and `http://localhost:3001/remoteEntry.js` is reachable.
- **Port already in use:** Stop the other variant or change the ports and corresponding host remote URL.
- **Whole remote app is absent in TypeScript:** This is expected; that host demonstrates component-only integration.
- **Remote unavailable:** The host keeps its shell and displays an alert with **Reload application**. Start the remote, then reload. Recovery deliberately reloads the document because React and Webpack cache rejected imports.
- **Loading:** Each remote region announces loading through a status message.

## Scope

These are minimal examples of runtime composition. They do not implement shared application state, routing integration, or generated TypeScript contracts for remote modules. The component-only TypeScript import has an explicit React component declaration.

## Runtime verification

Install the root development tools in addition to the two applications in each variant:

```bash
npm ci
npm run lint
npm run test:e2e:javascript
npm run test:e2e:typescript
```

Browser tests use installed Google Chrome and start their own servers on ports 3000 and 3001. Stop manually started servers first. To use Playwright Chromium instead, set `BROWSER_CHANNEL=chromium` and install it with `npx playwright install chromium`.

The suite covers host/remote integration, standalone mounting, delayed loading, an unavailable remote followed by recovery, and the mount API's import/duplicate/unmount/remount behavior. Test results and failure traces are ignored by Git. These checks use local servers; only the failure test intentionally aborts requests for the remote entry.

Run TypeScript checks inside `typescript/app1` and `typescript/container` with `npx tsc --noEmit`. Each application's `npm run build` remains independent. No dependency upgrades to the four application packages are required by this change.

After building both applications in a variant, run the same tests against their production `dist/` assets:

```bash
MF_BUILD=1 npm run test:e2e:javascript
MF_BUILD=1 npm run test:e2e:typescript
```

Production coverage additionally injects failures into `ChildComp` and the mounted `App` to verify both error-boundary layers. The mounted-App scenario preserves the real federation/mount code, checks that `ChildComp` stays healthy, verifies no uncaught page errors or rejected promises, and exercises cleanup, remounting, and reload recovery. It uses a narrow transformation of the compiled `"Child App"` render expression and fails if that injection anchor changes. Development mode retains Webpack's normal overlay for unexpected render errors; expected remote transport failures use application recovery UI in both modes.
