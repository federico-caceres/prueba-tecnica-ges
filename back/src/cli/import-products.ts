import 'dotenv/config';
import { importProducts } from './product-data-pipeline';

function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1]
    ? process.argv[index + 1]
    : fallback;
}

importProducts({
  version: option('--version', 'v1'),
  corrected: process.argv.includes('--input')
    ? option('--input', '')
    : undefined,
  report: process.argv.includes('--report')
    ? option('--report', '')
    : undefined,
})
  .then((result) =>
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`),
  )
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  });
