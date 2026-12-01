import { expect, test } from "@jest/globals";
import escapeHtml from "../../../src/report/html/escape.mjs";

test("escapes HTML punctuation and converts null values to empty strings", () => {
  expect(escapeHtml(`<tag title="x">'&</tag>`)).toBe(
    "&lt;tag title=&quot;x&quot;&gt;&#39;&amp;&lt;/tag&gt;",
  );
  expect(escapeHtml(null)).toBe("");
});
