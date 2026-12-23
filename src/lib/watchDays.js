// One rule for the dashboard and past weeks: what the watch recorded is listed
// under its day, and replaces "Rest" when the day had nothing else planned.
export function watchForDay(daySlots, activities = []) {
  return {
    watched: activities,
    replacesRest: activities.length > 0 && daySlots.every((slot) => slot.slot_type === 'rest'),
  };
}
