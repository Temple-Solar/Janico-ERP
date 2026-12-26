// Coverage: metadata/fixture-structure checks only (Node 24 built-ins).
// This module is NOT a JavaScript oracle for financial business logic: it
// compares already-provided string cells from staged M0 discovery rows.
// Python owns Decimal calculations; PostgreSQL 18 / pytest evidence is
// required separately per docs/verification.md.
//
// The expected grid is read independently from the three single-row fragment
// documents (price, flow, Sage order). The actual grid is read independently
// from docs/m0-business.md and selects only the three body rows after the
// Markdown header and separator. Both sides use the identical pure row
// splitter, which trims outer whitespace per cell only and preserves all
// internal text (including internal runs of whitespace, punctuation and
// backticks). No cell values are echoed in error messages.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROWS = 3;
const COLS = 4;
const MAX_ERROR_LENGTH = 64;
const DIAGNOSTIC_CAP = 64;

function readRawLines(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8').split(/\r?\n/);
}

function isPipeLine(line) {
  const trimmed = line.trim();
  return trimmed.length >= 2 && trimmed.startsWith('|') && trimmed.endsWith('|');
}

function splitRow(line) {
  const parts = line.split('|');
  if (parts.length > 0 && parts[0].trim() === '') {
    parts.shift();
  }
  if (parts.length > 0 && parts[parts.length - 1].trim() === '') {
    parts.pop();
  }
  return parts.map((cell) => cell.trim());
}

function isSeparatorRow(line) {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

function parseBodyRows(relativePath) {
  const pipeLines = readRawLines(relativePath).filter(isPipeLine);
  const bodyRows = [];
  for (let i = 0; i < pipeLines.length; i += 1) {
    if (isSeparatorRow(pipeLines[i])) {
      continue;
    }
    const nextIsSeparator =
      i + 1 < pipeLines.length && isSeparatorRow(pipeLines[i + 1]);
    if (nextIsSeparator) {
      continue;
    }
    bodyRows.push(splitRow(pipeLines[i]));
  }
  return bodyRows;
}

const EXPECTED_SOURCES = [
  'docs/m0-price-row.md',
  'docs/m0-flow-row.md',
  'docs/m0-sage-row.md',
];

export const expected = EXPECTED_SOURCES.flatMap(parseBodyRows);
export const actual = parseBodyRows('docs/m0-business.md');

function assertGridShape(grid, label) {
  if (!Array.isArray(grid)) {
    throw new Error(`${label} must be an array`);
  }
  if (grid.length !== ROWS) {
    throw new Error(`${label} must contain ${ROWS} rows`);
  }
  for (let r = 0; r < ROWS; r += 1) {
    const row = grid[r];
    if (!Array.isArray(row)) {
      throw new Error(`${label} row ${r + 1} must be an array`);
    }
    if (row.length !== COLS) {
      throw new Error(`${label} row ${r + 1} must contain ${COLS} fields`);
    }
    for (let c = 0; c < COLS; c += 1) {
      const cell = row[c];
      if (typeof cell !== 'string') {
        throw new Error(`${label} row ${r + 1} field ${c + 1} must be a string`);
      }
      if (cell !== cell.trim()) {
        throw new Error(`${label} row ${r + 1} field ${c + 1} must be trimmed`);
      }
    }
  }
}

function firstDifferingCodePointIndex(expectedCells, actualCells) {
  const expectedPoints = Array.from(expectedCells);
  const actualPoints = Array.from(actualCells);
  const sharedLength = Math.min(expectedPoints.length, actualPoints.length);
  for (let i = 0; i < sharedLength; i += 1) {
    if (expectedPoints[i] !== actualPoints[i]) {
      return { offset: i, expectedLength: expectedPoints.length, actualLength: actualPoints.length };
    }
  }
  if (expectedPoints.length !== actualPoints.length) {
    return {
      offset: sharedLength,
      expectedLength: expectedPoints.length,
      actualLength: actualPoints.length,
    };
  }
  return null;
}

function boundedDifferenceMessage(rowIndex, fieldIndex, expectedCell, actualCell) {
  const diff = firstDifferingCodePointIndex(expectedCell, actualCell);
  const offset = Math.min(diff.offset, DIAGNOSTIC_CAP);
  const expectedLength = Math.min(diff.expectedLength, DIAGNOSTIC_CAP);
  const actualLength = Math.min(diff.actualLength, DIAGNOSTIC_CAP);
  return `row ${rowIndex + 1} field ${fieldIndex + 1}: first diff code point ${offset}; lengths ${expectedLength}/${actualLength}`;
}

export function compareFirstFields(expectedGrid, actualGrid) {
  assertGridShape(expectedGrid, 'expected');
  assertGridShape(actualGrid, 'actual');
  for (let r = 0; r < ROWS; r += 1) {
    if (expectedGrid[r][0] !== actualGrid[r][0]) {
      throw new Error(boundedDifferenceMessage(r, 0, expectedGrid[r][0], actualGrid[r][0]));
    }
  }
  return true;
}

export function compareAllCells(expectedGrid, actualGrid) {
  assertGridShape(expectedGrid, 'expected');
  assertGridShape(actualGrid, 'actual');
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (expectedGrid[r][c] !== actualGrid[r][c]) {
        throw new Error(boundedDifferenceMessage(r, c, expectedGrid[r][c], actualGrid[r][c]));
      }
    }
  }
  return true;
}

