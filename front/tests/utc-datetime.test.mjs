import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fromUtcDateTimeLocal,
  toUtcDateTimeLocal,
} from "../src/lib/products/utc-datetime.mjs";

test("conserva la hora UTC del formulario en una zona distinta a UTC", () => {
  const originalTimezone = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";

  try {
    assert.equal(
      new Intl.DateTimeFormat().resolvedOptions().timeZone,
      "America/Los_Angeles",
    );
    assert.equal(
      toUtcDateTimeLocal("2026-03-08T09:30:00.000Z"),
      "2026-03-08T09:30",
    );
    assert.equal(
      fromUtcDateTimeLocal("2026-03-08T09:30"),
      "2026-03-08T09:30:00.000Z",
    );
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});
