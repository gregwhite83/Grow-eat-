/** TEMPORARY: records a startup step on the test build's on-screen strip. */
export function step(name: string) {
  (globalThis as { __step?: (n: string) => void }).__step?.(name);
}