function syntheticGrid(firstFields) {
  return firstFields.map((firstField) => [firstField, 'unknown', 'owner', 'request']);
}

function expectBoundedFailure(fn, rowFieldPattern, expectedFragment) {
  let caught;
  assert.throws(
    () => fn(),
    (error) => {
      caught = error;
      return error instanceof Error;
    },
  );
  assert.match(caught.message, rowFieldPattern);
  assert.ok(caught.message.length <= MAX_ERROR_LENGTH, 'error message must stay bounded');
  if (expectedFragment) {
    assert.ok(caught.message.includes(expectedFragment), 'diagnostic must name bounded offset/length');
  }
  return caught;
}

test('expected grid has strict 3x4 trimmed string shape', () => {
  assertGridShape(expected, 'expected');
  assert.equal(expected.length, 3);
});

test('actual grid has strict 3x4 trimmed string shape', () => {
  assertGridShape(actual, 'actual');
  assert.equal(actual.length, 3);
});

test('first fields are nonempty, ordered price/flow/Sage and distinct on both grids', () => {
  const orderedPrefixes = [
    'Verified legacy tuple count is 0 versus 10 proposed probes',
    'Reported practice only, not witnessed workflow',
    'Finding and evidence: Windows/LAN boundary',
  ];
  for (const [label, grid] of [
    ['expected', expected],
    ['actual', actual],
  ]) {
    const seen = new Set();
    for (let r = 0; r < ROWS; r += 1) {
      const field = grid[r][0];
      assert.ok(field.length > 0, `${label} row ${r + 1} first field must be nonempty`);
      assert.ok(!seen.has(field), `${label} row ${r + 1} first field must be distinct`);
      seen.add(field);
      assert.ok(
        field.startsWith(orderedPrefixes[r]),
        `${label} row ${r + 1} must be the ${['price', 'flow', 'Sage'][r]} discovery row`,
      );
    }
  }
});

test('paired first fields are exactly equal with preserved internal text', () => {
  assert.equal(compareFirstFields(expected, actual), true);
});

test('all paired cells are exactly equal with preserved internal text', () => {
  assert.equal(compareAllCells(expected, actual), true);
});

test('negative: mutated first field reports bounded code-point offset without echoing values', () => {
  const mutated = expected.map((row) => [...row]);
  mutated[0][0] = mutated[0][0].replace('Verified', 'VerifXed');
  assert.notEqual(mutated[0][0], expected[0][0], 'mutation fixture must differ');

  const caught = expectBoundedFailure(
    () => compareFirstFields(expected, mutated),
    /^row 1 field 1:/,
    'first diff code point',
  );
  assert.equal(caught.message.length <= MAX_ERROR_LENGTH, true);
  assert.ok(!caught.message.includes('Verified'), 'diagnostic must not echo cell values');
  assert.ok(!caught.message.includes('VerifXed'), 'diagnostic must not echo cell values');
  assert.ok(!caught.message.includes('legacy'), 'diagnostic must not echo cell values');
});

