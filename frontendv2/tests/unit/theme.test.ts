import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  THEME_STORAGE_KEY,
  getThemeInitScript,
  parseThemeMode,
  readStoredTheme,
  writeStoredTheme,
} from "../../src/lib/theme";

describe("theme helpers", () => {
  it("uses the canonical roselle-theme storage key", () => {
    assert.equal(THEME_STORAGE_KEY, "roselle-theme");
  });

  it("parseThemeMode returns dark only for exact 'dark' value", () => {
    assert.equal(parseThemeMode("dark"), "dark");
    assert.equal(parseThemeMode("light"), "light");
    assert.equal(parseThemeMode("DARK"), "light");
    assert.equal(parseThemeMode("system"), "light");
    assert.equal(parseThemeMode(null), "light");
    assert.equal(parseThemeMode(undefined), "light");
    assert.equal(parseThemeMode(123), "light");
  });

  it("readStoredTheme reads valid stored value and defaults to light", () => {
    assert.equal(readStoredTheme({ getItem: () => "dark" }), "dark");
    assert.equal(readStoredTheme({ getItem: () => "light" }), "light");
    assert.equal(readStoredTheme({ getItem: () => null }), "light");
    assert.equal(readStoredTheme({ getItem: () => "invalid" }), "light");
    assert.equal(readStoredTheme(null), "light");
  });

  it("readStoredTheme falls back to light when storage throws", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError: access denied");
      },
    };
    assert.equal(readStoredTheme(throwingStorage), "light");
  });

  it("writeStoredTheme persists theme mode and ignores storage errors", () => {
    const written: Array<[string, string]> = [];
    writeStoredTheme("dark", {
      setItem: (key, value) => {
        written.push([key, value]);
      },
    });
    assert.deepEqual(written, [[THEME_STORAGE_KEY, "dark"]]);

    assert.doesNotThrow(() => {
      writeStoredTheme("dark", {
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      });
    });

    assert.doesNotThrow(() => {
      writeStoredTheme("light", null);
    });
  });

  it("getThemeInitScript produces a safe self-executing script referencing the storage key", () => {
    const script = getThemeInitScript();
    assert.ok(script.includes(THEME_STORAGE_KEY));
    assert.ok(script.includes("try{"));
    assert.ok(script.includes("catch("));
    assert.ok(script.includes("classList.add(\"dark\")"));
  });
});
