import 'dotenv/config';
import { syncProducts } from './product-data-pipeline';

function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1]
    ? process.argv[index + 1]
    : fallback;
}

async function main(): Promise<void> {
  const version = option('--version', 'v1');
  const input = process.argv.includes('--input')
    ? option('--input', '')
    : undefined;
  const result = await syncProducts({ version, input });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.correction && !result.correction.loadable) process.exitCode = 1;
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