test('negative: appended tail reports bounded offset and capped code-point lengths', () => {
  const mutated = expected.map((row) => [...row]);
  mutated[2][0] = `${mutated[2][0]} extra`;
  assert.notEqual(mutated[2][0], expected[2][0], 'mutation fixture must differ');

  const caught = expectBoundedFailure(
    () => compareFirstFields(expected, mutated),
    /^row 3 field 1:/,
    'first diff code point',
  );
  assert.ok(caught.message.length <= MAX_ERROR_LENGTH, 'error message must stay bounded');
});

test('negative: surrogate pairs are counted as single code points', () => {
  const expectedGrid = syntheticGrid(['A\uD83D\uDE42B', 'second-field', 'third-field']);
  const actualGrid = syntheticGrid(['A\uD83D\uDE42C', 'second-field', 'third-field']);

  const caught = expectBoundedFailure(
    () => compareFirstFields(expectedGrid, actualGrid),
    /^row 1 field 1:/,
    'first diff code point 2',
  );
  assert.ok(caught.message.length <= MAX_ERROR_LENGTH, 'error message must stay bounded');
});

test('negative: large offsets and lengths are capped in diagnostics', () => {
  const longPrefix = 'A'.repeat(200);
  const expectedGrid = syntheticGrid([`${longPrefix}B`, 'second-field', 'third-field']);
  const actualGrid = syntheticGrid([`${longPrefix}C`, 'second-field', 'third-field']);

  const caught = expectBoundedFailure(
    () => compareFirstFields(expectedGrid, actualGrid),
    /^row 1 field 1:/,
    `first diff code point ${DIAGNOSTIC_CAP}; lengths ${DIAGNOSTIC_CAP}/${DIAGNOSTIC_CAP}`,
  );
  assert.ok(caught.message.length <= MAX_ERROR_LENGTH, 'error message must stay bounded');
});

test('shape enforcement rejects malformed grids without echoing values', () => {
  const validExpected = syntheticGrid(['one-first', 'two-first', 'three-first']);
  const validActual = syntheticGrid(['one-first', 'two-first', 'three-first']);

  assert.throws(() => compareFirstFields('not-an-array', validActual), /expected must be an array/);
  assert.throws(() => compareFirstFields(validExpected, null), /actual must be an array/);
  assert.throws(() => compareFirstFields(validExpected.slice(0, 2), validActual), /expected must contain 3 rows/);
  assert.throws(() => compareFirstFields(validExpected, [...validActual, ['a', 'b', 'c', 'd']]), /actual must contain 3 rows/);

  const shortRow = syntheticGrid(['one-first', 'two-first', 'three-first']);
  shortRow[1] = ['only', 'three', 'fields'];
  assert.throws(() => compareFirstFields(validExpected, shortRow), /actual row 2 must contain 4 fields/);

  const nonArrayRow = syntheticGrid(['one-first', 'two-first', 'three-first']);
  nonArrayRow[0] = 'not-a-row';
  assert.throws(() => compareFirstFields(nonArrayRow, validActual), /expected row 1 must be an array/);

  const nonStringCell = syntheticGrid(['one-first', 'two-first', 'three-first']);
  nonStringCell[2][3] = 7;
  assert.throws(() => compareFirstFields(validExpected, nonStringCell), /actual row 3 field 4 must be a string/);

  const untrimmedCell = syntheticGrid(['one-first', 'two-first', 'three-first']);
  untrimmedCell[0][0] = ' one-first ';
  assert.throws(() => compareFirstFields(untrimmedCell, validActual), /expected row 1 field 1 must be trimmed/);
});
