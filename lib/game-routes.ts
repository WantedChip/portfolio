/**
 * lib/game-routes.ts
 *
 * Shared list of full-viewport simulation / game routes where the persistent
 * QuasarAnchor and Nav hamburger chrome are hidden in favor of dedicated
 * in-HUD navigation controls.
 */

export const GAME_ROUTES = ["/observatory", "/outer-rim"] as const;

export function isGameRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return GAME_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
