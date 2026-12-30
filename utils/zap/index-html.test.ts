import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { renderFailuresSection } from '@utils/zap/index-html';

describe('renderFailuresSection', () => {
  test("lists each scan problem in the Failures box, with its detail's HTML escaped", () => {
    assert.equal(
      renderFailuresSection([{ check: 'error', detail: 'reading the JSON report: <missing> & gone' }]),
      '<div class="callout fail"><h2 class="fail">Failures</h2><ul><li>error: reading the JSON report: &lt;missing&gt; &amp; gone</li></ul></div>',
    );
  });
});
