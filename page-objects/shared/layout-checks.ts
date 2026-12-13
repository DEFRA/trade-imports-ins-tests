import { expect, type Locator } from '@playwright/test';

async function visibleBoxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box;
}

async function visibleBoxesOf(upper: Locator, lower: Locator) {
  const upperBox = await visibleBoxOf(upper);
  const lowerBox = await visibleBoxOf(lower);
  return { upperBox, lowerBox };
}

export async function expectAbove(upper: Locator, lower: Locator): Promise<void> {
  const { upperBox, lowerBox } = await visibleBoxesOf(upper, lower);
  expect(upperBox.y).toBeLessThan(lowerBox.y);
}

export async function expectInVisualOrder(locators: Locator[]): Promise<void> {
  const tops: number[] = [];
  for (const locator of locators) {
    tops.push((await visibleBoxOf(locator)).y);
  }
  for (let index = 1; index < tops.length; index++) {
    expect(tops[index - 1]).toBeLessThan(tops[index]);
  }
}

export async function expectEntirelyAbove(upper: Locator, lower: Locator): Promise<void> {
  const { upperBox, lowerBox } = await visibleBoxesOf(upper, lower);
  expect(upperBox.y + upperBox.height).toBeLessThanOrEqual(lowerBox.y);
}
