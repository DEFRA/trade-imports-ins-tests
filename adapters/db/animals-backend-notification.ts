import { expect } from '@playwright/test';
import { MongoDbClient } from '@adapters/db/mongodb-client';
import { withOutbox } from '@adapters/db/animals-backend-outbox';
import { timeouts } from '@config/timeouts';
import type { NotificationDocument } from '@domain/animals/models/db/notification-document';

export const storedNotification = async (referenceNumber: string): Promise<NotificationDocument> => {
  const client = new MongoDbClient();
  try {
    await client.connect();
    const collection = client.collection<NotificationDocument>('trade-imports-animals-backend', 'notification');
    await expect.poll(() => collection.countDocuments({ referenceNumber }), { timeout: timeouts.short }).toBe(1);
    const [document] = await collection.find({ referenceNumber }).toArray();
    return document;
  } finally {
    await client.close();
  }
};

export const storedNotificationWithOutboxEvents = async (referenceNumber: string) => ({
  document: await storedNotification(referenceNumber),
  outboxEvents: await withOutbox((outbox) => outbox.eventsOf(referenceNumber)),
});
