// IRL API Lambda — composition root.
//
// Pulls env vars, wires shared deps (DynamoDB client, command runner, projector,
// workshop-time loader), instantiates per-route handlers, registers them, and
// exports the dispatch fn. Behaviour lives in the imported modules; this file
// is wiring only.
//
// Mode is derived from STAGE: 'prod' → production, anything else → workshop.
// Workshop-only routes are registered inside `if (isWorkshop) { ... }` so they
// don't exist on production stacks. See docs/workshop-mode.md.

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { createRouter } from './lib/router.mjs';
import { createCommandRunner } from './lib/command.mjs';
import { createProjector } from './lib/projection.mjs';
import { createWorkshopOffsetLoader } from './lib/workshop-time.mjs';
import { createKeyStore } from './lib/key-store.mjs';
import { piiFieldsFor } from './lib/pii-registry.mjs';
import { createTracer } from './lib/tracing.mjs';
import { createRequiredAgreementLoader } from './lib/agreement-version.mjs';
import { createAgreementGate } from './lib/agreement-gate.mjs';
import { createRealLlmProvider, createStubLlmProvider } from './lib/llm.mjs';
import {
  projectUserRegistered,
  projectUserProfileCreated,
  projectUserProfileUpdated,
  projectLocalityVerificationRequested,
  projectLocalityVerified,
  projectUserActivated,
  projectUserDeleted,
  projectOnboardingCompleted,
  projectUserKeyShredded,
  projectUserAgreementReaccepted,
  projectReflectionRecorded,
  projectUserModelCorrected,
  projectEventWishRecorded,
} from './users/projections.mjs';
import { createEventWishHandler } from './events/wish.mjs';
import { LOCALITIES, COMMUNITY } from './lib/localities.mjs';
import { EVENT_TYPES } from './lib/event-types.mjs';
import { createReacceptAgreementHandler } from './users/agreement.mjs';
import {
  createReflectionTurnHandler,
  createCompleteReflectionHandler,
} from './users/reflection.mjs';
import { createUpdateAgreementVersionHandler } from './admin/agreement-version.mjs';
import { createAdminHealthHandler } from './admin/health.mjs';
import {
  createVerificationQueueHandler,
  createVerifyLocalityHandler,
  createMemberLookupHandler,
} from './admin/verification.mjs';
import {
  createConductQueueHandler,
  createAckConductHandler,
} from './admin/conduct.mjs';
import { SQSClient, GetQueueAttributesCommand } from '@aws-sdk/client-sqs';
import { DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { projectRequiredAgreementVersionUpdated } from './admin/agreement-projections.mjs';
import { createOnboardingHandler } from './users/onboarding.mjs';
import { createInterviewTurnHandler } from './users/interview.mjs';
import { createRegisterHandler } from './users/register.mjs';
import { createProfileHandler } from './users/profile.mjs';
import { createUpdateProfileHandler } from './users/profile-update.mjs';
import { createLocalityHandler } from './users/locality.mjs';
import { createLocalityCheckHandler } from './users/locality-check.mjs';
import { createGetMeHandler } from './users/me.mjs';
import { createExportHandler } from './users/export.mjs';
import { createDeleteHandler } from './users/delete.mjs';
import { projectLocationNotifyRequested } from './notify/projections.mjs';
import { createNotifyHandler } from './notify/notify.mjs';
import { projectWorkshopTimeAdvanced, projectWorkshopSeedConfigured } from './workshop/projections.mjs';
import { createGetTimeHandler } from './workshop/get-time.mjs';
import { createAdvanceTimeHandler } from './workshop/admin-time.mjs';
import { createSeedHandlers } from './workshop/seed.mjs';
import { createNotifyListHandler } from './admin/notify-list.mjs';
import { projectEventProposed } from './events/projections.mjs';
import {
  projectInterestExpressed,
  projectAttendanceConfirmed,
  projectAttendanceWithdrawn,
  projectDebriefSubmitted,
  projectConductConcernAcknowledged,
} from './events/interaction-projections.mjs';
import {
  projectEventScheduled,
  projectEventCancelled,
  projectEventAutoPlanSettingChanged,
  projectEventEdited,
} from './events/lifecycle-projections.mjs';
import { createProposeEventHandler } from './events/propose.mjs';
import { createListEventsHandler } from './events/list.mjs';
import { createGetModelHandler, createCorrectModelHandler } from './users/model.mjs';
import { createRecommender } from './matching/recommend.mjs';
import { createListAttendeesHandler } from './events/attendees.mjs';
import {
  createSetInteractionHandler,
  createWithdrawInteractionHandler,
} from './events/interaction.mjs';
import { createSubmitDebriefHandler } from './events/debrief.mjs';
import {
  createScheduleEventHandler,
  createCancelEventHandler,
  createAutoPlanHandler,
  createEditEventHandler,
} from './events/lifecycle.mjs';
import {
  projectSuggestionMade,
  projectSuggestionWithdrawn,
  projectSuggestionAdopted,
  projectSuggestionRejected,
  projectSuggestionResponded,
  projectSuggestionVoteExpressed,
  projectSuggestionVoteRetracted,
} from './events/suggestion-projections.mjs';
import {
  createMakeSuggestionHandler,
  createListSuggestionsHandler,
  createSetSuggestionStatusHandler,
  createSetSuggestionResponseHandler,
  createVoteSuggestionHandler,
  createRetractSuggestionVoteHandler,
} from './events/suggestion.mjs';
import {
  projectPollCreated,
  projectPollClosed,
  projectPollVoteCast,
  projectPollVoteRetracted,
} from './events/poll-projections.mjs';
import {
  createMakePollHandler,
  createListPollsHandler,
  createClosePollHandler,
  createCastPollVoteHandler,
  createRetractPollVoteHandler,
} from './events/poll.mjs';
import { ulid } from './lib/ulid.mjs';
import { createBlocks, createEventGuard, NO_BLOCKS } from './safety/rendered-world.mjs';
import { createBlockHandlers, createBlockWriter } from './safety/blocks.mjs';
import {
  projectUserBlockRecorded,
  projectUserBlockLifted,
  projectUserBlockModeChanged,
  projectUserBlockSeenAtEvent,
} from './safety/block-projections.mjs';

const stage = process.env.STAGE || 'workshop';
const mode = stage === 'prod' ? 'production' : 'workshop';
const isWorkshop = mode === 'workshop';

const ddbControl = new DynamoDBClient({});
const client = DynamoDBDocumentClient.from(ddbControl);
const cognito = new CognitoIdentityProviderClient({});
const sqs = new SQSClient({});

const tables = {
  usersTable: process.env.USERS_TABLE,
  eventsTable: process.env.EVENTS_TABLE,
  interactionsTable: process.env.INTERACTIONS_TABLE,
  suggestionsTable: process.env.SUGGESTIONS_TABLE,
  suggestionVotesTable: process.env.SUGGESTION_VOTES_TABLE,
  pollsTable: process.env.POLLS_TABLE,
  pollVotesTable: process.env.POLL_VOTES_TABLE,
  configTable: process.env.CONFIG_TABLE,
  blocksTable: process.env.BLOCKS_TABLE,
};

const getWorkshopOffset = createWorkshopOffsetLoader({
  client,
  configTable: tables.configTable,
});

const keyStore = createKeyStore({
  client,
  keysTable: process.env.USER_KEYS_TABLE,
});

// Protective blocks (D50, D52): a prototype, off production until the
// advocate review (docs/plans/blocking-and-reporting.md). Production has
// neither the table nor the routes.
const blocks = isWorkshop && tables.blocksTable
  ? createBlocks({ client, ...tables })
  : NO_BLOCKS;

// LLM seam (D37): real Claude provider in production, deterministic stub in
// workshop/test. The API key lives in Secrets Manager; fetched lazily on the
// first production call and cached for the Lambda's lifetime.
const llm = isWorkshop
  ? createStubLlmProvider()
  : createRealLlmProvider({
    getApiKey: async () => {
      const sm = new SecretsManagerClient({});
      const out = await sm.send(new GetSecretValueCommand({
        SecretId: process.env.CLAUDE_API_KEY_SECRET_ARN,
      }));
      const secret = out.SecretString ?? '';
      try {
        const parsed = JSON.parse(secret);
        if (parsed && typeof parsed === 'object' && parsed.apiKey) return parsed.apiKey;
      } catch { /* raw string secret */ }
      return secret;
    },
  });

const projector = createProjector({
  registry: {
    UserRegistered: projectUserRegistered,
    UserProfileCreated: projectUserProfileCreated,
    UserProfileUpdated: projectUserProfileUpdated,
    LocalityVerificationRequested: projectLocalityVerificationRequested,
    LocalityVerified: projectLocalityVerified,
    UserActivated: projectUserActivated,
    UserDeleted: projectUserDeleted,
    OnboardingCompleted: projectOnboardingCompleted,
    UserKeyShredded: projectUserKeyShredded,
    LocationNotifyRequested: projectLocationNotifyRequested,
    WorkshopTimeAdvanced: projectWorkshopTimeAdvanced,
    WorkshopSeedConfigured: projectWorkshopSeedConfigured,
    EventProposed: projectEventProposed,
    InterestExpressed: projectInterestExpressed,
    AttendanceConfirmed: projectAttendanceConfirmed,
    AttendanceWithdrawn: projectAttendanceWithdrawn,
    DebriefSubmitted: projectDebriefSubmitted,
    ConductConcernAcknowledged: projectConductConcernAcknowledged,
    EventScheduled: projectEventScheduled,
    EventCancelled: projectEventCancelled,
    EventAutoPlanSettingChanged: projectEventAutoPlanSettingChanged,
    EventEdited: projectEventEdited,
    SuggestionMade: projectSuggestionMade,
    SuggestionWithdrawn: projectSuggestionWithdrawn,
    SuggestionAdopted: projectSuggestionAdopted,
    SuggestionRejected: projectSuggestionRejected,
    SuggestionResponded: projectSuggestionResponded,
    SuggestionVoteExpressed: projectSuggestionVoteExpressed,
    SuggestionVoteRetracted: projectSuggestionVoteRetracted,
    PollCreated: projectPollCreated,
    PollClosed: projectPollClosed,
    PollVoteCast: projectPollVoteCast,
    PollVoteRetracted: projectPollVoteRetracted,
    UserAgreementReaccepted: projectUserAgreementReaccepted,
    ReflectionRecorded: projectReflectionRecorded,
    UserModelCorrected: projectUserModelCorrected,
    EventWishRecorded: projectEventWishRecorded,
    RequiredAgreementVersionUpdated: projectRequiredAgreementVersionUpdated,
    UserBlockRecorded: projectUserBlockRecorded,
    UserBlockLifted: projectUserBlockLifted,
    UserBlockModeChanged: projectUserBlockModeChanged,
    UserBlockSeenAtEvent: projectUserBlockSeenAtEvent,
  },
  tables,
});

const getRequiredAgreement = createRequiredAgreementLoader({
  client,
  configTable: tables.configTable,
});

// Gate on state-changing member routes: a user whose accepted agreement
// version has fallen behind must re-accept before any further commands.
// See lib/agreement-gate.mjs for the deliberate exemptions (reads,
// register, the re-accept route itself, deletion/export, admin, notify).
const requireCurrentAgreement = createAgreementGate({
  client,
  usersTable: process.env.USERS_TABLE,
  getRequiredAgreement,
});

// Reads _X_AMZN_TRACE_ID per call, so one instance serves every invocation.
const tracer = createTracer();

const runner = createCommandRunner({
  client,
  commandsTable: process.env.COMMANDS_TABLE,
  eventsLogTable: process.env.EVENTS_LOG_TABLE,
  projector,
  getOffset: getWorkshopOffset,
  keyStore,
  piiFieldsFor,
  // Interaction-aggregate PII (debrief content) encrypts under the
  // member's user# key so DELETE /me shreds it (pii-registry.mjs note).
  piiKeyIdFor: (record) => (record.aggregateId.startsWith('interaction#')
    ? `user#${record.data.userId}`
    : record.aggregateId),
  tracer,
});

const writeBlock = createBlockWriter({ runner, client, usersTable: tables.usersTable });

const registerHandler = createRegisterHandler({ runner });
const profileHandler = createProfileHandler({ runner, client, usersTable: tables.usersTable });
const updateProfileHandler = createUpdateProfileHandler({ runner, client, usersTable: tables.usersTable });
const localityHandler = createLocalityHandler({ runner, client, usersTable: tables.usersTable });
const localityCheckHandler = createLocalityCheckHandler();
const notifyHandler = createNotifyHandler({ runner });
const getMeHandler = createGetMeHandler({
  client,
  usersTable: tables.usersTable,
  getRequiredAgreement,
});
const reacceptAgreementHandler = createReacceptAgreementHandler({
  runner,
  client,
  usersTable: tables.usersTable,
  getRequiredAgreement,
});
const updateAgreementVersionHandler = createUpdateAgreementVersionHandler({
  runner,
  getRequiredAgreement,
});
const exportHandler = createExportHandler({
  client,
  usersTable: tables.usersTable,
  eventsLogTable: process.env.EVENTS_LOG_TABLE,
  keyStore,
  piiFieldsFor,
});
const deleteHandler = createDeleteHandler({
  blocks,
  runner,
  client,
  usersTable: tables.usersTable,
  keyStore,
  cognito,
  userPoolId: process.env.COGNITO_USER_POOL_ID,
});
const onboardingHandler = createOnboardingHandler({
  runner, client, usersTable: tables.usersTable, llm,
});
const reflectionTurnHandler = createReflectionTurnHandler({
  client,
  usersTable: tables.usersTable,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
  llm,
});
const completeReflectionHandler = createCompleteReflectionHandler({
  runner,
  client,
  usersTable: tables.usersTable,
  interactionsTable: tables.interactionsTable,
  llm,
});
const interviewTurnHandler = createInterviewTurnHandler({
  blocks,
  client,
  usersTable: tables.usersTable,
  eventsTable: tables.eventsTable,
  llm,
  getOffset: getWorkshopOffset,
});
const getTimeHandler = createGetTimeHandler({ getOffset: getWorkshopOffset });
const advanceTimeHandler = createAdvanceTimeHandler({ runner, getOffset: getWorkshopOffset });
const adminHealthHandler = createAdminHealthHandler({
  client,
  tables: {
    ...tables,
    eventsLogTable: process.env.EVENTS_LOG_TABLE,
    userModelTable: process.env.USER_MODEL_TABLE,
    commandsTable: process.env.COMMANDS_TABLE,
  },
  stage,
  mode,
  sqs,
  getQueueAttributesCommand: GetQueueAttributesCommand,
  dlqUrl: process.env.PROJECTOR_DLQ_URL,
  ddbControl,
  describeTableCommand: DescribeTableCommand,
  getOffset: getWorkshopOffset,
});
const verificationQueueHandler = createVerificationQueueHandler({
  client, usersTable: tables.usersTable,
});
const verifyLocalityHandler = createVerifyLocalityHandler({
  runner, client, usersTable: tables.usersTable,
});
const memberLookupHandler = createMemberLookupHandler({
  client, usersTable: tables.usersTable,
});
const conductQueueHandler = createConductQueueHandler({
  client,
  interactionsTable: tables.interactionsTable,
  eventsTable: tables.eventsTable,
  usersTable: tables.usersTable,
  eventsLogTable: process.env.EVENTS_LOG_TABLE,
  keyStore,
});
const ackConductHandler = createAckConductHandler({
  runner, client, interactionsTable: tables.interactionsTable,
});
const notifyListHandler = createNotifyListHandler({
  client,
  eventsLogTable: process.env.EVENTS_LOG_TABLE,
});
const proposeEventHandler = createProposeEventHandler({ runner, makeEventId: ulid, llm });
const listAttendeesHandler = createListAttendeesHandler({
  blocks,
  client,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
  keyStore,
});
// Feed ranking v1 (docs/matching-spec.md): reads the user-model store the
// async projector maintains. Optional — a stack without the table (or an
// unset env var) simply serves an unranked feed.
const recommender = process.env.USER_MODEL_TABLE
  ? createRecommender({
    client,
    userModelTable: process.env.USER_MODEL_TABLE,
    interactionsTable: tables.interactionsTable,
    keyStore,
  })
  : null;
const getModelHandler = createGetModelHandler({
  client,
  userModelTable: process.env.USER_MODEL_TABLE,
  keyStore,
});
const correctModelHandler = createCorrectModelHandler({
  runner, client, usersTable: tables.usersTable,
});
const listEventsHandler = createListEventsHandler({
  blocks,
  client,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
  usersTable: tables.usersTable,
  getOffset: getWorkshopOffset,
  recommender,
});
const eventWishHandler = createEventWishHandler({
  runner, client,
  eventsTable: tables.eventsTable,
  usersTable: tables.usersTable,
});
const setInteractionHandler = createSetInteractionHandler({
  blocks,
  writeBlock,
  runner, client,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
  getOffset: getWorkshopOffset,
});
const withdrawInteractionHandler = createWithdrawInteractionHandler({
  runner, client,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
});
const submitDebriefHandler = createSubmitDebriefHandler({
  blocks,
  runner, client,
  eventsTable: tables.eventsTable,
  interactionsTable: tables.interactionsTable,
  getOffset: getWorkshopOffset,
  llm,
  keyStore,
});
const scheduleEventHandler = createScheduleEventHandler({
  runner, client, eventsTable: tables.eventsTable,
});
const cancelEventHandler = createCancelEventHandler({
  blocks,
  runner, client, eventsTable: tables.eventsTable,
  getOffset: getWorkshopOffset,
});
const autoPlanHandler = createAutoPlanHandler({
  runner, client, eventsTable: tables.eventsTable,
});
const editEventHandler = createEditEventHandler({
  runner, client, eventsTable: tables.eventsTable,
  getOffset: getWorkshopOffset,
});
const makeSuggestionHandler = createMakeSuggestionHandler({
  runner, client, makeId: ulid,
  eventsTable: tables.eventsTable, suggestionsTable: tables.suggestionsTable,
  getOffset: getWorkshopOffset,
});
const listSuggestionsHandler = createListSuggestionsHandler({
  blocks,
  client,
  suggestionsTable: tables.suggestionsTable,
  suggestionVotesTable: tables.suggestionVotesTable,
});
const setSuggestionStatusHandler = createSetSuggestionStatusHandler({
  runner, client,
  eventsTable: tables.eventsTable, suggestionsTable: tables.suggestionsTable,
  getOffset: getWorkshopOffset,
});
const setSuggestionResponseHandler = createSetSuggestionResponseHandler({
  runner, client,
  eventsTable: tables.eventsTable, suggestionsTable: tables.suggestionsTable,
});
const voteSuggestionHandler = createVoteSuggestionHandler({
  runner, client,
  eventsTable: tables.eventsTable,
  suggestionsTable: tables.suggestionsTable,
  suggestionVotesTable: tables.suggestionVotesTable,
  getOffset: getWorkshopOffset,
});
const retractSuggestionVoteHandler = createRetractSuggestionVoteHandler({
  runner, client,
  suggestionVotesTable: tables.suggestionVotesTable,
});
const makePollHandler = createMakePollHandler({
  runner, client, makeId: ulid,
  eventsTable: tables.eventsTable, pollsTable: tables.pollsTable,
});
const listPollsHandler = createListPollsHandler({
  blocks,
  client,
  pollsTable: tables.pollsTable,
  pollVotesTable: tables.pollVotesTable,
});
const closePollHandler = createClosePollHandler({
  runner, client,
  eventsTable: tables.eventsTable, pollsTable: tables.pollsTable,
});
const castPollVoteHandler = createCastPollVoteHandler({
  runner, client,
  eventsTable: tables.eventsTable,
  pollsTable: tables.pollsTable,
  pollVotesTable: tables.pollVotesTable,
});
const retractPollVoteHandler = createRetractPollVoteHandler({
  runner, client,
  pollVotesTable: tables.pollVotesTable,
});

const router = createRouter();

// Every route about one event passes the guard (D52), by construction:
// an event absent from the caller's world answers 404 like any other.
const guardEvent = createEventGuard({ client, blocks, eventsTable: tables.eventsTable });
const addRoute = router.add;
router.add = (method, path, fn) => addRoute(
  method, path, path.startsWith('/events/:eventId') ? guardEvent(fn) : fn,
);

router.add('GET', '/health', async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    ok: true,
    time: new Date().toISOString(),
    stage,
    mode,
    tables: {
      users: tables.usersTable,
      events: tables.eventsTable,
      interactions: tables.interactionsTable,
      config: tables.configTable,
      eventsLog: process.env.EVENTS_LOG_TABLE,
      commands: process.env.COMMANDS_TABLE,
    },
  }),
}));

