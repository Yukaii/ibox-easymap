import { type Env, handle } from './app';

// The Worker entry: only the default export (Workers reads named exports as entrypoints)
export default {
  fetch: (request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) => handle(request, env, ctx),
};
