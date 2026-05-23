import path from 'node:path';

export const AUTH_DIR_NAME = '.authkeeper';

export function sanitizeProfileName(value) {
  const profile = String(value || '').trim();

  if (!profile) {
    throw new Error('Profile name is required.');
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(profile)) {
    throw new Error('Profile names may only contain letters, numbers, dots, underscores, and dashes.');
  }

  if (profile === '.' || profile === '..') {
    throw new Error('Profile name cannot be "." or "..".');
  }

  return profile;
}

export function getAuthPaths({ cwd = process.cwd(), profile }) {
  const safeProfile = sanitizeProfileName(profile);
  const rootDir = path.resolve(cwd, AUTH_DIR_NAME);
  const profileDir = path.join(rootDir, 'profiles', safeProfile);
  const stateDir = path.join(rootDir, 'states', safeProfile);

  return {
    rootDir,
    profileDir,
    stateDir,
    storageStateFile: path.join(stateDir, 'storage-state.json')
  };
}
