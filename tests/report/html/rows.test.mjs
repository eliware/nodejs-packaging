import { expect, test } from "@jest/globals";
import renderDetailsRows from "../../../src/report/html/rows.mjs";

test("renders escaped detail labels and values", () => {
  expect(
    renderDetailsRows([
      ["Decision", `<script title="x">'&</script>`],
      ["Optional", null],
    ]),
  ).toBe(
    '<div class="row"><span>Decision</span><strong>&lt;script title=&quot;x&quot;&gt;&#39;&amp;&lt;/script&gt;</strong></div><div class="row"><span>Optional</span><strong></strong></div>',
  );
});
