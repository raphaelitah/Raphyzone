#!/usr/bin/env node
// With --flow it instead writes the frames of a screen recording (searching the library,
// opening the workout, scrolling its exercises) plus frames.txt ("file seconds" lines).
//
// Captures sharp (2x) phone-sized stills of a workout's detail sheet in the live app's
// library, for the closing "app screen" scene of a reel. Signs in as the seeded demo
// athlete from scripts/seed-test-data.sql. Read-only: it searches and opens the detail
// sheet, and never starts the workout (starting would create a session row).
//
//   node scripts/social/record_app.mjs <workout name> <outDir> [baseUrl]
// Writes <outDir>/app-1.png ... app-N.png (390x844 CSS px at 2x).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { loadEnvLocal } from './lib/env.mjs';

loadEnvLocal();
const flow = process.argv.includes('--flow');
const [workoutName, outDir, baseUrl = process.env.APP_URL || 'https://raphyzone.pages.dev'] = process.argv.slice(2).filter((a) => a !== '--flow');
if (!workoutName || !outDir) { console.error('usage: record_app.mjs <workout name> <outDir> [baseUrl]'); process.exit(1); }

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const email = process.env.TEST_ATHLETE_EMAIL || 'test-athlete@raphyzone.dev';
const password = process.env.TEST_ATHLETE_PASSWORD || 'TestAthlete123!';

const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
const { data, error } = await supabase.auth.signInWithPassword({ email, password });
if (error) throw error;

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const storageKey = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
await context.addInitScript(({ k, v }) => localStorage.setItem(k, v), { k: storageKey, v: JSON.stringify(data.session) });
const page = await context.newPage();
await page.goto(`${baseUrl}/workouts`, { waitUntil: 'networkidle' });
const search = page.getByPlaceholder('Search workouts…');
const frames = [];
// Each frame is a full-resolution screenshot shown for `seconds`: sharper than a video capture.
const frame = async (seconds) => {
  if (!flow) return;
  // the demo account may have a session in progress: keep its "Resume ..." banner out of the recording
  await page.evaluate(() => document.querySelectorAll('button.sticky').forEach((b) => { if (/^Resume /.test(b.textContent.trim())) b.style.display = 'none'; }));
  // never record a loading spinner
  await page.locator('.animate-spin').first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  const file = `f${String(frames.length).padStart(3, '0')}.png`;
  await page.screenshot({ path: path.join(outDir, file) });
  frames.push(`${file} ${seconds}`);
};
if (flow) {
  await search.waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
  await frame(1.2);
  await search.click();
  for (const ch of workoutName) {
    await search.press(ch === ' ' ? 'Space' : ch);
    await page.waitForTimeout(120);
    await frame(0.12);
  }
} else await search.fill(workoutName);
const card = page.getByText(workoutName, { exact: true }).first();
await card.waitFor({ timeout: 15000 });
await page.waitForTimeout(flow ? 800 : 0);
await frame(1.0);
await card.click();
const sheet = page.getByRole('dialog');
await sheet.waitFor({ timeout: 10000 });
await page.waitForTimeout(1800);
await page.evaluate(() => document.activeElement?.blur());

const scrollSheet = (fraction) => sheet.evaluate((el, f) => {
  const box = [el, ...el.querySelectorAll('*')].find((n) => n.scrollHeight > n.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(n).overflowY));
  if (!box) return false;
  const before = box.scrollTop;
  box.scrollBy(0, box.clientHeight * f);
  return box.scrollTop !== before;
}, fraction);

if (flow) {
  await frame(1.8);
  for (let i = 0; i < 24 && await scrollSheet(0.06); i++) await frame(0.12);
  await frame(1.5);
  fs.writeFileSync(path.join(outDir, 'frames.txt'), `${frames.join('\n')}\n`);
  await browser.close();
  console.log(`Captured a ${frames.length}-frame recording for ${workoutName}`);
  process.exit(0);
}

const shots = [];
for (let i = 0; i < 3; i++) {
  const file = path.join(outDir, `app-${i + 1}.png`);
  await page.screenshot({ path: file });
  shots.push(file);
  const scrolled = await scrollSheet(0.7);
  await page.waitForTimeout(500);
  if (!scrolled) break;
}
await browser.close();
console.log(`Captured ${shots.length} still(s) for ${workoutName}`);
