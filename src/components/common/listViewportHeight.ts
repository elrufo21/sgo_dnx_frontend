/** Available space from the list's original position to the bottom of the main panel. */
export function listViewportHeight(mainBottom: number, listTop: number, scrollTop: number, bottomPadding: number): number {
  return Math.max(320, Math.floor(mainBottom - listTop - scrollTop - bottomPadding));
}
