/**
 * Full-page navigation that replaces the current history entry. Used after
 * sign-out so every in-memory secret and cached query is dropped with the page,
 * and Back cannot return to a signed-in screen. A function (not an inline call)
 * so tests can mock it.
 */
export function hardNavigate(path: string): void {
  window.location.replace(path);
}
