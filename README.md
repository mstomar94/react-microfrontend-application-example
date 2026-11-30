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
    └── App1/root      → Entry point that mounts the remote app
```

### Remote: `app1`

The remote registers itself as `App1` and generates `remoteEntry.js`.

| Exposed module | Source | Behavior |
|---|---|---|
| `App1/ChildComp` | `src/ChildComp.js` or `.tsx` | Exports a component displaying “Child App Exposed Component” |
| `App1/root` | `src/index.js` or `.tsx` | Creates a React root in `#app1` and renders “Child App” |

`App1/root` is a mounting entry point with side effects, rather than an exported React component.

### Host: `container`

The host maps `App1` to:

```text
App1@http://localhost:3001/remoteEntry.js
```

Its `App` component uses `React.lazy` and `Suspense` to render `App1/ChildComp` beneath the “Container App” heading.

| Behavior | JavaScript | TypeScript |
|---|---|---|
| Load `App1/ChildComp` | Enabled | Enabled |
| Import `App1/root` | Enabled in `src/index.js` | Commented out in `src/index.tsx` |
| Remote module declaration | Not applicable | `src/remote_declarations.ts` declares `App1/ChildComp` |

The JavaScript host mounts the remote application into a separate `#app1` element. Both host HTML templates contain `#root` and `#app1`.

Neither variant configures Module Federation’s `shared` option. React dependencies are installed and bundled separately by each application.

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

Build the host and remote separately. The repository does not define test or lint scripts.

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
- **Whole remote app is absent in TypeScript:** This is expected; the `App1/root` import is commented out.
- **Loading or remote errors show little feedback:** The host uses `Suspense` without a visible fallback and does not include an error boundary for remote-loading failures.

## Scope

These are minimal examples of runtime composition. They do not implement shared application state, routing integration, shared React singletons, or generated TypeScript contracts for remote modules.
