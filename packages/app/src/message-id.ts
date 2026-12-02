/**
 * The id a message renders under. The backend's own id when it has one, so the
 * same message keeps its id when the history comes again (every reconnect) and
 * its file node is reused; a new one when it has none or it is already taken.
 */
export const messageIdOf = (
  payload: unknown,
  taken: ReadonlySet<string>,
  fresh: () => string,
): string => {
  const id =
    payload && typeof payload === 'object' ? (payload as Record<string, unknown>).id : undefined;
  return typeof id === 'string' && id && !taken.has(id) ? id : fresh();
};
