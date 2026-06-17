/** First message auto-copied from the thread body when a thread was created (legacy). */
export function isSeedDuplicateMessage(
  thread: { authorId: string; body: string },
  message: { authorId: string; body: string },
): boolean {
  return message.authorId === thread.authorId && message.body === thread.body;
}

export function filterReplyMessages<T extends { authorId: string; body: string }>(
  thread: { authorId: string; body: string },
  messages: T[],
): T[] {
  if (messages.length === 0) return messages;
  const [first, ...rest] = messages;
  if (isSeedDuplicateMessage(thread, first)) return rest;
  return messages;
}

export function replyCountExcludingSeed(
  thread: { authorId: string; body: string },
  messages: Array<{ authorId: string; body: string }>,
): number {
  return filterReplyMessages(thread, messages).length;
}
