// Garmin Personal API client (read-only). Endpoints follow Garmin's official
// client: github.com/garmin/connect-personal-api-python
const BASE = 'https://personal.connectapi.garmin.com';

export class GarminKeyError extends Error {}

// Exchanges the personal API key for a 24h bearer token (returned as plain text).
export async function getGarminToken(apiKey: string): Promise<string> {
  const res = await fetch(`${BASE}/personalapitoken-service/personal-api/personal-api-key/token`, {
    method: 'POST',
    headers: { Authorization: `ApiKey ${apiKey}` },
  });
  if ([400, 401, 403].includes(res.status)) throw new GarminKeyError('Garmin rejected this API key.');
  if (!res.ok) throw new Error(`Garmin token request failed (${res.status})`);
  return (await res.text()).trim();
}

async function get(token: string, path: string): Promise<any> {
  const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Garmin ${path.split('?')[0]} failed (${res.status})`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const int = (v: unknown) => (typeof v === 'number' && v >= 0 ? Math.round(v) : null);

// Splits the last `days` days into 7-day [start, end] ranges.
export function dateChunks(days: number, now = Date.now()): [string, string][] {
  const chunks: [string, string][] = [];
  for (let back = 0; back < days; back += 7) {
    chunks.push([iso(now - (Math.min(back + 7, days) - 1) * 864e5), iso(now - back * 864e5)]);
  }
  return chunks;
}

export function toDailyRows(userId: string, src: { daily: any[]; sleep: any[]; hrv: any[]; bodyBattery: any[]; weight: any[] }) {
  const byDate = new Map<string, Record<string, any>>();
  const add = (date: string | undefined, key: string, value: unknown) => {
    if (!date) return;
    if (!byDate.has(date)) byDate.set(date, {});
    byDate.get(date)![key] = value;
  };
  src.daily.forEach((d) => add(d.calendarDate, 'daily', d));
  src.sleep.forEach((d) => add(d.calendarDate, 'sleep', d));
  src.hrv.forEach((d) => add(d.calendarDate, 'hrv', d));
  src.bodyBattery.forEach((d) => add(d.date, 'bodyBattery', d));
  src.weight.forEach((d) => add(d.summaryDate, 'weight', d));

  return [...byDate].map(([date, raw]) => {
    const { daily, sleep, hrv } = raw;
    return {
      user_id: userId,
      date,
      steps: int(daily?.movement?.steps?.value),
      resting_hr: int(daily?.heartRate?.restingValue),
      avg_stress: int(daily?.stress?.avgLevel),
      body_battery_high: int(daily?.bodyBattery?.maxValue),
      body_battery_low: int(daily?.bodyBattery?.minValue),
      sleep_seconds: int(sleep?.sleepTimeSeconds),
      sleep_score: int(sleep?.sleepScores?.overall?.value),
      hrv_last_night: int(hrv?.lastNightAvg),
      hrv_status: hrv?.status ?? null,
      raw,
      updated_date: new Date().toISOString(),
    };
  });
}

export function toActivityRow(userId: string, a: any) {
  // Drop the owner's name and picture links: not health data.
  const raw = Object.fromEntries(Object.entries(a).filter(([k]) => !k.startsWith('owner')));
  return {
    user_id: userId,
    activity_id: a.activityId,
    start_time: a.startTimeGMT ? `${a.startTimeGMT.replace(' ', 'T')}Z` : null,
    type: a.activityType?.typeKey ?? null,
    name: a.activityName ?? null,
    distance_m: a.distance ?? null,
    duration_s: a.duration ?? null,
    avg_hr: int(a.averageHR),
    max_hr: int(a.maxHR),
    calories: int(a.calories),
    training_load: a.activityTrainingLoad ?? null,
    raw,
  };
}

export async function fetchGarminData(token: string, userId: string, days: number) {
  const src = { daily: [] as any[], sleep: [] as any[], hrv: [] as any[], bodyBattery: [] as any[], weight: [] as any[] };
  const chunks = dateChunks(days);
  for (const [s, e] of chunks) {
    const range = `startDate=${s}&endDate=${e}`;
    const [daily, sleep, hrv, bodyBattery, weight] = await Promise.all([
      get(token, `/usersummary-service/v2/dailysummaries?${range}`),
      get(token, `/sleep-service/sleep/dailySleepSummariesByDate?${range}`),
      get(token, `/hrv-service/hrv/daily/${s}/${e}`),
      get(token, `/wellness-service/wellness/bodyBattery/reports/daily?${range}`),
      get(token, `/weight-service/weight/range/${s}/${e}?includeAll=true`),
    ]);
    src.daily.push(...(daily?.data ?? []));
    src.sleep.push(...(sleep ?? []));
    src.hrv.push(...(hrv?.hrvSummaries ?? []));
    src.bodyBattery.push(...(bodyBattery ?? []));
    src.weight.push(...(weight?.dailyWeightSummaries ?? []));
  }

  const activities: any[] = [];
  const from = chunks[chunks.length - 1][0];
  for (let start = 0; ; start += 50) {
    const page = (await get(token, `/activitylist-service/activities/search/activities?start=${start}&limit=50&startDate=${from}`)) ?? [];
    activities.push(...page);
    if (page.length < 50) break;
  }

  return { daily: toDailyRows(userId, src), activities: activities.map((a) => toActivityRow(userId, a)) };
}
