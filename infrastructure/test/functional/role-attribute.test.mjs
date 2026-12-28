// Functional tests for who can set custom:role on the deployed
// IrlStackTest. Every /admin/* handler trusts that claim, so only
// Cognito's admin APIs may write it: the public app client must refuse
// it at sign-up and on a signed-in member's own account.

import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  GetUserCommand,
  SignUpCommand,
  UpdateUserAttributesCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { loadTestConfig } from '../helpers/config.mjs';
import { createTestUser, deleteTestUser } from '../helpers/auth.mjs';
import { awsRegion } from '../helpers/region.mjs';

const ROLE = [{ Name: 'custom:role', Value: 'admin' }];
const cognito = new CognitoIdentityProviderClient({ region: awsRegion() });

let config;
let emails;

before(async () => {
  config = await loadTestConfig();
});

beforeEach(() => {
  emails = [];
});

afterEach(async () => {
  for (const email of emails) {
    // The refused sign-up leaves no user behind; that is the pass case.
    await deleteTestUser({ userPoolId: config.userPoolId, email }).catch((err) => {
      if (err?.name !== 'UserNotFoundException') throw err;
    });
  }
});

function newEmail() {
  const email = `test-role-${randomUUID()}@example.test`;
  emails.push(email);
  return email;
}

test('a signed-in member cannot set their own role', async () => {
  const member = await createTestUser({
    userPoolId: config.userPoolId,
    userPoolClientId: config.userPoolClientId,
    email: newEmail(),
  });

  await assert.rejects(
    cognito.send(new UpdateUserAttributesCommand({
      AccessToken: member.accessToken,
      UserAttributes: ROLE,
    })),
    { name: 'NotAuthorizedException' },
  );

  const user = await cognito.send(new GetUserCommand({ AccessToken: member.accessToken }));
  assert.equal(user.UserAttributes.some((a) => a.Name === 'custom:role'), false);
});

test('sign-up cannot carry a role', async () => {
  const email = newEmail();
  await assert.rejects(
    cognito.send(new SignUpCommand({
      ClientId: config.userPoolClientId,
      Username: email,
      Password: 'TestPass1!',
      UserAttributes: [{ Name: 'email', Value: email }, ...ROLE],
    })),
    { name: 'NotAuthorizedException' },
  );
});
