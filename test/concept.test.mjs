import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateConcept, buildProjection } from '../tools/concept.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const knowledgeDir = path.join(repoRoot, 'knowledge');

const PLANNED_M0_KEYS = [
  'catalogue',
  'local',
  'graphGrowth',
  'legacy',
  'stock',
  'precision',
  'pricing',
  'goldens',
  'workflow',
  'policies',
  'verification',
  'nojs',
  'roadmap',
  'review',
];

function loadRecords() {
  const names = readdirSync(knowledgeDir)
    .filter((name) => name.endsWith('.json'))
    .sort();
  return names.map((name) =>
    JSON.parse(readFileSync(path.join(knowledgeDir, name), 'utf8')),
  );
}

function validRecordForRequirement(requirementKey) {
  return {
    id: `fixture-${requirementKey.toLowerCase()}`,
    kind: 'concept',
    title: `Fixture for ${requirementKey}`,
    source: 'README.md',
    requirements: [requirementKey],
    links: [],
  };
}

test('seed knowledge records satisfy the concept contract and resolve links', () => {
  const records = loadRecords();
  assert.ok(records.length > 0, 'knowledge seed is empty');

  for (const record of records) {
    validateConcept(record);
  }

  const core = records.find((record) => record.id === 'core');
  assert.ok(core, 'core seed record is missing');
  assert.equal(core.source, 'README.md');
  assert.deepEqual(core.requirements, ['catalogue']);
  assert.deepEqual(core.links, []);

  const ids = new Set(records.map((record) => record.id));
  for (const record of records) {
    for (const link of record.links) {
      assert.ok(ids.has(link), `record "${record.id}" links unknown target "${link}"`);
    }
  }
});

test('planned M0 requirement keys are accepted via table-driven fixtures', () => {
  for (const requirementKey of PLANNED_M0_KEYS) {
    const fixture = validRecordForRequirement(requirementKey);
    assert.equal(validateConcept(fixture), fixture, `key "${requirementKey}" should validate`);
  }
});

test('valid concept with requirements ["pricing"] passes', () => {
  const record = {
    id: 'pricing-concept',
    kind: 'concept',
    title: 'Pricing concept placeholder',
    source: 'README.md',
    requirements: ['pricing'],
    links: [],
  };
  assert.doesNotThrow(() => validateConcept(record));
});

test('misspelled and unknown requirement keys are rejected', () => {
  for (const badKey of ['pricnig', 'unknown', 'Catalogue', '']) {
    const fixture = validRecordForRequirement('pricing');
    fixture.requirements = [badKey];
    assert.throws(
      () => validateConcept(fixture),
      /concept\.requirements contains unknown brief key/,
      `key "${badKey}" should be rejected`,
    );
  }
});

test('malformed concept ID "../id" fails validation', () => {
  const invalid = {
    id: '../id',
    kind: 'concept',
    title: 'Malformed id fixture',
    source: 'README.md',
    requirements: ['catalogue'],
    links: [],
  };
  assert.throws(() => validateConcept(invalid), /concept\.id/);
});

test('offline projection is deterministic and links requirements without customer nodes', () => {
  const records = loadRecords();
  const forward = buildProjection(records);
  const reversed = buildProjection([...records].reverse());

  assert.equal(forward.cypher, reversed.cypher);
  assert.deepEqual(forward.nodes, reversed.nodes);
  assert.deepEqual(forward.edges, reversed.edges);

  const labels = new Set(forward.nodes.map((node) => node.label));
  assert.ok(labels.has('Requirement'));
  assert.ok(!labels.has('Customer'));
  assert.match(forward.cypher, /SATISFIES/);

  const core = records.find((record) => record.id === 'core');
  assert.throws(
    () => buildProjection([{ ...core, links: ['missing'] }]),
    /unknown target/,
  );
});
