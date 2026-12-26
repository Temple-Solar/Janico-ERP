import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { project, cypher } from '../tools/project.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const knowledgeDir = path.join(repoRoot, 'knowledge');

function loadRecords() {
  const names = readdirSync(knowledgeDir)
    .filter((name) => name.endsWith('.json'))
    .sort();
  return names.map((name) =>
    JSON.parse(readFileSync(path.join(knowledgeDir, name), 'utf8')),
  );
}

function extractCalls(query) {
  const blocks = [];
  let searchFrom = 0;
  while (true) {
    const start = query.indexOf('CALL {', searchFrom);
    if (start === -1) break;

    const braceIndex = query.indexOf('{', start);
    let depth = 0;
    let end = braceIndex;
    let inString = false;

    for (; end < query.length; end += 1) {
      const char = query[end];
      if (char === "'" && query[end - 1] !== '\\') {
        inString = !inString;
      }
      if (inString) continue;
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

test('project directly handles empty arrays and deterministic reversal', () => {
  assert.deepEqual(project([]), { nodes: [], edges: [] });

  const records = [
    {
      id: 'beta',
      kind: 'rule',
      title: 'Beta rule',
      source: 'README.md',
      requirements: ['catalogue'],
      links: ['alpha'],
    },
    {
      id: 'alpha',
      kind: 'concept',
      title: 'Alpha concept',
      source: 'README.md',
      requirements: ['graphGrowth'],
      links: [],
    },
  ];

  const forward = project(records);
  const reversed = project([...records].reverse());

  assert.deepEqual(forward, reversed);
  assert.deepEqual(forward.nodes, [
    { label: 'Concept', id: 'alpha', title: 'Alpha concept', source: 'README.md' },
    { label: 'Rule', id: 'beta', title: 'Beta rule', source: 'README.md' },
    { label: 'Requirement', key: 'catalogue' },
    { label: 'Requirement', key: 'graphGrowth' },
  ]);
  assert.deepEqual(forward.edges, [
    { type: 'REFERENCES', from: 'beta', to: 'alpha' },
    { type: 'SATISFIES', from: 'alpha', to: 'graphGrowth' },
    { type: 'SATISFIES', from: 'beta', to: 'catalogue' },
  ]);
});

test('project rejects malformed, duplicate and dangling records', () => {
  assert.throws(() => project('not-an-array'), /records must be an array/);

  assert.throws(
    () =>
      project([
        {
          id: '../bad',
          kind: 'concept',
          title: 'Malformed',
          source: 'README.md',
          requirements: ['catalogue'],
          links: [],
        },
      ]),
    /concept\.id/,
  );

  const duplicate = [
    {
      id: 'same',
      kind: 'concept',
      title: 'First',
      source: 'README.md',
      requirements: ['catalogue'],
      links: [],
    },
    {
      id: 'same',
      kind: 'concept',
      title: 'Second',
      source: 'README.md',
      requirements: ['catalogue'],
      links: [],
    },
  ];
  assert.throws(() => project(duplicate), /duplicate concept id: same/);

  assert.throws(
    () =>
      project([
        {
          id: 'alpha',
          kind: 'concept',
          title: 'Alpha',
          source: 'README.md',
          requirements: ['catalogue'],
          links: ['missing'],
        },
      ]),
    /unknown target "missing"/,
  );
});

test('knowledge catalogue projects directly without customer nodes', () => {
  const records = loadRecords();
  const result = project(records);
  assert.ok(result.nodes.length > 0);
  assert.ok(result.edges.length > 0);
  assert.ok(!result.nodes.some((node) => node.label === 'Customer'));
  assert.ok(result.edges.every((edge) => edge.type === 'SATISFIES' || edge.type === 'REFERENCES'));
});

test('cypher is static, parameterized and contains independent ordered CALL blocks', () => {
  assert.equal(typeof cypher, 'string');
  assert.ok(cypher.includes('$nodes'));
  assert.ok(cypher.includes('$edges'));
  assert.ok(!cypher.includes('${'));

  const blocks = extractCalls(cypher);
  assert.ok(blocks.length > 0);
  assert.ok(blocks.every((block) => block.startsWith('CALL {')));
  assert.ok(blocks.every((block) => !block.slice(6).includes('CALL {')));

  const deletionEdgeIndex = blocks.findIndex((block) => block.includes('DELETE r'));
  const deletionNodeIndex = blocks.findIndex((block) => block.includes('DELETE n'));
  const creationIndexes = blocks
    .map((block, index) => (block.includes('MERGE') ? index : -1))
    .filter((index) => index !== -1);

  assert.ok(deletionEdgeIndex !== -1, 'owned edge deletion block is required');
  assert.ok(deletionNodeIndex !== -1, 'owned node deletion block is required');
  assert.ok(creationIndexes.length > 0, 'owned creation blocks are required');
  assert.ok(deletionEdgeIndex < deletionNodeIndex, 'edges must be deleted before nodes');
  assert.ok(
    deletionNodeIndex < Math.min(...creationIndexes),
    'nodes must be deleted before creation',
  );

  assert.match(
    blocks[deletionEdgeIndex],
    /MATCH \(\)-\[r\]->\(\)\s+WHERE r\.knowledgeOwner = 'janico-catalogue'\s+DELETE r/,
  );
  assert.match(
    blocks[deletionNodeIndex],
    /MATCH \(n\)\s+WHERE n\.knowledgeOwner = 'janico-catalogue'\s+DELETE n/,
  );
});

test('cypher owns only catalogue nodes and edges and deletes without DETACH', () => {
  assert.ok(!/DETACH/i.test(cypher), 'safe deletion must not use DETACH');
  assert.ok(!/MATCH \(n\)\s+DELETE n/i.test(cypher), 'node deletion must be ownership-scoped');

  assert.ok(cypher.includes("r.knowledgeOwner = 'janico-catalogue'"));
  assert.ok(cypher.includes("n.knowledgeOwner = 'janico-catalogue'"));
  assert.ok(cypher.includes("knowledgeOwner: 'janico-catalogue'"));

  const blocks = extractCalls(cypher);
  const edgeDeletion = blocks.find((block) => block.includes('DELETE r'));
  const nodeDeletion = blocks.find((block) => block.includes('DELETE n'));
  assert.ok(edgeDeletion && edgeDeletion.includes('r.knowledgeOwner'));
  assert.ok(nodeDeletion && nodeDeletion.includes('n.knowledgeOwner'));
  assert.ok(!nodeDeletion.includes('DETACH'));

  const nodeBlocks = blocks.filter(
    (block) => block.includes('UNWIND $nodes AS node') && block.includes('MERGE'),
  );
  assert.ok(nodeBlocks.length >= 3);
  assert.ok(nodeBlocks.every((block) => block.includes("knowledgeOwner: 'janico-catalogue'")));

  const edgeBlocks = blocks.filter(
    (block) => block.includes('UNWIND $edges AS edge') && block.includes('MERGE'),
  );
  assert.ok(edgeBlocks.length >= 2);
  assert.ok(
    edgeBlocks.every((block) =>
      block.includes("MATCH (a {id: edge.from, knowledgeOwner: 'janico-catalogue'})") &&
      block.includes("knowledgeOwner: 'janico-catalogue'"),
    ),
  );
});
