import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function canonicalJson(value) {
  const ancestors = new Set();
  function serialize(item) {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return JSON.stringify(item);
    if (typeof item === 'number') {
      assert(Number.isFinite(item), 'JSON numbers must be finite');
      return JSON.stringify(item);
    }
    assert(item && typeof item === 'object', 'Canonical JSON requires JSON-compatible values');
    assert(!ancestors.has(item), 'Canonical JSON cannot contain cycles');
    ancestors.add(item);
    const result = Array.isArray(item)
      ? '[' + Array.from(item, serialize).join(',') + ']'
      : '{' + Object.keys(item).sort().map(key => JSON.stringify(key) + ':' + serialize(item[key])).join(',') + '}';
    ancestors.delete(item);
    return result;
  }
  return serialize(value);
}

export function hashPack(doc) {
  return `sha256:${createHash('sha256').update(canonicalJson(doc)).digest('hex')}`;
}

export function readJson(path, { canonical = false, label = String(path) } = {}) {
  const bytes = readFileSync(path);
  let source;
  let value;
  try {
    source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    value = JSON.parse(source);
  } catch (cause) {
    throw new Error(`${label} must contain valid UTF-8 JSON.`, { cause });
  }
  if (canonical) assert(source === canonicalJson(value), `${label} must use canonical JSON bytes`);
  return value;
}
