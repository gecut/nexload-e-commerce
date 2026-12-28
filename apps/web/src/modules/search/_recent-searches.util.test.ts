import assert from "node:assert/strict";
import test from "node:test";

import { addRecentSearch, clearRecentSearches, readRecentSearches } from "./_recent-searches.util";

function memoryStorage(initial?: string): Storage {
  const data = new Map<string, string>(initial === undefined ? [] : [["shop:recent-searches", initial]]);

  return {
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    get length() { return data.size; },
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

const throwingStorage = {
  getItem() { throw new Error("denied"); },
  removeItem() { throw new Error("denied"); },
  setItem() { throw new Error("denied"); },
} as unknown as Storage;

test("add puts the newest first and dedupes by search key", () => {
  const storage = memoryStorage();

  addRecentSearch("كلاه", storage);
  assert.deepEqual(addRecentSearch("کلاه", storage), ["کلاه"]);
  assert.deepEqual(addRecentSearch("شال", storage), ["شال", "کلاه"]);
});

test("keeps at most 6", () => {
  const storage = memoryStorage();

  for (const word of ["کلاه", "شال", "روسری", "کیف", "کفش", "جوراب", "دستکش"]) addRecentSearch(word, storage);
  assert.equal(readRecentSearches(storage).length, 6);
  assert.equal(readRecentSearches(storage)[0], "دستکش");
});

test("blank, symbol-only, emoji-only and one-character queries are not saved", () => {
  const storage = memoryStorage();

  for (const raw of ["   ", "؟؟", "😀😀", "!!", "ک"]) addRecentSearch(raw, storage);
  assert.deepEqual(readRecentSearches(storage), []);
  assert.equal(storage.getItem("shop:recent-searches"), null);
});

test("corrupt JSON reads as []", () => {
  assert.deepEqual(readRecentSearches(memoryStorage("{not json")), []);
  assert.deepEqual(readRecentSearches(memoryStorage("{\"a\":1}")), []);
});

test("a storage that throws reads [] and add does not throw", () => {
  assert.deepEqual(readRecentSearches(throwingStorage), []);
  assert.doesNotThrow(() => addRecentSearch("کلاه", throwingStorage));
  assert.doesNotThrow(() => clearRecentSearches(throwingStorage));
});

test("no storage at all reads []", () => {
  assert.deepEqual(readRecentSearches(null), []);
  assert.deepEqual(addRecentSearch("کلاه", null), ["کلاه"]);
});

test("clear removes the entries", () => {
  const storage = memoryStorage();

  addRecentSearch("کلاه", storage);
  clearRecentSearches(storage);
  assert.deepEqual(readRecentSearches(storage), []);
});
