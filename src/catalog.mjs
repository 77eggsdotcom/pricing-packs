import assert from 'node:assert/strict';
import { hashPack, readJson } from './json.mjs';
import { boundedText, localId, record, shape, slugPattern, validatePack, validateSharedInput, values } from './schema.mjs';

export const catalogRoot = new URL('../', import.meta.url);
const hashPattern = /^sha256:[0-9a-f]{64}$/;

export function readCatalogJson(file, canonical = false) {
  return readJson(new URL(file, catalogRoot), { canonical, label: file });
}

export function readManifest() {
  const manifest = readCatalogJson('manifest.json');
  shape(manifest, 'manifest.json', ['schema_version', 'packs']);
  assert(manifest.schema_version === '1.0.0', 'manifest.json schema must be 1.0.0');
  const slugs = new Set();
  const names = new Set();
  values(manifest.packs, 'manifest.json.packs', (entry, field) => {
    shape(entry, field, ['slug', 'name', 'version', 'package_hash']);
    assert(typeof entry.slug === 'string' && slugPattern.test(entry.slug) && !slugs.has(entry.slug), field + '.slug must be a unique pack directory');
    assert(typeof entry.name === 'string' && !names.has(entry.name), field + '.name must be unique');
    assert(typeof entry.package_hash === 'string' && hashPattern.test(entry.package_hash), field + '.package_hash must be a SHA-256 hash');
    slugs.add(entry.slug);
    names.add(entry.name);
  }, 1);
  return manifest;
}

export function readManifestPack(entry) {
  const file = `packs/${entry.slug}/pack.json`;
  const pack = validatePack(readCatalogJson(file, true), file);
  const hash = hashPack(pack);
  assert(hash === entry.package_hash, `${file} SHA-256 mismatch. Expected ${entry.package_hash}, received ${hash}`);
  assert(pack.name === entry.name && pack.version === entry.version && pack.name.endsWith(`/${entry.slug}`),
    file + ' name and version must match manifest.json');
  return pack;
}

export function listPacks() {
  return readManifest().packs.map(entry => {
    const { description, fragment } = readManifestPack(entry);
    const output_ports = Object.fromEntries(Object.entries(fragment.output_ports).map(([port, node_id]) => {
      const { title, unit, value_type } = fragment.nodes[node_id];
      return [port, { node_id, title, unit, value_type }];
    }));
    return { ...entry, description, output_ports };
  });
}

export function getPack(slugOrName) {
  const entry = readManifest().packs.find(pack => pack.slug === slugOrName || pack.name === slugOrName);
  return entry && readManifestPack(entry);
}

export function readStackPresets(packNames) {
  const stacks = readCatalogJson('stacks/presets.json');
  const presetIds = new Set();
  values(stacks, 'stacks/presets.json', (preset, path) => {
    shape(preset, path, ['id', 'title', 'category', 'description', 'packs'], ['shared_inputs']);
    assert(typeof preset.id === 'string' && slugPattern.test(preset.id) && !presetIds.has(preset.id), path + '.id must be unique');
    presetIds.add(preset.id);
    boundedText(preset.title, path + '.title');
    boundedText(preset.category, path + '.category');
    boundedText(preset.description, path + '.description');
    const shared = Object.hasOwn(preset, 'shared_inputs') ? record(preset.shared_inputs, path + '.shared_inputs') : {};
    for (const [id, input] of Object.entries(shared)) {
      assert(localId.test(id), path + '.shared_inputs.' + id + ' must use a local ID');
      validateSharedInput(input, path + '.shared_inputs.' + id);
    }
    const namespaces = new Set();
    values(preset.packs, path + '.packs', (pack, field) => {
      shape(pack, field, ['name', 'namespace'], ['shared_input_bindings']);
      assert(packNames.has(pack.name), field + '.name references an unknown pack');
      assert(typeof pack.namespace === 'string' && localId.test(pack.namespace) && !namespaces.has(pack.namespace), field + '.namespace must be a unique local ID');
      namespaces.add(pack.namespace);
      if (Object.hasOwn(pack, 'shared_input_bindings')) {
        const bindings = record(pack.shared_input_bindings, field + '.shared_input_bindings');
        for (const [input, id] of Object.entries(bindings)) {
          assert(localId.test(input) && typeof id === 'string' && Object.hasOwn(shared, id),
            field + '.shared_input_bindings.' + input + ' must bind a local input ID to a declared shared input');
        }
      }
    }, 1);
  }, 1);
  return stacks;
}

export function listStacks() {
  return readStackPresets(new Set(readManifest().packs.map(pack => pack.name)));
}

export function getStack(id) {
  return listStacks().find(preset => preset.id === id);
}
