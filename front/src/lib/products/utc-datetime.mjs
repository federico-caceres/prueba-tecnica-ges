export function toUtcDateTimeLocal(value = new Date().toISOString()) {
  return new Date(value).toISOString().slice(0, 16);
}

export function fromUtcDateTimeLocal(value) {
  return new Date(`${value}:00Z`).toISOString();
}
