/** Logs an error from the board without losing its stack trace. */
export function logError(context: string, error: unknown) {
  console.error(`[KanbanBoard] ${context}:`, error);
}
