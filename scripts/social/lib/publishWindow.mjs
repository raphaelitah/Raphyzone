// A publishing day runs from PUBLISH_HOUR UTC to the same hour next day. One post
// per window, and a post is due only once its own date's window has opened, so a
// run that starts after midnight neither publishes tomorrow's post early nor uses up
// the next day's turn.
export const PUBLISH_HOUR = 16;

export function publishWindow(now = new Date()) {
  const day = new Date(now.getTime() - PUBLISH_HOUR * 3600000).toISOString().slice(0, 10);
  return { dueDate: day, start: `${day}T${PUBLISH_HOUR}:00:00.000Z` };
}
