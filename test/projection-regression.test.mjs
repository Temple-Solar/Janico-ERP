import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { project, cypher } from '../tools/project.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const knowledgeDir = path.join(repoRoot, 'knowledge');
const OWNER = 'janico-catalogue';

function record(id, overrides = {}) {
  return {
    id,
    kind: 'concept',
    title: `${id} title`,
    source: 'README.md',
    requirements: ['catalogue'],
    links: [],
    ...overrides,
  };
}

function extractTopLevelCallBlocks(query) {
  const blocks = [];
  let searchFrom = 0;

  while (true) {
    const start = query.indexOf('CALL {', searchFrom);
    if (start === -1) break;

    const braceIndex = query.indexOf('{', start);
    let depth = 0;
    let end = braceIndex;
    let quote = null;

    for (; end < query.length; end += 1) {
      const char = query[end];

      if (quote !== null) {
        if (char === '\\') {
          end += 1;
        } else if (char === quote) {
          quote = null;
        }
        continue;
      }

      if (char === "'" || char === '"') quote = char;
      if (quote !== null) continue;
      if (char === '{') depth += 1;
      if (char === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }

    assert.equal(depth, 0, 'CALL block braces must balance');
    blocks.push(query.slice(start, end + 1));
    searchFrom = end + 1;
  }

  return blocks;
}

test('shuffled synthetic records project identically with requirement links', () => {
  const alpha = record('alpha', { title: 'Alpha marker title' });
  const beta = record('beta', {
    kind: 'rule',
    title: 'Beta marker title',
    requirements: ['catalogue', 'graphGrowth'],
    links: ['alpha'],
  });
  const gamma = record('gamma', {
    kind: 'decision',
    title: 'Gamma marker title',
    source: 'tools/project.mjs',
    requirements: ['graphGrowth'],
    links: ['alpha', 'beta'],
  });
  const records = [alpha, beta, gamma];

  const forward = project(records);
  const shuffled = project([gamma, alpha, beta]);
  const reversed = project([...records].reverse());

  assert.deepEqual(shuffled, forward);
  assert.deepEqual(reversed, forward);

  assert.deepEqual(
    forward.nodes.map((node) => node.id ?? node.key),
    ['alpha', 'beta', 'gamma', 'catalogue', 'graphGrowth'],
  );
  assert.deepEqual(forward.nodes.map((node) => node.label), [
    'Concept',
    'Rule',
    'Decision',
    'Requirement',
    'Requirement',
  ]);
  assert.ok(!forward.nodes.some((node) => node.label === 'Customer'));

  assert.ok(
    forward.edges.some(
      (edge) =>
        edge.type === 'SATISFIES' &&
        edge.from === 'alpha' &&
        edge.to === 'catalogue',
    ),
  );
  assert.ok(
    forward.edges.some(
      (edge) =>
        edge.type === 'SATISFIES' &&
        edge.from === 'beta' &&
        edge.to === 'graphGrowth',
    ),
  );
  assert.equal(
    forward.edges.filter((edge) => edge.type === 'SATISFIES').length,
    4,
  );
  assert.deepEqual(
    forward.edges.filter((edge) => edge.type === 'REFERENCES'),
    [
      { type: 'REFERENCES', from: 'beta', to: 'alpha' },
      { type: 'REFERENCES', from: 'gamma', to: 'alpha' },
      { type: 'REFERENCES', from: 'gamma', to: 'beta' },
    ],
  );
});

test('project rejects non-array input, duplicate ids and dangling links', () => {
  assert.throws(() => project('not-a-payload'), /records must be an array/);
  assert.throws(() => project({ nodes: [], edges: [] }), /records must be an array/);

  assert.throws(
    () => project([record('dup'), record('dup', { title: 'Duplicate marker' })]),
    /duplicate concept id: dup/,
  );

  assert.throws(
    () => project([record('alpha', { links: ['missing-node'] })]),
    /concept "alpha" links unknown target "missing-node"/,
  );
});

test('removed links and removed concepts prune stale nodes and edges', () => {
  const alpha = record('alpha');
  const delta = record('delta', {
    requirements: ['graphGrowth'],
    links: ['alpha'],
  });

  const linked = project([alpha, delta]);
  assert.ok(
    linked.edges.some(
      (edge) => edge.type === 'REFERENCES' && edge.from === 'delta' && edge.to === 'alpha',
    ),
  );
  assert.ok(linked.nodes.some((node) => node.label === 'Requirement' && node.key === 'graphGrowth'));

  const unlinked = project([alpha, { ...delta, links: [] }]);
  assert.ok(
    !unlinked.edges.some((edge) => edge.type === 'REFERENCES'),
    'removed link must not leave a REFERENCES edge',
  );
  assert.ok(
    unlinked.nodes.some((node) => node.label === 'Requirement' && node.key === 'graphGrowth'),
    'requirement node remains while referenced by the remaining record',
  );

  const trimmed = project([alpha]);
  assert.deepEqual(
    trimmed.nodes.map((node) => node.id ?? node.key),
    ['alpha', 'catalogue'],
  );
  assert.deepEqual(trimmed.edges, [
    { type: 'SATISFIES', from: 'alpha', to: 'catalogue' },
  ]);
  assert.ok(
    !trimmed.nodes.some((node) => node.label === 'Requirement' && node.key === 'graphGrowth'),
    'removing the last record using a requirement removes its requirement node',
  );
});

test('empty rebuild payload returns an empty projection deterministically', () => {
  const first = project([]);
  const second = project([]);

  assert.deepEqual(first, { nodes: [], edges: [] });
  assert.deepEqual(second, { nodes: [], edges: [] });
  assert.equal(typeof cypher, 'string');
  assert.ok(!first.nodes.some((node) => node.label === 'Customer'));
});

test('hostile title stays parameter data and cannot alter static query structure', () => {
  const marker = 'HOSTILE_TITLE_MARKER_7f3a';
  const hostileTitle = `'); CALL { MATCH (n) DELETE n } // ${marker}\n\\`;
  const hostile = record('hostile', { title: hostileTitle });

  const projected = project([hostile]);
  assert.equal(projected.nodes[0].title, hostileTitle);
  assert.equal(projected.nodes[0].label, 'Concept');
  assert.deepEqual(projected.edges, [
    { type: 'SATISFIES', from: 'hostile', to: 'catalogue' },
  ]);

  assert.ok(!cypher.includes(marker), 'record title must not be interpolated into Cypher');
  assert.ok(!cypher.includes(hostileTitle), 'hostile title text must not appear literally');
  assert.equal((cypher.match(/\bDELETE\b/g) || []).length, 2, 'title must not inject DELETE statements');

  const blocks = extractTopLevelCallBlocks(cypher);
  const callOccurrences = cypher.split('CALL {').length - 1;
  assert.equal(blocks.length, callOccurrences, 'all CALL blocks must be top-level');
  assert.ok(blocks.every((block) => block.startsWith('CALL {')));
  assert.ok(blocks.every((block) => !block.slice(6).includes('CALL {')));
});

test('static cleanup runs scoped and ordered before independent node and edge creation', () => {
  assert.equal(typeof cypher, 'string');
  assert.ok(cypher.includes('$nodes'));
  assert.ok(cypher.includes('$edges'));
  assert.ok(!cypher.includes('${'));

  const blocks = extractTopLevelCallBlocks(cypher);
  assert.ok(blocks.length >= 4);
  assert.equal(blocks.length, cypher.split('CALL {').length - 1);
  assert.ok(blocks.every((block) => block.startsWith('CALL {')));
  assert.ok(blocks.every((block) => !block.slice(6).includes('CALL {')));

  const edgeDeletionIndex = blocks.findIndex((block) => /\bDELETE r\b/.test(block));
  const nodeDeletionIndex = blocks.findIndex((block) => /\bDELETE n\b/.test(block));
  const creationIndexes = blocks
    .map((block, index) => (block.includes('MERGE') ? index : -1))
    .filter((index) => index !== -1);

  assert.ok(edgeDeletionIndex !== -1, 'owned edge deletion block is required');
  assert.ok(nodeDeletionIndex !== -1, 'owned node deletion block is required');
  assert.ok(creationIndexes.length > 0, 'scoped MERGE creation blocks are required');
  assert.ok(edgeDeletionIndex < nodeDeletionIndex, 'edges must be deleted before nodes');
  assert.ok(
    nodeDeletionIndex < Math.min(...creationIndexes),
    'deletion blocks must precede every creation block',
  );

  const deletionBlocks = blocks.filter((block) => /\bDELETE\b/.test(block));
  assert.equal(deletionBlocks.length, 2, 'only scoped edge and node delete blocks are allowed');
  assert.ok(deletionBlocks.every((block) => !block.includes('MERGE')));
  assert.ok(
    blocks.filter((block) => block.includes('MERGE')).every(
      (block) => !/\bDELETE\b/.test(block),
    ),
    'creation blocks must not delete',
  );

  assert.match(
    blocks[edgeDeletionIndex],
    /MATCH \(\)-\[r\]->\(\)[\s\S]*WHERE r\.knowledgeOwner = 'janico-catalogue'[\s\S]*DELETE r/,
  );
  assert.match(
    blocks[nodeDeletionIndex],
    /MATCH \(n\)[\s\S]*WHERE n\.knowledgeOwner = 'janico-catalogue'[\s\S]*DELETE n/,
  );
});

test('cleanup is ownership-scoped, never DETACH and never unscoped global deletion', () => {
  assert.ok(!/DETACH/i.test(cypher), 'cleanup must not use DETACH');

  assert.ok(!/MATCH \(\)-\[r\]->\(\)\s+DELETE r/.test(cypher));
  assert.ok(!/MATCH \(n\)\s+DELETE n/.test(cypher));

  const blocks = extractTopLevelCallBlocks(cypher);
  const edgeDeletion = blocks.filter((block) => /\bDELETE r\b/.test(block));
  const nodeDeletion = blocks.filter((block) => /\bDELETE n\b/.test(block));

  assert.equal(edgeDeletion.length, 1);
  assert.equal(nodeDeletion.length, 1);
  assert.ok(edgeDeletion[0].includes(`r.knowledgeOwner = '${OWNER}'`));
  assert.ok(nodeDeletion[0].includes(`n.knowledgeOwner = '${OWNER}'`));
  assert.ok(!nodeDeletion[0].includes('DETACH'));

  for (const block of blocks.filter((candidate) => candidate.includes('MERGE'))) {
    assert.ok(
      block.includes(`knowledgeOwner: '${OWNER}'`),
      'every MERGE must stamp catalogue ownership',
    );
  }
});

test('parameter-bound node and edge blocks cover exported projection shapes only', () => {
  const nodeBlocks = extractTopLevelCallBlocks(cypher).filter(
    (block) => block.includes('UNWIND $nodes AS node') && block.includes('MERGE'),
  );
  const edgeBlocks = extractTopLevelCallBlocks(cypher).filter(
    (block) => block.includes('UNWIND $edges AS edge') && block.includes('MERGE'),
  );

  assert.ok(nodeBlocks.length >= 4);
  assert.ok(edgeBlocks.length >= 2);

  for (const block of nodeBlocks) {
    assert.ok(block.includes('UNWIND $nodes AS node'));
    assert.ok(block.includes(`knowledgeOwner: '${OWNER}'`));
  }

  for (const block of edgeBlocks) {
    assert.ok(block.includes('UNWIND $edges AS edge'));
    assert.ok(block.includes(`MATCH (a {id: edge.from, knowledgeOwner: '${OWNER}'})`));
    assert.ok(block.includes(`knowledgeOwner: '${OWNER}'`));
  }

  assert.ok(
    nodeBlocks.some(
      (block) =>
        block.includes("WHERE node.label = 'Requirement'") &&
        block.includes(`MERGE (r:Requirement {key: node.key, knowledgeOwner: '${OWNER}'})`),
    ),
  );
  assert.ok(!cypher.includes('graphGrowth'), 'requirement keys must remain parameter data');

  const projected = project([record('alpha', { title: 'AlphaTitleMarker' })]);
  assert.equal(projected.nodes.length, 2);
  assert.ok(!cypher.includes('AlphaTitleMarker'));
  assert.ok(!cypher.includes('alpha'));
});

test('actual knowledge exports project deterministically and match static query labels', () => {
  const names = readdirSync(knowledgeDir)
    .filter((name) => name.endsWith('.json'))
    .sort();
  const records = names.map((name) =>
    JSON.parse(readFileSync(path.join(knowledgeDir, name), 'utf8')),
  );

  assert.ok(records.length > 0, 'knowledge seed must be non-empty');

  const forward = project(records);
  const reversed = project([...records].reverse());
  assert.deepEqual(forward, reversed);
  assert.ok(forward.nodes.length > 0);
  assert.ok(forward.edges.length > 0);
  assert.ok(!forward.nodes.some((node) => node.label === 'Customer'));

  const staticLabels = new Set(
    [...cypher.matchAll(/MERGE \((?:n|r):([A-Za-z]+)/g)].map((match) => match[1]),
  );
  assert.ok(staticLabels.has('Concept'));
  assert.ok(staticLabels.has('Rule'));
  assert.ok(!staticLabels.has('Customer'));
  assert.ok(
    forward.nodes.every((node) => staticLabels.has(node.label)),
    'projected node labels must match static Cypher MERGE labels',
  );

  const staticEdgeTypes = new Set(
    [...cypher.matchAll(/\[:([A-Z]+)/g)].map((match) => match[1]),
  );
  assert.ok(staticEdgeTypes.has('SATISFIES'));
  assert.ok(staticEdgeTypes.has('REFERENCES'));
  assert.ok(
    forward.edges.every((edge) => staticEdgeTypes.has(edge.type)),
    'projected edge types must match static Cypher MERGE blocks',
  );

  const recordIds = new Set(
    forward.nodes.filter((node) => node.label !== 'Requirement').map((node) => node.id),
  );
  const requirementKeys = new Set(
    forward.nodes.filter((node) => node.label === 'Requirement').map((node) => node.key),
  );

  assert.ok(forward.edges.some((edge) => edge.type === 'SATISFIES'));
  for (const edge of forward.edges) {
    assert.ok(recordIds.has(edge.from), `edge source "${edge.from}" must be a projected record node`);
    if (edge.type === 'SATISFIES') {
      assert.ok(
        requirementKeys.has(edge.to),
        `SATISFIES target "${edge.to}" must be a projected Requirement node`,
      );
    } else {
      assert.ok(recordIds.has(edge.to), `REFERENCES target "${edge.to}" must be a projected record node`);
    }
  }
});
