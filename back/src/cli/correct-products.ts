import 'dotenv/config';
import { correctProducts } from './product-data-pipeline';

function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1]
    ? process.argv[index + 1]
    : fallback;
}

correctProducts({
  version: option('--version', 'v1'),
  input: process.argv.includes('--input') ? option('--input', '') : undefined,
})
  .then((result) => {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    if (!result.loadable) process.exitCode = 1;
  })
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  });
