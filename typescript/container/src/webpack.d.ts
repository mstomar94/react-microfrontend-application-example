/** Webpack augments Node's existing module type with development disposal hooks. */
interface NodeModule {
  hot?: { dispose(callback: () => void): void };
}
