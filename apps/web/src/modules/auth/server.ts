// Pure entry for server code and the request proxy; it holds no client component and no `server-only` marker, so the proxy can import it.
export { authReturnParam, getSafeReturnUrl } from "./_auth-return-url";
