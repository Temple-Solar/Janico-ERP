// Coverage: metadata/fixture-structure checks only (Node 24 built-ins).
// This module is NOT a JavaScript oracle for financial business logic: it
// compares already-provided string cells from staged business evidence grids.
// Python owns Decimal calculations; PostgreSQL 18 / pytest evidence is
// required separately per docs/verification.md.
//
// Contract: compareCells(expected, actual) takes two 3-row x 4-column grids of
// strings, enforces shape strictly, and requires exact ordered equality of each
// corresponding cell after trimming outer whitespace only (no internal
// whitespace collapsing, no case folding, no numeric coercion).
// Errors are deliberately bounded: they name row/field positions but never
// echo cell values.

import test from 'node:test';
import assert from 'node:assert/strict';

const ROWS = 3;
const COLS = 4;
const MAX_ERROR_LENGTH = 64;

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
      if (typeof row[c] !== 'string') {
        throw new Error(`${label} row ${r + 1} field ${c + 1} must be a string`);
      }
    }
  }
}

export function compareCells(expected, actual) {
  assertGridShape(expected, 'expected');
  assertGridShape(actual, 'actual');
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const expectedCell = expected[r][c].trim();
      const actualCell = actual[r][c].trim();
      if (expectedCell !== actualCell) {
        throw new Error(`cell mismatch at row ${r + 1} field ${c + 1}`);
      }
    }
  }
  return true;
}

function syntheticGrid() {
  return [
    ['Finding: synthetic row one field one', 'unknown-one', 'owner-one', 'request-one'],
    ['Finding: synthetic row two field one', 'unknown-two', 'owner-two', 'request-two'],
    [
      'Finding and evidence: Windows/LAN boundary and operator-clicked manual import are reported/proposed, not observed (docs/sage.md §1)',
      'Unknown: installed Sage 50 Accounts edition/build (docs/sage.md §7)',
      'Proposed owner: accounts operator evidence; milestone M0 discovery only',
      'Smallest redacted request: redacted screenshot of installed Sage 50 Accounts edition/build',
    ],
  ];
}

test('compareCells is exported as a function', () => {
  assert.equal(typeof compareCells, 'function');
});

test('identical 3x4 grids pass in exact ordered equality', () => {
  const grid = syntheticGrid();
  assert.equal(compareCells(grid, grid.map((row) => [...row])), true);
});

test('outer trim only is tolerated per cell', () => {
  const expected = syntheticGrid();
  const actual = expected.map((row) => row.map((cell) => `  \t${cell} \n`));
  assert.equal(compareCells(expected, actual), true);
});

test('internal whitespace differences are significant', () => {
  const expected = syntheticGrid();
  const actual = syntheticGrid();
  actual[0][0] = 'Finding: synthetic  row one field one';
  assert.throws(() => compareCells(expected, actual), {
    message: 'cell mismatch at row 1 field 1',
  });
});

test('row order is significant', () => {
  const expected = syntheticGrid();
  const actual = syntheticGrid();
  actual[0] = [...expected[1]];
  assert.throws(() => compareCells(expected, actual), {
    message: 'cell mismatch at row 1 field 1',
  });
});

test('synthetic negative: removed Sage prefix rejects at row 3 field 1 with bounded error', () => {
  const expected = syntheticGrid();
  const actual = syntheticGrid();
  const fullField = expected[2][0];
  const stripped = fullField.replace(/^Finding and evidence:\s*/, '');
  assert.notEqual(stripped, fullField, 'prefix removal fixture must differ');
  actual[2][0] = stripped;

  let caught;
  assert.throws(
    () => compareCells(expected, actual),
    (error) => {
      caught = error;
      return error instanceof Error;
    },
  );
  assert.equal(caught.message, 'cell mismatch at row 3 field 1');
  assert.ok(caught.message.length <= MAX_ERROR_LENGTH, 'error message must stay bounded');
  assert.ok(!caught.message.includes('Finding'), 'error must not echo cell values');
  assert.ok(!caught.message.includes('Windows/LAN'), 'error must not echo cell values');
});

test('shape enforcement rejects malformed grids without echoing values', () => {
  const valid = syntheticGrid();

  assert.throws(() => compareCells('not-an-array', valid), /expected must be an array/);
  assert.throws(() => compareCells(valid, null), /actual must be an array/);
  assert.throws(() => compareCells(valid.slice(0, 2), valid), /expected must contain 3 rows/);
  assert.throws(() => compareCells(valid, [...valid, ['a', 'b', 'c', 'd']]), /actual must contain 3 rows/);

  const shortRow = syntheticGrid();
  shortRow[1] = ['only', 'three', 'fields'];
  assert.throws(() => compareCells(valid, shortRow), /actual row 2 must contain 4 fields/);

  const nonArrayRow = syntheticGrid();
  nonArrayRow[0] = 'not-a-row';
  assert.throws(() => compareCells(nonArrayRow, valid), /expected row 1 must be an array/);

  const nonStringCell = syntheticGrid();
  nonStringCell[2][3] = 7;
  assert.throws(() => compareCells(valid, nonStringCell), /actual row 3 field 4 must be a string/);
});
