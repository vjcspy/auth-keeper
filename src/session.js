import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const DAEMON_URL = process.env.PINCHTAB_SERVER ?? 'http://localhost:9867';

async function readToken() {
  const configPath = path.join(os.homedir(), '.pinchtab', 'config.json');
  const raw = await fs.readFile(configPath, 'utf8');
  return JSON.parse(raw).server.token;
}

function pt(args, extraEnv = {}) {
  const r = spawnSync('pinchtab', args, {
    encoding: 'utf8',
    env: { ...process.env, ...extraEnv },
  });
  if (r.error) throw r.error;
  return r;
}

async function ptApi(method, endpoint, body, token) {
  const res = await fetch(`${DAEMON_URL}${endpoint}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`pinchtab ${method} ${endpoint} → ${res.status}: ${text}`);
  return JSON.parse(text);
}

async function ensureDaemon() {
  const health = pt(['health']);
  if (health.status !== 0) {
    console.log('Starting pinchtab daemon...');
    pt(['daemon', 'install']);
    for (let i = 0; i < 10; i++) {
      await sleep(1000);
      if (pt(['health']).status === 0) return;
    }
    throw new Error('pinchtab daemon failed to start after 10 s.');
  }
}

async function ensureProfile(name, token) {
  const profiles = await ptApi('GET', '/profiles', null, token);
  if (!profiles.some((p) => p.name === name)) {
    await ptApi('POST', '/profiles', { name }, token);
  }
}

async function findRunningInstance(profileName, token) {
  const instances = await ptApi('GET', '/instances', null, token);
  return instances.find(
    (i) => i.profileName === profileName && i.mode === 'headed' && i.status === 'running',
  );
}

async function startHeadedInstance(profileName, token) {
  pt(['instance', 'start', '--profile', profileName, '--mode', 'headed']);
  for (let i = 0; i < 20; i++) {
    await sleep(1000);
    const inst = await findRunningInstance(profileName, token);
    if (inst) return inst.id;
  }
  throw new Error(`Timed out waiting for headed instance of profile "${profileName}".`);
}

async function ensureHeadedInstance(profileName, token) {
  const existing = await findRunningInstance(profileName, token);
  if (existing) return existing.id;
  return startHeadedInstance(profileName, token);
}

async function stopInstance(instId, token) {
  await ptApi('POST', `/instances/${instId}/stop`, null, token);
}

async function ensureTab(instId, token) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const tabs = await ptApi('GET', `/instances/${instId}/tabs`, null, token);
      if (tabs.length > 0) return tabs[0].id;
      const r = await ptApi(
        'POST',
        `/instances/${instId}/tabs/open`,
        { url: `${DAEMON_URL}/health` },
        token,
      );
      return r.tabId;
    } catch (err) {
      lastError = err;
      if (/50[23]/.test(err.message)) {
        await sleep(1500);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function bindSession(tabId) {
  const r = pt(['session', 'create', '--agent-id', 'auth-keeper']);
  if (r.status !== 0) {
    throw new Error(
      'Failed to create pinchtab agent session.\n' +
        'Set sessions.agent.enabled=true in ~/.pinchtab/config.json then run: pinchtab daemon restart',
    );
  }
  const sessionToken = r.stdout.trim();
  pt(['tab', tabId], { PINCHTAB_SESSION: sessionToken });
  return sessionToken;
}

export async function openSession(options) {
  await ensureDaemon();
  const token = await readToken();
  await ensureProfile(options.profile, token);

  let instId = await ensureHeadedInstance(options.profile, token);
  let tabId;
  try {
    tabId = await ensureTab(instId, token);
  } catch (err) {
    if (!/50[23]/.test(err.message)) throw err;
    console.log('Instance unresponsive, stopping and starting a fresh browser...');
    await stopInstance(instId, token);
    instId = await startHeadedInstance(options.profile, token);
    tabId = await ensureTab(instId, token);
  }

  await bindSession(tabId);

  console.log(`Profile "${options.profile}" is open in the browser.`);
  console.log('Do your login / SSO — session is automatically saved in the pinchtab profile.');
  console.log('Press Enter or Ctrl+C when done.');

  if (options.prompt) {
    await waitForSignal();
  }
}

async function waitForSignal() {
  const rl = readline.createInterface({ input, output });
  try {
    await Promise.race([
      rl.question(''),
      new Promise((resolve) => process.once('SIGINT', resolve)),
    ]);
  } finally {
    rl.close();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
