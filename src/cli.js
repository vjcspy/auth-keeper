#!/usr/bin/env node

import { parseArgs } from './args.js';
import { openSession } from './session.js';

const HELP = `Usage:
  node src/cli.js open [--profile name]
  node src/cli.js resume [--profile name]

Options:
  --profile <name>  pinchtab profile to use (default: aw-default)
  --no-prompt       exit immediately without waiting for Enter

Examples:
  npm run open
  npm run resume
  npm run open -- --profile work
`;

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.command === 'help') {
    process.stdout.write(HELP);
    return;
  }

  await openSession(options);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
