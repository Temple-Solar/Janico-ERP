import { validateConcept } from './concept.mjs';

const OWNER = 'janico-catalogue';
const KIND_LABELS = new Map([
  ['concept', 'Concept'],
  ['decision', 'Decision'],
  ['rule', 'Rule'],
]);

function compareText(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function project(records) {
  if (!Array.isArray(records)) {
    throw new TypeError('records must be an array');
  }

  const seenIds = new Set();
  for (const record of records) {
    validateConcept(record);
    if (seenIds.has(record.id)) {
      throw new Error(`duplicate concept id: ${record.id}`);
    }
    seenIds.add(record.id);
  }

  const recordNodes = records
    .map((record) => ({
      label: KIND_LABELS.get(record.kind),
      id: record.id,
      title: record.title,
      source: record.source,
    }))
    .sort((left, right) => compareText(left.id, right.id));

  const recordsById = new Map(records.map((record) => [record.id, record]));
  const requirementKeys = new Set();
  const edges = [];

  for (const node of recordNodes) {
    const record = recordsById.get(node.id);
    for (const requirementKey of record.requirements) {
      requirementKeys.add(requirementKey);
      edges.push({ type: 'SATISFIES', from: node.id, to: requirementKey });
    }
    for (const link of record.links) {
      if (!seenIds.has(link)) {
        throw new Error(`concept "${node.id}" links unknown target "${link}"`);
      }
      edges.push({ type: 'REFERENCES', from: node.id, to: link });
    }
  }

  edges.sort(
    (left, right) =>
      compareText(left.type, right.type) ||
      compareText(left.from, right.from) ||
      compareText(left.to, right.to),
  );

  const requirementNodes = [...requirementKeys]
    .sort(compareText)
    .map((key) => ({ label: 'Requirement', key }));

  return {
    nodes: [...recordNodes, ...requirementNodes],
    edges,
  };
}

// Static Cypher only: data is bound through $nodes and $edges.
// The top-level CALL blocks are independent and run in order within one statement:
// scoped owned edge deletion, scoped owned plain node deletion, then owned creation.
export const cypher = `CALL {
  MATCH ()-[r]->()
  WHERE r.knowledgeOwner = 'janico-catalogue'
  DELETE r
}
CALL {
  MATCH (n)
  WHERE n.knowledgeOwner = 'janico-catalogue'
  DELETE n
}
CALL {
  UNWIND $nodes AS node
  WITH node
  WHERE node.label = 'Concept'
  MERGE (n:Concept {id: node.id, knowledgeOwner: 'janico-catalogue'})
  SET n.title = node.title
  SET n.source = node.source
}
CALL {
  UNWIND $nodes AS node
  WITH node
  WHERE node.label = 'Decision'
  MERGE (n:Decision {id: node.id, knowledgeOwner: 'janico-catalogue'})
  SET n.title = node.title
  SET n.source = node.source
}
CALL {
  UNWIND $nodes AS node
  WITH node
  WHERE node.label = 'Rule'
  MERGE (n:Rule {id: node.id, knowledgeOwner: 'janico-catalogue'})
  SET n.title = node.title
  SET n.source = node.source
}
CALL {
  UNWIND $nodes AS node
  WITH node
  WHERE node.label = 'Requirement'
  MERGE (r:Requirement {key: node.key, knowledgeOwner: 'janico-catalogue'})
}
CALL {
  UNWIND $edges AS edge
  WITH edge
  WHERE edge.type = 'SATISFIES'
  MATCH (a {id: edge.from, knowledgeOwner: 'janico-catalogue'})
  MATCH (b:Requirement {key: edge.to, knowledgeOwner: 'janico-catalogue'})
  MERGE (a)-[:SATISFIES {knowledgeOwner: 'janico-catalogue'}]->(b)
}
CALL {
  UNWIND $edges AS edge
  WITH edge
  WHERE edge.type = 'REFERENCES'
  MATCH (a {id: edge.from, knowledgeOwner: 'janico-catalogue'})
  MATCH (b {id: edge.to, knowledgeOwner: 'janico-catalogue'})
  MERGE (a)-[:REFERENCES {knowledgeOwner: 'janico-catalogue'}]->(b)
}
`;
