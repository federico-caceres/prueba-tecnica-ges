import 'dotenv/config';
import { correctProducts, importProducts } from './product-data-pipeline';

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
  const correction = await correctProducts({ version, input });
  if (!correction.loadable) {
    process.stdout.write(
      `${JSON.stringify({ correction, import: null }, null, 2)}\n`,
    );
    process.exitCode = 1;
    return;
  }
  const imported = await importProducts({
    version,
    corrected: correction.correctedCsv!,
    report: correction.report,
  });
  process.stdout.write(
    `${JSON.stringify({ correction, import: imported }, null, 2)}\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
