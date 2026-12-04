import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { SqsClient } from '@adapters/queue/sqs-client';
import { getDlqUrl } from '@config/service-base-urls';
import { outboxEventPaths } from '@resources/outbox-events/paths';

interface OutboxEventFixture {
  eventId: string;
  aggregateId: string;
  metadata: Record<string, unknown>;
  [key: string]: unknown;
}

const dlqEventTemplate = JSON.parse(readFileSync(outboxEventPaths.notificationEdited, 'utf-8')) as OutboxEventFixture;

export const NOTIFICATION_DLQ_LOCK = 'notification-dlq';

/**
 * Puts one message straight onto the notification DLQ. Its eventId and FIFO group are its own, so it
 * cannot collide with, or wait behind, a message another test left there.
 *
 * @returns the eventId, which the admin DLQ page shows as the message Id
 */
export async function seedDlqMessage(sqs: SqsClient): Promise<string> {
  const eventId = randomUUID();
  const aggregateId = `${dlqEventTemplate.aggregateId}.${eventId}`;
  const event = {
    ...dlqEventTemplate,
    eventId,
    aggregateId,
    metadata: { ...dlqEventTemplate.metadata, correlationId: eventId },
  };
  await sqs.sendMessage(getDlqUrl(), JSON.stringify(event), aggregateId, eventId);
  return eventId;
}

export async function emptyDlq(sqs: SqsClient): Promise<void> {
  await sqs.drainQueue(getDlqUrl());
}