router.add('GET', '/me', getMeHandler);
router.add('GET', '/me/export', exportHandler);
// Legibility is a data right, like export — deliberately NOT behind the
// agreement gate (D59: the member can always see what we believe).
router.add('GET', '/me/model', getModelHandler);
router.add('DELETE', '/me', deleteHandler);
router.add('POST', '/me/register', registerHandler);
router.add('POST', '/me/agreement', reacceptAgreementHandler);
router.add('POST', '/me/profile', requireCurrentAgreement(profileHandler));
router.add('POST', '/me/onboarding', requireCurrentAgreement(onboardingHandler));
router.add('POST', '/me/interview/turn', requireCurrentAgreement(interviewTurnHandler));
router.add('POST', '/me/reflection/turn', requireCurrentAgreement(reflectionTurnHandler));
router.add('POST', '/me/reflection', requireCurrentAgreement(completeReflectionHandler));
router.add('PUT', '/me/profile', requireCurrentAgreement(updateProfileHandler));
router.add('POST', '/me/locality', requireCurrentAgreement(localityHandler));
router.add('POST', '/me/model/correction', requireCurrentAgreement(correctModelHandler));
router.add('GET', '/locality/check', localityCheckHandler);
router.add('POST', '/notify', notifyHandler);
router.add('GET', '/time', getTimeHandler);

