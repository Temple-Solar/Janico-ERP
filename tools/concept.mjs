import path from 'node:path';

const ALLOWED_KEYS = ['id', 'kind', 'title', 'source', 'requirements', 'links'];
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REQUIREMENT_KEYS = new Set([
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
]);
const KIND_LABELS = new Map([
  ['concept', 'Concept'],
  ['decision', 'Decision'],
  ['rule', 'Rule'],
]);

function isSafeRelativeSource(source) {
  if (typeof source !== 'string' || source.length === 0 || source.includes('\\')) {
    return false;
  }
  if (source.startsWith('/') || /^[A-Za-z]:\//.test(source)) {
    return false;
  }
  const segments = source.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    return false;
  }
  return path.posix.normalize(source) === source;
}

export function validateConcept(record) {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    throw new TypeError('concept record must be an object');
  }

  const keys = Object.keys(record);
  for (const key of ALLOWED_KEYS) {
    if (!Object.hasOwn(record, key)) {
      throw new Error(`concept missing required field: ${key}`);
    }
  }
  for (const key of keys) {
    if (!ALLOWED_KEYS.includes(key)) {
      throw new Error(`concept has unknown field: ${key}`);
    }
  }

  const { id, kind, title, source, requirements, links } = record;

  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new Error(`concept.id must be a lowercase slug: ${String(id)}`);
  }
  if (typeof kind !== 'string' || !KIND_LABELS.has(kind)) {
    throw new Error(`concept.kind must be concept, decision or rule: ${String(kind)}`);
  }
  if (typeof title !== 'string' || title.trim().length === 0) {
    throw new Error('concept.title must be a non-empty string');
  }
  if (!isSafeRelativeSource(source)) {
    throw new Error(`concept.source must be a normalized repo-relative POSIX path: ${String(source)}`);
  }

  if (!Array.isArray(requirements) || requirements.length === 0) {
    throw new Error('concept.requirements must be a non-empty array');
  }
  const seenRequirements = new Set();
  for (const requirementKey of requirements) {
    if (typeof requirementKey !== 'string' || !REQUIREMENT_KEYS.has(requirementKey)) {
      throw new Error(`concept.requirements contains unknown brief key: ${String(requirementKey)}`);
    }
    if (seenRequirements.has(requirementKey)) {
      throw new Error(`concept.requirements contains duplicate key: ${requirementKey}`);
    }
    seenRequirements.add(requirementKey);
  }

  if (!Array.isArray(links)) {
    throw new Error('concept.links must be an array');
  }
  const seenLinks = new Set();
  for (const link of links) {
    if (typeof link !== 'string' || !ID_PATTERN.test(link)) {
      throw new Error(`concept.links contains malformed target id: ${String(link)}`);
    }
    if (link === id) {
      throw new Error(`concept.links must not self-link: ${id}`);
    }
    if (seenLinks.has(link)) {
      throw new Error(`concept.links contains duplicate target id: ${link}`);
    }
    seenLinks.add(link);
  }

  return record;
}

function cypherLiteral(value) {
  return `'${String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')}'`;
}

export function buildProjection(records) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error('records must be a non-empty array');
  }

  const seenIds = new Set();
  for (const record of records) {
    validateConcept(record);
    if (seenIds.has(record.id)) {
      throw new Error(`duplicate concept id: ${record.id}`);
    }
    seenIds.add(record.id);
  }

  const labelsById = new Map(records.map((record) => [record.id, KIND_LABELS.get(record.kind)]));
  const recordNodes = records
    .map((record) => ({
      label: KIND_LABELS.get(record.kind),
      id: record.id,
      title: record.title,
      source: record.source,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));

  const recordsById = new Map(records.map((record) => [record.id, record]));
  const requirementKeys = new Set();
  const edges = [];

  for (const node of recordNodes) {
    const record = recordsById.get(node.id);
    for (const requirementKey of [...record.requirements].sort()) {
      requirementKeys.add(requirementKey);
      edges.push({ type: 'SATISFIES', from: node.id, to: requirementKey });
    }
    for (const link of [...record.links].sort()) {
      if (!seenIds.has(link)) {
        throw new Error(`concept "${node.id}" links unknown target "${link}"`);
      }
      edges.push({ type: 'REFERENCES', from: node.id, to: link });
    }
  }

  edges.sort((left, right) =>
    left.type.localeCompare(right.type) ||
    left.from.localeCompare(right.from) ||
    left.to.localeCompare(right.to),
  );

  const requirementNodes = [...requirementKeys]
    .sort()
    .map((key) => ({ label: 'Requirement', key }));

  const lines = [];
  for (const node of recordNodes) {
    lines.push(`MERGE (n:${node.label} {id: ${cypherLiteral(node.id)}})`);
    lines.push(`SET n.title = ${cypherLiteral(node.title)}`);
    lines.push(`SET n.source = ${cypherLiteral(node.source)}`);
  }
  for (const node of requirementNodes) {
    lines.push(`MERGE (r:Requirement {key: ${cypherLiteral(node.key)}})`);
  }
  for (const edge of edges) {
    const fromLabel = labelsById.get(edge.from);
    if (edge.type === 'SATISFIES') {
      lines.push(
        `MERGE (a:${fromLabel} {id: ${cypherLiteral(edge.from)}})-[:SATISFIES]->(b:Requirement {key: ${cypherLiteral(edge.to)}})`,
      );
    } else {
      const toLabel = labelsById.get(edge.to);
      lines.push(
        `MERGE (a:${fromLabel} {id: ${cypherLiteral(edge.from)}})-[:REFERENCES]->(b:${toLabel} {id: ${cypherLiteral(edge.to)}})`,
      );
    }
  }

  return {
    nodes: [...recordNodes, ...requirementNodes],
    edges,
    cypher: `${lines.join('\n')}\n`,
  };
}
