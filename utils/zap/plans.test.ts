import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { activelyScannedContexts } from '@config/zap';
import { activeScanCapMins, CONTEXT_PLAN_FILE, PLAN_FILES, planContexts, planJobs } from '@utils/zap/plans';

async function activeScanJobsOf(fileName: string) {
  return (await planJobs(fileName)).filter((job) => job.type === 'activeScan');
}

async function dataDrivenNodeRegex(contextName: string, nodeName: string): Promise<RegExp> {
  const context = (await planContexts(CONTEXT_PLAN_FILE)).find(({ name }) => name === contextName);
  const node = context?.structure?.dataDrivenNodes?.find(({ name }) => name === nodeName);
  return new RegExp(node?.regex ?? '');
}

describe('ZAP automation plans', () => {
  test('declare the same contexts in all three plans', async () => {
    const contextPlanContexts = await planContexts(CONTEXT_PLAN_FILE);

    for (const fileName of PLAN_FILES) {
      assert.deepEqual(await planContexts(fileName), contextPlanContexts, `${fileName} contexts`);
    }
  });

  test('run an activeScan job for exactly the contexts with active scanning on', async () => {
    const activeScanJobs = (await Promise.all(PLAN_FILES.map(activeScanJobsOf))).flat();

    assert.deepEqual(activeScanJobs.map((job) => job.parameters?.context).sort(), [...activelyScannedContexts].sort());
  });

  test('cap every activeScan job at the cap the gate reads from the active plan', async () => {
    const activeScanJobs = (await Promise.all(PLAN_FILES.map(activeScanJobsOf))).flat();

    for (const job of activeScanJobs) {
      assert.equal(job.parameters?.maxScanDurationInMins, await activeScanCapMins(), `${job.parameters?.context} job`);
    }
  });

  test('hold an alertFilter job in the context plan only', async () => {
    const contextJobTypes = (await planJobs(CONTEXT_PLAN_FILE)).map((job) => job.type);
    assert.ok(contextJobTypes.includes('alertFilter'), `${CONTEXT_PLAN_FILE} holds no alertFilter job`);

    for (const fileName of PLAN_FILES.filter((planFile) => planFile !== CONTEXT_PLAN_FILE)) {
      const jobTypes = (await planJobs(fileName)).map((job) => job.type);

      assert.ok(!jobTypes.includes('alertFilter'), `${fileName} holds an alertFilter job`);
    }
  });
});

describe('dataDrivenNodes', () => {
  test('addressId matches a 24-character hex id as its id, and not add or start', async () => {
    const addressId = await dataDrivenNodeRegex('ins', 'addressId');

    assert.equal(addressId.exec('/address-book/665f1c2ab3e4d51a2c9d0e77/edit')?.[2], '665f1c2ab3e4d51a2c9d0e77');
    assert.equal(addressId.exec('/address-book/add'), null);
    assert.equal(addressId.exec('/address-book/start'), null);
  });

  test('journeyId matches a notification reference as its id, and not add', async () => {
    const journeyId = await dataDrivenNodeRegex('frontend', 'journeyId');

    assert.equal(journeyId.exec('/live-animals/notifications/GBN-AG-26-7K3F9Q/origin')?.[2], 'GBN-AG-26-7K3F9Q');
    assert.equal(journeyId.exec('/live-animals/notifications/add'), null);
  });
});