router.add('GET', '/admin/notify-list', notifyListHandler);
router.add('POST', '/admin/agreement-version', updateAgreementVersionHandler);
// The operator console's panels (docs/admin-and-support.md): health,
// the production verification queue, thin member lookup. All
// admin-gated in-handler; every action event-sourced with the admin
// as actor.
router.add('GET', '/admin/health', adminHealthHandler);
router.add('GET', '/admin/verification-queue', verificationQueueHandler);
router.add('POST', '/admin/verify-locality', verifyLocalityHandler);
router.add('GET', '/admin/member', memberLookupHandler);
// The Safety panel (activity register E2): a member's conduct concern
// must reach a human — the queue lists open concerns (with the conduct
// note, the D64 discipline's one named exception), acknowledgment is
// event-sourced with the admin as actor.
router.add('GET', '/admin/conduct-concerns', conductQueueHandler);
router.add('POST', '/admin/conduct-concerns/ack', ackConductHandler);

router.add('POST', '/events', requireCurrentAgreement(proposeEventHandler));
router.add('GET', '/events', listEventsHandler);
// The locality register (D62): public curated data — authed like every
// route, but not agreement-gated (reference data, like /time).
router.add('GET', '/localities', async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ localities: LOCALITIES, community: COMMUNITY }),
}));
// "I wish this was closer" (D62/R8): capture-only demand signal.
router.add('POST', '/events/:eventId/wish', requireCurrentAgreement(eventWishHandler));
// The event-type register (D63): serves the ORGANIZER edit picker —
// member-facing type display is deliberately deferred (§0/§7 of the
// design note). Unretired entries only; reference data, ungated.
router.add('GET', '/event-types', async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ eventTypes: EVENT_TYPES.filter((t) => !t.retired) }),
}));
router.add('GET', '/events/:eventId/attendees', listAttendeesHandler);
router.add('PUT', '/events/:eventId/interaction', requireCurrentAgreement(setInteractionHandler));
router.add('DELETE', '/events/:eventId/interaction', requireCurrentAgreement(withdrawInteractionHandler));
router.add('POST', '/events/:eventId/debrief', requireCurrentAgreement(submitDebriefHandler));
router.add('PUT', '/events/:eventId/schedule', requireCurrentAgreement(scheduleEventHandler));
router.add('PUT', '/events/:eventId/cancel', requireCurrentAgreement(cancelEventHandler));
router.add('PUT', '/events/:eventId/auto-plan', requireCurrentAgreement(autoPlanHandler));
router.add('PUT', '/events/:eventId', requireCurrentAgreement(editEventHandler));

