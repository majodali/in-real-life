// Projections for protective blocks (docs/protective-blocks.md).
//
// The events live on the blocker's own user# aggregate, so their PII is
// encrypted under the blocker's key and no aggregate id names the pair.
// Each writes both mirrored rows (rendered-world.mjs) in the command's
// transaction: a block is never half in force.

import { BLOCKS_PREFIX, BLOCKED_BY_PREFIX } from './rendered-world.mjs';

function advanceUser(event, tables) {
  return {
    Update: {
      TableName: tables.usersTable,
      Key: { userId: event.data.userId },
      UpdateExpression: 'SET #seq = :seq, updatedAt = :now',
      ConditionExpression: '#seq = :expectedSeq',
      ExpressionAttributeNames: { '#seq': 'seq' },
      ExpressionAttributeValues: {
        ':seq': event.seq, ':expectedSeq': event.seq - 1, ':now': event.wallTime,
      },
    },
  };
}

const keysFor = ({ userId, blockedUserId }) => [
  { userId, sk: `${BLOCKS_PREFIX}${blockedUserId}` },
  { userId: blockedUserId, sk: `${BLOCKED_BY_PREFIX}${userId}` },
];

export function projectUserBlockRecorded(event, tables) {
  const [mine, theirs] = keysFor(event.data);
  const { blockId, blockedName, mode } = event.data;
  return [
    advanceUser(event, tables),
    {
      Put: {
        TableName: tables.blocksTable,
        Item: { ...mine, blockId, name: blockedName, mode, createdAt: event.wallTime },
        ConditionExpression: 'attribute_not_exists(sk)',
      },
    },
    { Put: { TableName: tables.blocksTable, Item: theirs } },
  ];
}

export function projectUserBlockLifted(event, tables) {
  return [
    advanceUser(event, tables),
    ...keysFor(event.data).map((Key) => ({ Delete: { TableName: tables.blocksTable, Key } })),
  ];
}

export function projectUserBlockModeChanged(event, tables) {
  const [Key] = keysFor(event.data);
  return [
    advanceUser(event, tables),
    {
      Update: {
        TableName: tables.blocksTable,
        Key,
        UpdateExpression: 'SET #mode = :mode',
        ConditionExpression: 'attribute_exists(sk)',
        ExpressionAttributeNames: { '#mode': 'mode' },
        ExpressionAttributeValues: { ':mode': event.data.mode },
      },
    },
  ];
}

// The blocked-organizer choice: seen by that organizer, on that event.
export function projectUserBlockSeenAtEvent(event, tables) {
  return [
    advanceUser(event, tables),
    ...keysFor(event.data).map((Key) => ({
      Update: {
        TableName: tables.blocksTable,
        Key,
        UpdateExpression: 'ADD seenAt :e',
        ConditionExpression: 'attribute_exists(sk)',
        ExpressionAttributeValues: { ':e': new Set([event.data.eventId]) },
      },
    })),
  ];
}
