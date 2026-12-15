#!/usr/bin/env node
/**
 * Run before a production build (npm run build:release). Refuses to continue when the build would point at
 * localhost or at a fallback address, because Vite bakes these values into the bundle.
 * Prints variable names and problems only.
 */
const REQUIRED = {
  VITE_API_URL: 'the deployed EduPye backend (without /api)',
  VITE_MAIN_FRONTEND_URL: 'the learner site; demo-room links point here',
};

const problems = [];
for (const [name, what] of Object.entries(REQUIRED)) {
  const value = (process.env[name] || '').trim();
  if (!value) {
    problems.push(`${name} is not set (${what}).`);
    continue;
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    problems.push(`${name} is not a valid URL.`);
    continue;
  }
  if (url.protocol !== 'https:') problems.push(`${name} must use https.`);
  if (/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)) problems.push(`${name} points at this computer.`);
}

if (problems.length) {
  console.error(`Release build refused:\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log('Release environment OK.');