router.add('POST', '/events/:eventId/suggestions', requireCurrentAgreement(makeSuggestionHandler));
router.add('GET', '/events/:eventId/suggestions', listSuggestionsHandler);
router.add('PUT', '/events/:eventId/suggestions/:suggestionId/status', requireCurrentAgreement(setSuggestionStatusHandler));
router.add('PUT', '/events/:eventId/suggestions/:suggestionId/response', requireCurrentAgreement(setSuggestionResponseHandler));
router.add('PUT', '/events/:eventId/suggestions/:suggestionId/vote', requireCurrentAgreement(voteSuggestionHandler));
router.add('DELETE', '/events/:eventId/suggestions/:suggestionId/vote', requireCurrentAgreement(retractSuggestionVoteHandler));

router.add('POST', '/events/:eventId/polls', requireCurrentAgreement(makePollHandler));
router.add('GET', '/events/:eventId/polls', listPollsHandler);
router.add('PUT', '/events/:eventId/polls/:pollId/close', requireCurrentAgreement(closePollHandler));
router.add('PUT', '/events/:eventId/polls/:pollId/vote', requireCurrentAgreement(castPollVoteHandler));
router.add('DELETE', '/events/:eventId/polls/:pollId/vote', requireCurrentAgreement(retractPollVoteHandler));

