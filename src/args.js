const DEFAULT_PROFILE = 'aw-default';

export function parseArgs(argv) {
  const [command = 'open', ...rest] = argv;
  const options = {
    command,
    profile: DEFAULT_PROFILE,
    prompt: true,
  };

  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];

    if (arg === '--profile') {
      options.profile = readValue(rest, index, arg);
      index += 1;
      continue;
    }

    if (arg.startsWith('--profile=')) {
      options.profile = arg.slice('--profile='.length);
      continue;
    }

    if (arg === '--no-prompt') {
      options.prompt = false;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      options.command = 'help';
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!['open', 'resume', 'help'].includes(options.command)) {
    throw new Error(`Unknown command: ${options.command}`);
  }

  return options;
}

function readValue(args, index, flag) {
  const value = args[index + 1];

  if (!value || value.startsWith('--')) {
    throw new Error(`${flag} requires a value.`);
  }

  return value;
}