// Workshop-only routes are registered conditionally so they don't exist
// on the production Lambda's route table.
if (isWorkshop) {
  router.add('POST', '/admin/time', advanceTimeHandler);
  // The workshop seed (D64 slice 2): catalog + status read, and the
  // two-phase seeding command — admin-gated in-handler like all /admin.
  const { getSeedHandler, postSeedHandler } = createSeedHandlers({
    runner,
    client,
    cognito,
    usersTable: tables.usersTable,
    eventsTable: tables.eventsTable,
    configTable: tables.configTable,
    userPoolId: process.env.COGNITO_USER_POOL_ID,
    getOffset: getWorkshopOffset,
    getRequiredAgreement,
  });
  router.add('GET', '/admin/seed', getSeedHandler);
  router.add('POST', '/admin/seed', postSeedHandler);
}

if (blocks.enabled) {
  const blockHandlers = createBlockHandlers({
    client,
    blocks,
    write: writeBlock,
    makeId: ulid,
    keyStore,
    eventsTable: tables.eventsTable,
    interactionsTable: tables.interactionsTable,
  });
  router.add('GET', '/me/blocks', blockHandlers.list);
  router.add('POST', '/me/blocks', blockHandlers.record);
  router.add('PUT', '/me/blocks/:blockId', blockHandlers.setMode);
  router.add('DELETE', '/me/blocks/:blockId', blockHandlers.lift);
}

export const handler = router.dispatch;
