import { createAvatarFramePipelines } from "./viewer/animation/pipeline-assembly.js";
import { createAvatarMotionBinding } from "./viewer/runtime/motion-binding.js";
import { createPhysicsObjectLifecycle } from "./viewer/physics/object-lifecycle.js";
import { createPhysicsObjectState } from "./viewer/physics/object-state.js";
import { getSpeechEventSpeakerId } from "./viewer/speech/event-speaker.js";
import { createSpeechReactionPlayback } from "./viewer/speech/reaction-playback.js";
import { createBoundaryRetreat } from "./viewer/locomotion/boundary-retreat.js";
import { createConsumableScene } from "./viewer/interaction/consumable-scene.js";
import { createBallPhysicsScene } from "./viewer/physics/scene.js";
import { createProceduralReactions } from "./viewer/animation/procedural-reactions.js";
import { createConsumablePoseCatalog } from "./viewer/animation/consumable-catalog.js";
import { createBoneDiagnostics } from "./viewer/debug/bone-diagnostics.js";
import { createLocomotionScene } from "./viewer/locomotion/scene.js";
import { createAvatarFrameScene } from "./viewer/animation/frame-scene.js";
import { createBoundAvatarViews } from "./viewer/runtime/bound-views.js";
import {
  createVolleyUserReturn,
  createVolleyReturnLauncher,
} from "./viewer/volleyball/user-return.js";
import { createReactionSceneBinding } from "./viewer/speech/reaction-scene.js";
import { createRestSceneBinding } from "./viewer/activity/rest-scene.js";
import { createAvatarRigBinding } from "./viewer/runtime/rig-binding.js";
import { createAvatarTurning } from "./viewer/locomotion/avatar-turning.js";
import { createRoomBoundsExemption } from "./viewer/spatial/room-exemption.js";

import {
  WORLD_Z_PLATFORM_OFFSET,
  WORLD_DEPTH_MIN,
  WORLD_DEPTH_MAX,
  AVATAR_DEPTH_MIN,
  AVATAR_DEPTH_MAX,
  AVATAR_STAND_Y,
  AVATAR_ENTRY_START_Y,
  AVATAR_SPAWN_Z,
} from "./viewer/spatial/world-layout.js";
import {
  AVATAR_DEPTH_WHEEL_LOG_SENSITIVITY,
  IDLE_WALK_CONFIG,
  POST_WALK_TURN_SETTLE_SEC,
  POST_WALK_TURN_MIN_YAW,
  POST_WALK_TURN_COOLDOWN_MS,
  POST_WALK_TURN_RETARGET_MIN_YAW,
  POST_WALK_TURN_CHAIN_CROSSFADE_SEC,
  POST_WALK_TURN_ENTRY_CROSSFADE_SEC,
  AVATAR_BOUNDARY_COOLDOWN_MS,
  AVATAR_BOUNDARY_IDLE_SUPPRESS_MS,
} from "./viewer/locomotion/tuning.js";
import { createModelAssistance } from "./viewer/avatars/model-assistance.js";
import { createObjectPhysicsStep } from "./viewer/physics/object-step.js";
import { createMusicPolicy } from "./viewer/animation/music-policy.js";
import { createSeatedPolicy } from "./viewer/surfaces/seated-policy.js";
import { createFramePolicy } from "./viewer/rendering/frame-policy.js";
import { createNativeTracking } from "./viewer/interaction/native-tracking.js";
import { createViewerStartup } from "./viewer/services/startup.js";
import { createViewerControlBindings } from "./viewer/events/control-bindings.js";
import { createRestCorners } from "./viewer/surfaces/rest-corners.js";
import { createRestFacing } from "./viewer/surfaces/rest-facing.js";
import { createRestSurfaces } from "./viewer/surfaces/rest-surfaces.js";
import { createPointerInteraction } from "./viewer/interaction/pointer-interaction.js";
import { createConsumableDrag } from "./viewer/interaction/consumable-drag.js";
import { createPettingControl } from "./viewer/interaction/petting-control.js";
import { createSeatedPosePolicy } from "./viewer/surfaces/seated-pose.js";
import { createHeldObjectInput } from "./viewer/interaction/held-object-input.js";
import {
  detectVrmVersion,
  vrmForwardYaw,
  vrmSleepYaw,
  measureVrmInCentimeters,
} from "./viewer/avatars/model-info.js";
import { createModelDisposer } from "./viewer/avatars/model-disposal.js";
import { createViewerFrameTail } from "./viewer/rendering/frame-tail.js";
import { createSpeechIdleSettle } from "./viewer/speech/idle-settle.js";
import { createPropRoomMembership } from "./viewer/physics/room-membership.js";
import { createAvatarHitTesting } from "./viewer/interaction/avatar-hit-testing.js";
import { createAvatarPosition } from "./viewer/avatars/position.js";
import { resolveAvatarModelUrl } from "./viewer/avatars/model-url.js";
import { createRootPlacement } from "./viewer/animation/root-placement.js";
import { createAnimationDiagnostics } from "./viewer/diagnostics/animation.js";
import { createPhysicsObjectSpawning } from "./viewer/props/physics-spawning.js";
import {
  createVolleyFormation,
  createVolleyIdleSession,
} from "./viewer/volleyball/session-policy.js";
import { createBackendEvents } from "./viewer/transport/backend-events.js";
import { bindSpeechPriorityInput } from "./viewer/speech/priority-input.js";
import {
  createObjectPicker,
  createObjectPointerMotion,
} from "./viewer/physics/object-pointer.js";
import {
  createMicrophoneCalibration,
  createSeatCalibration,
} from "./viewer/debug/calibration.js";
import { createReactionPosePolicy } from "./viewer/speech/reaction-pose.js";
import { createPhysicsObjectRoom } from "./viewer/physics/object-room.js";
import { createDragReleaseLock } from "./viewer/interaction/drag-release.js";
import { createFacePosePolicy } from "./viewer/face/pose-policy.js";
import {
  createHomeHitTest,
  bindHomeContextMenu,
} from "./viewer/interaction/home-input.js";
import { createVrmaTransitions } from "./viewer/animation/vrma-transitions.js";
import { createAvatarNeeds, isAvatarSleeping } from "./viewer/avatars/needs.js";
import {
  createCanvasPointer,
  createPointerTracking,
  normalizeRelativeToPoint,
} from "./viewer/interaction/pointer-tracking.js";
import { bindLocalInput } from "./viewer/interaction/local-input.js";
import { createHitboxOverlay } from "./viewer/debug/hitbox-overlay.js";
import { createScreenTargets } from "./viewer/spatial/screen-targets.js";
import { createFallLanding } from "./viewer/surfaces/fall-landing.js";
import { createSurfaceDiagnostics } from "./viewer/diagnostics/surface-support.js";
import { createRuntimeLayers } from "./viewer/animation/runtime-layers.js";
import { createIdlePolicy } from "./viewer/activity/idle-policy.js";
import { createPrimaryBinding } from "./viewer/runtime/primary-binding.js";
import { createDepthInput } from "./viewer/interaction/depth-input.js";
import { createBallRelease } from "./viewer/physics/ball-release.js";
import { createSentenceReactions } from "./viewer/speech/sentence-reactions.js";
import { createDragAnimation } from "./viewer/interaction/drag-animation.js";
import { createInteractionPlacement } from "./viewer/interaction/placement.js";
import { createViewerSettings } from "./viewer/runtime/settings.js";
import { createVolleyRally } from "./viewer/volleyball/rally.js";
import {
  createConsumableApproach,
  createConsumablePosture,
} from "./viewer/interaction/consumable-approach.js";
import { createAttachCalibration } from "./viewer/props/attach-calibration.js";
import { createPropEditor } from "./viewer/debug/prop-editor.js";

import { createIdlePose } from "./viewer/animation/idle-pose.js";

import { createConsumablePlayback } from "./viewer/interaction/consumable-playback.js";
import { createPostMealReactions } from "./viewer/interaction/post-meal.js";
import { createSpeechPlaybackLifecycle } from "./viewer/speech/playback-lifecycle.js";
import { createReactionControl } from "./viewer/speech/reaction-control.js";
import { createFallAdmission } from "./viewer/surfaces/fall-admission.js";
import { createVrmaPreview } from "./viewer/animation/vrma-preview.js";
import { createSurfaceIntent } from "./viewer/surfaces/intent.js";
import { createObjectRemoval } from "./viewer/props/object-removal.js";

import { createAvatarBodyDispatcher } from "./viewer/animation/body-dispatch.js";
import {
  createVolleyTeamPasses,
  createVolleyPassHandoff,
} from "./viewer/volleyball/team-passes.js";
import {
  createVolleyParticipants,
  freeVolleyStandingDepth as ensureVolleyParticipantDepthFreedom,
} from "./viewer/volleyball/participants.js";
import { createAvatarScope } from "./viewer/runtime/avatar-scope.js";
import { createAvatarSpawn } from "./viewer/spatial/avatar-spawn.js";
import {
  createAvatarDrag,
  createDragPickupPreparation,
} from "./viewer/interaction/avatar-drag.js";
import { createDragPostureRecovery } from "./viewer/interaction/drag-posture.js";
import { createAvatarPicking } from "./viewer/interaction/avatar-picking.js";
import {
  createAvatarPlacement,
  isAvatarTransformBusy,
} from "./viewer/avatars/placement.js";
import { createAvatarRosterSync } from "./viewer/avatars/roster-sync.js";
import { createBoundaryRecovery } from "./viewer/spatial/boundary-recovery.js";
import { createViewerFrameLoop } from "./viewer/rendering/frame-loop.js";
import { createReadingActivity } from "./viewer/activity/reading.js";
import { createIdlePlaylist } from "./viewer/activity/idle-playlist.js";
import {
  createConsumableDiscard,
  CONSUMABLE_THROW_GRAVITY,
} from "./viewer/physics/consumable-discard.js";
import { createReactionSequences } from "./viewer/speech/reaction-sequences.js";
import { createReactionRouter } from "./viewer/speech/reaction-router.js";
import { createSpeechEventGate } from "./viewer/speech/event-gate.js";
import { createBackendConnection } from "./viewer/transport/backend-connection.js";
import {
  createSurfaceSeatTransitions,
  createSeatReset,
} from "./viewer/animation/surface-seat-transitions.js";
import {
  createHipAnchorGeometry,
  surfaceCoordinate,
} from "./viewer/surfaces/anchor-geometry.js";
import { createSeatAnchor } from "./viewer/surfaces/seat-anchor.js";
import { createStandAnchor } from "./viewer/surfaces/stand-anchor.js";
import { createSurfaceMatches } from "./viewer/surfaces/surface-matches.js";
import { createSpeechPerformerScene } from "./viewer/speech/performer-scene.js";
import { constrainWalkTarget } from "./viewer/locomotion/targets.js";
import {
  shortestYawDelta,
  MOVE_FACE_CAMERA_DONE_RAD,
} from "./viewer/locomotion/movement.js";
import {
  createAutonomousRest,
  isAutonomousRestActive,
  isAutonomousSleeping,
} from "./viewer/activity/autonomous-rest.js";
import { deriveVolleyThrowKinematics } from "./viewer/physics/ball-flight.js";
import { VOLLEY_CATCH_AABB_Y_CENTER_OFF } from "./viewer/physics/volley-prediction.js";
import { createConsumableOffer } from "./viewer/interaction/consumable-offer.js";
import { createConsumablePool } from "./viewer/props/consumable-pool.js";
import {
  computeBallRadiusFromInstance,
  sanitizeCoffeeModel,
} from "./viewer/props/consumable-models.js";
import { createAvatarFalling } from "./viewer/surfaces/falling.js";
import { createObjectLibrary } from "./viewer/props/object-library.js";
import { createHeldProps, heldPropParent } from "./viewer/props/held-props.js";
import { createRoomBounds } from "./viewer/spatial/room-bounds.js";
import { createDisplayCatalog } from "./viewer/spatial/display-catalog.js";
import { createAvatarRooms } from "./viewer/spatial/avatar-rooms.js";
import { createRoomGeometry } from "./viewer/spatial/room-geometry.js";
import { createRestClipSequences } from "./viewer/animation/rest-clips.js";
import { createStandingFootPlant } from "./viewer/surfaces/foot-plant.js";
import { createFootContact } from "./viewer/surfaces/foot-contact.js";
import { createMusicDance } from "./viewer/animation/music-dance.js";
import { createPettingHearts } from "./viewer/interaction/petting-hearts.js";
import { createPettingGesture } from "./viewer/interaction/petting-gesture.js";
import { createPetReactions } from "./viewer/interaction/pet-reactions.js";
import { createPetPosePolicy } from "./viewer/interaction/pet-pose.js";
import { createVrmaPlayer } from "./viewer/animation/vrma-player.js";
import { createSpeechReactionTimeline } from "./viewer/speech/reaction-timeline.js";
import {
  createSpeechReactionPlanner,
  DEFAULT_SPEECH_WPM as DEFAULT_WPM,
} from "./viewer/speech/reaction-plan.js";
import { createSpeechBodyPlayer } from "./viewer/speech/body-player.js";
import { createSpeechLipSync } from "./viewer/speech/lip-sync.js";
import {
  createAvatarEntryController,
  ENTRY_PRESENTATION,
} from "./viewer/animation/entry.js";
import { createAvatarVerticalMotion } from "./viewer/animation/vertical-motion.js";
import { createViewerStage } from "./viewer/rendering/stage.js";
import { normalizeQualityLevel } from "./viewer/rendering/quality.js";
import {
  disableVrmFrustumCulling,
  disposeContactShadow as disposeInstanceContactShadow,
} from "./viewer/rendering/appearance.js";
import { createAvatarDepthController } from "./viewer/interaction/avatar-depth.js";
import { createAvatarGeometry } from "./viewer/spatial/avatar-geometry.js";
import { INTERACTIVE_BONE_NAMES } from "./viewer/spatial/hitbox-profile.js";
import { createDraggingPose } from "./viewer/animation/dragging.js";
import { createDragMotion } from "./viewer/interaction/drag-motion.js";
import {
  captureAvatarRuntime,
  readAvatarRuntime,
} from "./viewer/runtime/runtime-binding.js";
import {
  createViewportState,
  hasUsableWindowBounds,
} from "./viewer/spatial/viewport.js";
import { createSceneProjection } from "./viewer/spatial/projection.js";
import { createSentenceSpeechStream } from "./viewer/speech/sentence-stream.js";
import { createInboundQueue } from "./viewer/transport/inbound-queue.js";
import { createHipSway } from "./viewer/animation/hip-sway.js";
import { createMouseFollow } from "./viewer/animation/mouse-follow.js";
import {
  createAvatarDisposer,
} from "./viewer/avatars/disposal.js";
import { initializeAvatarSkeleton } from "./viewer/avatars/skeleton.js";
import { createAvatarRepository } from "./viewer/avatars/repository.js";
import { createBoundsOverlay } from "./viewer/debug/bounds-overlay.js";
import { createGazeController } from "./viewer/face/gaze.js";
import {
  createSurfaceCatalog,
  doesSurfaceOverlapDisplay as doesSitSurfaceOverlapDisplay,
} from "./viewer/surfaces/catalog.js";
import { createPropGizmo } from "./viewer/debug/prop-gizmo.js";

import { createAvatarRootMotionController } from "./viewer/animation/root-motion.js";
import {
  FACE_TURN_PHASE,
  createEmptyFaceTurnState,
} from "./viewer/runtime/face-turn-state.js";

import {
  createAvatarRuntimeState,
  copyObjectMap,
  createWalkingState,
} from "./viewer/runtime/avatar-state.js";
import { createRestingPoses } from "./viewer/animation/resting-poses.js";
import { createSeatedPoses } from "./viewer/animation/seated-poses.js";
import { createIdleFingers } from "./viewer/animation/idle-fingers.js";
import {
  createFacialExpressions,
  MOUTH_VISEMES,
} from "./viewer/face/facial-expressions.js";
import {
  createEmptyBlinkState,
  createBlinkController,
} from "./viewer/face/blinking.js";
import { applySpeechPauses } from "./viewer/speech/phoneme-timing.js";
import {
  createVrmaClipRepository,
  ensureVrmLookAtProxy,
} from "./viewer/animation/vrma-repository.js";
import { createPoseComposer } from "./viewer/animation/pose-composer.js";
import { createBreathingPoses } from "./viewer/animation/breathing.js";
import { createVolleyballPoses } from "./viewer/animation/volleyball.js";
import { createLocomotionPoses } from "./viewer/animation/locomotion.js";

import { createPoseTimeline } from "./viewer/animation/pose-timeline.js";
import { createPoseClipPlayer } from "./viewer/animation/pose-clip-player.js";
import * as THREE from "three";
import { applyAvatarRendererAppearance } from "./avatar-rendering.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

import { appendAikoMateClientLog } from "./aikomate_client_logs.js";
import "./i18n.js";
import {
  initHomeIslandShell,
  openHomeIsland,
  closeHomeIsland,
  toggleHomeIsland,
  isHomeIslandVisible,
  getHomeIslandMode,
  isHomeIslandPanelTarget,
  isHomeIslandDropZoneVisible,
  refreshHomeIslandDropZonePosition,
} from "./local-ui/shell.js";
import {
  clearUserTurnPriority,
  isUserTurnPriorityActive,
  markTurnStarted,
} from "./local-ui/transport.js";
import { initLocalVoiceStartupTracking } from "./local-ui/hooks.js";
import {
  initUserErrorDialog,
  isUserErrorDialogVisible,
  showUserError,
} from "./local-ui/hooks.js";
import {
  initProactiveChat,
  notifyEntryAnimationFinished,
  notifyEntryAnimationStarted,
  isActiveProactiveSpeechTurn,
  isGreetingPlaybackDeferred,
  releaseEntryGreetingAfterInteraction,
  setSessionGreetingPlaybackReleaseCallback,
  triggerAfterMealProactive,
} from "./local-ui/hooks.js";
import { isGroupConversationBusy } from "./local-ui/hooks.js";
import {
  getComposeTurnSession,
  isComposeMicRecordingActive,
} from "./local-ui/hooks.js";
import {
  initSpeechCaptions,
  onSpeechCaptionsAudioPlaying,
  onSpeechCaptionsEnd,
  onSpeechCaptionsPlaybackEnd,
  onSpeechCaptionsSentence,
  onSpeechCaptionsStart,
  onSpeechCaptionsUpdateDuration,
  setSpeechCaptionsEnabled,
  setSpeechCaptionsLayout,
  stopSpeechCaptions,
} from "./speech-captions.js";
import {
  notifyRoomOverlayLayoutChanged,
  registerRoomOverlayProvider,
} from "./room-overlay-anchor.js";
import {
  createSpeechTurnController,
  SPEECH_TURN_EVENTS,
} from "./speech-turn-controller.js";
import { speechTurnLog } from "./speech-turn-log.js";
import { THINKING_REACTION_INSTRUCTIONS } from "./voice-reaction-events.js";
import {
  ANIM_LAYER,
  ANIM_REASON,
  createAvatarAnimController,
  createSceneAnimCoordinator,
  maybeAnimHeartbeat,
  noteAnimDominant,
  logAnimSnapshot,
  setAnimDebugEnabled,
} from "./avatar-anim/index.js";
import {
  AUTONOMOUS_REST,
  POST_MEAL_REACTIONS,
  TALKING_ANIMATIONS,
  chooseWithoutImmediateRepeat,
  listMusicDanceAnimationFiles,
  resolveReactionAnimation,
  resolveVrmaFaceMode,
  VRMA_FACE_MODE,
  shouldForceSleepFromEnergy,
  READING_ANIMATIONS,
  READING_BOOK_FILES,
  shouldLateralMirrorClip,
} from "./avatar-anim/animation-catalog.js";
import { createSleepZzzController } from "./avatar-anim/sleep-zzz.js";
import { chooseFallLandingMode } from "./avatar-anim/surface-fall.js";
import { getPropAttachTransform } from "./avatar-anim/prop-attach.js";
import {
  bindThighSkirtAssist,
  setThighSkirtAssistSettings,
  unbindThighSkirtAssist,
} from "./avatar-anim/thigh-skirt-assist.js";
import {
  createMicrophoneIKController,
  loadMicrophoneIkSettings,
  sanitizeMicrophoneIkSettings,
} from "./avatar-anim/microphone-ik.js";
import {
  getSitCornerInsetsForDisplay,
  loadSitCornerAssistSettings,
  resolveCornerSitGlobalX,
} from "./avatar-anim/sit-corner-assist.js";
import {
  CONSUMABLE_DEFAULT_LIGHT_FACTOR,
  CONSUMABLE_DEFINITIONS,
  isConsumableObjectKey,
  getConsumableDefinition as getConsumableDefinitionFromConfig,
  getConsumableProactiveItemName,
} from "./consumable-config.js";
import {
  addActiveEnergy,
  sleepEnergyRecoveryAmount,
  initAvatarStats,
  tickAvatarStats,
  flushAvatarStats,
  applyConsumableStatBoost,
  setLoveProvider,
  setActiveAvatarStats,
  getActiveAvatarStatsId,
  getLovePercent,
  getAvatarStatValues,
} from "./avatar-stats.js";
import {
  bumpIntimacyProgressForAvatar,
  petsRequiredForIntimacy as petsRequired,
} from "./intimacy-progress.js";

// Cursor-chase is disabled; frame eligibility still queries this capability.
const isPointerGrabActive = () => false;

// Must be initialized before any config IPC can trigger multi-avatar sync
// (updateGeneralConfig / onJsonUpdated can race past later const declarations).
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));

function resolveAvatarUrlForLoader(path) {
  return resolveAvatarModelUrl(path, {
    documentUrl: window.location.href,
    platform: window.electronAPI?.platform,
  });
}
// Authored motion and prop assets are absent from this edition.
const getVrmaUrl = () => null;

const objectLibrary = createObjectLibrary({
  getLoader: () => loader,
  resolveUrl: () => null,
  getScene: () => scene,
  prepareTemplate: (key, object) => {
    if (key === "coffee") sanitizeCoffeeModel(object);
  },
  onLoaded: (key) => {
    if (!isConsumableObjectKey(key)) return;
    prepareConsumableSpawnTemplate(key);
    primeConsumablePoolInstance(key);
  },
  onLoadFailed: (key) => {
    if (!isConsumableObjectKey(key)) return;
    consumables.invalidate(key);
  },
  createForKey: createObjectInstance,
});
const objectCache = objectLibrary.templates;
const objectInstances = objectLibrary.instances;
const activeObjects = objectLibrary.active;

if (window.electronAPI?.onRuntimeLog) {
  window.electronAPI.onRuntimeLog((line) => {
    appendAikoMateClientLog(line);
  });
}

const pettingGesture = createPettingGesture();
let pettingInteraction;
const intimacyState = {
  level: 0,
  petProgress: 0,
};
const pettingControl = createPettingControl({
  gesture: pettingGesture,
  instance: (id) => avatarInstances.get(id),
  activeId: () => activeAnimInstanceId || primaryAvatarId,
  blocked: () => volleyPlaySession,
  head: () => boundRig.bones?.head || null,
  noteActivity: (id) => petReactions.noteActivity(id),
  beginReaction: (id) => petReactions.begin(id),
  burst: (...args) => pettingHearts.burst(...args),
  progress: {
    display: intimacyState,
    bump: bumpIntimacyProgressForAvatar,
    roster: {
      read: () => lastKnownAvatarsList,
      write: (value) => {
        lastKnownAvatarsList = value;
      },
    },
  },
});

let volleyHitStyle = 2;

/** Volley rally: grab → walk to mark → throw → hit clip → return ball. */
const VOLLEY_MARK_X = 0;
const VOLLEY_MARK_Z = -4;
const VOLLEY_PICKUP_Z = 2;
/** Beyond this planar distance to the mark, use running gait (walkingStyle 2). */
const VOLLEY_RUN_DISTANCE_THRESHOLD = 0.5;
/** If already within this radius of the volley mark, skip walking and go to waitThrow. */
const VOLLEY_MARK_SKIP_WALK_RADIUS = 0.48;
/**
 * Shared locomotion: auto gait runs while farther than this, walks when closer.
 * Used by consumables, volley, idle walks, and boundary retreats.
 */

const volleyRally = {
  active: false,
  /** walk | waitThrow | playingHit */
  phase: "walk",
  returnLaunched: false,
  hitStartTime: 0,
  hitContactTime: null,
  hitTimelineSeeded: false,
  alignYawToForward: false,
  /** Set only while this avatar is returning the current throw. */
  ownerId: null,
  /** Everyone has a stable place in the room's loose circle. */
  participantIds: new Set(),
  marks: new Map(),
  formationIds: [],
  teamPass: null,
  userReturn: null,
  settledIds: new Set(),
  /** Arrived and completed the individual face-forward turn. */
  readyIds: new Set(),
  /** After first arrive at the volley mark, stay put — only hit anims, no re-walk. */
  settledAtMark: false,
  /** Slow baseline drift target / state while walking to the volley mark. */
  targetY: null,
  approachY: null,
};

// Inert construction keeps the return entry points available across async boot.
const volleyUserReturn = createVolleyUserReturn({
  read: () => ({
    ball: physicsObjectState.object,
    ready: Boolean(renderer && camera),
    velocity: physicsObjectState.velocity,
  }),
  rally: volleyRally,
  viewport: () => {
    const display = isMultiMonitorActive()
      ? getPhysicsObjectRoomDisplay()
      : getPrimaryDisplayCached();
    return display ? getDisplayClientRect(display) : getCanvasRectCached();
  },
  project: screenPointToWorldOnPlane,
  limitFrames: getVolleyTeamFlightFrames,
  pickupDepth: VOLLEY_PICKUP_Z,
  repositionDepth: getVolleyPositionAtDepthWithoutScreenDrift,
  setPlaneDepth: (value) => {
    physicsObjectState.planeZ = value;
  },
  setInFlight: (value) => {
    physicsObjectState.inFlight = value;
  },
  rotate: rotateBeachBall,
  touch: touchVolleyPlaySession,
});
const volleyReturnLauncher = createVolleyReturnLauncher({
  read: () => ({
    ball: physicsObjectState.object,
    ready: Boolean(renderer && camera),
    placed: physicsObjectState.placed,
    grabbed: physicsObjectState.grabbed,
    dragOwnerId,
    activeId: activeAnimInstanceId || primaryAvatarId,
    time: simulationTime,
  }),
  rally: volleyRally,
  candidates: getVolleyPassCandidates,
  startPass: startVolleyTeamPass,
  returnToUser: applyVolleyBallToUserParabola,
  random: () => Math.random(),
});

/** Only the current hitter owns authored root-height motion; teammates keep foot support. */
function isVolleyHitRootMotionActive(instance = null) {
  const id = instance?.id || activeAnimInstanceId || primaryAvatarId;
  return Boolean(
    id &&
    volleyRally.active &&
    volleyRally.phase === "playingHit" &&
    volleyRally.ownerId === id &&
    volleyRally.participantIds.has(id) &&
    !dragging &&
    !instance?.dragging,
  );
}

/** Front-of-stage depth for snack reach — toward the camera so avatars must walk forward. */
const CONSUMABLE_OFFER_TARGET_Z = 1.35 + WORLD_Z_PLATFORM_OFFSET;
/** Must actually approach the front mark (don't treat "already nearby" as arrived). */
const CONSUMABLE_OFFER_ARRIVE_RADIUS = 0.14;
const CONSUMABLE_OFFER_RUN_DISTANCE = 0.85;

/** Keep the projected root inside its locked room while automatic Y drift runs. */
const CONSUMABLE_OFFER_ROOM_EDGE_INSET_PX = 8;

const offerController = createConsumableOffer({
  defaultDepth: CONSUMABLE_OFFER_TARGET_Z,
  getKind: getConsumableKind,
  avatars: {
    get: (id) => avatarInstances.get(id),
    participants: listOnSceneConsumableParticipants,
    capture: (instance) => {
      if (instance && instance.id === (activeAnimInstanceId || primaryAvatarId))
        captureGlobalsToRuntime(instance);
    },
  },
  placement: {
    target: getConsumableOfferTargetXZ,
    targetY: getConsumableRoomLocalTargetY,
    isStanding: isAvatarStandingOnSurface,
    display: getPhysicsObjectRoomDisplay,
  },
  animation: {
    needsStandUp: avatarNeedsStandUpForConsumable,
    standUp: beginStandUpBeforeConsumable,
    prepareWalk: prepareAvatarForConsumableWalk,
    releaseParticipant: releaseNonRecipientFromConsumable,
    beginReach: (ids) => sceneAnim.beginConsumableReach(ids),
    beginConsume: (recipient, observers) =>
      sceneAnim.beginConsumableConsume(recipient, observers),
    end: (ids) => sceneAnim.endConsumable(ids),
    updateConsume: updateConsumableRecipient,
    updateParticipant: (instance, dt, time) =>
      runWithAvatarInstance(instance, () => {
        updateOneConsumableOfferParticipant(instance.id, dt, time);
        applyPoseBuffer(boundRig.bones, dt);
      }),
  },
  resetInteraction: () => {
    pettingGesture.reset();
    pettingInteraction = false;
  },
  stopSpeech: stopSpeechForConsumable,
  prepareConsume: prepareConsumableHandoff,
  consume: bindConsumableRecipient,
  notifyAccepted: (detail) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:tutorial-consumable-given", { detail }),
    ),
});
const consumableOffer = offerController.state;
const consumablePosture = createConsumablePosture({
  states: () => consumableOffer.byAvatar,
  binding: {
    activeId: () => activeAnimInstanceId || primaryAvatarId,
    read: () => ({
      sitting: boundSeat.intent.isSitting,
      surface: boundSeat.surface,
    }),
  },
  scope: runWithAvatarInstance,
  restExit: beginAutonomousRestExit,
  seatExit: beginOsSeatStandUp,
  release: {
    instance: (id) => avatarInstances.get(id),
    controller: getAnimController,
    reaction: () => ({
      emotion: boundBehavior.emotion,
      source: boundBehavior.source,
    }),
    neutral: () => {
      boundBehavior.emotion = "neutral";
      boundBehavior.reacting = false;
    },
    clearSource: () => {
      boundBehavior.source = null;
    },
    unlock: () => {
      boundPlayback.locked = false;
      boundPlayback.paused = false;
    },
    motion: () => boundMotion.root,
    settle: settleAvatarRootAfterConsumableCancel,
  },
  preparation: {
    stopClip: stopCurrentVRMA,
    clearRoam: clearIdleRoamLocomotion,
    clearY: clearAvatarYMotionForConsumableApproach,
    clearTurnCooldown: clearPostWalkTurnCooldown,
    stopWalking: () => {
      boundLocomotion.walking.shouldWalk = false;
      boundLocomotion.walking.isWalking = false;
      boundLocomotion.moving = false;
    },
    anchorSway: () => {
      if (boundRig.model?.scene?.position) {
        boundMotion.hipOriginX = boundRig.model.scene.position.x;
        boundMotion.hipOriginZ = boundRig.model.scene.position.z;
      }
    },
    setReachPose: () => {
      boundBehavior.emotion = "extendingArms";
      boundBehavior.reacting = true;
      boundPlayback.randomIdle = false;
      boundSeat.intent.isSitting = false;
      boundSeat.surface = null;
      boundSeat.wasSitting = false;
      boundSeat.variationDeadline = 0;
    },
    clearSitSnap: clearActiveAvatarSitSnap,
    resetClips: resetAllConsumableClipTimelines,
    resetMouth: () => resetIdleMouthVisemes(),
  },
});

const consumableDiscard = createConsumableDiscard({
  getContext: () => ({
    object: physicsObjectState.object,
    key: physicsObjectState.key,
    offer: consumableOffer,
    consumable: isConsumablePhysicsActive(),
    cameraReady: Boolean(camera),
  }),
  attachAtRelease: () =>
    withConsumableAttachAvatar(updateConsumableHandsAttachment),
  releaseGrab: () => {
    physicsObjectState.grabbed = false;
    resetBallWheelThrowAccum();
    physicsGrabOffset.set(0, 0, 0);
    consumableGrabZAnim.active = false;
  },
  writeMotion: ({ velocity, inFlight, planeZ }) => {
    Object.assign(physicsObjectState.velocity, velocity);
    physicsObjectState.inFlight = inFlight;
    if (planeZ !== undefined) physicsObjectState.planeZ = planeZ;
  },
  getCameraRight: () => {
    ensureCameraBasis();
    return _tmpCameraRight;
  },
  measureExit: (object) => {
    if (!renderer) return null;
    object.updateMatrixWorld(true);
    const center = getPhysicsObjectCollisionCenter(_tmpBoneWorld);
    return {
      center,
      screen: worldPointToCanvas(center),
      canvasRect: renderer.domElement.getBoundingClientRect(),
      roomRect: isMultiMonitorActive()
        ? getDisplayClientRect(getPhysicsObjectRoomDisplay())
        : null,
      worldRight: getViewBoundsForPhysicsObject().right,
    };
  },
  removeObject,
});
const consumableThrow = consumableDiscard.state;

function getConsumableKind(objectKey) {
  return CONSUMABLE_DEFINITIONS[objectKey]?.animationKind ?? null;
}

function getActiveConsumableObjectKey() {
  return physicsObjectState.key ?? consumableOffer.objectKey ?? null;
}

function isConsumablePettingBlocked() {
  return Boolean(consumableOffer.active);
}

function getConsumableDefinition(objectKey = getActiveConsumableObjectKey()) {
  return getConsumableDefinitionFromConfig(objectKey);
}

/** Volley session: from first ball grab until idle timeout or ball removed. */
let volleyPlaySession = false;
const VOLLEY_PLAY_IDLE_TIMEOUT_MS = 10000;
const AVATAR_VOLLEY_REPEL_COOLDOWN_MS = 400;

/** Walking/turning view for the avatar currently bound to the viewer.
 * Walking and turn objects remain owned by its runtime. Heading is initially
 * unspecified and receives the selected runtime's value during binding.
 */
const boundLocomotion = {
  walking: createWalkingState(),
  moving: false, // True once walking animation has taken a moving step.
  heading: undefined,
  turn: createEmptyFaceTurnState(),
  cooldownUntil: 0,
  idleNextCheck: 0,
  // Boundary recovery is per avatar, like the walk and turn it protects.
  retreatCooldownUntil: 0,
  retreatActive: false,
  // World XZ direction toward the danger edge; idle roam avoids this vector.
  avoidX: 0,
  avoidZ: 0,
  avoidUntil: 0,
};

const boundMotion = createAvatarMotionBinding();
const avatarDepth = createAvatarDepthController({
  getContext: () => ({
    state: boundMotion.depth,
    root: boundRig.model?.scene,
    camera,
    turnLocked: isPostWalkTurnRootLocked(),
  }),
  min: AVATAR_DEPTH_MIN,
  max: AVATAR_DEPTH_MAX,
});

/** Opt-in transition diagnostics; keep normal animation frames quiet. */

const animationDiagnostics = createAnimationDiagnostics({
  enabled: () => window.__FACETURN_DEBUG === true,
  read: () => ({
    primaryAvatarId,
    currentEmotion: boundBehavior.emotion,
    IsReacting: boundBehavior.reacting,
    activeReactionSource: boundBehavior.source,
    animationLocked: boundPlayback.locked,
    dragging,
    isSpeaking,
    speechPerformerId,
    faceTurn: boundLocomotion.turn,
    simulationTime,
    activeIdle: boundPlayback.idle,
    currentAction: boundPlayback.action,
    walkingState: boundLocomotion.walking,
    boundaryRetreatActive: boundLocomotion.retreatActive,
    postWalkTurnCooldownUntil: boundLocomotion.cooldownUntil,
    position: boundRig.model?.scene?.position,
    rotationY: boundRig.model?.scene?.rotation?.y,
  }),
  instances: () => avatarInstances,
  controller: ensureAnimController,
  background: (id) => speechPerformer.hasBackground(id),
  boundary: getAvatarBoundaryLogState,
  walkReason: () => pendingWalkReason,
  snapshot: logAnimSnapshot,
});
function faceTurnLog(event, details = null) {
  animationDiagnostics.faceTurn(event, details);
}

function isPostWalkTurnCooldownActive(now = performance.now()) {
  return now < boundLocomotion.cooldownUntil;
}

/** Drop the post-walk turn cooldown so a face-camera turn can start immediately. */
function clearPostWalkTurnCooldown() {
  boundLocomotion.cooldownUntil = 0;
}

/**
 * Consumable reach / chew pose blending.
 * Lower intensity = more keyframe interpolation; lower blend speed = slower bone slerp.
 */
const CONSUMABLE_POSE_CLIP_INTENSITY = 0.7;
/** Extra soft slerp window when entering/leaving a meal clip (start & end). */
let consumableClipEdgeSoftBlendUntilMs = 0;

/** Why the current walk was queued — included in walk logs. */
let pendingWalkReason = "move-to";
const readingOverlayByAvatar = new Map();
const heldProps = createHeldProps({
  getInstance: (id) => avatarInstances.get(id),
  ensureSkeleton: ensureInstanceRuntimeSkeleton,
  hasTemplate: (key) => Boolean(objectCache[key]),
  loadTemplate: loadObject,
  createInstance: createObjectInstance,
  releaseInstance: objectLibrary.release,
  getVersion: (instance) => instance.version || boundRig.version,
  applyTransform: applyHeldPropPivotTransform,
  getReadingSession: (id) => readingOverlayByAvatar.get(id),
  setReadingSession: (id, session) => readingOverlayByAvatar.set(id, session),
  bookFiles: READING_BOOK_FILES,
  onChanged: () => sendViewerPropDebugState(true),
});

const bookHandPivotsByAvatar = heldProps.pivots("book");
const attachCalibration = createAttachCalibration({
  storage: localStorage,
  instances: () => avatarInstances,
  primaryId: () => primaryAvatarId,
  debugTarget: getDebugAvatarInstance,
  bookPivots: bookHandPivotsByAvatar,
  rawHand: getBookHandAttachParent,
});

// Viewer rendering and desktop-surface tuning.
let performanceMode = null;
let qualityMode = null;

/** Live DevTool insets for bottom-taskbar sit_corner assist points. */
let sitCornerAssistSettings = loadSitCornerAssistSettings();

const POST_ENTRY_SIT_COOLDOWN_MS = 3000;

/**
 * Foot-to-surface magnet (X-only walk on tab tops / dock).
 * Falls roll sit vs landing+stand on both window tops and the taskbar.
 */
/** Screen-space lift above the OS edge so soles sit on (not into) the surface. */
const STAND_ASSIST_SURFACE_LIFT_PX = { window: 26, taskbar: 26 };
/** Marker used by runtime diagnostics after a standing contact is accepted. */
const STAND_ENGAGE_GOOD_SCANS = 3;

const seatedPolicy = createSeatedPolicy({
  sitting: () => boundSeat.intent,
  size: () => boundMotion.depth.size,
});

function randomSittingPoseId(surfaceType = null, exclude = null) {
  return seatedPolicy.choose(surfaceType, exclude);
}
function normalizeSittingPoseForSurface(surfaceType = null) {
  seatedPolicy.normalize(surfaceType);
}
function getSitAssistTargetLiftPx(surfaceType = null) {
  return seatedPolicy.lift(surfaceType);
}

const DEBUG_CONTROLS = false;
const INTERACTION_CACHE_TTL_MS = 100;

let dragMode = "canvas";

const dragMotion = createDragMotion({
  getState: () => boundMotion.drag,
  getContext: () => ({
    state: boundMotion.drag,
    root: boundRig.model?.scene,
    hand: boundRig.bones?.rightHand,
    dragging,
    turnLocked: isPostWalkTurnRootLocked(),
  }),
  getCanvasRect: getCanvasRectCached,
  projectHand: (hand) => projectBoneToScreen(hand, camera, renderer),
  pixelDeltaToWorld: pixelDeltaToWorldMovement,
  onCommit: () => resetHipSwingOriginFromAvatar(boundRig.model),
});

/**
 * Multi-avatar: every entry in `general.avatars[]` is loaded once into `avatarInstances`
 * and stays loaded until removed from config. Changing focus only rebinds the interactive
 * globals (`vrm` / `mixer` / bones) onto an already-loaded instance — it never reloads
 * or disposes a character that should still be on screen.
 */
const avatarInstances = new Map(); // avatarId -> instance
// Construct scene session owners before asynchronous asset loading can yield.
// Their avatar/animation ports are deferred until a real session operation.
const volleyPassHandoff = createVolleyPassHandoff({
  instances: avatarInstances,
  rally: volleyRally,
  scope: runWithAvatarInstance,
  animation: {
    clearSender: () => {
      clearActiveVolleyHitRootMotion();
      boundBehavior.emotion = "neutral";
      boundBehavior.reacting = false;
    },
    resetHit: resetVolleyHitPoseClip,
    resetWait: resetVolleyWaitPoseClip,
    prepareReceiver: (receiver) => {
      interruptAnimationsForVolleyBall();
      sceneAnim.claimVolley(receiver.id);
      boundBehavior.emotion = "playVolley";
      boundBehavior.reacting = true;
      boundPlayback.randomIdle = false;
    },
  },
  clips: { normal: () => VOLLEY_CLIP, jump: () => VOLLEY_JUMPING_CLIP },
  setStyle: (value) => {
    volleyHitStyle = value;
  },
  time: () => simulationTime,
  touch: touchVolleyPlaySession,
});
const volleyFormation = createVolleyFormation({
  instances: avatarInstances,
  rally: volleyRally,
  inRoom: isAvatarInPhysicsObjectRoom,
  walkBounds: getEffectiveWalkBoundsForAvatar,
  release: (id) => sceneAnim.releaseVolley(id),
  markDepth: VOLLEY_MARK_Z,
});
const volleyIdleSession = createVolleyIdleSession({
  rally: volleyRally,
  session: {
    active: () => volleyPlaySession,
    set: (value) => {
      volleyPlaySession = value;
    },
  },
  formation: volleyFormation,
  participants: {
    start: startVolleyParticipants,
    release: releaseVolleyParticipants,
  },
  held: () => physicsObjectState.grabbed || dragOwnerId,
  hovering: () =>
    Boolean(
      (getVolleyBallInstance() || physicsObjectState.object) &&
      renderer &&
      camera &&
      isMouseNearAnyGrabbableBall(
        { x: globalMouseX, y: globalMouseY, scaleFactor: globalMouseScale },
        getWindowBoundsCached(),
      ),
    ),
  clearOwnerRoot: (id) => {
    const instance = id ? avatarInstances.get(id) : null;
    if (instance?.vrm)
      runWithAvatarInstance(instance, clearActiveVolleyHitRootMotion);
  },
  clearBoundAnimation: () => {
    if (boundBehavior.emotion === "playVolley")
      boundBehavior.emotion = "neutral";
    resetVolleyPoseClips();
    boundLocomotion.walking.shouldWalk = false;
    boundLocomotion.walking.isWalking = false;
    boundLocomotion.moving = false;
    finalizePostWalkTurnFacing();
    boundBehavior.reacting = false;
  },
  timeoutMs: VOLLEY_PLAY_IDLE_TIMEOUT_MS,
});

let lastKnownAvatarsList = [];
const avatarPosition = createAvatarPosition({
  active: () =>
    activeAnimInstanceId ? avatarInstances.get(activeAnimInstanceId) : null,
  fallback: getActiveAvatarInstanceForBounds,
  depth: () => ({
    model: boundRig.model,
    state: boundMotion.depth,
    min: AVATAR_DEPTH_MIN,
    max: AVATAR_DEPTH_MAX,
  }),
  standingY: () => AVATAR_STAND_Y,
  roster: {
    read: () => lastKnownAvatarsList,
    write: (value) => {
      lastKnownAvatarsList = value;
    },
  },
  persist: (patch) => window.electronAPI?.updateGeneralConfig?.(patch),
});
let lastFocusedAvatarId = null;

function ensureAnimController(instance) {
  if (!instance?.id) return null;
  if (!instance.animController) {
    instance.animController = createAvatarAnimController(instance.id);
  }
  return instance.animController;
}

function getAnimController(avatarId) {
  const id = String(avatarId || "").trim();
  if (!id) return null;
  const instance = avatarInstances.get(id);
  return instance ? ensureAnimController(instance) : null;
}

const sceneAnim = createSceneAnimCoordinator({
  getController: getAnimController,
});
const avatarFalling = createAvatarFalling({
  getInstance: (id) => avatarInstances.get(id),
  withInstance: runWithAvatarInstance,
  sampleContact: getFallContactGlobalXY,
  surfaceLift: getStandAssistTargetLiftPx,
  worldYDelta: getFootContactWorldYDeltaForGlobalTarget,
  listSurfaces: () => listCachedSitSurfaces(),
  resolveSurface: (surface) => resolveLiveSurface(surface),
  fallbackSurface: getFallbackTaskbarForFall,
  chooseMode: (instance, surface) =>
    isConsumableActivityOwned(instance.id)
      ? "stand"
      : chooseFallLandingMode(surface.type),
  playClip: (instance, file, callbacks, options) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(
        getVrmaUrl(file),
        0,
        null,
        callbacks.started,
        callbacks.finished,
        options,
      );
    }),
  snapToSurface: (instance) =>
    snapUnplantedFallToMagnetIfNeeded(instance, { startLandingIfNeeded: true }),
  finish: finishAvatarFall,
  isDragging: (instance) => instance.dragging || isDragOwnerId(instance.id),
  log: logAvatarFallEvent,
  describeSurface: describeSurfaceSupport,
});

function getActiveAnimController() {
  const id = activeAnimInstanceId || primaryAvatarId;
  return id ? getAnimController(id) : null;
}

function isActiveAvatarEntryActive() {
  const id = activeAnimInstanceId || primaryAvatarId;
  if (!id) return false;
  const instance = avatarInstances.get(id);
  if (instance?.entryPending) return true;
  return Boolean(
    getAnimController(id)?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY),
  );
}

function markActiveAvatarSitDisabled(ms = POST_ENTRY_SIT_COOLDOWN_MS) {
  const runtime = getActiveAvatarRuntime();
  if (!runtime) return;
  runtime.sitDisabledUntil = Math.max(
    Number(runtime.sitDisabledUntil) || 0,
    performance.now() + Math.max(0, ms),
  );
}

function isPetReactionKeepingSit(runtime = getActiveAvatarRuntime()) {
  const pet = runtime?.petReaction;
  return Boolean(pet?.preserveSit && pet.phase && pet.phase !== "idle");
}

function isActiveAvatarSitDisabled() {
  const runtime = getActiveAvatarRuntime();
  if (!runtime) return false;
  if (performance.now() < (Number(runtime.sitDisabledUntil) || 0)) return true;
  // Standing pet should not start a new sit. Seated pet must keep the seat.
  const pet = runtime.petReaction;
  if (pet && pet.phase !== "idle" && !pet.preserveSit) return true;
  return false;
}

function isActiveAvatarFallActive() {
  const id = activeAnimInstanceId || primaryAvatarId;
  if (!id) return false;
  const instance = avatarInstances.get(id);
  if (instance?.runtime?.fall) return true;
  return Boolean(
    getAnimController(id)?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL),
  );
}

function getFallContactGlobalXY(runtime = getActiveAvatarRuntime()) {
  const contact = getStandContactGlobalXY(runtime, { forAssist: false });
  if (contact) return contact;
  if (boundRig.bones?.hips && camera)
    return getAikoMateGlobalBoneXY(boundRig.bones.hips, camera);
  return null;
}

function getFallbackTaskbarForFall(instance) {
  const surfaces = listCachedSitSurfaces();
  const display = isMultiMonitorActive() ? getDisplayForAvatar(instance) : null;
  const docks = surfaces.filter((s) => {
    if (s?.type !== "taskbar") return false;
    if (!display) return true;
    if (
      s.displayId != null &&
      display.id != null &&
      String(s.displayId) === String(display.id)
    ) {
      return true;
    }
    return doesSitSurfaceOverlapDisplay(s, display);
  });
  return docks[0] || surfaces.find((s) => s?.type === "taskbar") || null;
}

function clearAvatarFall(instance = null) {
  const inst =
    instance ||
    (activeAnimInstanceId ? avatarInstances.get(activeAnimInstanceId) : null) ||
    (primaryAvatarId ? avatarInstances.get(primaryAvatarId) : null);
  if (!avatarFalling.clear(inst)) return;
  sceneAnim.releaseFall(inst.id);
  runWithAvatarInstance(inst, () => {
    boundPlayback.locked = false;
  });
}

const fallLanding = createFallLanding({
  activeInstance: () =>
    activeAnimInstanceId ? avatarInstances.get(activeAnimInstanceId) : null,
  withInstance: runWithAvatarInstance,
  ensureRuntime: (instance) =>
    (instance.runtime ||= createAvatarRuntimeState()),
  state: () => ({ model: boundRig.model, runtime: getActiveAvatarRuntime() }),
  consumable: () =>
    isConsumableActivityOwned(activeAnimInstanceId || primaryAvatarId),
  magnet: {
    instance: () =>
      (activeAnimInstanceId
        ? avatarInstances.get(activeAnimInstanceId)
        : null) || getActiveAvatarInstanceForBounds(),
    dragging: () => dragging,
    volley: isVolleyHitRootMotionActive,
    snap: snapUnplantedFallToMagnetIfNeeded,
    refresh: refreshMatchToLiveSurface,
    assist: assistAvatarFeetToStandSurface,
    lost: markSurfaceSupportLost,
    unsupported: maybeBeginUnsupportedFall,
  },
  geometry: {
    resolve: (surface) => resolveLiveSurface(surface),
    contact: getFallContactGlobalXY,
    hipContact: (runtime) =>
      boundRig.bones?.hips && camera
        ? getAikoMateGlobalBoneXY(boundRig.bones.hips, camera)
        : getFallContactGlobalXY(runtime),
    lift: getStandAssistTargetLiftPx,
  },
  stand: {
    goodScans: () => STAND_ENGAGE_GOOD_SCANS,
    key: getStandSurfaceKey,
    cacheContact: cacheStandContactOffset,
    enforce: enforceStandSurfaceRootConstraints,
    clear: clearActiveAvatarStandState,
  },
  seat: {
    disable: markActiveAvatarSitDisabled,
    select: (match) => {
      boundSeat.surface = match;
      boundSeat.intent.isSitting = true;
    },
    normalize: normalizeSittingPoseForSurface,
    claim: claimActiveAvatarSitAnimation,
    assist: assistAvatarHipToSitSurface,
  },
  motion: {
    resetY: () => {
      boundMotion.root.y.offset = 0;
      boundMotion.root.y.appliedOffset = 0;
      boundMotion.root.y.from = 0;
      boundMotion.root.y.target = 0;
      boundMotion.root.y.elapsed = 0;
      boundMotion.root.y.duration = 0;
    },
    clearYOffset: () => {
      boundMotion.root.y.offset = 0;
      boundMotion.root.y.appliedOffset = 0;
    },
    lockZ: lockAvatarLocomotionZ,
  },
  animation: {
    resetHipOrigin: () => resetHipSwingOriginFromAvatar(boundRig.model),
    idleBlend: () => {
      beginVrmaToIdleSoftBlend();
      writePoseBindBaseline(1, -2);
    },
    prepareLanding: (instance, runtime) => {
      clearActiveAvatarSitState();
      if (!runtime.standFromFall) clearActiveAvatarStandState();
      stopCurrentVRMA(true, true);
      boundPlayback.idle = null;
      boundPlayback.paused = false;
      boundPlayback.pauseUntil = 0;
      clearIdleRoamLocomotion();
      sceneAnim.releaseSpeechBody(instance.id, null);
      clearDragReleaseHipLock(instance);
    },
    claimFall: (id) => sceneAnim.claimFall(id),
    lock: () => {
      boundPlayback.locked = true;
    },
  },
  fall: {
    clear: clearAvatarFall,
    start: (instance, options) => avatarFalling.start(instance, options),
    play: playFallVrma,
  },
  persist: persistAvatarWorldPosition,
  diagnostics: {
    support: logAvatarSurfaceSupport,
    fall: logAvatarFallEvent,
    describe: describeSurfaceSupport,
  },
});

// Fall callbacks and admission are constructed earlier; resolve the owner at call time.

function finishAvatarFallOnSitOnlySurface(...args) {
  return fallLanding.sit(...args);
}
function beginStandLandingFromContact(...args) {
  return fallLanding.beginStand(...args);
}
function snapUnplantedFallToMagnetIfNeeded(...args) {
  return fallLanding.snap(...args);
}

function applyFootSurfaceMagnetAfterPose(instance = null) {
  fallLanding.afterPose(instance);
}

function playFallVrma(instance, kind, { onFinish = null } = {}) {
  avatarFalling.play(instance, kind, { onFinish });
}

function finishAvatarFall(instance) {
  return fallLanding.finish(instance);
}

const fallAdmission = createFallAdmission({
  getInstance: (id) => avatarInstances.get(id),
  withInstance: runWithAvatarInstance,
  ensureRuntime: (instance) => {
    if (!instance.runtime) instance.runtime = createAvatarRuntimeState();
    return instance.runtime;
  },
  state: () => ({
    id: activeAnimInstanceId,
    primaryId: primaryAvatarId,
    sitting: boundSeat.intent.isSitting,
    match: boundSeat.surface,
  }),
  activity: {
    volleyMotion: isVolleyHitRootMotionActive,
    rest: isAutonomousRestActive,
    dragOwner: isDragOwnerId,
    entry: (instance) =>
      Boolean(
        getAnimController(instance.id)?.hasReason(
          ANIM_LAYER.OVERRIDE,
          ANIM_REASON.ENTRY,
        ),
      ),
    consumable: isConsumableActivityOwned,
  },
  geometry: {
    contact: getFallContactGlobalXY,
    surfaces: () => listCachedSitSurfaces(),
    fallback: getFallbackTaskbarForFall,
    lift: getStandAssistTargetLiftPx,
  },
  landing: {
    mode: chooseFallLandingMode,
    sit: finishAvatarFallOnSitOnlySurface,
    stand: beginStandLandingFromContact,
  },
  prepare: (instance, runtime) => {
    clearActiveAvatarSitState();
    if (!runtime.standFromFall) clearActiveAvatarStandState();
    markActiveAvatarSitDisabled(1200);
    stopCurrentVRMA(true, true);
    boundPlayback.idle = null;
    boundPlayback.paused = false;
    boundPlayback.pauseUntil = 0;
    clearIdleRoamLocomotion();
    sceneAnim.releaseSpeechBody(instance.id, null);
    clearDragReleaseHipLock(instance);
  },
  claim: (id) => sceneAnim.claimFall(id),
  start: (instance, options) => avatarFalling.start(instance, options),
  abort: clearAvatarFall,
  activate: (instance, runtime) => {
    boundPlayback.locked = true;
    boundMotion.root.y.offset = 0;
    boundMotion.root.y.appliedOffset = 0;
    lockAvatarLocomotionZ(instance);
    runtime.surfaceSupportLost = false;
  },
  play: (instance) => playFallVrma(instance, "falling"),
  log: (instance, surface, mode, contact, remaining) =>
    logAvatarFallEvent(
      `[fall] ${instance.id} falling toward ${
        surface
          ? describeSurfaceSupport(
              {
                surface,
                seatY: surface.topY,
                aikomateX: contact.globalX,
                aikomateY: contact.globalY,
                signedVDistance: remaining,
              },
              { mode: "fall" },
            )
          : "open air (no ledge yet)"
      } mode=${mode}`,
    ),
});

function beginAvatarFallIfNeeded(instance) {
  return fallAdmission.begin(instance);
}

/** Unsupported avatars enter gravity through the same admission policy. */
function ensureAvatarSupportedOrFalling(instance) {
  return fallAdmission.ensure(
    instance ||
      avatarInstances.get(activeAnimInstanceId) ||
      avatarInstances.get(primaryAvatarId),
  );
}

function maybeBeginUnsupportedFall(instance) {
  return fallAdmission.unsupported(
    instance ||
      avatarInstances.get(activeAnimInstanceId) ||
      avatarInstances.get(primaryAvatarId),
  );
}

function markSurfaceSupportLost(runtime, reason) {
  return surfaceDiagnostics.lost(runtime, reason);
}

function tickAvatarFall(instance, dt) {
  avatarFalling.tick(instance, dt);
}

/** True when this avatar's ACTIVITY layer owns the body (reach / eat / …). */
function shouldYieldBodyToActivity(
  avatarId = activeAnimInstanceId || primaryAvatarId,
) {
  return sceneAnim.shouldYieldBodyToActivity(avatarId);
}

let primaryAvatarId = null;
/**
 * Group conversation: temporarily bind the speaking avatar as primary so lip-sync,
 * phonemes, and speech reaction timelines drive the speaker — not the focused avatar.
 * Does not write focusedAvatarId to config.
 */
let speechPerformerId = null;
/** Instance whose animation globals are currently loaded (may be a secondary during its frame update). */
let activeAnimInstanceId = null;
// Construct before top-level awaits: config IPC can arrive during bootstrap.
// Later scene owners are accessed lazily and only after start().
const avatarRosterSync = createAvatarRosterSync({
  instances: avatarInstances,
  refreshDisplays: () => refreshDisplaysCache(),
  models: {
    load: (...args) => loadAvatarInstance(...args),
    replace: (...args) => replaceAvatarInstance(...args),
    dispose: (instance) => disposeAvatarInstance(instance),
  },
  appearance: {
    show: (instance) => {
      instance.vrm.scene.visible = true;
      if (instance.vrm.scene.parent !== scene) scene.add(instance.vrm.scene);
    },
    apply: (...args) => applyAvatarInstanceLook(...args),
    refresh: (roster) => syncAllAvatarInstanceLooks(roster),
  },
  placement: {
    layout: (...args) => layoutAvatarInstances(...args),
    spawn: (options) => getVisibleAvatarSpawnPosition(options),
    apply: (...args) => applyInstanceWorldPosition(...args),
  },
  selection: {
    read: () => ({
      id: primaryAvatarId,
      model: boundRig.model,
      performerId: speechPerformerId,
      lastFocusedId: lastFocusedAvatarId,
    }),
    bind: (...args) => bindPrimaryAvatar(...args),
    unbind: () => unbindPrimaryAvatar(),
    loadStats: (id) => loadFocusedAvatarStatsAndIntimacy(id),
    setFocus: (id) => {
      lastFocusedAvatarId = id;
    },
  },
  config: {
    remember: (roster) => {
      lastKnownAvatarsList = roster;
    },
    persist: (avatars) =>
      window.electronAPI?.updateGeneralConfig?.({ avatars }),
  },
  onReady: () => frameLoop.start(),
  onJoined: (avatarId) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:avatar-joined-scene", { detail: { avatarId } }),
    ),
});
/** Instance currently using the shared drag pipeline (focused or not). */
let dragOwnerId = null;
let avatarDragMoved = false;
let avatarDragStartPointer = null;
const avatarScope = createAvatarScope({
  instances: avatarInstances,
  binding: {
    read: () => ({
      id: activeAnimInstanceId,
      model: boundRig.model,
      primaryId: primaryAvatarId,
    }),
    capture: (instance) => captureGlobalsToRuntime(instance),
    bind: (instance) => applyRuntimeToGlobals(instance),
    clear: () => {
      activeAnimInstanceId = null;
      boundRig.model = null;
      boundRig.mixer = null;
      boundRig.bones = {};
    },
  },
  syncConvention: (instance) => syncAvatarVrmConvention(instance),
  syncDragging: (instance) => {
    syncInstanceDraggingFlag(instance);
    dragging = isDragOwnerId(activeAnimInstanceId);
  },
});
/** When true, bone hit-tests skip petting side-effects (used for drag targeting). */
let suppressPettingSideEffects = false;

/** True when `avatarId` is the sole drag owner (never infer from sticky instance.dragging). */
function isDragOwnerId(avatarId) {
  return Boolean(
    dragOwnerId && avatarId && String(avatarId) === String(dragOwnerId),
  );
}

/** True when the currently bound animation globals belong to the drag owner. */
function isActiveAvatarDragOwner() {
  return isDragOwnerId(activeAnimInstanceId || primaryAvatarId);
}

/** Keep per-instance flag aligned with dragOwnerId — never copy global `dragging` across avatars. */
function syncInstanceDraggingFlag(instance) {
  if (!instance) return;
  instance.dragging = isDragOwnerId(instance.id);
}

// Standing baseline for every avatar. Avatars only sit at AVATAR_ENTRY_START_Y
// (below the visible frame) while waiting for the entry animation to raise them.
const spawnGeometry = createAvatarSpawn({
  instances: avatarInstances,
  getCamera: () => camera,
  getFocused: () => getFocusedAvatarInstance(),
  standY: AVATAR_STAND_Y,
  spawnZ: AVATAR_SPAWN_Z,
  rooms: {
    multiple: () => isMultiMonitorActive(),
    display: (instance) => getDisplayForAvatar(instance),
    rect: (display) => getDisplayClientRect(display),
    defaultRect: (instance) => getClientRectForAvatarDisplay(instance),
    bounds: (instance) => getEffectiveWalkBoundsForAvatar(instance),
    boundsForRect: (rect) => computeWorldWalkBoundsFromClientRect(rect),
    primary: () => getPrimaryDisplayCached(),
    find: (x, y) => findDisplayForGlobalPoint(x, y),
  },
  projection: {
    ready: () => Boolean(renderer),
    unproject: (...args) => screenPointToWorldOnPlane(...args),
    toGlobal: (point, target) =>
      projectWorldPointToGlobalScreenPoint(
        point,
        getWindowBoundsCached(true),
        target,
      ),
  },
});

// ShadowMaterial uses the shadow mask independently of light intensity. Keep the
// moving wall-shadow light separate so fitting it cannot alter the portrait look.
const viewerStage = createViewerStage({
  getRenderer: () => renderer,
  getCamera: () => camera,
  getInstances: () => avatarInstances,
  getQualityMode: () => qualityMode,
  getPixelRatio: () => window.devicePixelRatio || 1,
});
const getQualityPreset = viewerStage.qualityPreset;
const applyRendererQualitySettings = viewerStage.applyRendererQuality;
const applyShadowQualitySettings = viewerStage.applyShadowQuality;
const optimizeSceneMaterials = viewerStage.optimizeMaterials;
const fitShadowToViewer = viewerStage.fit;

function applyAvatarInstanceLook(instance, entry = null) {
  viewerStage.applyAvatarLook(instance, entry);
}
function syncAllAvatarInstanceLooks(entries = lastKnownAvatarsList) {
  viewerStage.syncAppearance(entries);
}
// All scene references stay lazy: startup preferences are loaded before renderer creation.
const viewerSettings = createViewerSettings({
  modes: {
    performance: {
      get: () => performanceMode,
      set: (value) => {
        performanceMode = value;
      },
    },
    quality: {
      get: () => qualityMode,
      set: (value) => {
        qualityMode = value;
      },
    },
  },
  intimacy: intimacyState,
  roster: {
    get: () => lastKnownAvatarsList,
    set: (value) => {
      lastKnownAvatarsList = value;
    },
  },
  graphics: {
    normalize: normalizeQualityLevel,
    apply: () => {
      viewerStage.resetFit();
      optimizeSceneMaterials(scene);
      onResize();
    },
    syncLooks: syncAllAvatarInstanceLooks,
    refreshHitboxes: () => {
      if (hitboxDebug.enabled) buildHitboxOverlays();
    },
  },
  captions: {
    initialize: initSpeechCaptions,
    layout: applySpeechCaptionsLayoutFromConfig,
    enabled: setSpeechCaptionsEnabled,
  },
  assist: setThighSkirtAssistSettings,
  dragMode: setDragMode,
  initStats: initAvatarStats,
  syncAvatars: syncAvatarInstancesFromConfig,
  notifyLayout: notifyRoomOverlayLayoutChanged,
  subscribe: (callback) => window.electronAPI.onJsonUpdated(callback),
});
await (window.electronAPI?.getGeneralConfig?.() || Promise.resolve({})).then(
  viewerSettings.initialize,
);

setLoveProvider(() =>
  getLovePercent(intimacyState.level, intimacyState.petProgress, petsRequired),
);

window.addEventListener("beforeunload", () => {
  viewerSettings.dispose();
  flushAvatarStats();
  boneDebugPanel.dispose();
  boneDebugAxes.dispose();
  propEditor.dispose();
  propGizmo.dispose();
  avatarFalling.dispose();
  heldProps.dispose();
  surfaceCatalog.dispose();
  displayCatalog.dispose();
  boundsDebug.dispose();
  viewport.dispose();
  backendInbound.dispose();
  viewerStage.dispose();
});

window.electronAPI.updateGeneralConfig({
  itemsInUse: [],
});

const frameFpsStartedAt = performance.now();

const canvas = document.getElementById("vtuber-canvas");
let renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: getQualityPreset().antialias,
});
let viewerProactiveTurnBusy = false;
applyAvatarRendererAppearance(renderer);

applyRendererQualitySettings();

const canvasParent = canvas?.parentElement;
const sleepZzz = createSleepZzzController();
const hitboxDebug = createHitboxOverlay({
  getParent: () => canvasParent,
  getContext: () => ({ model: boundRig.model, renderer, camera }),
  boneNames: INTERACTIVE_BONE_NAMES,
  boneMeta: computeBoneHitboxMeta,
  ensureCameraBasis,
  selectedAvatar: getDebugAvatarInstance,
  withAvatar: runWithAvatarInstance,
  ball: {
    read: () => physicsObjectState.object,
    project: worldToCanvas,
    radius: getBallCollisionRadius,
  },
  changed: () => sendViewerHitboxDebugState(true),
});

// Earlier settings/model callbacks resolve these delegates only when invoked.
function setHitboxOverlayEnabled(enabled) {
  hitboxDebug.setEnabled(enabled);
}
function buildHitboxOverlays() {
  hitboxDebug.rebuild();
}
function updateHitboxOverlays() {
  hitboxDebug.update();
}
function updateBallHitboxOverlay() {
  hitboxDebug.updateBall();
}

const boundsDebug = createBoundsOverlay({
  getParent: () => canvasParent,
  getDisplays: () =>
    isMultiMonitorActive()
      ? displayCatalog.list()
      : [getPrimaryDisplayCached()],
  getCanvasRect: getCanvasRectCached,
  getDisplayClientRect,
  getWorldWalkBounds: computeWorldWalkBoundsFromClientRect,
  getSitCornerSettings: () => sitCornerAssistSettings,
  globalPointToClientPoint,
  getWalkInset: () => MULTI_MONITOR_WALK_INSET_PX,
  onBoundsChanged: () => sendViewerHitboxDebugState(true),
  onSitCornerChanged: () => sendViewerSitCornerDebugState(true),
});
const updateBoundsOverlays = boundsDebug.update;
const setBoundsOverlayEnabled = boundsDebug.setBoundsEnabled;
const setSitCornerOverlayEnabled = boundsDebug.setSitCornerEnabled;

let homeIslandBootstrapped = false;

function ensureHomeIslandReady({ openCentered = false } = {}) {
  if (!canvasParent) return;
  const parentStyle = getComputedStyle(canvasParent);
  if (parentStyle.position === "static") {
    canvasParent.style.position = "relative";
  }
  if (homeIslandBootstrapped) {
    if (openCentered) openHomeIsland({ centered: true });
    return;
  }
  homeIslandBootstrapped = true;
  void initHomeIslandShell(canvasParent).then(() => {
    if (openCentered) openHomeIsland({ centered: true });
  });
}

function loadFocusedAvatarStatsAndIntimacy(avatarId) {
  const id = String(avatarId || "");
  if (!id) return;
  const entry = lastKnownAvatarsList.find((a) => a?.id === id) || null;
  const stats = entry?.stats || null;
  setActiveAvatarStats(id, stats);
  if (entry) {
    intimacyState.level = Math.max(
      1,
      Number(entry.intimacy) || intimacyState.level || 2,
    );
    intimacyState.petProgress = Math.max(0, Number(entry.petProgress) || 0);
  }
}

/** @deprecated Hub removed — kept as alias for intimacy/stats callers. */
function loadHubOwnerStatsAndIntimacy(avatarId) {
  loadFocusedAvatarStatsAndIntimacy(avatarId);
}

const homeHitTest = createHomeHitTest({
  parent: () => canvasParent,
  canvasRect: getCanvasRectCached,
  panelTarget: isHomeIslandPanelTarget,
  dropVisible: isHomeIslandDropZoneVisible,
  visible: isHomeIslandVisible,
  mode: getHomeIslandMode,
  dragging: () =>
    typeof window.__isHomeIslandDragging === "function" &&
    window.__isHomeIslandDragging(),
  toWindowPoint: getGlobalMouseWindowPoint,
});
function isPointerOverAvatarIslandHub(event) {
  return homeHitTest.point(event);
}
function isEventOverAvatarUi(event) {
  return homeHitTest.event(event);
}
function isMouseOverAvatarIslandHub(...args) {
  return homeHitTest.hover(...args);
}

const screenTargets = createScreenTargets({
  getContext: () => ({ model: boundRig.model, renderer, camera }),
  boneHitbox: computeBoneHitboxMeta,
  consumable: {
    active: () =>
      Boolean(physicsObjectState.object && isConsumablePhysicsActive()),
    center: getPhysicsObjectCollisionCenter,
    project: worldPointToCanvas,
    radius: getPhysicsObjectScreenRadius,
  },
});

function getAvatarScreenRect(targetVrm) {
  return screenTargets.avatar(targetVrm);
}
// Live view of the bound rig; avatar instances and runtimes retain ownership.
const avatarRig = createAvatarRigBinding({ scene: () => scene });
const boundRig = avatarRig.state;

let dragging = false;

let lastMouseX = 0;
let lastMouseY = 0;
/** Mutable view of the currently bound avatar, not shared per-avatar seat state.
 * captureGlobalsToRuntime/applyRuntimeToGlobals preserve the runtime schema and
 * swap these fields when a temporary or permanent avatar binding changes.
 */
const boundSeat = {
  intent: { isSitting: false, random: Math.floor(Math.random() * 5) },
  surface: null,
  checkTimer: 0,
  variationDeadline: 0,
  wasSitting: false,
};

/** Body behavior and reaction source for the currently bound avatar.
 * Emotion also selects authored activities; capture/restore keeps these fields
 * with each avatar's runtime when bindings change.
 */
const boundBehavior = {
  emotion: "neutral",
  reacting: false,
  source: null, // "speech" | "python" | "mic" | "turn" | null
};

/** Playback selection, locks and idle timing for the currently bound avatar.
 * Capture/restore preserves action, idle and playlist references for each runtime;
 * the animation controller remains responsible for layer and action lifetime.
 */
const boundPlayback = {
  locked: true,
  paused: false,
  pauseUntil: 0,
  action: null,
  idle: null,
  queue: [],
  locomotionFile: null,
  randomIdle: false,
};
const boundAvatarViews = createBoundAvatarViews({
  rig: boundRig,
  seat: boundSeat,
  playback: boundPlayback,
  behavior: boundBehavior,
  locomotion: boundLocomotion,
  motion: boundMotion,
});
const expressionTweens = {};
const activeBones = {};
let isClickLocked = false;

const mouthPose = { aa: 0, ih: 0, ee: 0, oh: 0, ou: 0 };

const BONE_DEBUG_STATE_INTERVAL_MS = 160;

const {
  rotations: boneRotations,
  axes: boneDebugAxes,
  panel: boneDebugPanel,
  inspector: avatarInspector,
} = createBoneDiagnostics({
  rig: boundRig,
  scene: () => scene,
  viewport: {
    camera: () => camera,
    renderer: () => renderer,
    parent: () => canvasParent,
  },
  roster: () => ({
    instances: avatarInstances,
    entries: lastKnownAvatarsList,
    primaryId: primaryAvatarId,
    activeId: activeAnimInstanceId,
  }),
  scope: runWithAvatarInstance,
  prepareTarget: ensureInstanceRuntimeSkeleton,
  projection: {
    canvasRect: getCanvasRectCached,
    toCanvas: globalMouseToCanvas,
    project: worldToCanvas,
  },
  hitboxes: {
    names: INTERACTIVE_BONE_NAMES,
    profile: () => avatarGeometry.profile(),
    meta: computeBoneHitboxMeta,
    enabled: () => hitboxDebug.enabled,
    boundsEnabled: () => boundsDebug.boundsEnabled,
    refresh: updateHitboxOverlays,
  },
  resetPoseFrame: resetPoseBufferFrameState,
  props: {
    resetVersion: () => propEditor.resetVersion(),
    send: () => sendViewerPropDebugState(true),
    reapplyBook: () => {
      if (bookHandPivotsByAvatar.size) applyLivePropAttach("book");
    },
  },
  api: () => window.electronAPI,
  interval: BONE_DEBUG_STATE_INTERVAL_MS,
});

const isMouseOverBoneDebugControls = boneDebugPanel.isMouseOver;
const isEventOverBoneDebugControls = boneDebugPanel.isEventOver;

const propGizmo = createPropGizmo({
  getContext: () => ({ renderer, camera, scene }),
  getWindowBounds: getWindowBoundsCached,
  getCursor: () => ({ x: globalMouseX, y: globalMouseY }),
  getObject: getPropGizmoObject,
  onPersist: persistPropGizmoTransform,
  onInteraction: markUserInput,
  onHoverChanged: markInteractionDirty,
});

const updatePropTransformGizmo = propGizmo.update;
const isPropGizmoHovering = propGizmo.isHovering;

const propEditor = createPropEditor({
  inspector: () => avatarInspector,
  read: () => ({
    instances: avatarInstances,
    version: boundRig.version,
    offer: consumableOffer,
    consumableKey: getActiveConsumableObjectKey(),
    object: physicsObjectState.object,
  }),
  calibration: attachCalibration,
  pivots: (id) => heldProps.pivots(id),
  syncBook: syncReadingBookAttachFrame,
  tickConsumable: tickConsumableHandsAttachment,
  scope: runWithAvatarInstance,
  spawn: (id, avatarId) =>
    id === "book"
      ? heldProps.spawn("book", avatarId, { preview: true })
      : id === "phone"
        ? spawnPhone("phone", avatarId)
        : id === "plushie"
          ? spawnPlushie(avatarId)
          : null,
  detach: (id, avatarId) => {
    if (id === "book") clearReadingBookForAvatar(avatarId);
    if (id === "phone") clearPhoneHandAttachmentsForAvatar(avatarId);
    if (id === "plushie") clearPlushieAttachmentsForAvatar(avatarId);
  },
  gizmo: () => propGizmo,
  readConsumableTransform: (object) =>
    withConsumableAttachAvatar(() =>
      consumableAttachment.readTransform(object),
    ),
  api: () => window.electronAPI,
  interval: BONE_DEBUG_STATE_INTERVAL_MS,
  onPreviewError: () => console.warn("[prop-preview] attachment failed"),
});

const microphoneIk = createMicrophoneIKController();
microphoneIk.setSettings(loadMicrophoneIkSettings());
let musicNowPlaying = false;

function setDragMode(mode) {
  dragMode = "canvas";
  boundMotion.drag.canvas.target.x = 0;
  boundMotion.drag.canvas.target.y = 0;
  boundMotion.drag.canvas.offset.x = 0;
  boundMotion.drag.canvas.offset.y = 0;
  boundMotion.drag.canvas.lastPointer = null;
  resetAlignmentState();
}

function pixelDeltaToWorldMovement(...args) {
  return avatarGeometry.pixelDeltaToWorld(...args);
}

const blinkState = createEmptyBlinkState();

const rootPlacement = createRootPlacement({
  model: () => boundRig.model,
  motion: () => boundMotion.root,
  runtime: getActiveAvatarRuntime,
  turning: {
    locked: isPostWalkTurnRootLocked,
    enforce: enforcePostWalkTurnPinnedPosition,
  },
  seated: () => boundSeat.intent.isSitting || boundSeat.surface,
  moving: () =>
    boundLocomotion.walking.shouldWalk ||
    boundLocomotion.walking.isWalking ||
    boundLocomotion.moving ||
    boundLocomotion.retreatActive,
  verticalLocked: isConsumableApproachWalkActive,
  setOrigin: (x, z) => {
    boundMotion.hipOriginX = x;
    boundMotion.hipOriginZ = z;
  },
});
const {
  setAvatarXTarget,
  commitAvatarXOffset,
  setAvatarYTarget,
  setAvatarYawTarget,
  smoothAvatarYaw,
  smoothAvatarXOffset,
  smoothAvatarY,
  smoothAvatarZOffset,
} = createAvatarRootMotionController({
  getState: () => boundMotion.root,
  getVrm: () => boundRig.model,
  isRootLocked: isPostWalkTurnRootLocked,
  canMoveVertically: () =>
    !isAvatarStandingOnSurface() || isVolleyHitRootMotionActive(),
});

const facePosePolicy = createFacePosePolicy({
  action: () => boundPlayback.action,
  runtimeMode: () => getActiveAvatarRuntime()?.vrmaFaceMode,
  model: () => boundRig.model,
  blinkState: () => blinkState,
  cornerState: () => ({ body: boundRig.bones, mouse, factor: boundRig.factor }),
  protectedLook: () => isPetSitUpperOverlayActive() || isReadingIdleActive(),
  tweens: (manager) => updateExpressionTweens(manager),
  blink: (...args) => updateBlink(...args),
});

const {
  updateExpressionTweens,
  resetIdleMouthVisemes,
  setExpressions,
  defineExpression,
  releaseSystemOwnedFace,
} = createFacialExpressions({
  getState: () => ({
    vrm: boundRig.model,
    isSpeaking,
    mouthPose,
    expressionTweens,
    blinkState,
  }),
  getFaceMode: getActiveVrmaFaceMode,
  isPettingBlocked: isConsumablePettingBlocked,
});
const { updateBlink } = createBlinkController({
  getFaceMode: getActiveVrmaFaceMode,
});

// Pose modules read the current avatar binding at call time; no avatar buffers are captured here.
const getProceduralPoseContext = () => ({ mouse, vrmFactor: boundRig.factor });
const { setFingerToIdle } = createIdleFingers({
  getContext: getProceduralPoseContext,
  writePose: (...args) => writePose(...args),
});
const playProceduralBreathing = (time) =>
  playPoseClipAdditive(
    BREATHING_CLIP,
    time,
    { priority: 100, animationId: 34 },
    BREATHING_POSES,
    6,
    1.8,
    0.5,
  );
const idlePose = createIdlePose({
  getContext: getProceduralPoseContext,
  writePose: (...args) => writePose(...args),
  isRootLocked: isPostWalkTurnRootLocked,
  hipSwing,
  playBreathing: playProceduralBreathing,
  setFingerToIdle,
  defineExpression,
});
const { posingAnimation, layingDownPosition } = createRestingPoses({
  getContext: getProceduralPoseContext,
  writePose: (...args) => writePose(...args),
  hipSwing,
  setFingerToIdle,
  defineExpression,
  playBreathing: playProceduralBreathing,
});
const { sittingAnimation } = createSeatedPoses({
  getContext: getProceduralPoseContext,
  writePose: (...args) => writePose(...args),
  getPoseBaseQuat,
  followMouse,
  setFingerToIdle,
  distanceBetweenBones,
  layingDownPosition,
  playBreathing: playProceduralBreathing,
});
const proceduralReactions = createProceduralReactions({
  getContext: getProceduralPoseContext,
  writePose: (...args) => writePose(...args),
  hipSwing,
  defineExpression,
  setFingerToIdle,
  setBlinkRhythm,
  layingDownPosition,
  authored: () => false,
  volley: playingVolley,
  walk: emotionRoamWalkingTick,
});
let currentSpeech = null;
// Body updates temporarily suppress this flag for nonperformers. Audio timing
// and scheduled mouth work belong to speechLipSync, independent of body binding.
let isSpeaking = false;
let lastSpeechAudioDuration = 0;
let speechTurnController = null;

const speechLipSync = createSpeechLipSync({
  getContext: () => ({
    speaking: isSpeaking,
    localMode: true,
    phonemes: currentSpeech,
    totalDuration: lastSpeechAudioDuration,
    playbackStarted: Boolean(speechTurnController?.isPlaybackStarted?.()),
  }),
  resolveModel: resolveSpeechLipSyncVrm,
  setSpeaking: (value) => {
    isSpeaking = value;
  },
  onStart: () => {
    for (const viseme of MOUTH_VISEMES) delete expressionTweens[viseme];
  },
  onLocalAudio: () => {
    if (speechTurnController?.isSpeechPipelineActive?.())
      beginLocalSpeechTalkativeReaction();
  },
  onAudioPlaying: onSpeechCaptionsAudioPlaying,
  onIdleFinish: finishViewerSpeechPlaybackFromHint,
  onLevel: (detail) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:speech-audio-level", { detail }),
    ),
  log: speechTurnLog,
});
const resetSpeechLipSyncClock = speechLipSync.resetAudioClock;
const resetLocalSpeechAudioTracking = speechLipSync.resetLocalTracking;
const getSpeechPlaybackElapsedSec = speechLipSync.playbackElapsed;
const ensureSpeechLipSyncLoop = speechLipSync.ensureLoop;
window.addEventListener("beforeunload", () => speechLipSync.dispose());

const frameClockStartedAt = performance.now();
let simulationTime = 0;

let mouse = new THREE.Vector2(0, 0);

const _tmpHipWorld = new THREE.Vector3();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.set(0, 1.4, 3.8);

const controls = DEBUG_CONTROLS
  ? new OrbitControls(camera, renderer.domElement)
  : null;
if (controls) {
  controls.target.set(0, 0.9, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 0.5;
  controls.maxDistance = 5;
  controls.enableRotate = false;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.mouseButtons = { LEFT: null, MIDDLE: null, RIGHT: null };
  controls.update();
}

// Subscribe after scene setup; startup preferences above use the same settings owner.
viewerSettings.listen();

/** Profiles are computed per model; refresh the derived overlays and debug state. */
function refreshAvatarHitboxes() {
  if (hitboxDebug.enabled) {
    buildHitboxOverlays();
  }
  markInteractionDirty();
  sendViewerHitboxDebugState(true);
}

viewerStage.attach(scene);

applyShadowQualitySettings();

let _frameId = 0;

let _projectionCacheVersion = 0;
const viewport = createViewportState({
  getElement: () => renderer.domElement,
  getFrame: () => _frameId,
  getApi: () => window.electronAPI,
  onBoundsChanged: () => {
    _projectionCacheVersion += 1;
    void refreshDisplaysCache();
    markInteractionDirty();
    notifyRoomOverlayLayoutChanged("window-bounds");
  },
});
const projection = createSceneProjection({
  getContext: () => ({ camera, renderer }),
  getFrame: () => _frameId,
  getPoseVersion: () => _projectionCacheVersion,
  viewport,
});
const avatarGeometry = createAvatarGeometry({
  getContext: () => ({
    body: boundRig.bones,
    camera,
    renderer,
    model: boundRig.model,
    heightMeters: Number(boundRig.sizeCm?.heightCm) / 100,
  }),
  projection,
  getCanvasRect: getCanvasRectCached,
  getVersion: () => _projectionCacheVersion,
  getFrame: () => _frameId,
});
const _tmpCameraRight = projection.right,
  _tmpCameraUp = projection.up;
let lastUserInputTime = performance.now();
const pointerInteraction = createPointerInteraction({
  ttl: INTERACTION_CACHE_TTL_MS,
  readPointer: () => ({
    bounds: getWindowBoundsCached(),
    mouse: { x: globalMouseX, y: globalMouseY },
  }),
  avatarAt: (mouse, bounds) =>
    findAvatarInstanceAtGlobalMouse(mouse, bounds, { forPetting: false }),
  dragOwner: () => dragOwnerId,
  petAvatar: (instance, mouse, bounds) =>
    runWithAvatarInstance(instance, () => {
      isMouseNearAvatar(mouse, boundRig.bones, camera, renderer, bounds);
    }),
  resetPetting: () => {
    pettingGesture.reset();
    pettingInteraction = false;
  },
  hits: {
    object: isMouseNearAnyGrabbableBall,
    tutorial: () => false,
    bones: isMouseOverBoneDebugControls,
    home: (mouse, bounds) =>
      isMouseOverAvatarIslandHub(mouse, bounds) ||
      (typeof window.__isHomeIslandDragging === "function" &&
        window.__isHomeIslandDragging()),
    gizmo: isPropGizmoHovering,
  },
});

function markUserInput() {
  lastUserInputTime = performance.now();
  markInteractionDirty();
}

function markInteractionDirty() {
  pointerInteraction.invalidate();
}

window.__markAvatarIslandInteractionDirty = markInteractionDirty;

/** Force Electron click-lock to match interaction + modal state (avoids desync after dialogs). */
function syncViewerClickLockNow() {
  if (!window.electronAPI?.setClickLock || dragging) return;
  const shouldLock = updateInteraction() || isUserErrorDialogVisible();
  isClickLocked = shouldLock;
  window.electronAPI.setClickLock(isClickLocked);
}

window.__syncViewerClickLock = syncViewerClickLockNow;
window.__getAvatarIslandHubOwnerId = () => primaryAvatarId || null;

const speechPerformer = createSpeechPerformerScene({
  roster: {
    get: (id) => avatarInstances.get(id),
    entries: () => avatarInstances.entries(),
  },
  focus: {
    current: () => ({
      id: primaryAvatarId,
      model: boundRig.model,
      lastFocusedId: lastFocusedAvatarId,
      emotion: boundBehavior.emotion,
      source: boundBehavior.source,
    }),
    bind: (instance) =>
      bindPrimaryAvatar(instance, {
        resetPosition: false,
        playEntry: false,
        lightBind: true,
      }),
    capture: captureGlobalsToRuntime,
  },
  playback: {
    isSpeaking: () => isSpeaking,
    isLipSyncPlaying: () => speechLipSync.playing,
    isComposeRecording: isComposeMicRecordingActive,
    settleMouth: settleSpeechMouthOnVrm,
  },
  onSelection: (id) => {
    speechPerformerId = id;
  },
  behavior: boundBehavior,
  bodyPlayback: boundPlayback,
  withInstance: runWithAvatarInstance,
  microphoneHeld: isUserMicHearingHoldActive,
  cancelSequence: cancelAvatarReactionSequence,
  stopClip: () => stopCurrentVRMA(true, true),
  playReactions,
  coordinator: sceneAnim,
  getController: getAnimController,
});

/** Scene-facing entry points keep callers independent of performer policy. */
function setSpeechPerformerAvatar(id, options) {
  return speechPerformer.select(id, options);
}
function startSpeechThinkingForAvatar(id) {
  setSpeechPerformerAvatar(id, { startThinking: true });
}
function startBackgroundThinkingForAvatar(id) {
  return speechPerformer.startBackground(id);
}
function noteThinkingHoldStart(id) {
  speechPerformer.noteThinking(id);
}
function clearThinkingHoldTracking(id) {
  speechPerformer.clearTracking(id);
}
function tickThinkingHoldWatchdog() {
  speechPerformer.tick();
}
function clearAvatarSpeechHoldState(id, options) {
  speechPerformer.clearHold(id, options);
}
function clearBackgroundThinkingForAvatar(id) {
  speechPerformer.clearBackground(id);
}
function clearAllBackgroundThinking(options) {
  speechPerformer.clearAll(options);
}
function clearNonSpeakerActiveSpeechHolds(id) {
  speechPerformer.clearOthers(id);
}

window.__setSpeechPerformerAvatar = setSpeechPerformerAvatar;
window.__getPrimaryAvatarId = () =>
  primaryAvatarId || speechPerformerId || null;
window.__clearSpeechPerformerAvatar = clearSpeechPerformerAvatar;
window.__startSpeechThinkingForAvatar = startSpeechThinkingForAvatar;
window.__startBackgroundThinkingForAvatar = startBackgroundThinkingForAvatar;
window.__clearBackgroundThinkingForAvatar = clearBackgroundThinkingForAvatar;
window.__clearAllBackgroundThinking = clearAllBackgroundThinking;
window.__clearAvatarSpeechHoldState = clearAvatarSpeechHoldState;
window.__hideAvatarIslandHub = closeHomeIsland;

/**
 * VRM whose mouth should receive lip-sync. Always prefer the speech performer —
 * primary/hub focus can diverge mid-turn and used to animate the silent avatar.
 */
function resolveSpeechLipSyncVrm() {
  return speechPerformer.resolveModel();
}

/** Soft-close mouth visemes on a specific VRM (or the current lip-sync target). */
function settleSpeechMouthOnVrm(targetVrm = null) {
  const mouthVrm = targetVrm || resolveSpeechLipSyncVrm();
  if (!mouthVrm?.expressionManager) return;
  for (const v of ["aa", "ih", "ee", "oh", "ou"]) {
    mouthPose[v] = 0;
    const cur = mouthVrm.expressionManager.getValue(v) ?? 0;
    mouthVrm.expressionManager.setValue(v, cur * 0.7);
  }
  mouthVrm.expressionManager.update();
}

/** Clear speaker ownership; recover saved focus only when the current primary is gone.
 * @param {{ onlyIf?: string, force?: boolean }} [opts] If onlyIf is set, clear only when that avatar is still the performer.
 */
function clearSpeechPerformerAvatar(options) {
  speechPerformer.clear(options);
}

window.addEventListener("beforeunload", () => speechPerformer.dispose());

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;

  applyRendererQualitySettings();
  applyShadowQualitySettings();
  renderer.setSize(w, h, false);
  viewport.invalidateRect();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  projection.invalidate();
  _projectionCacheVersion += 1;

  // Electron window bounds describe desktop DIPs, not the canvas
  // size. On Windows the frameless content extent can differ from setBounds;
  // overwriting it here destroys the desktop↔canvas scale needed by rooms.
  markInteractionDirty();
  fitShadowToViewer(true);
  notifyRoomOverlayLayoutChanged("resize");
}

window.addEventListener("resize", onResize);
onResize();

function handleWindowBounds(bounds) {
  viewport.setBounds(bounds);
}

function getWindowBoundsCached(force = false) {
  return viewport.getBounds(force);
}

function getCanvasRectCached(force = false) {
  return viewport.getCanvasRect(force);
}

/**
 * Electron display/window bounds are desktop DIPs, while Three.js projects
 * into the live canvas CSS rectangle. A spanning Windows window can make those
 * extents differ (especially with mixed monitor scaling), so always transform.
 */
function globalPointToClientPoint(x, y) {
  return viewport.toClient(x, y);
}

function clientPointToGlobalPoint(x, y) {
  return viewport.toGlobal(x, y);
}

function ensureCameraMatrixWorld() {
  projection.ensureMatrix();
}

function ensureCameraBasis() {
  projection.ensureBasis();
}

function getStaticIdleWalkBounds() {
  return {
    minX: -IDLE_WALK_CONFIG.xLimit,
    maxX: IDLE_WALK_CONFIG.xLimit,
    minZ: IDLE_WALK_CONFIG.zMin,
    maxZ: IDLE_WALK_CONFIG.zMax,
  };
}

/** Inset from monitor edges when confining avatars to a single display. */
const MULTI_MONITOR_WALK_INSET_PX = 0;
/** Inset from monitor edges for consumable physics walls/floor. */
const CONSUMABLE_PHYSICS_INSET_PX = 0;
const IS_MACOS = /\bMacintosh\b|\bMac OS X\b/i.test(navigator.userAgent);

const displayCatalog = createDisplayCatalog({
  getApi: () => window.electronAPI,
  onChanged: ensureAvatarHomeDisplaysAssigned,
});
const avatarRooms = createAvatarRooms({
  displays: displayCatalog,
  viewport,
  projectRoot: projectAvatarRootToGlobalScreen,
  createRuntime: createAvatarRuntimeState,
  getInstances: () => avatarInstances.values(),
  getFocused: getFocusedAvatarInstance,
  getElement: () => renderer?.domElement,
  snapSingleDisplayToCanvas: IS_MACOS,
});
const roomGeometry = createRoomGeometry({
  projectToPlane: screenPointToWorldOnPlane,
  getStaticWalkBounds: getStaticIdleWalkBounds,
  getCameraBounds: getCameraWorldBounds,
  walkInsetPx: MULTI_MONITOR_WALK_INSET_PX,
  physicsInsetPx: CONSUMABLE_PHYSICS_INSET_PX,
});
const surfaceCatalog = createSurfaceCatalog({
  getApi: () => window.electronAPI,
  getDisplays: displayCatalog.list,
  setDisplays: displayCatalog.accept,
  getPrimaryDisplay: getPrimaryDisplayCached,
  getWindowBounds: getWindowBoundsCached,
  platform: IS_MACOS ? "darwin" : "other",
});
const requestSitSurfacesRefresh = surfaceCatalog.refresh;
const listCachedSitSurfaces = surfaceCatalog.list;
const resolveLiveSurface = surfaceCatalog.resolve;

function refreshDisplaysCache(force = false) {
  return displayCatalog.refresh(force);
}
function isMultiMonitorActive() {
  return displayCatalog.isMultiMonitor();
}
function findDisplayById(id) {
  return displayCatalog.byId(id);
}
function getPrimaryDisplayCached() {
  return displayCatalog.primary();
}
function findDisplayForGlobalPoint(x, y, options) {
  return displayCatalog.nearest(x, y, options);
}
function findDisplayContainingGlobalPoint(x, y) {
  return displayCatalog.containing(x, y);
}
function getDisplayClientRect(display) {
  return avatarRooms.displayRect(display);
}

function getFocusedRoomClientRect() {
  return avatarRooms.focusedRect();
}

registerRoomOverlayProvider(() => getFocusedRoomClientRect());

function applySpeechCaptionsLayoutFromConfig(config = {}) {
  setSpeechCaptionsLayout({
    x: config.speechCaptionsX,
    y: config.speechCaptionsY,
    scale: config.speechCaptionsScale,
  });
}

function getFocusedAvatarInstance() {
  const hubId = primaryAvatarId;
  if (hubId && avatarInstances.has(hubId)) return avatarInstances.get(hubId);
  if (primaryAvatarId && avatarInstances.has(primaryAvatarId)) {
    return avatarInstances.get(primaryAvatarId);
  }
  for (const instance of avatarInstances.values()) {
    if (instance?.vrm?.scene) return instance;
  }
  return null;
}

function getActiveAvatarInstanceForBounds() {
  if (dragOwnerId && avatarInstances.has(dragOwnerId)) {
    return avatarInstances.get(dragOwnerId);
  }
  if (activeAnimInstanceId && avatarInstances.has(activeAnimInstanceId)) {
    return avatarInstances.get(activeAnimInstanceId);
  }
  return getFocusedAvatarInstance();
}

/**
 * Project the avatar root (scene origin) to global desktop pixels.
 * Lenient NDC: gap/bezel roots can sit near frustum edges; we still need a
 * room assignment from the root even if slightly outside the clip volume.
 */
function projectAvatarRootToGlobalScreen(
  instance,
  winBounds = getWindowBoundsCached(),
) {
  if (!instance?.vrm?.scene || !hasUsableWindowBounds(winBounds)) return null;
  const global = projection.nodeToGlobal(instance.vrm.scene, camera, renderer, {
    desktop: winBounds,
    round: false,
  });
  return global ? _tmpAxisScreenVec.set(global.x, global.y) : null;
}

/**
 * Room = monitor locked for this avatar (from root position).
 * Always goes through assign so walk bounds never flip-flop on live projection.
 */
function getDisplayForAvatar(instance) {
  return avatarRooms.forAvatar(instance);
}

/**
 * Lock (or re-lock) an avatar's room from its root screen position.
 * Pass force=true after a user drag so they can move between monitors.
 * Once set, never changes unless force — that is what stops mid-bezel oscillation.
 */
function assignAvatarHomeDisplayFromPosition(instance, { force = false } = {}) {
  return avatarRooms.assign(instance, { force });
}

/** Seed a locked room for every avatar that does not have one yet. */
function ensureAvatarHomeDisplaysAssigned() {
  avatarRooms.assignAll();
}

/**
 * World-space walk room for a monitor client rect at one depth.
 * Projects the screen left/right edges onto that Z plane so the corridor
 * matches the visible screen box (not a near-plane intersection that draws
 * as a much smaller rectangle).
 */
function computeWorldWalkBoundsFromClientRect(clientRect, depth = null) {
  return roomGeometry.walkBounds(clientRect, depth);
}

function getEffectiveWalkBoundsForAvatar(instance, depth = null) {
  const liveDepth = Number.isFinite(depth)
    ? depth
    : Number(instance?.vrm?.scene?.position?.z);
  if (isMultiMonitorActive()) {
    const display = getDisplayForAvatar(instance);
    const clientRect = display ? getDisplayClientRect(display) : null;
    if (!clientRect) return getStaticIdleWalkBounds();
    return computeWorldWalkBoundsFromClientRect(clientRect, liveDepth);
  }
  const clientRect =
    getClientRectForAvatarDisplay(instance) || getCanvasRectCached();
  if (clientRect?.width && clientRect?.height) {
    return computeWorldWalkBoundsFromClientRect(clientRect, liveDepth);
  }
  return getStaticIdleWalkBounds();
}

function getEffectiveWalkBoundsForWalking(instance = null, depth = null) {
  const target = instance || getActiveAvatarInstanceForBounds();
  const liveDepth = Number.isFinite(depth)
    ? depth
    : Number(target?.vrm?.scene?.position?.z);
  return getEffectiveWalkBoundsForAvatar(target, liveDepth);
}

/** Optional room correction, currently disabled.
 * Enabled correction has one owner: clamp X and top overflow only.
 * Seat and drag owners control their own roots; never lift the bottom edge.
 */
const AVATAR_ROOM_BOUNDS_MODE = "off";
/** Vertical inset from the screen top when correcting Y (bottom is not lifted). */
const AVATAR_ROOM_VERTICAL_INSET_PX = 0;
const avatarRoomBounds = createRoomBounds({
  getWalkBounds: getAvatarRoomBounds,
  getClientRect: (instance) =>
    getClientRectForAvatarDisplay(instance) || getCanvasRectCached(),
  projectToPlane: screenPointToWorldOnPlane,
  getMode: getAvatarRoomBoundsMode,
  isExempt: isAvatarRoomBoundsExempt,
  getStandY: () => AVATAR_STAND_Y,
  onXCorrected: (instance, x) => {
    if (instance.vrm === boundRig.model) boundMotion.hipOriginX = x;
  },
  verticalInsetPx: AVATAR_ROOM_VERTICAL_INSET_PX,
});

function getAvatarRoomBoundsMode() {
  return AVATAR_ROOM_BOUNDS_MODE;
}

function getAvatarRoomBounds(instance) {
  const z = Number(instance?.vrm?.scene?.position?.z);
  return getEffectiveWalkBoundsForAvatar(instance, z);
}

/** Bounds used by idle/emotion roam and walkingAnimation (screen edges at live Z). */
function getLocomotionWalkBounds(instance = null, depth = null) {
  const target = instance || getActiveAvatarInstanceForBounds();
  return getEffectiveWalkBoundsForWalking(target, depth);
}

const roomBoundsExemption = createRoomBoundsExemption({
  isDragOwner: isDragOwnerId,
  boundId: () => activeAnimInstanceId || primaryAvatarId,
  hasBoundSeat: () => boundSeat.intent.isSitting || boundSeat.surface,
});

function isAvatarRoomBoundsExempt(instance) {
  return roomBoundsExemption(instance);
}

/**
 * Central entry for room enforcement — the only OOB correction path.
 * @param {"frame"|"recovery"|"snap"} _reason
 */
function enforceAvatarRoomBounds(instance, _reason = "frame") {
  return avatarRoomBounds.enforce(instance);
}

/** Frame adapter for the configured room owner, including disabled/exempt policy. */
function confineAvatarRootToLockedRoom(instance) {
  return enforceAvatarRoomBounds(instance, "frame");
}

function getClientRectForAvatarDisplay(instance) {
  return avatarRooms.clientRect(instance);
}

const propRoomMembership = createPropRoomMembership({
  multiMonitor: isMultiMonitorActive,
  object: () => physicsObjectState.object,
  consumable: isConsumablePhysicsActive,
  offer: consumableOffer,
  currentRoom: getPhysicsObjectRoomDisplay,
  displays: {
    primary: getPrimaryDisplayCached,
    containing: findDisplayContainingGlobalPoint,
  },
  avatars: {
    focused: getFocusedAvatarInstance,
    all: () => avatarInstances.values(),
    display: getDisplayForAvatar,
  },
  box: getPhysicsObjectWorldBox,
  project: (point, out) =>
    projectWorldPointToGlobalScreenPoint(point, getWindowBoundsCached(), out),
  activeKey: () => physicsObjectState.key,
  activateOffer: activateConsumableOffer,
  startVolley: startVolleyRally,
});

const physicsObjectRoom = createPhysicsObjectRoom({
  object: () => physicsObjectState.object,
  ready: () => Boolean(camera && renderer),
  roomId: () => propRoomMembership.id,
  multiMonitor: isMultiMonitorActive,
  consumable: isConsumablePhysicsActive,
  setHomeDisplay: (id) => {
    consumableOffer.homeDisplayId = id;
  },
  box: getPhysicsObjectWorldBox,
  project: worldPointToCanvas,
  canvasRect: getCanvasRectCached,
  displays: {
    byId: findDisplayById,
    primary: getPrimaryDisplayCached,
    rect: getDisplayClientRect,
  },
  geometry: roomGeometry,
  insetPx: CONSUMABLE_PHYSICS_INSET_PX,
});

function getPhysicsObjectRoomDisplay() {
  return physicsObjectRoom.display();
}

function getBallWorldBounds(depth = 0, screenClientX = null) {
  return physicsObjectRoom.bounds(depth, screenClientX);
}

function getViewBoundsForPhysicsObject() {
  return physicsObjectRoom.viewBounds();
}

function projectWorldPointToGlobalScreenPoint(point, bounds, out) {
  if (!hasUsableWindowBounds(bounds)) return null;
  const result = projection.worldToGlobal(point, camera, renderer, {
    desktop: bounds,
    depthClip: true,
    round: false,
  });
  return result ? out.set(result.x, result.y) : null;
}

const boundaryRecovery = createBoundaryRecovery({
  getContext: () => ({
    ready: Boolean(camera && renderer),
    camera,
    rect: getCanvasRectCached(),
    size: boundMotion.depth.size,
    instance: getActiveAvatarInstanceForBounds(),
    multiMonitor: isMultiMonitorActive(),
  }),
  getBounds: getEffectiveWalkBoundsForAvatar,
  lockRoom: (instance) =>
    assignAvatarHomeDisplayFromPosition(instance, { force: false }),
  unproject: screenPointToWorldOnPlane,
  getCameraRight: () => {
    ensureCameraBasis();
    return _tmpCameraRight;
  },
  getHipWorld: (pos) =>
    boundRig.bones?.hips
      ? boundRig.bones.hips.getWorldPosition(_tmpHipWorld)
      : _tmpHipWorld.set(pos.x, (pos.y || 0) + 0.85, pos.z),
});

/**
 * Legacy walk-back hook — room ownership is immediate clamp only.
 * Kept so idle ticks still call the single owner.
 */
function maybeQueueWalkAwayFromWindowBoundary(_body) {
  const instance = getActiveAvatarInstanceForBounds();
  enforceAvatarRoomBounds(instance, "frame");
}

function getAvatarBoundaryLogState() {
  return boundaryRecovery.describe(boundRig.model?.scene?.position);
}

function logAvatarWalk(...args) {
  animationDiagnostics.walk(...args);
}

const boundaryRetreat = createBoundaryRetreat({
  rig: boundRig,
  locomotion: boundLocomotion,
  instances: avatarInstances,
  activeId: () => activeAnimInstanceId,
  primaryId: () => primaryAvatarId,
  clearDragPin: clearDragReleaseHipLock,
  resetSway: resetHipSwingOriginFromAvatar,
  persist: persistAvatarWorldPosition,
  cooldownMs: AVATAR_BOUNDARY_COOLDOWN_MS,
  suppressIdleMs: AVATAR_BOUNDARY_IDLE_SUPPRESS_MS,
});

function finishBoundaryRetreatRecovery(now = performance.now()) {
  return boundaryRetreat.finish(now);
}

/** Reject idle roam targets that head back toward the edge we just escaped. */
function isIdleWalkTargetAllowed(tx, tz) {
  return boundaryRetreat.allowsTarget(tx, tz);
}

// Helpers

function getScreenPosition(...args) {
  return projection.getScreenPosition(...args);
}
// electron global mouse tracking (throttled to rAF)
let globalMouseX = -1;
let globalMouseY = -1;
let globalMouseScale = 1;
const framePolicy = createFramePolicy({
  mode: () => performanceMode,
  read: () => ({
    dragging,
    ballGrabbed: physicsObjectState.grabbed,
    ballInFlight: physicsObjectState.inFlight,
    isSpeaking,
    IsReacting: boundBehavior.reacting,
    currentAction: boundPlayback.action,
    walking: boundLocomotion.walking.isWalking,
    walkPending: boundLocomotion.walking.shouldWalk,
    gizmoDragging: propGizmo.controls?.dragging,
    lastInput: lastUserInputTime,
  }),
  api: () => window.electronAPI,
});

function getEffectivePerformanceMode() {
  return framePolicy.effectiveMode();
}
function isRendererActive(now = performance.now()) {
  return framePolicy.active(now);
}
function getTargetFps(isActive) {
  return framePolicy.targetFps(isActive);
}
function syncTrackingActivity(force = false) {
  framePolicy.syncTracking(force);
}

const pointerTracking = createPointerTracking({
  mac: IS_MACOS,
  viewport: () => ({
    width: window.innerWidth,
    height: window.innerHeight,
    scale: window.devicePixelRatio,
  }),
  readPointer: () => ({
    x: globalMouseX,
    y: globalMouseY,
    scale: globalMouseScale,
  }),
  writePointer: (point) => {
    globalMouseX = point.x;
    globalMouseY = point.y;
    if (point.scale !== undefined) globalMouseScale = point.scale;
  },
  writeWindowPoint: (point) => {
    lastMouseX = point.x;
    lastMouseY = point.y;
  },
  writeGaze: (point) => {
    mouse.x = point.x;
    mouse.y = point.y;
  },
  bounds: getWindowBoundsCached,
  canvasRect: getCanvasRectCached,
  context: () => ({
    model: boundRig.model,
    head: boundRig.bones?.head,
    renderer,
    camera,
  }),
  projectHead: getScreenPosition,
  markInput: markUserInput,
  hasBridge: () => Boolean(window.electronAPI),
});

const avatarHitTesting = createAvatarHitTesting({
  toWindow: getGlobalMouseWindowPoint,
  canvasRect: getCanvasRectCached,
  canvasSize: () => ({
    width: renderer?.domElement?.clientWidth,
    height: renderer?.domElement?.clientHeight,
  }),
  ensureCamera: ensureCameraMatrixWorld,
  names: INTERACTIVE_BONE_NAMES,
  metadata: computeBoneHitboxMeta,
  petting: {
    suppressed: () => suppressPettingSideEffects,
    blocked: () =>
      volleyPlaySession || dragging || isConsumablePettingBlocked(),
    hit: (point) => {
      pettingInteraction = true;
      updatePetting(point, true);
    },
    clear: () => {
      pettingGesture.reset();
      pettingInteraction = false;
    },
  },
});

const canvasPointer = createCanvasPointer({
  toCanvas: globalMouseToCanvas,
  toWindow: getGlobalMouseWindowPoint,
  tracked: getTrackedGlobalMouse,
  bounds: getWindowBoundsCached,
  projectBone: projectBoneToScreen,
});

function getGlobalMouseWindowPoint(...args) {
  return pointerTracking.windowPoint(...args);
}
function getGlobalMouseDesktopPoint(point) {
  return pointerTracking.desktopPoint(point);
}
function handleGlobalMouse(point) {
  pointerTracking.native(point);
}
function getTrackedGlobalMouse() {
  return pointerTracking.tracked();
}
function updateMouseStateFromEvent(event) {
  pointerTracking.dom(event);
}

const nativeTracking = createNativeTracking({
  api: () => window.electronAPI,
  displays: {
    accept: (list) => displayCatalog.accept(list),
    refresh: refreshDisplaysCache,
  },
  initialBounds: (current) => viewport.initializeBounds(current),
  bounds: handleWindowBounds,
  mouse: handleGlobalMouse,
});
nativeTracking.bind();

/**
 * World AABB from viewport edges at a world Z depth (single-monitor / fallback).
 * Samples screen corners via ray–plane intersection — never unproject() with world Z as NDC z.
 */
function getViewportPhysicsBoundsAtDepth(depth, screenClientX = null) {
  return roomGeometry.viewportBounds(
    getCanvasRectCached(),
    depth,
    screenClientX,
  );
}

function getCameraWorldBounds(depth = 0, screenClientX = null) {
  return getViewportPhysicsBoundsAtDepth(depth, screenClientX);
}

const vrmaRepository = createVrmaClipRepository();

const vrmaPlayer = createVrmaPlayer({
  getPublishedInstance: (id) => avatarInstances.get(id),
  withInstance: runWithAvatarInstance,
  loadClip: (path, instance) =>
    vrmaRepository.load(path, {
      vrm: instance.vrm,
      id: instance.id,
      path: instance.avatarPath,
    }),
  getAction: (instance) =>
    runWithAvatarInstance(instance, () => boundPlayback.action),
  setAction: (instance, action) =>
    runWithAvatarInstance(instance, () => {
      boundPlayback.action = action;
    }),
  getOverlay: (id) => readingOverlayByAvatar.get(id),
  setOverlay: (id, overlay) => readingOverlayByAvatar.set(id, overlay),
  prepareIncoming: (instance, options) =>
    runWithAvatarInstance(instance, () => {
      prepareIncomingVrmaSideEffects(
        {
          preserveLocomotion:
            options.mode === "loop" && options.rootMotion === "suppress",
          preserveReadingOverlay: Boolean(options.preserveReadingOverlay),
        },
        instance.id,
      );
      clearVrmaToIdleSoftBlend();
    }),
  onPrepared: (instance, path, options) => {
    if (!instance.runtime) instance.runtime = createAvatarRuntimeState();
    instance.runtime.vrmaFaceMode = resolveVrmaFaceMode(path, options.face);
  },
  onActivated: (instance) =>
    runWithAvatarInstance(instance, () => {
      if (instance.runtime?.vrmaFaceMode === VRMA_FACE_MODE.CLIP) {
        releaseSystemOwnedFace(instance.vrm?.expressionManager);
        syncLookAtForFaceMode();
      }
    }),
  onCompleted: (instance) =>
    runWithAvatarInstance(instance, () => {
      if (instance.runtime) instance.runtime.vrmaFaceMode = null;
      beginVrmaToIdleSoftBlend();
      writePoseBindBaseline(1, -2);
      boundPlayback.paused = true;
      boundPlayback.pauseUntil = performance.now() + 2000;
    }),
  refreshOriginals: (instance, action) => {
    if (!isReadingVrmaAction(action))
      refreshMixerOriginalStatesFromCurrentPose(instance.mixer);
  },
  shouldStartImmediately: (instance) => {
    const controller = getAnimController(instance.id);
    return (
      controller?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY) ||
      controller?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL)
    );
  },
});
const bumpVrmaPlayEpoch = vrmaPlayer.bump;
const getVrmaPlayEpoch = vrmaPlayer.epoch;
window.addEventListener("beforeunload", () => vrmaPlayer.dispose());

const speechIdleSettle = createSpeechIdleSettle({
  instances: avatarInstances,
  activeId: () => activeAnimInstanceId || primaryAvatarId,
  patch: (value) => {
    if ("locked" in value) boundPlayback.locked = value.locked;
    if ("idle" in value) boundPlayback.idle = value.idle;
    if ("pause" in value) boundPlayback.paused = value.pause;
    if ("pauseEnd" in value) boundPlayback.pauseUntil = value.pauseEnd;
    if ("nextWalk" in value) boundLocomotion.idleNextCheck = value.nextWalk;
    if ("queue" in value) boundPlayback.queue = value.queue;
  },
  delay: () =>
    randomBetween(IDLE_WALK_CONFIG.delayMin, IDLE_WALK_CONFIG.delayMax),
  background: (id) => speechPerformer.hasBackground(id),
  thinking: (id) => speechPerformer.hasThinking(id),
  now: () => performance.now(),
});

/** Drop cached VRMA clips for an avatar id (must run on dispose / model swap). */
function invalidateVrmaClipCacheForAvatar(avatarId) {
  const id = String(avatarId || "").trim();
  if (!id) return;
  vrmaRepository.invalidateAvatar(id);
  vrmaPlayer.invalidate(id);
}

function stopVrmaActionsFadingOut(
  avatarId = activeAnimInstanceId || primaryAvatarId,
) {
  vrmaPlayer.stopFades(String(avatarId || "").trim());
}

const vrmaTransitions = createVrmaTransitions({
  read: () => ({
    id: activeAnimInstanceId || primaryAvatarId,
    action: boundPlayback.action,
    mixer: boundRig.mixer,
    idle: boundPlayback.idle,
    queue: boundPlayback.queue,
  }),
  write: {
    clearLocomotion: () => {
      boundPlayback.locomotionFile = null;
    },
    action: (value) => {
      boundPlayback.action = value;
    },
    idle: (value) => {
      boundPlayback.idle = value;
    },
    unlock: () => {
      boundPlayback.locked = false;
    },
    pause: (value, until) => {
      boundPlayback.paused = value;
      if (until !== undefined) boundPlayback.pauseUntil = until;
    },
  },
  runtime: () => getActiveAvatarRuntime(),
  instance: (id) => avatarInstances.get(id),
  player: {
    bump: (id) => bumpVrmaPlayEpoch(id),
    stopFades: stopVrmaActionsFadingOut,
    cancelPrimary: (instance) => vrmaPlayer.cancelPrimary(instance),
    releaseAfter: (...args) => vrmaPlayer.releaseAfter(...args),
  },
  stopReading: stopReadingIdleForAvatar,
  isReading: isReadingVrmaAction,
  refreshOriginals: refreshMixerOriginalStatesFromCurrentPose,
  clearIdleProps: () => {
    removePhoneForActiveAvatar();
    removePlushieForActiveAvatar();
    removeBookForActiveAvatar();
  },
  pose: { baseline: writePoseBindBaseline },
  blend: {
    read: () => ({
      softUntil: boundMotion.idleBlendUntil,
      edgeUntil: consumableClipEdgeSoftBlendUntilMs,
      emotion: boundBehavior.emotion,
    }),
    soft: (until) => {
      boundMotion.idleBlendUntil = until;
    },
    edge: (until) => {
      consumableClipEdgeSoftBlendUntilMs = until;
    },
  },
});

function prepareIncomingVrmaSideEffects(...args) {
  vrmaTransitions.prepare(...args);
}

/**
 * Three.js AnimationMixer saves each track's "original" bone pose only when an
 * action first activates. If that happens while dragging, fadeOut/stop will
 * blend/restore back toward the drag pose — so VRMA→idle looks like
 * VRMA→dragging→idle. Re-capture originals from the live skeleton first.
 */
function refreshMixerOriginalStatesFromCurrentPose(
  ownerMixer = boundRig.mixer,
) {
  if (!ownerMixer) return;
  const bindings = ownerMixer._bindings;
  const nActive = ownerMixer._nActiveBindings | 0;
  if (!bindings || nActive <= 0) return;
  for (let i = 0; i < nActive; i++) {
    bindings[i]?.saveOriginalState?.();
  }
}

function clearVrmaToIdleSoftBlend() {
  vrmaTransitions.clearBlend();
}
function isVrmaToIdleSoftBlendActive() {
  return vrmaTransitions.blending();
}
function beginVrmaToIdleSoftBlend() {
  vrmaTransitions.beginBlend();
}
function beginConsumableClipEdgeSoftBlend() {
  vrmaTransitions.beginMealEdge();
}
function getPoseBlendSpeed() {
  return vrmaTransitions.speed();
}

/**
 * Seed bind/rest for every pose-buffer bone at low priority.
 * Handmade writers that follow overwrite what they own; bones they omit
 * (chest/upperChest after VRMA, etc.) settle instead of keeping the VRMA twist.
 */
function writePoseBindBaseline(priority = 1, animationId = -2) {
  for (const boneName in boundMotion.pose) {
    const slot = boundMotion.pose[boneName];
    if (!slot?.base) continue;
    writePose(boneName, slot.base, { weight: 1, priority, animationId });
  }
}

function isReadingVrmaAction(action) {
  const path = action?.aikomateVrmaPath;
  return Boolean(
    path &&
    (path === getVrmaUrl(READING_ANIMATIONS.going) ||
      path === getVrmaUrl(READING_ANIMATIONS.reading)),
  );
}

function playVRMA(
  path,
  startTime = 0,
  endTime = null,
  onStart = null,
  onFinish = null,
  options = {},
) {
  const instance = avatarInstances.get(activeAnimInstanceId || primaryAvatarId);
  return vrmaPlayer.play(instance, {
    path,
    startTime,
    endTime,
    onStart,
    onFinish,
    onCancel: options.onCancel,
    options,
  });
}

const vrmaPreview = createVrmaPreview({
  focused: () => avatarInstances.get(primaryAvatarId || activeAnimInstanceId),
  published: (id) => avatarInstances.get(id),
  resolveUrl: resolveAvatarUrlForLoader,
  withInstance: runWithAvatarInstance,
  epoch: getVrmaPlayEpoch,
  snapshot: (instance) => vrmaPlayer.snapshot(instance),
  invalidate: (url, instance) => vrmaRepository.invalidateClip(url, instance),
  prepare: () => {
    stopCurrentVRMA(true, true);
    boundPlayback.locked = true;
  },
  play: (url, callbacks) =>
    playVRMA(url, 0, null, callbacks.onStart, callbacks.onFinish, {
      onCancel: callbacks.onCancel,
    }),
  stop: () => stopCurrentVRMA(true, true),
  lock: (value) => {
    boundPlayback.locked = value;
  },
  idle: () => {
    boundPlayback.paused = true;
    boundPlayback.pauseUntil = performance.now() + 800;
  },
  stopSpeech: () => forceStopAvatarSpeech?.({ reason: "vrma_preview" }),
});
window.addEventListener("beforeunload", () => vrmaPreview.dispose());

function previewVrmaOnFocusedAvatar(filePath) {
  return vrmaPreview.preview(filePath);
}

window.__previewVrmaOnFocusedAvatar = previewVrmaOnFocusedAvatar;

function stopCurrentVRMA(...args) {
  vrmaTransitions.stop(...args);
}

// we track if the viewer was already initialized
let viewerInitialized = false;

function detectVRMVersionFromGLTF(gltf) {
  return detectVrmVersion(gltf);
}
function getAvatarForwardYaw(version = boundRig.version) {
  return vrmForwardYaw(version);
}
function getAvatarSleepYaw(version = boundRig.version) {
  return vrmSleepYaw(version);
}
function getVrmSizeInCm(model) {
  return measureVrmInCentimeters(model);
}

const disposeModelResources = createModelDisposer({
  instances: () => avatarInstances.values(),
  forget: {
    bones: (model) => boneRotations.forget(model),
    gaze: (model) => gaze.forget(model),
    sway: (model) => hipSway.forget(model),
  },
  releaseMusic: (instance) =>
    instance.animController?.release(ANIM_LAYER.IDLE, ANIM_REASON.MUSIC_DANCE),
  legacy: { microphone: () => microphoneIk, stopMusic: stopMusicDance },
  unbind: unbindThighSkirtAssist,
  remove: (model) => scene.remove(model.scene),
  deepDispose: (model) => VRMUtils.deepDispose(model.scene),
  logger: console,
});
function disposeVrmInstance(model) {
  disposeModelResources(model);
}

const modelAssistance = createModelAssistance({
  instances: avatarInstances,
  current: () => ({
    model: boundRig.model,
    activeId: activeAnimInstanceId,
    primaryId: primaryAvatarId,
  }),
  scene: () => scene,
  version: () => boundRig.version,
  microphone: microphoneIk,
  createMicrophone: createMicrophoneIKController,
  sanitizeSettings: sanitizeMicrophoneIkSettings,
  bindSkirt: bindThighSkirtAssist,
  logger: console,
});
function ensureInstanceMicrophoneIk(instance) {
  return modelAssistance.ensure(instance);
}
function bindAvatarThighSkirtAssist(model, options) {
  modelAssistance.bind(model, options);
}

const musicPolicy = createMusicPolicy({
  read: () => ({
    model: boundRig.model,
    dragging,
    speaking: isSpeaking,
    lipSync: speechLipSync.playing,
    sitting: boundSeat.intent?.isSitting,
    consumable: consumableOffer?.active,
    volley: volleyRally?.active,
    chasing: boundMotion.chasing,
  }),
  dragOwner: () => isActiveAvatarDragOwner?.(),
  controller: () => {
    const id = activeAnimInstanceId || primaryAvatarId;
    return id ? getAnimController(id) : getActiveAnimController?.();
  },
  playing: () => musicNowPlaying,
  energy: () => getAvatarEnergyLevel(activeAnimInstanceId || primaryAvatarId),
  asleep: shouldForceSleepFromEnergy,
  danceActive: isMusicDanceActive,
  idle: () => boundPlayback.idle,
  action: () => boundPlayback.action,
  clipUrl: () => getVrmaUrl(getActiveAvatarRuntime()?.musicDanceFile),
  catalog: {
    list: listMusicDanceAnimationFiles,
    has: () => false,
  },
});

function listAvailableMusicDanceFiles() {
  return musicPolicy.files();
}

function wantsMusicDance() {
  return musicPolicy.wantsDance();
}
function wantsMicrophoneIk() {
  return musicPolicy.wantsMicrophone();
}

function ensureMicrophoneIkForCurrentVrm() {
  return modelAssistance.current();
}

function isMusicDanceActive() {
  return Boolean(getActiveAvatarRuntime()?.musicDanceActive);
}

function stopMusicDance(options) {
  return musicDance.stop(
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    options,
  );
}

function stopAllMusicDanceAndMics() {
  for (const instance of avatarInstances.values()) {
    if (!instance?.vrm) continue;
    runWithAvatarInstance(instance, () => {
      if (isMusicDanceActive() || boundPlayback.idle?.musicDance)
        stopMusicDance();
      const ik = ensureInstanceMicrophoneIk(instance);
      if (ik?.enabled) ik.setEnabled(false);
    });
  }
  if (microphoneIk.enabled) {
    microphoneIk.setEnabled(false);
  }
}

function tickMusicDance(_deltaTime, time) {
  return musicDance.tick(
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    time,
  );
}

function tickMicrophoneIk(step) {
  const ik = ensureMicrophoneIkForCurrentVrm();
  if (!ik) return;
  const enable = wantsMicrophoneIk();
  ik.setEnabled(enable);
  if (enable) {
    boundRig.model.scene?.updateMatrixWorld?.(true);
    ik.update(step);
  }
  sendViewerIkDebugState();
}

const microphoneCalibration = createMicrophoneCalibration({
  read: () => ({
    ik: microphoneIk,
    version: boundRig.version,
    musicPlaying: musicNowPlaying,
    danceActive: isMusicDanceActive(),
  }),
  instances: () => avatarInstances.values(),
  api: () => window.electronAPI,
  interval: BONE_DEBUG_STATE_INTERVAL_MS,
});
const seatCalibration = createSeatCalibration({
  settings: {
    read: () => sitCornerAssistSettings,
    write: (value) => {
      sitCornerAssistSettings = value;
    },
  },
  displays: { refresh: refreshDisplaysCache, list: displayCatalog.list },
  overlays: { read: () => boundsDebug, update: updateBoundsOverlays },
  api: () => window.electronAPI,
  interval: BONE_DEBUG_STATE_INTERVAL_MS,
});
window.addEventListener("beforeunload", () => {
  microphoneCalibration.dispose();
  seatCalibration.dispose();
});

function sendViewerIkDebugState(force = false) {
  microphoneCalibration.send(force);
}
function applyViewerIkDebugSettings(payload) {
  microphoneCalibration.apply(payload);
}

function sendViewerSitCornerDebugState(force = false) {
  seatCalibration.send(force);
}
function applyViewerSitCornerDebugSettings(payload) {
  seatCalibration.apply(payload);
}

function purgeRendererAfterSceneUnload() {
  if (!renderer) return;
  renderer.renderLists?.dispose?.();
}

// --- Multi-avatar instances (load once, focus by rebinding) ---

const avatarNeeds = createAvatarNeeds({
  roster: {
    read: () => lastKnownAvatarsList,
    write: (value) => {
      lastKnownAvatarsList = value;
    },
  },
  active: {
    id: getActiveAvatarStatsId,
    values: getAvatarStatValues,
    addEnergy: addActiveEnergy,
  },
  recoveryAmount: sleepEnergyRecoveryAmount,
  publish: (detail) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:avatar-needs-updated", { detail }),
    ),
  persist: (avatars) => window.electronAPI?.updateGeneralConfig?.({ avatars }),
});

function getAvatarEnergyLevel(avatarId) {
  return avatarNeeds.energy(avatarId);
}
function patchRosterNeedStats(...args) {
  avatarNeeds.patch(...args);
}
function recoverSleepingAvatarEnergy(...args) {
  avatarNeeds.recover(...args);
}

const seatedPose = createSeatedPosePolicy({
  activeInstance: () =>
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
  activeId: () => activeAnimInstanceId || primaryAvatarId,
  runtime: getActiveAvatarRuntime,
  dragging: () => dragging,
  reading: isReadingIdleActive,
  restClips: AUTONOMOUS_REST,
  url: getVrmaUrl,
  play: (url, options) => playVRMA(url, 0, null, null, null, options),
  mirror: shouldLateralMirrorClip,
  applyPose: sittingAnimation,
});

function resolvePetSitClip(instance) {
  return seatedPose.resolveClip(instance);
}
function playSitClipForPetLayer(instance, options) {
  return seatedPose.playClip(instance, options);
}
function isPetSitUpperOverlayActive(instance = null) {
  return seatedPose.petOverlay(instance);
}
function wantsCornerSitMouseLook(instance = null) {
  return seatedPose.wantsMouseLook(instance);
}
function applyCornerSitMouseLook(time) {
  facePosePolicy.cornerSit(time);
}
function setLookAtSuppressedForPetSit(enabled) {
  facePosePolicy.suppressPetSit(enabled);
}
function applySittingAnimation(...args) {
  seatedPose.apply(...args);
}

function captureGlobalsToRuntime(instance) {
  if (!instance) return;
  if (!instance.runtime) instance.runtime = createAvatarRuntimeState();
  captureAvatarRuntime(instance.runtime, {
    ...boundAvatarViews.capture(),
    expressionTweens,
    activeBones,
    blinkState,
  });
  // Drag belongs to dragOwnerId, never to the avatar bound before this one.
  syncInstanceDraggingFlag(instance);
}

function applyRuntimeToGlobals(instance) {
  if (!instance?.vrm) return;
  if (!instance.runtime) instance.runtime = createAvatarRuntimeState();
  const rt = instance.runtime;

  boundRig.model = instance.vrm;
  boundRig.mixer = instance.mixer;
  syncAvatarVrmConvention(instance);
  activeAnimInstanceId = instance.id;

  const state = readAvatarRuntime(rt, {
    depth: boundRig.model.scene.position.z,
    minDepth: AVATAR_DEPTH_MIN,
    maxDepth: AVATAR_DEPTH_MAX,
  });
  boundAvatarViews.restore(state);
  copyObjectMap(expressionTweens, rt.expressionTweens);
  copyObjectMap(activeBones, rt.activeBones);
  Object.assign(blinkState, rt.blinkState || createEmptyBlinkState());
  // Global dragging follows dragOwnerId for THIS avatar only.
  dragging = isDragOwnerId(instance.id);
  syncInstanceDraggingFlag(instance);
  ensureInstanceLookAt(instance);
  boundRig.lookTarget = instance.lookTarget || boundRig.lookTarget;
}

function ensureInstanceLookAt(instance) {
  avatarRig.ensureLookAt(instance);
}

/** Mouse pitch/yaw relative to the currently active avatar's head (not the focused one). */
function refreshMouseRelativeToActiveAvatar() {
  if (!boundRig.model || !boundRig.bones?.head || !camera || !renderer) return;
  const canvasRect = getCanvasRectCached();
  const canvasWidth =
    canvasRect?.width ?? renderer.domElement?.clientWidth ?? 1;
  const canvasHeight =
    canvasRect?.height ?? renderer.domElement?.clientHeight ?? 1;
  const headScreen = getScreenPosition(boundRig.bones.head, camera, renderer);
  const n = normalizeRelativeToPoint(
    lastMouseX,
    lastMouseY,
    canvasWidth || 1,
    canvasHeight || 1,
    headScreen.x,
    headScreen.y,
  );
  mouse.x = n.x;
  mouse.y = n.y - 0.08;
}

function refreshAvatarDepthSize() {
  avatarDepth.refreshSize();
}

/** Fixed-step drag simulation for a non-focused drag owner (keeps focused avatar animating). */
function simulateSecondaryDragStep(step, simTime) {
  secondaryPipeline.dragStep(step, simTime);
}

function ensureInstanceRuntimeSkeleton(instance) {
  if (!instance?.vrm) return;
  ensureInstanceLookAt(instance);
  initializeAvatarSkeleton(instance);
}

function runWithAvatarInstance(instance, callback) {
  return avatarScope.run(instance, callback);
}

function isAvatarConfigPositionInWalkRoom(instance, position) {
  return spawnGeometry.contains(instance, position);
}
function clampConfigPosToWalkRoom(instance, position) {
  return spawnGeometry.clamp(instance, position);
}
function resolveAvatarSlotOffsets(...args) {
  return spawnGeometry.slot(...args);
}

// Entry timers and root movement retain the exact instance, rather than whichever
// avatar happens to be bound when their asynchronous callbacks run.
const entryRise = createAvatarVerticalMotion({
  getPublishedInstance: (id) => avatarInstances.get(id),
  isLocked: (instance) => {
    const turn = instance.runtime?.faceTurn;
    return (
      Boolean(turn?.pinnedBase) ||
      Boolean(turn?.phase && turn.phase !== FACE_TURN_PHASE.IDLE)
    );
  },
});
const entryAnimations = createAvatarEntryController({
  getPublishedInstance: (id) => avatarInstances.get(id),
  isClaimed: (instance) =>
    getAnimController(instance.id)?.hasReason(
      ANIM_LAYER.OVERRIDE,
      ANIM_REASON.ENTRY,
    ),
  cancelMotion: (model) => entryRise.cancel(model),
  notifyStarted: notifyEntryAnimationStarted,
  notifyFinished: notifyEntryAnimationFinished,
  begin: (instance, presentation) =>
    runWithAvatarInstance(instance, () => {
      stopCurrentVRMA(true, true);
      sceneAnim.claimEntry(instance.id);
      setExpressions(
        boundRig.model.expressionManager,
        presentation.expressions,
        2,
      );
      boundPlayback.locked = true;
      entryRise.start(
        instance,
        AVATAR_STAND_Y + (Number(instance.offsetY) || 0),
        presentation.riseSeconds,
      );
    }),
  play: (instance, callbacks, presentation) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(
        getVrmaUrl(presentation.file),
        presentation.clipStart,
        null,
        callbacks.started,
        callbacks.finished,
      );
      return getVrmaPlayEpoch(instance.id);
    }),
  playbackState: (instance) =>
    runWithAvatarInstance(instance, () => {
      const isEntry =
        boundPlayback.action?.aikomateVrmaPath ===
        getVrmaUrl(ENTRY_PRESENTATION.file);
      // A paused action before its last frame is still owned playback. A clamped
      // final frame is completion, including when the mixer callback was lost.
      const pausedBeforeEnd =
        boundPlayback.action &&
        boundPlayback.action.time <
          boundPlayback.action.getClip().duration - 0.001 &&
        (boundPlayback.action.paused ||
          boundPlayback.action.getEffectiveTimeScale() === 0);
      return {
        token: getVrmaPlayEpoch(instance.id),
        active: Boolean(
          isEntry &&
          boundPlayback.action.enabled &&
          (boundPlayback.action.isRunning() || pausedBeforeEnd),
        ),
      };
    }),
  release: (instance, { reason, token }) =>
    runWithAvatarInstance(instance, () => {
      sceneAnim.releaseEntry(instance.id);
      const ownsPlayback =
        token === getVrmaPlayEpoch(instance.id) ||
        (token == null && !boundPlayback.action);
      const hasForeignAction =
        boundPlayback.action &&
        boundPlayback.action.aikomateVrmaPath !==
          getVrmaUrl(ENTRY_PRESENTATION.file);
      if (!ownsPlayback || hasForeignAction) return;
      if (reason !== "finished") stopCurrentVRMA(true, true);
      boundPlayback.locked = false;
      boundPlayback.idle = null;
      markActiveAvatarSitDisabled();
      clearActiveAvatarSitState();
    }),
});

// Register only after construction: the viewer can close during asynchronous boot.
window.addEventListener("beforeunload", () => {
  entryAnimations.dispose();
  entryRise.dispose();
});

const speechBody = createSpeechBodyPlayer({
  getPublishedInstance: (id) => avatarInstances.get(id),
  isSpeechActive: (instance) =>
    isUserSpeechReplyActive() &&
    instance.id === (speechPerformerId || primaryAvatarId),
  getPlaybackToken: (instance) => getVrmaPlayEpoch(instance.id),
  hasAction: (instance) =>
    runWithAvatarInstance(instance, () => Boolean(boundPlayback.action)),
  isSeatAction: (instance) => Boolean(instance.runtime?.sitVrmaFile),
  resolveReaction: resolveReactionAnimation,
  talkingFiles: TALKING_ANIMATIONS,
  chooseWithoutRepeat: chooseWithoutImmediateRepeat,
  stop: (instance) =>
    runWithAvatarInstance(instance, () => stopCurrentVRMA(true, true)),
  play: (instance, file, mode, callbacks) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(
        getVrmaUrl(file),
        0,
        null,
        callbacks.started,
        callbacks.finished,
        { mode },
      );
      return getVrmaPlayEpoch(instance.id);
    }),
});
window.addEventListener("beforeunload", () => speechBody.dispose());

const speechTimeline = createSpeechReactionTimeline({
  getPublishedInstance: (id) => avatarInstances.get(id),
  claim: (instance) =>
    runWithAvatarInstance(instance, () => {
      boundBehavior.source = "speech";
      sceneAnim.claimSpeechBody(instance.id, ANIM_REASON.SPEECH_REACTIONS);
    }),
  applyEmotion: (instance, emotion) =>
    runWithAvatarInstance(instance, () => {
      speechBody.invalidateEmotion(instance);
      boundBehavior.emotion = emotion;
      boundBehavior.reacting = true;
      speechTurnLog("reaction", "emotion", { type: emotion });
    }),
  finish: (instance) =>
    runWithAvatarInstance(instance, () => {
      boundBehavior.emotion = "neutral";
      if (boundBehavior.source === "speech") boundBehavior.source = null;
    }),
  release: (instance) =>
    runWithAvatarInstance(instance, () =>
      sceneAnim.releaseSpeechBody(instance.id, ANIM_REASON.SPEECH_REACTIONS),
    ),
});
window.addEventListener("beforeunload", () => speechTimeline.dispose());

const footContact = createFootContact({
  getContext: () => ({
    vrm: boundRig.model,
    body: boundRig.bones,
    camera,
    walkingState: boundLocomotion.walking,
    dragging,
  }),
  getCanvasRect: getCanvasRectCached,
  getWindowBounds: getWindowBoundsCached,
  clientToGlobal: clientPointToGlobalPoint,
  getBoneGlobal: getAikoMateGlobalBoneXY,
  isActivityOwned: shouldYieldBodyToActivity,
});

const surfaceMatches = createSurfaceMatches({
  getContext: () => ({ runtime: getActiveAvatarRuntime(), dragging }),
  catalog: { list: listCachedSitSurfaces, resolve: resolveLiveSurface },
  geometry: {
    hip: () =>
      boundRig.bones?.hips && camera
        ? getAikoMateGlobalBoneXY(boundRig.bones.hips, camera)
        : null,
    foot: getStandContactGlobalXY,
    feetNear: bothFeetNearSurface,
    standLift: getStandAssistTargetLiftPx,
    viewport: getWindowBoundsCached,
    room: () => {
      const instance = getActiveAvatarInstanceForBounds();
      return isMultiMonitorActive() && instance
        ? getDisplayForAvatar(instance)
        : null;
    },
  },
  cornerPoints: getTaskbarCornerAssistPoints,
  markSupportLost: markSurfaceSupportLost,
  isSitDisabled: isActiveAvatarSitDisabled,
});

const hipAnchorGeometry = createHipAnchorGeometry({
  getContext: () => ({ hip: boundRig.bones?.hips, camera }),
  getCanvasRect: getCanvasRectCached,
  getWindowBounds: getWindowBoundsCached,
});
const seatAnchor = createSeatAnchor({
  getContext: () => ({
    instance: avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    runtime: getActiveAvatarRuntime(),
    root: boundRig.model?.scene,
    hip: boundRig.bones?.hips,
    camera,
    sitting: boundSeat.intent.isSitting,
    dragging,
    turnLocked: isPostWalkTurnRootLocked(),
    verticalMotion: boundMotion.root.y,
  }),
  geometry: hipAnchorGeometry,
  projectHip: getAikoMateGlobalBoneXYPrecise,
  refreshMatch: refreshMatchToLiveSurface,
  surfaceKey: getSitSurfaceKey,
  surfaceLift: getSitAssistTargetLiftPx,
  onSupportLost: (instance, runtime) => {
    clearActiveAvatarSitState();
    markSurfaceSupportLost(runtime, "sit-assist-collapsed");
    if (instance) maybeBeginUnsupportedFall(instance);
  },
  standY: AVATAR_STAND_Y,
});
const standAnchor = createStandAnchor({
  getContext: () => ({
    runtime: getActiveAvatarRuntime(),
    root: boundRig.model?.scene,
    dragging,
    turnLocked: isPostWalkTurnRootLocked(),
    volleyRootMotion: isVolleyHitRootMotionActive(),
    verticalMotion: boundMotion.root.y,
  }),
  contact: footContact,
  surfaceKey: getStandSurfaceKey,
  surfaceLift: getStandAssistTargetLiftPx,
  globalToClient: globalPointToClientPoint,
  screenToWorld: screenPointToWorldOnPlane,
  getRoomMode: getAvatarRoomBoundsMode,
});

const footPlant = createStandingFootPlant({
  withInstance: runWithAvatarInstance,
  getFloorRootY: getAvatarStandRootYAtDepth,
  sampleFeet: getLiveFootContactWorld,
  allowsStanding: surfaceAllowsStanding,
  surfaceLift: getStandAssistTargetLiftPx,
  worldYDelta: getFootContactWorldYDeltaForGlobalTarget,
  getMotion: () => boundMotion.root,
  syncHipOrigin: (position) => {
    boundMotion.hipOriginX = position.x;
    boundMotion.hipOriginZ = position.z;
  },
  refreshSurface: refreshMatchToLiveSurface,
  cacheContact: cacheStandContactOffset,
  assistSurface: assistAvatarFeetToStandSurface,
  enforceSurface: enforceStandSurfaceRootConstraints,
  clearStand: clearActiveAvatarStandState,
  resetHipOrigin: resetHipSwingOriginFromAvatar,
  persist: persistAvatarWorldPosition,
  isDragging: (instance) => isDragOwnerId(instance.id) || instance.dragging,
  isCurrent: (instance) => avatarInstances.get(instance.id) === instance,
  standY: AVATAR_STAND_Y,
});

function resetActiveAvatarSitIntent() {
  boundSeat.intent.isSitting = false;
  boundSeat.surface = null;
  boundSeat.wasSitting = false;
  boundSeat.variationDeadline = 0;
}

const resetSeat = createSeatReset({
  instance: () => avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
  id: () => activeAnimInstanceId || primaryAvatarId,
  runtime: getActiveAvatarRuntime,
  rise: beginOsSeatStandUp,
  stopClip: () => stopCurrentVRMA(true, true),
  unlock: () => {
    boundPlayback.locked = false;
  },
  resetIntent: resetActiveAvatarSitIntent,
  clearSnap: clearActiveAvatarSitSnap,
  release: (id) => sceneAnim.releaseSit(id),
});

const seatTransitions = createSurfaceSeatTransitions({
  getContext: () => {
    const instance = avatarInstances.get(
      activeAnimInstanceId || primaryAvatarId,
    );
    return {
      instance,
      sitting: boundSeat.intent.isSitting,
      match: boundSeat.surface,
      currentAction: boundPlayback.action,
      activeIdle: boundPlayback.idle,
      blocked:
        dragging ||
        isActiveAvatarEntryActive() ||
        !instance ||
        isConsumableActivityOwned(instance.id) ||
        sceneAnim.isVolley(instance.id) ||
        isAutonomousSleeping(instance),
    };
  },
  getPublishedInstance: (id) => avatarInstances.get(id),
  withInstance: runWithAvatarInstance,
  play: (instance, file, finished, options, canceled) =>
    runWithAvatarInstance(instance, () =>
      playVRMA(getVrmaUrl(file), 0, null, null, finished, {
        ...options,
        onCancel: canceled,
      }),
    ),
  stopClip: () => stopCurrentVRMA(true, true),
  layer: {
    claim: (id) => sceneAnim.claimSit(id),
    release: (id) => sceneAnim.releaseSit(id),
    has: (id) =>
      getAnimController(id)?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT),
  },
  flags: (patch) => {
    if ("animationLocked" in patch)
      boundPlayback.locked = patch.animationLocked;
    if ("isIdlePause" in patch) boundPlayback.paused = patch.isIdlePause;
  },
  motion: {
    stopYaw: () => {
      boundMotion.root.yaw.duration = 0;
    },
  },
  props: {
    clearIdle: () => {
      boundPlayback.idle = null;
      removePhoneForActiveAvatar();
      removePlushieForActiveAvatar();
    },
    removeBook: removeBookForActiveAvatar,
  },
  locomotion: { busy: isAvatarLocomotionBusy, clear: clearIdleRoamLocomotion },
  foot: {
    remember: rememberStandingFootprint,
    resolve: resolveStandUpFootAnchor,
    finish: finishStandUpFootAlignment,
  },
  clearIntent: () => {
    resetActiveAvatarSitIntent();
    clearActiveAvatarSitSnap();
  },
  clearSeat: clearActiveAvatarSitState,
  softBlend: beginVrmaToIdleSoftBlend,
  faceCorner: () => setAvatarYawTarget(getAvatarForwardYaw(), 0.22, "easeOut"),
  lowerClip: AUTONOMOUS_REST.transition,
  cornerClip: AUTONOMOUS_REST.corner.file,
  mirror: shouldLateralMirrorClip,
  isDragging: (instance) => instance.dragging || isDragOwnerId(instance.id),
});
window.addEventListener("beforeunload", () => seatTransitions.dispose());

const restClips = createRestClipSequences({
  getPublishedInstance: (id) => avatarInstances.get(id),
  markHipDirty: markRestHipSnapDirty,
  play: (instance, file, callbacks, options) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(getVrmaUrl(file), 0, null, null, callbacks.finished, {
        ...options,
        onCancel: callbacks.canceled,
      });
    }),
});
window.addEventListener("beforeunload", () => restClips.dispose());

// Rest owns deadlines and transitions; these adapters retain per-avatar scene binding.
const restScene = createRestSceneBinding({
  withAvatar: runWithAvatarInstance,
  read: () => ({
    playback: boundPlayback,
    motion: boundMotion.root,
    bones: boundRig.bones,
    seat: boundSeat,
    behavior: boundBehavior,
    dragging,
    chasing: boundMotion.chasing,
    consuming: consumableOffer.active,
    volleying: volleyRally.active,
    musicPlaying: musicNowPlaying,
  }),
  controller: getActiveAnimController,
  activity: {
    locomotionBusy: isAvatarLocomotionBusy,
    speaking: isUserSpeechReplyActive,
    musicDance: isMusicDanceActive,
    stopMusic: stopMusicDance,
  },
  clips: {
    stop: () => stopCurrentVRMA(true, true),
    url: getVrmaUrl,
    mirror: shouldLateralMirrorClip,
    play: (url, options) => playVRMA(url, 0, null, null, null, options),
  },
  locomotion: {
    clear: clearIdleRoamLocomotion,
    walk: tickAvatarMoveTo,
    stopClip: stopLocomotionVrma,
    forwardYaw: getAvatarForwardYaw,
    clearTurnCooldown: clearPostWalkTurnCooldown,
    turn: requestAvatarFaceTurn,
    isTurning: isAvatarPostWalkTurnActive,
  },
  clearSeat: clearActiveAvatarSitState,
  softBlend: beginVrmaToIdleSoftBlend,
  now: () => performance.now(),
});

const autonomousRest = createAutonomousRest({
  roster: {
    get: (id) => avatarInstances.get(id),
    list: () => avatarInstances.values(),
    active: () => avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
  },
  energy: {
    get: getAvatarEnergyLevel,
    recover: recoverSleepingAvatarEnergy,
    persist: (instance, energy) =>
      patchRosterNeedStats(
        instance.id,
        {
          ...(lastKnownAvatarsList.find(
            (avatar) => String(avatar?.id || "") === instance.id,
          )?.stats || {}),
          energy,
        },
        { persist: true },
      ),
  },
  activity: {
    claim: (id) => sceneAnim.claimAutonomousRest(id),
    release: (id) => sceneAnim.releaseAutonomousRest(id),
    maybeRead: maybeStartSittingRead,
    stopMusic: restScene.stopMusic,
    snapshot: restScene.snapshot,
  },
  placement: {
    captureSurface: (instance) =>
      runWithAvatarInstance(instance, () =>
        captureRestHipSurfaceMatch(instance),
      ),
    isSeated: (instance) =>
      runWithAvatarInstance(instance, () => isAvatarAlreadySeated(instance)),
    chooseCorner: chooseAvailableAutonomousCorner,
    rememberFootprint: rememberStandingFootprint,
    resolveFootAnchor: resolveStandUpFootAnchor,
    finishFootAnchor: finishStandUpFootAlignment,
    restoreStand: restoreStandConstraintAfterAutonomousRest,
    markHipDirty: markRestHipSnapDirty,
    setSleepFacing: setSleepClipFacing,
  },
  animation: restScene.animation,
  clips: restClips,
});
window.addEventListener("beforeunload", () => autonomousRest.dispose());

const musicDance = createMusicDance({
  getPublishedInstance: (id) => avatarInstances.get(id),
  getIdle: (instance) =>
    runWithAvatarInstance(instance, () => boundPlayback.idle),
  setIdle: (instance, idle) =>
    runWithAvatarInstance(instance, () => {
      boundPlayback.idle = idle;
    }),
  canDance: (instance) => runWithAvatarInstance(instance, wantsMusicDance),
  getFiles: listAvailableMusicDanceFiles,
  getTime: () => simulationTime,
  prepare: (instance) =>
    runWithAvatarInstance(instance, () => {
      boundPlayback.queue = [];
      boundPlayback.paused = false;
    }),
  onBegin: (instance, time) =>
    runWithAvatarInstance(instance, () => {
      getAnimController(instance.id)?.claim(
        ANIM_LAYER.IDLE,
        ANIM_REASON.MUSIC_DANCE,
      );
      defineExpression("happy2", time);
    }),
  onStop: (instance, { stopClip }) =>
    runWithAvatarInstance(instance, () => {
      getAnimController(instance.id)?.release(
        ANIM_LAYER.IDLE,
        ANIM_REASON.MUSIC_DANCE,
      );
      if (stopClip) stopCurrentVRMA(true, true, { preserveActiveIdle: false });
    }),
  play: (instance, file, callbacks) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(
        getVrmaUrl(file),
        0,
        null,
        callbacks.started,
        callbacks.finished,
        { preserveActiveIdle: true, onCancel: callbacks.canceled },
      );
    }),
});
window.addEventListener("beforeunload", () => {
  musicDance.dispose();
});

const pettingHearts = createPettingHearts({
  getPublishedInstance: (id) => avatarInstances.get(id),
  getTemplate: () => objectCache.heart,
  express: (instance) =>
    runWithAvatarInstance(instance, () => defineExpression("petting")),
  registerPet,
});
window.addEventListener("beforeunload", () => pettingHearts.dispose());

const petPose = createPetPosePolicy({
  scope: runWithAvatarInstance,
  read: () => ({
    sitting: boundSeat.intent.isSitting,
    surface: boundSeat.surface,
  }),
  write: (patch) => {
    if ("activeIdle" in patch) boundPlayback.idle = patch.activeIdle;
    if ("animationArray" in patch) boundPlayback.queue = patch.animationArray;
    if ("animationLocked" in patch)
      boundPlayback.locked = patch.animationLocked;
    if ("isIdlePause" in patch) boundPlayback.paused = patch.isIdlePause;
    if ("idlePauseEndTime" in patch)
      boundPlayback.pauseUntil = patch.idlePauseEndTime;
  },
  idle: {
    stopReading: stopReadingIdleForAvatar,
    stopOverlay: stopReadingOverlayAction,
    clearRoam: clearIdleRoamLocomotion,
  },
  seat: {
    clear: clearActiveAvatarSitState,
    suppressLook: setLookAtSuppressedForPetSit,
    resolve: resolvePetSitClip,
    play: playSitClipForPetLayer,
    mirror: shouldLateralMirrorClip,
  },
  animation: {
    stop: stopCurrentVRMA,
    clearBlend: clearVrmaToIdleSoftBlend,
    play: (file, options) =>
      playVRMA(getVrmaUrl(file), 0, null, null, null, options),
  },
  turn: {
    forward: getAvatarForwardYaw,
    clearCooldown: clearPostWalkTurnCooldown,
    request: requestAvatarFaceTurn,
    active: isAvatarPostWalkTurnActive,
    setYaw: (yaw) => {
      boundRig.model.scene.rotation.y = yaw;
    },
  },
  setIdlePose: () => setBonesToIdle(simulationTime),
  now: () => performance.now(),
});

const petReactions = createPetReactions({
  getPublishedInstance: (id) => avatarInstances.get(id),
  isBlocked: (instance) =>
    volleyRally.active && isAvatarInPhysicsObjectRoom(instance),
  getTransition: (instance) => {
    const runtime = instance.runtime;
    if (runtime.seatLowering) return runtime.seatLoweringPromise;
    if (runtime.consumableStandUpPromise)
      return runtime.consumableStandUpPromise;
    const rest = runtime.autonomousRest;
    if (
      rest?.phase &&
      rest.phase !== "idle" &&
      !(rest.phase === "resting" && rest.kind === "sit")
    ) {
      return beginAutonomousRestExit(instance);
    }
    return null;
  },
  shouldPreserveSeat: (instance) =>
    runWithAvatarInstance(instance, () =>
      Boolean(
        boundSeat.intent.isSitting ||
        boundSeat.surface ||
        (instance.runtime.autonomousRest?.phase === "resting" &&
          instance.runtime.autonomousRest.kind === "sit"),
      ),
    ),
  prepare: preparePetReaction,
  prepareClip: petPose.prepareClip,
  isTurning: petPose.isTurning,
  finishTurn: (instance, state) =>
    runWithAvatarInstance(instance, () =>
      finalizePostWalkTurnFacing(state.forwardYaw),
    ),
  play: (instance, file, callbacks, options) =>
    runWithAvatarInstance(instance, () => {
      playVRMA(
        getVrmaUrl(file),
        0,
        null,
        callbacks.started,
        callbacks.finished,
        { ...options, onCancel: callbacks.canceled },
      );
    }),
  restore: restorePetReaction,
});
window.addEventListener("beforeunload", () => petReactions.dispose());

const disposeAvatarInstance = createAvatarDisposer({
  getPublishedInstance: (id) => avatarInstances.get(id),
  clearAttachments: (id) => {
    clearPhoneHandAttachmentsForAvatar(id);
    clearPlushieAttachmentsForAvatar(id);
  },
  clearReading: (id) => stopReadingIdleForAvatar(id, { keepBook: false }),
  invalidateClips: invalidateVrmaClipCacheForAvatar,
  cancelPlayback: (instance) => vrmaPlayer.cancelInstance(instance),
  cancelSeat: (instance) => seatTransitions.cancel(instance),
  cancelRest: (instance) => autonomousRest.cancel(instance),
  cancelFall: clearAvatarFall,
  cancelMusic: (instance) => {
    musicDance.stop(instance, { stopClip: false });
  },
  cancelPetting: (instance) => {
    pettingGesture.forget(instance);
    pettingHearts.cancel(instance);
    petReactions.cancel(instance, { restorePose: false });
  },
  cancelEntry: (instance) => entryAnimations.cancel(instance),
  cancelSpeech: (instance) => {
    reactionSequences.forget(instance);
    speechPerformer.forget(instance);
    sentenceReactions.forget(instance);
    speechTimeline.cancel(instance);
    speechBody.reset(instance);
  },
  releaseDrag: (id) => {
    if (dragOwnerId !== id) return;
    dragOwnerId = null;
    avatarDragMoved = false;
    avatarDragStartPointer = null;
  },
  disposeContactShadow: disposeInstanceContactShadow,
  disposeModel: disposeVrmInstance,
});

const avatarRepository = createAvatarRepository({
  loader,
  resolveUrl: resolveAvatarUrlForLoader,
  reportError: () => showUserError({ message: "This VRM could not be loaded." }),
  detectVersion: detectVRMVersionFromGLTF,
  resolveSpawn: spawnGeometry.entry,
  entryStartY: AVATAR_ENTRY_START_Y,
  disposeInstance: disposeAvatarInstance,
  disposeModel: disposeVrmInstance,
  prepareInstance: (instance, entry, { isFocused = false }) => {
    const model = instance.vrm;
    scene.add(model.scene);
    ensureVrmLookAtProxy(model);
    disableVrmFrustumCulling(model.scene);
    model.scene.visible = true;
    model.scene.rotation.y = getAvatarForwardYaw(instance.version);
    model.scene.updateMatrixWorld(true);
    optimizeSceneMaterials(model.scene);
    bindAvatarThighSkirtAssist(model, { vrmVersion: instance.version });
    ensureAnimController(instance);
    ensureInstanceRuntimeSkeleton(instance);
    applyAvatarInstanceLook(instance, entry);
    console.log(
      `[multi-avatar] loaded "${instance.id}" focused=${isFocused} x=${instance.offsetX.toFixed(2)}`,
    );
  },
});
const loadAvatarInstance = avatarRepository.load;

const primaryBinding = createPrimaryBinding({
  instances: avatarInstances,
  scene,
  standY: AVATAR_STAND_Y,
  spawnZ: AVATAR_SPAWN_Z,
  entryStartY: AVATAR_ENTRY_START_Y,
  read: () => ({
    primaryId: primaryAvatarId,
    boundId: activeAnimInstanceId,
    model: boundRig.model,
    initialized: viewerInitialized,
  }),
  state: {
    select: (id) => {
      primaryAvatarId = id;
    },
    clearSelection: () => {
      primaryAvatarId = null;
      activeAnimInstanceId = null;
    },
    clearPrimary: () => {
      primaryAvatarId = null;
    },
    clearBound: () => {
      activeAnimInstanceId = null;
    },
    clearModel: () => {
      boundRig.mixer = null;
      boundRig.model = null;
      boundRig.bones = {};
      boundMotion.pose = {};
      for (const key of Object.keys(activeBones)) delete activeBones[key];
      for (const key of Object.keys(expressionTweens))
        delete expressionTweens[key];
      resetBoneDebugForAvatarUnload();
    },
    setSize: (value) => {
      boundRig.sizeCm = value;
    },
    setLookTarget: (value) => {
      boundRig.lookTarget = value;
    },
  },
  runtime: {
    ensure: ensureInstanceRuntimeSkeleton,
    capture: captureGlobalsToRuntime,
    apply: applyRuntimeToGlobals,
    ensureLookAt: ensureInstanceLookAt,
  },
  presentation: {
    forwardYaw: getAvatarForwardYaw,
    measure: getVrmSizeInCm,
    refreshHitboxes: refreshAvatarHitboxes,
    rebuild: (model) => {
      optimizeSceneMaterials(model.scene);
      sendViewerBoneDebugState(true);
    },
    start: () => {
      setBlinkRhythm(0.5);
      connectWebSocket();
      viewerInitialized = true;
    },
    refreshLayout: () => {
      fitShadowToViewer(true);
      requestSitSurfacesRefresh();
    },
    entry: () => entryAnimation(),
  },
  log: (message) => console.log(message),
});
function unbindPrimaryAvatar() {
  primaryBinding.unbind();
}
function bindPrimaryAvatar(instance, options) {
  primaryBinding.bind(instance, options);
}

function isAvatarWorldPositionVisible(...args) {
  return spawnGeometry.visible(...args);
}

function getAvatarStandRootYAtDepth(instance, depth) {
  return AVATAR_STAND_Y + spawnGeometry.centerY(instance, depth);
}
function getVisibleAvatarSpawnPosition(options) {
  return spawnGeometry.spawn(options);
}

function clearDragRecoveryState(instance) {
  if (!instance?.runtime) return;
  instance.runtime.dragRecoveryActive = false;
  instance.runtime.dragRecoveryTarget = null;
}

/**
 * After drag release: snap into the screen box via the central room owner
 * (no walk-back side channel).
 */
function beginDragRecoveryGoTo(instance) {
  if (!instance?.vrm?.scene) return false;
  clearDragRecoveryState(instance);
  const moved = enforceAvatarRoomBounds(instance, "snap");
  if (moved) {
    resetHipSwingOriginFromAvatar(instance.vrm);
    persistAvatarWorldPosition(instance);
  }
  return false;
}

function finishDragRecoveryIfNeeded(instance = null) {
  const inst =
    instance ||
    (activeAnimInstanceId ? avatarInstances.get(activeAnimInstanceId) : null) ||
    (primaryAvatarId ? avatarInstances.get(primaryAvatarId) : null);
  if (!inst?.runtime?.dragRecoveryActive) return;
  clearDragRecoveryState(inst);
  clearDragReleaseHipLock(inst);
  sceneAnim.releaseLocomotion(inst.id, ANIM_REASON.GO_TO);
  resetHipSwingOriginFromAvatar(inst.vrm);
  persistAvatarWorldPosition(inst);
  beginAvatarFallIfNeeded(inst);
}

const avatarPlacement = createAvatarPlacement({
  instances: avatarInstances,
  scene,
  standY: AVATAR_STAND_Y,
  spawnZ: AVATAR_SPAWN_Z,
  resolveSlot: resolveAvatarSlotOffsets,
  isInsideRoom: isAvatarConfigPositionInWalkRoom,
  clampToRoom: clampConfigPosToWalkRoom,
  isBusy: (instance) =>
    isAvatarTransformBusy(instance, {
      consumables: consumableOffer,
      volley: volleyRally,
      now: performance.now(),
    }),
  assignRooms: () => {
    if (isMultiMonitorActive()) ensureAvatarHomeDisplaysAssigned();
  },
});

function applyInstanceWorldPosition(...args) {
  return avatarPlacement.apply(...args);
}
function layoutAvatarInstances(...args) {
  return avatarPlacement.layout(...args);
}

function replaceAvatarInstance(id, instance) {
  const prev = avatarInstances.get(id);
  if (prev && prev !== instance) {
    if (id === primaryAvatarId) unbindPrimaryAvatar();
    disposeAvatarInstance(prev);
  }
  if (instance) avatarInstances.set(id, instance);
  else avatarInstances.delete(id);
}

function syncAvatarInstancesFromConfig(avatarsList, focusedAvatarId) {
  return avatarRosterSync.request(avatarsList, focusedAvatarId);
}

function markViewerModuleReady() {
  void avatarRosterSync.start();
}

/** Shared scene eligibility reads the current avatar binding at the point of use.
 * Primary and background pipelines retain their distinct frame order and routes.
 */
const frameScene = createAvatarFrameScene({
  rig: boundRig,
  seat: boundSeat,
  playback: boundPlayback,
  behavior: boundBehavior,
  rally: volleyRally,
  offer: consumableOffer,
  read: () => ({
    speaking: isSpeaking,
    chasing: boundMotion.chasing,
    performer: speechPerformerId,
  }),
  write: (patch) => {
    isSpeaking = patch.speaking;
    boundMotion.chasing = patch.chasing;
  },
  animation: {
    controller: getActiveAnimController,
    speechLayer: ANIM_LAYER.SPEECH_EMOTION,
    buffer: (...args) => applyPoseBuffer(...args),
    sit: applySittingAnimation,
  },
  speech: {
    playing: () => speechLipSync.playing,
    background: (id) => speechPerformer.hasBackground(id),
    thinking: (id) => speechPerformer.hasThinking(id),
    release: (id) => sceneAnim.releaseSpeechBody(id, null),
  },
  pointerGrabbed: isPointerGrabActive,
  attachment: {
    offset: getConsumableHandAttachOffset,
    update: updateConsumableHandsAttachment,
  },
});

// Ordered scene writers shared by both pipelines; gaze aliases resolve lazily.
const avatarFrameAdapters = {
  motion: {
    offsets: (step) => {
      smoothAvatarXOffset(step);
      smoothAvatarY(step);
      smoothAvatarZOffset(step);
    },
    locomotionBusy: isAvatarLocomotionBusy,
    yaw: smoothAvatarYaw,
    facing: maintainSettledAvatarFacing,
    yOffset: applyAvatarYOffset,
    sitHip: (instance) =>
      assistAvatarHipToSitSurface(
        getHipAssistSurface(instance) || boundSeat.surface,
      ),
    rootLocked: isPostWalkTurnRootLocked,
    dragReleaseLock: applyDragReleaseHipLock,
    pinRoot: enforcePostWalkTurnPinnedPosition,
    confine: confineAvatarRootToLockedRoom,
  },
  drag: {
    active: () => dragging,
    ownsActive: isActiveAvatarDragOwner,
    canvasMode: () => dragMode === "canvas",
    override: ensureDragOverrideActive,
    canvas: applyCanvasDrag,
    depthKeys: updateHeldDepthKeyControl,
    stopClips: () => stopCurrentVRMA(true, true),
    releaseGreeting: releaseEntryGreetingAfterInteraction,
    physics: updatePhysics,
    pose: draggingAnimation,
    tilt: updateAvatarTilt,
  },
  look: {
    allowed: () => !shouldSkipLookAtForFaceMode(),
    tweens: updateExpressionTweens,
    // Gaze aliases initialize later; resolve them when a frame runs.
    eyes: (...args) => updateEyesFromMouse(...args),
    random: (...args) => updateRandomLook(...args),
    normal: (time) => defineExpression("normal", time),
    follow: (time) => followMouse(boundRig.model, time, boundRig.bones),
    cornerSit: wantsCornerSitMouseLook,
    corner: applyCornerSitMouseLook,
    afterMixer: applyPostMixerFace,
  },
};

const { primary: primaryPipeline, secondary: secondaryPipeline } =
  createAvatarFramePipelines({
    instances: avatarInstances,
    scene,
    placement: {
      standY: AVATAR_STAND_Y,
      spawnZ: AVATAR_SPAWN_Z,
      entryStartY: AVATAR_ENTRY_START_Y,
    },
    entry: entryAnimation,
    binding: {
      scope: runWithAvatarInstance,
      capture: captureGlobalsToRuntime,
      restore: applyRuntimeToGlobals,
      primaryId: () => primaryAvatarId,
      dragOwnerId: () => dragOwnerId,
      model: () => boundRig.model,
      mixer: () => boundRig.mixer,
      currentInstance: () =>
        avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    },
    eligibility: frameScene,
    activity: {
      consumableOwns: (id) =>
        sceneAnim.isReaching(id) || sceneAnim.isConsuming(id),
      sit: updateActiveAvatarSitIntent,
      primarySit: (step) =>
        updateActiveAvatarSitIntent(step, {
          blockForConsumable: consumableOffer.active,
          refreshSurfaces: true,
        }),
      stand: updateActiveAvatarStandIntent,
      beginFall: maybeBeginUnsupportedFall,
      support: ensureAvatarSupportedOrFalling,
      fall: tickAvatarFall,
      body: tickAvatarBody,
      turn: processPostWalkTurnClip,
      advance: advanceSceneActivities,
    },
    pose: {
      paused: () => boneRotations.paused,
      reset: resetPoseBufferFrameState,
      suppressSeatedSpeech: suppressSpeechBodyReactionWhileSitting,
      idle: setBonesToIdle,
    },
    adapters: avatarFrameAdapters,
    refreshPointer: refreshMouseRelativeToActiveAvatar,
    refreshSize: refreshAvatarDepthSize,
    rig: {
      microphone: tickMicrophoneIk,
      update: updateAvatarRig,
      alignStandFeet: maybeAlignStandUpFeetAfterMixer,
      footMagnet: applyFootSurfaceMagnetAfterPose,
      runtime: getActiveAvatarRuntime,
    },
    consumableApproaching: isConsumableApproachWalkActive,
    clock: {
      begin: (time) => {
        simulationTime = time;
        _projectionCacheVersion += 1;
      },
    },
    ball: {
      present: () => Boolean(physicsObjectState.object),
      physics: updateBallPhysics,
      checkIdle: checkVolleyPlaySessionIdle,
      wheelRelease: () => tickBallWheelThrowRelease(performance.now()),
    },
    attachments: {
      grabbed: isConsumableGrabActive,
      grabDepth: tickConsumableGrabDepth,
      placeHeld: updateHeldConsumablePlacement,
      reading: tickReadingBookOpen,
      hands: tickConsumableHandsAttachment,
    },
  });

function updateNonFocusedAvatarsFrame(step) {
  secondaryPipeline.updateOthers(step, simulationTime);
}

function getDragOwnerInstance() {
  return dragOwnerId ? avatarInstances.get(dragOwnerId) : null;
}

const avatarPicking = createAvatarPicking({
  instances: avatarInstances,
  getContext: () => ({ camera, canvas: renderer?.domElement }),
  toWindowPoint: getGlobalMouseWindowPoint,
  screenRect: (instance) => getAvatarScreenRect(instance.vrm),
  boneHit: (instance, mouse, bounds, point) =>
    runWithAvatarInstance(instance, () =>
      isMouseNearAvatar(mouse, boundRig.bones, camera, renderer, bounds, point),
    ),
  petting: {
    getSuppressed: () => suppressPettingSideEffects,
    setSuppressed: (value) => {
      suppressPettingSideEffects = value;
    },
  },
});

function findAvatarInstanceAtGlobalMouse(...args) {
  return avatarPicking.pick(...args);
}
function findHoveredConsumableDragAvatar(...args) {
  return avatarPicking.pickConsumable(...args);
}

function clearAvatarDraggingExcept(exceptId = null) {
  avatarDrag.clearExcept(exceptId);
}

const dragPosture = createDragPostureRecovery({
  now: () => performance.now(),
  withAvatar: (...args) => runWithAvatarInstance(...args),
  binding: {
    read: () => ({
      model: boundRig.model,
      activeId: activeAnimInstanceId,
      primaryId: primaryAvatarId,
      sit: boundSeat.intent,
      surface: boundSeat.surface,
    }),
    setSurface: (match) => {
      boundSeat.surface = match;
    },
    setSitting: (value, random) => {
      boundSeat.intent.isSitting = value;
      if (random !== undefined) boundSeat.intent.random = random;
    },
    setLocked: (value) => {
      boundPlayback.locked = value;
    },
  },
  seat: {
    find: () => sittableAreas(),
    claim: (id) => sceneAnim.claimSit(id),
    animate: () => claimActiveAvatarSitAnimation(),
    cancelLowering: (instance) => seatTransitions.cancelLowering(instance),
    clear: () => clearActiveAvatarSitState({ afterStandUp: true }),
  },
  rest: {
    pause: (instance) => autonomousRest.pauseForDrag(instance),
    claim: (id) => sceneAnim.claimAutonomousRest(id),
    release: (id) => sceneAnim.releaseAutonomousRest(id),
    sleepFacing: (...args) => setSleepClipFacing(...args),
    schedule: (runtime, clock, id) =>
      scheduleNextAutonomousRest(runtime, clock, {
        energy: getAvatarEnergyLevel(id),
      }),
    clips: () => AUTONOMOUS_REST,
    energy: (id) => getAvatarEnergyLevel(id),
    loop: (file, side) =>
      playVRMA(getVrmaUrl(file), 0, null, null, null, {
        mode: "loop",
        rootMotion: "suppress",
        lateralMirror: shouldLateralMirrorClip(file, side),
        playImmediately: true,
      }),
  },
  animation: {
    releaseDrag: (id) => sceneAnim.releaseDrag(id),
    reset: () => {
      stopCurrentVRMA(true, true);
      beginVrmaToIdleSoftBlend();
      writePoseBindBaseline(1, -2);
    },
  },
});

function captureDragPostureResume(instance) {
  return dragPosture.capture(instance);
}
function settleAvatarDragOnSeat(instance) {
  return dragPosture.settle(instance);
}
function restoreDragPosture(instance, options) {
  return dragPosture.restore(instance, options);
}

const dragPickup = createDragPickupPreparation({
  begin: () => {
    dragging = true;
    boundMotion.root.yaw.duration = 0;
  },
  sleepFacing: setSleepClipFacing,
  release: {
    hip: clearDragReleaseHipLock,
    stand: clearActiveAvatarStandState,
    fall: clearAvatarFall,
    animations: interruptAnimationsForDrag,
  },
  seat: {
    clear: clearActiveAvatarSitState,
    release: (instance) => {
      boundSeat.intent.isSitting = false;
      boundSeat.surface = null;
      clearActiveAvatarSitSnap();
      sceneAnim.releaseSit(instance.id);
    },
  },
  offer: consumableOffer,
  markDragged: () => {},
  depth: {
    sync: syncAvatarDepthTargetToScene,
    refreshKeys: refreshHeldDepthKeyStart,
  },
  pointer: {
    reset: () => {
      boundMotion.drag.pointer.initialized = false;
    },
    track: trackMovement,
    resetAlignment: resetAlignmentState,
    target: updateCanvasDragTarget,
    alignHand: alignHandWithMouse,
  },
});

const avatarDrag = createAvatarDrag({
  avatars: avatarInstances,
  state: {
    get ownerId() {
      return dragOwnerId;
    },
    set ownerId(value) {
      dragOwnerId = value;
    },
    get moved() {
      return avatarDragMoved;
    },
    set moved(value) {
      avatarDragMoved = value;
    },
    get startPointer() {
      return avatarDragStartPointer;
    },
    set startPointer(value) {
      avatarDragStartPointer = value;
    },
    get dragging() {
      return dragging;
    },
    set dragging(value) {
      dragging = value;
    },
  },
  binding: {
    withAvatar: runWithAvatarInstance,
    prepare: prepareBoundAvatarDrag,
    isOwnerBound: isActiveAvatarDragOwner,
  },
  entry: { cancel: (instance) => entryAnimations.cancel(instance) },
  posture: {
    capture: captureDragPostureResume,
    restore: restoreDragPosture,
    settle: settleAvatarDragOnSeat,
    clearHipLock: clearDragReleaseHipLock,
  },
  volley: {
    suspend: suspendVolleyParticipantForDrag,
    restore: restoreVolleyParticipantAfterDrag,
  },
  claims: {
    claim: (id) => sceneAnim.claimDrag(id),
    release: (id) => sceneAnim.releaseDrag(id),
  },
  motion: {
    updatePointer: updateCanvasDragTarget,
    commitDrop: (instance) => {
      dragging = false;
      boundMotion.drag.canvas.lastPointer = null;
      // Capture hips before baking the drag root; clear walk bob before depth locking.
      captureDragReleaseHipLock(instance);
      commitCanvasDragPosition();
      clearAvatarRootMotionOffsetsForTurn();
      applyDragReleaseHipLock(instance);
      lockAvatarLocomotionZ(instance);
      syncAvatarDepthTargetToScene(true);
    },
  },
  recovery: {
    animations: restoreAnimationsAfterDrag,
    fall: beginAvatarFallIfNeeded,
    confine: beginDragRecoveryGoTo,
  },
  room: {
    assign: (instance) =>
      assignAvatarHomeDisplayFromPosition(instance, { force: true }),
  },
  persist: persistAvatarWorldPosition,
  focus: notifyAvatarClickedForFocus,
});

function beginAvatarDrag(instance, event) {
  avatarDrag.begin(instance, event);
}

function prepareBoundAvatarDrag(instance, event, options) {
  dragPickup(instance, event, options);
}

function updateAvatarDragMove(event) {
  avatarDrag.move(event);
}

function lockAvatarLocomotionZ(instance = null, zOverride = null) {
  avatarPosition.lockDepth(instance, zOverride);
}
function persistAvatarWorldPosition(instance, positionOverride = null) {
  avatarPosition.save(instance, positionOverride);
}

function notifyAvatarClickedForFocus(avatarId) {
  if (!avatarId) return;
  // Left-click only focuses the character — Home Island opens via right-click.
  window.electronAPI?.updateGeneralConfig?.({ focusedAvatarId: avatarId });
  loadFocusedAvatarStatsAndIntimacy(avatarId);
}

function endAvatarDrag(event = null) {
  avatarDrag.end(event);
}

async function loadObject(name, fileName) {
  return objectLibrary.load(name, fileName);
}

function createObjectInstance(name) {
  return isConsumableObjectKey(name)
    ? consumables.create(name)
    : objectLibrary.create(name);
}

const objectRemoval = createObjectRemoval({
  library: objectLibrary,
  active: activeObjects,
  instances: objectInstances,
  isConsumable: isConsumableObjectKey,
  meal: {
    ending: isConsumableEndingAnimationInProgress,
    active: (key) =>
      consumableOffer.active && consumableOffer.objectKey === key,
    matches: (key) => consumableOffer.objectKey === key,
    cancel: () => endConsumableOffer(true),
  },
  pool: { release: releasePooledConsumableInstance },
  attachments: {
    phone: clearPhoneHandAttachments,
    plush: clearPlushieAttachments,
  },
  physics: {
    current: () => physicsObjectState.object,
    release: releaseActivePhysicsObjectReference,
    clear: () => {
      physicsObjectState.object = null;
      physicsObjectState.key = null;
      clearPhysicsObjectRoom();
    },
    clearVolley: () => {
      physicsObjectState.volley = null;
      physicsObjectState.object = null;
      physicsObjectState.key = null;
      clearPhysicsObjectRoom();
      endVolleyRally();
    },
    resetMotion: () => {
      physicsObjectState.velocity.x = 0;
      physicsObjectState.velocity.y = 0;
      physicsObjectState.velocity.z = 0;
      physicsObjectState.inFlight = false;
      physicsObjectState.grabbed = false;
      physicsGrabOffset.set(0, 0, 0);
    },
  },
  notify: (key) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:object-removed", { detail: { key } }),
    ),
});

function removeObject(key) {
  objectRemoval.remove(key);
}

function getPoseBaseQuat(bone) {
  const slot = boundMotion.pose[bone];
  return slot?.base ? slot.base.clone() : new THREE.Quaternion();
}

function getDebugAvatarInstance() {
  return avatarInspector.target();
}

function setDebugAvatarTarget(avatarId) {
  avatarInspector.selectAvatar(avatarId);
}
function sendViewerBoneDebugState(force = false) {
  avatarInspector.sendBones(force);
}
function sendViewerHitboxDebugState(force = false) {
  avatarInspector.sendHitboxes(force);
}

function applyHeldPropPivotTransform(pivot, propId, version) {
  attachCalibration.apply(pivot, propId, version);
}
function applyLivePropAttach(propId) {
  propEditor.applyLive(propId);
}

function setPropEditVrmVersion(version) {
  return propEditor.setVersion(version);
}
function sendViewerPropDebugState(force = false) {
  propEditor.send(force);
}
function setViewerPropAttachTransform(propId, patch, options) {
  return propEditor.set(propId, patch, options);
}
function resetViewerPropAttachTransform(propId, version = null) {
  return propEditor.reset(propId, version);
}
function previewViewerPropAttach(propId, attached = true) {
  propEditor.preview(propId, attached);
}
function selectDebugProp(propId) {
  propEditor.select(propId);
}
function setPropGizmoMode(mode) {
  propEditor.setMode(mode);
}
function setPropGizmoVisible(visible) {
  return propEditor.setVisible(visible);
}
function getPropGizmoObject(propId) {
  return propEditor.object(propId);
}
function persistPropGizmoTransform() {
  propEditor.persistGizmo();
}
function isPropGizmoDraggingConsumable() {
  return propEditor.draggingConsumable();
}

function setDebugBoneEuler(name, euler, options) {
  return avatarInspector.setEuler(name, euler, options);
}

function resetPoseBufferFrameState() {
  for (const slot of Object.values(boundMotion.pose || {})) {
    if (!slot) continue;
    slot.weight = 0;
    slot.priority = 0;
    slot.animationId = null;
    slot.allowMerge = false;
    slot.additiveMerge = false;
    slot.mergeBoneActive = false;
  }
}

function setBoneMotionPaused(paused) {
  avatarInspector.pause(paused);
}

/** Apply diagnostic pose ownership after all rig writers, for primary and secondary avatars alike. */
function updateAvatarRig(step) {
  boundRig.model.update(step);
  boneRotations.apply();
}

function selectDebugBone(name) {
  avatarInspector.selectBone(name);
}
function updateBoneDebugControls(forceSyncInputs = false) {
  avatarInspector.updateControls(forceSyncInputs);
}
function resetBoneDebugForAvatarUnload() {
  avatarInspector.resetBone();
}

const viewerControls = createViewerControlBindings({
  api: () => window.electronAPI,
  target: window,
  gizmo: () => propGizmo,
  avatar: {
    select: setDebugAvatarTarget,
    bone: selectDebugBone,
    euler: setDebugBoneEuler,
    pause: setBoneMotionPaused,
  },
  overlays: {
    hitboxes: setHitboxOverlayEnabled,
    bounds: setBoundsOverlayEnabled,
    corner: setSitCornerOverlayEnabled,
  },
  props: {
    transform: setViewerPropAttachTransform,
    reset: resetViewerPropAttachTransform,
    preview: previewViewerPropAttach,
    select: selectDebugProp,
    mode: setPropGizmoMode,
    visible: setPropGizmoVisible,
    version: setPropEditVrmVersion,
  },
  settings: {
    ik: applyViewerIkDebugSettings,
    corner: applyViewerSitCornerDebugSettings,
  },
  music: {
    initial: (state) => {
      musicNowPlaying = Boolean(state?.playing);
    },
    changed: (state) => {
      const wasPlaying = musicNowPlaying;
      musicNowPlaying = Boolean(state?.playing);
      console.log(
        "[music-dance] now playing",
        musicNowPlaying,
        state?.appBundleId || "",
        state?.reason || "",
      );
      if (wasPlaying && !musicNowPlaying) stopAllMusicDanceAndMics();
      sendViewerIkDebugState(true);
    },
  },
});
viewerControls.bind();

function setBonesToIdle(t, dt = 1 / 60) {
  idlePose.apply(boundRig.model, t, boundRig.bones, dt);
}

function entryAnimation() {
  const ownerId = activeAnimInstanceId || primaryAvatarId;
  return entryAnimations.start(avatarInstances.get(ownerId), {
    focused: ownerId === primaryAvatarId,
  });
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

/** Stop idle VRMA / posing queue so volley can take over immediately. */
function interruptAnimationsForVolleyBall() {
  const instance = avatarInstances.get(activeAnimInstanceId || primaryAvatarId);
  if (instance?.runtime?.petReaction?.phase !== "idle")
    cancelPetReaction(instance);
  if (isMusicDanceActive()) stopMusicDance();
  // Volleyball owns the full body. Drop both the sit flag and its activity
  // claim before locomotion starts so a seated pose cannot ride the walk/run.
  clearActiveAvatarSitState();
  boundPlayback.randomIdle = false;
  boundBehavior.emotion = "neutral";
  boundBehavior.reacting = false;
  if (boundPlayback.action) {
    stopCurrentVRMA(true, true);
  } else {
    removeBookForActiveAvatar();
  }
  if (boundPlayback.idle) {
    boundPlayback.idle = null;
    if (boundPlayback.queue.length > 0) boundPlayback.queue.shift();
  }
  boundPlayback.paused = false;
  boundPlayback.locked = false;
  boundLocomotion.moving = false;
  finalizePostWalkTurnFacing();
}

const avatarTurning = createAvatarTurning({
  read: () => ({
    model: boundRig.model,
    scene: boundRig.model?.scene,
    body: boundRig.bones,
    state: boundLocomotion.turn,
    poses: boundMotion.pose,
    motion: boundMotion.root,
    canvas: boundMotion.drag.canvas,
    id: activeAnimInstanceId || primaryAvatarId,
    walking: boundLocomotion.walking,
    time: simulationTime,
    action: boundPlayback.action,
    clip: boundPlayback.locomotionFile,
    idleNextCheck: boundLocomotion.idleNextCheck,
    factor: boundRig.factor,
    version: boundRig.version,
  }),
  root: {
    commitX: commitAvatarXOffset,
    clearDragPin: clearDragReleaseHipLock,
    swayOrigin: (x, z) => {
      boundMotion.hipOriginX = x;
      boundMotion.hipOriginZ = z;
    },
    resetSway: resetHipSwingOriginFromAvatar,
    activeInstance: () =>
      avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    standingY: () => AVATAR_STAND_Y,
    persist: persistAvatarWorldPosition,
  },
  turn: {
    forwardYaw: getAvatarForwardYaw,
    yawDelta: shortestYawDelta,
    stopClip: () => stopCurrentVRMA(true, true),
    clearClip: () => {
      boundPlayback.locomotionFile = null;
    },
    stopWalking: () => {
      boundLocomotion.walking.shouldWalk = false;
      boundLocomotion.walking.isWalking = false;
      boundLocomotion.moving = false;
    },
    claim: (id) => sceneAnim.claimLocomotion(id, ANIM_REASON.TURN),
    release: (id) => sceneAnim.releaseLocomotion(id),
    recovery: {
      drag: finishDragRecoveryIfNeeded,
      boundaryActive: () => boundLocomotion.retreatActive,
      boundary: finishBoundaryRetreatRecovery,
    },
    cooldown: {
      scheduleIdle: scheduleIdleWalkCooldown,
      finish: (at) => {
        boundLocomotion.cooldownUntil = at + POST_WALK_TURN_COOLDOWN_MS;
        boundLocomotion.retreatCooldownUntil = Math.max(
          boundLocomotion.retreatCooldownUntil,
          at + POST_WALK_TURN_COOLDOWN_MS,
        );
      },
    },
    idlePose: setBonesToIdle,
    seated: () => boundSeat.intent.isSitting && !dragging,
    settleSeconds: POST_WALK_TURN_SETTLE_SEC,
    minYaw: POST_WALK_TURN_MIN_YAW,
    log: faceTurnLog,
  },
  pose: () => ({
    leftClip: TURNING_LEFT_CLIP,
    rightClip: TURNING_RIGHT_CLIP,
    poses: TURNING_POSES,
    // The catalog/composer follow an async preload; resolve them when needed.
    blendPose,
    applyPose,
    chainCrossfadeDuration: POST_WALK_TURN_CHAIN_CROSSFADE_SEC,
    entryCrossfadeDuration: POST_WALK_TURN_ENTRY_CROSSFADE_SEC,
  }),
});

function finalizePostWalkTurnFacing(explicitYaw = null) {
  avatarTurning.finish(explicitYaw);
}
function enforcePostWalkTurnPinnedPosition() {
  avatarTurning.pin();
}
function isPostWalkTurnRootLocked() {
  return avatarTurning.locked();
}
function clearAvatarRootMotionOffsetsForTurn() {
  avatarTurning.clearOffsets();
}
function queueRootLockedFaceTurn(targetYaw = null, position = null) {
  return avatarTurning.queue(targetYaw, position);
}

function scheduleIdleWalkCooldown(now = performance.now()) {
  boundLocomotion.idleNextCheck =
    now + randomBetween(IDLE_WALK_CONFIG.delayMin, IDLE_WALK_CONFIG.delayMax);
}

/** Clear queued idle roam / walk-to-point locomotion (post-walk turn included). */
function clearIdleRoamLocomotion() {
  boundLocomotion.walking.shouldWalk = false;
  boundLocomotion.walking.isWalking = false;
  boundLocomotion.moving = false;
  boundLocomotion.retreatActive = false;
  finalizePostWalkTurnFacing();
}

/** Block random idle roam during the island tour; consumable offer walk uses its own path. */
const dragAnimation = createDragAnimation({
  instances: avatarInstances,
  controller: getAnimController,
  binding: {
    ids: () => ({
      owner: dragOwnerId,
      active: activeAnimInstanceId,
      primary: primaryAvatarId,
    }),
    runtime: getActiveAvatarRuntime,
    isOwner: isDragOwnerId,
    withAvatar: runWithAvatarInstance,
  },
  reaction: {
    read: () => ({
      emotion: boundBehavior.emotion,
      source: boundBehavior.source,
      reacting: boundBehavior.reacting,
      tags: reactionPlayback.tagsActive,
      speaking: isSpeaking,
    }),
    write: (patch) => {
      if ("emotion" in patch) boundBehavior.emotion = patch.emotion;
      if ("source" in patch) boundBehavior.source = patch.source;
      if ("reacting" in patch) boundBehavior.reacting = patch.reacting;
    },
  },
  claims: {
    releaseLocomotion: (...args) => sceneAnim.releaseLocomotion(...args),
    releaseSit: (id) => sceneAnim.releaseSit(id),
    releaseEntry: (id) => sceneAnim.releaseEntry(id),
    releaseFall: (id) => sceneAnim.releaseFall(id),
    claimDrag: (id) => sceneAnim.claimDrag(id),
    releaseDrag: (id) => sceneAnim.releaseDrag(id),
    claimSpeechBody: (...args) => sceneAnim.claimSpeechBody(...args),
  },
  locomotion: {
    clear: clearIdleRoamLocomotion,
    schedule: scheduleIdleWalkCooldown,
  },
  recovery: { clear: clearDragRecoveryState, clearFall: clearAvatarFall },
  cancelPet: cancelPetReaction,
  animation: {
    stopClip: () => stopCurrentVRMA(true, true),
    clearIdle: () => {
      if (boundPlayback.idle) boundPlayback.idle = null;
    },
    settle: () => {
      beginVrmaToIdleSoftBlend();
      writePoseBindBaseline(1, -2);
    },
    unlock: () => {
      boundPlayback.randomIdle = false;
      boundPlayback.locked = false;
      boundPlayback.paused = false;
      boundPlayback.pauseUntil = 0;
    },
  },
});

function interruptAnimationsForDrag() {
  dragAnimation.interrupt();
}
function ensureDragOverrideActive() {
  dragAnimation.ensure();
}
function restoreAnimationsAfterDrag(instance) {
  dragAnimation.restore(instance);
}

function processPostWalkTurnClip(deltaTime, time) {
  avatarTurning.tick(deltaTime, time);
}

const reactionPose = createReactionPosePolicy({
  read: () => ({
    emotion: boundBehavior.emotion,
    source: boundBehavior.source,
    dragging,
    sitting: boundSeat.intent.isSitting,
    local: true,
  }),
  write: (patch) => {
    if ("emotion" in patch) boundBehavior.emotion = patch.emotion;
    if ("source" in patch) boundBehavior.source = patch.source;
    if ("reacting" in patch) boundBehavior.reacting = patch.reacting;
    if ("tags" in patch) reactionPlayback.tagsActive = patch.tags;
    if ("idlePause" in patch) boundPlayback.paused = patch.idlePause;
    if ("pauseEnd" in patch) boundPlayback.pauseUntil = patch.pauseEnd;
    if ("locked" in patch) boundPlayback.locked = patch.locked;
    if ("idle" in patch) boundPlayback.idle = patch.idle;
    if ("random" in patch) boundPlayback.randomIdle = patch.random;
  },
  ids: () => ({
    performer: speechPerformerId,
    active: activeAnimInstanceId,
    primary: primaryAvatarId,
  }),
  runtime: getActiveAvatarRuntime,
  instance: () => avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
  claims: {
    reason: ANIM_REASON.SPEECH_REACTIONS,
    claim: (...args) => sceneAnim.claimSpeechBody(...args),
    release: (...args) => sceneAnim.releaseSpeechBody(...args),
    override: (id) => sceneAnim.getDominant(id).layer === ANIM_LAYER.OVERRIDE,
  },
  activity: {
    yields: shouldYieldBodyToActivity,
    cancelPet: cancelPetReaction,
    resetRest: resetIdleAutonomousRestTimers,
    dragOwner: isDragOwnerId,
    turning: isAvatarPostWalkTurnActive,
    dragActive: isActiveAvatarDragOwner,
    tutorial: () => false,
    clearRoam: clearIdleRoamLocomotion,
  },
  animation: {
    stop: () => stopCurrentVRMA(true, true),
    cancelSequence: cancelAvatarReactionSequence,
    resolve: resolveReactionAnimation,
  },
  speech: {
    select: ensureSpeechPerformerFromEvent,
    userReply: isUserSpeechReplyActive,
    clearThinking: clearThinkingHoldTracking,
    resetClip: resetSpeechVrmaState,
    ensureClip: ensureSpeechVrmaForEmotion,
    audioStarted: () => speechLipSync.localAudioStarted,
    audioPlaying: () => speechLipSync.playing,
    reflect: () => {
      void playReactions(
        [{ reactionType: "reflecting", duration: null }],
        "turn",
      );
    },
  },
  poses: { apply: applyEmotionPose },
});

function applyEmotionPose(...args) {
  return proceduralReactions.apply(...args);
}

function tickEmotionReactions(...args) {
  reactionPose.tick(...args);
}

function isConsumableAnimationBlockingSpeech() {
  if (!consumableOffer.active) return false;
  // Only eating/drinking owns the body — arms-out wait must still allow talking.
  return consumableOffer.phase === "consuming";
}

function suppressSpeechBodyReactionWhileSitting() {
  reactionPose.suppressSeated();
}
function prepareViewerForSpeechPlayback() {
  reactionPose.prepareViewer();
}
function prepareSpeechReactionPlayback(data = null) {
  reactionPose.prepareSpeech(data);
}
function claimSpeechBodyForActiveAvatar(reason = ANIM_REASON.SPEECH_REACTIONS) {
  return reactionPose.bodyClaim(reason);
}
function releaseSpeechBodyForActiveAvatar(
  reason = ANIM_REASON.SPEECH_REACTIONS,
) {
  return reactionPose.bodyClaim(reason, true);
}

/** Scene activities advance once per fixed step — not per avatar tick. */
let _sceneActivityAdvanceToken = NaN;
function advanceSceneActivities(deltaTime, t) {
  if (_sceneActivityAdvanceToken === simulationTime) return;
  _sceneActivityAdvanceToken = simulationTime;
  if (consumableOffer.active) {
    updateConsumableOffer(deltaTime, t);
  }
}

const surfaceDiagnostics = createSurfaceDiagnostics({
  resolveAvatar: (avatarId) => {
    const id = avatarId || activeAnimInstanceId || primaryAvatarId || "avatar";
    return {
      id,
      runtime: avatarInstances.get(id)?.runtime || getActiveAvatarRuntime(),
    };
  },
  pose: () => boundSeat.intent?.random,
});

// Earlier fall/animation factories call these only after viewer initialization.
function describeSurfaceSupport(match, options) {
  return surfaceDiagnostics.describe(match, options);
}
function logAvatarSurfaceSupport(...args) {
  return surfaceDiagnostics.attach(...args);
}
function logAvatarFallEvent(message) {
  return surfaceDiagnostics.fall(message);
}

const runtimeLayers = createRuntimeLayers({
  read: () => ({
    id: activeAnimInstanceId || primaryAvatarId,
    sitting: boundSeat.intent.isSitting,
    surface: boundSeat.surface,
    emotion: boundBehavior.emotion,
  }),
  controller: getAnimController,
  claims: {
    sit: (id) => sceneAnim.claimSit(id),
    releaseSit: (id) => sceneAnim.releaseSit(id),
    locomotion: (id, reason) => sceneAnim.claimLocomotion(id, reason),
    releaseLocomotion: (id) => sceneAnim.releaseLocomotion(id),
    speech: (id, reason) => sceneAnim.claimSpeechBody(id, reason),
    releaseSpeech: (id, reason) => sceneAnim.releaseSpeechBody(id, reason),
  },
  consumableOwns: isConsumableActivityOwned,
  volleyOwns: (id) => sceneAnim.isVolley(id),
  locomotion: {
    busy: isAvatarLocomotionBusy,
    turning: isAvatarPostWalkTurnActive,
  },
  dragRecovering: () => Boolean(getActiveAvatarRuntime()?.dragRecoveryActive),
  speechActive: () => reactionPlayback.tagsActive || sentenceReactions.running,
  logSit: (id, surface) =>
    logAvatarSurfaceSupport(id, "sit", surface, "sitting"),
});
function syncRuntimeAnimLayers() {
  runtimeLayers.sync();
}

function isConsumableActivityOwned(avatarId) {
  return sceneAnim.isReaching(avatarId) || sceneAnim.isConsuming(avatarId);
}

const bodyDispatcher = createAvatarBodyDispatcher({
  active: () => ({
    model: boundRig.model,
    id: activeAnimInstanceId || primaryAvatarId,
  }),
  ownership: {
    dominant: (id) => sceneAnim.getDominant(id),
    sync: syncRuntimeAnimLayers,
    footAnchored: () => Boolean(getActiveAvatarRuntime()?.standUpFootAnchor),
    note: (id, dominant) =>
      noteAnimDominant(id, dominant, {
        currentEmotion: boundBehavior.emotion,
        animationLocked: boundPlayback.locked,
        dragging,
      }),
    releaseLocomotion: (id) => sceneAnim.releaseLocomotion(id),
  },
  drag: {
    active: () => dragging,
    ownsActive: isActiveAvatarDragOwner,
    stopClips: () => {
      stopCurrentVRMA(true, true);
      boundPlayback.idle = null;
    },
  },
  speech: {
    emotion: () => boundBehavior.emotion,
    orphaned: (id) =>
      boundBehavior.emotion === "reflecting" &&
      Boolean(id) &&
      id !== speechPerformerId &&
      !speechPerformer.hasBackground(id),
    clearOrphan: (id) => {
      boundBehavior.emotion = "neutral";
      boundBehavior.reacting = false;
      if (boundBehavior.source === "turn" || boundBehavior.source === "python")
        boundBehavior.source = null;
      sceneAnim.releaseSpeechBody(id, null);
    },
    react: (step, time) =>
      tickEmotionReactions(boundRig.model, time, step, boundRig.bones),
  },
  activity: {
    volleyOwns: (id) => volleyRally.active && sceneAnim.isVolley(id),
    volley: updateVolleyRally,
    musicPlaying: () => Boolean(musicNowPlaying),
    sleepRequired: (id) => shouldForceSleepFromEnergy(getAvatarEnergyLevel(id)),
    stand: (id) => beginOsSeatStandUp(avatarInstances.get(id)),
    startRest: maybeStartAutonomousRest,
    sitTick: tickSitOrPausePath,
    sitState: () => ({
      sitting: boundSeat.intent.isSitting,
      corner: boundSeat.surface?.cornerSide,
      variation: boundSeat.intent.random,
    }),
    sitPose: (time, variation) =>
      applySittingAnimation(boundRig.model, boundRig.bones, time, variation),
    rest: (id, step, time) =>
      tickAutonomousRest(avatarInstances.get(id), step, time),
  },
  locomotion: {
    busy: isAvatarLocomotionBusy,
    turning: isAvatarPostWalkTurnActive,
    clipState: () => ({
      hasCurrentAction: Boolean(boundPlayback.action),
      hasActiveIdle: Boolean(boundPlayback.idle),
      locomotionFile: boundPlayback.locomotionFile,
    }),
    canWalk: () =>
      canIdleRoamAround() ||
      boundLocomotion.walking.shouldWalk ||
      boundLocomotion.walking.isWalking,
    walking: () =>
      boundLocomotion.walking.shouldWalk || boundLocomotion.walking.isWalking,
    walk: (timestamp, step, time) =>
      handleIdleWalking(timestamp, step, time, boundRig.bones),
  },
  idle: {
    tick: tickIdleBody,
    bones: setBonesToIdle,
    extendPause: (timestamp) => {
      if (boundPlayback.paused)
        boundPlayback.pauseUntil = Math.max(
          boundPlayback.pauseUntil,
          timestamp + IDLE_WALK_CONFIG.pauseExtension,
        );
    },
  },
});

function tickAvatarBody(deltaTime, time) {
  bodyDispatcher.tick(deltaTime, time);
}

function tickSitOrPausePath(_deltaTime, t) {
  idlePolicy.pause(t);
}

function scheduleNextAutonomousRest(
  runtime,
  now = performance.now(),
  options = {},
) {
  return autonomousRest.schedule(runtime, now, options);
}

const restCorners = createRestCorners({
  instances: avatarInstances,
  multiMonitor: isMultiMonitorActive,
  display: getDisplayForAvatar,
  bounds: getEffectiveWalkBoundsForAvatar,
});

function chooseAvailableAutonomousCorner(instance) {
  return restCorners.select(instance);
}

function tickSleepZzzOverlay() {
  if (!canvasParent || !camera || !renderer) return;
  const width = renderer.domElement.clientWidth || 0;
  const height = renderer.domElement.clientHeight || 0;
  const sleepers = [];
  for (const [id, instance] of avatarInstances) {
    const rest = instance?.runtime?.autonomousRest;
    const head = instance?.runtime?.body?.head;
    if (!rest || rest.kind !== "sleep" || rest.phase !== "resting" || !head)
      continue;
    const pos = getScreenPosition(head, camera, renderer);
    const visible =
      pos.x >= -48 &&
      pos.y >= -48 &&
      pos.x <= width + 48 &&
      pos.y <= height + 48;
    sleepers.push({ id, x: pos.x, y: pos.y, visible });
  }
  sleepZzz.tick({ parent: canvasParent, nowMs: performance.now(), sleepers });
}

const restSurfaces = createRestSurfaces({
  binding: {
    id: () => activeAnimInstanceId || primaryAvatarId,
    surface: () => boundSeat.surface,
    sitting: () => boundSeat.intent.isSitting,
  },
  contact: (instance) => getFallContactGlobalXY(instance?.runtime),
  hipContact: () =>
    boundRig.bones?.hips && camera
      ? getAikoMateGlobalBoneXY(boundRig.bones.hips, camera)
      : null,
  surfaces: listCachedSitSurfaces,
  fallback: getFallbackTaskbarForFall,
});
function isAvatarAlreadySeated(instance) {
  return restSurfaces.isSeated(instance);
}
function captureRestHipSurfaceMatch(instance) {
  return restSurfaces.capture(instance);
}
function getHipAssistSurface(instance) {
  return restSurfaces.assist(instance);
}

function markRestHipSnapDirty(instance) {
  const runtime = instance?.runtime;
  if (!runtime) return;
  runtime.sitSnapSettled = false;
}

const restFacing = createRestFacing({
  read: () => ({
    model: boundRig.model,
    hips: boundRig.bones?.hips,
    motion: boundMotion.root,
  }),
  scope: runWithAvatarInstance,
  markDirty: markRestHipSnapDirty,
  yaw: {
    sleep: getAvatarSleepYaw,
    forward: getAvatarForwardYaw,
    delta: shortestYawDelta,
  },
});
function setSleepClipFacing(instance, enabled) {
  restFacing.set(instance, enabled);
}

function restoreStandConstraintAfterAutonomousRest(instance, state) {
  const runtime = instance?.runtime;
  if (!runtime) return;
  runtime.standConstraintSuspended = false;
  // Sleep/sit on a window or taskbar should leave hips on that ledge.
  if (state?.surfaceMatch) return;
  if (state?.resumeStandConstraint && runtime.isStandingOnSurface) {
    runtime.standSnapSettled = false;
    requestStandContactReplant(runtime);
  }
}

function rememberStandingFootprint(instance) {
  footPlant.remember(instance);
}

function resolveStandUpFootAnchor(instance) {
  return footPlant.resolve(instance);
}

function maybeAlignStandUpFeetAfterMixer(instance) {
  return footPlant.tick(
    instance || avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
  );
}

function finishStandUpFootAlignment(instance) {
  footPlant.finish(instance);
}

function beginAutonomousRestExit(instance, options = {}) {
  return autonomousRest.exit(instance, options);
}

function tickAutonomousRest(instance, deltaTime = 1 / 60, t = simulationTime) {
  return autonomousRest.tick(instance, deltaTime, t);
}

function maybeStartAutonomousRest() {
  return autonomousRest.maybeStart();
}

function wakeAllAutonomousRest(options = {}) {
  return autonomousRest.wakeAll(options);
}

function resetIdleAutonomousRestTimers() {
  return autonomousRest.resetIdleTimers();
}

const idlePlaylist = createIdlePlaylist({
  getContext: () => ({
    instance: avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    animationArray: boundPlayback.queue,
    activeIdle: boundPlayback.idle,
    currentAction: boundPlayback.action,
    softUntil: speechIdleSettle.until,
    energy: getAvatarEnergyLevel(activeAnimInstanceId || primaryAvatarId),
  }),
  patchState: (patch) => {
    if ("animationArray" in patch) boundPlayback.queue = patch.animationArray;
    if ("activeIdle" in patch) boundPlayback.idle = patch.activeIdle;
    if ("currentAction" in patch) boundPlayback.action = patch.currentAction;
    if ("isIdlePause" in patch) boundPlayback.paused = patch.isIdlePause;
    if ("idlePauseEndTime" in patch)
      boundPlayback.pauseUntil = patch.idlePauseEndTime;
  },
  getInstance: (id) => avatarInstances.get(id),
  withAvatar: runWithAvatarInstance,
  play: (file, callbacks) =>
    playVRMA(getVrmaUrl(file), 0, null, callbacks.started, callbacks.finished),
  stopClip: () => stopCurrentVRMA(true, true),
  render: {
    pose: (t) =>
      posingAnimation(
        boundRig.model,
        t,
        boundRig.bones,
        boundLocomotion.heading >= 90 && boundLocomotion.heading <= 270
          ? 1
          : -1,
      ),
    follow: (t) => followMouse(boundRig.model, t, boundRig.bones),
    expression: defineExpression,
    hold: (t) => {
      setBonesToIdle(t);
      defineExpression("normal", t);
      followMouse(boundRig.model, t, boundRig.bones);
    },
  },
  props: {
    spawn: (kind) => {
      if (kind === "phone") void spawnPhone("phone");
      else void spawnPlushie();
    },
    remove: (kind) => {
      if (kind === "phone") removePhoneForActiveAvatar();
      else removePlushieForActiveAvatar();
    },
  },
  startReading: startStandingReadingIdle,
  choose: () => ({ file: "posing" }),
});

const idlePolicy = createIdlePolicy({
  read: () => ({
    id: activeAnimInstanceId || primaryAvatarId,
    model: boundRig.model,
    volleySession: volleyPlaySession,
    ballGrabbed: physicsObjectState.grabbed,
    dragging,
    sitting: boundSeat.intent.isSitting,
    chasing: boundMotion.chasing,
    pause: boundPlayback.paused,
    pauseEnd: boundPlayback.pauseUntil,
    locked: boundPlayback.locked,
    speaking: isSpeaking,
    idle: boundPlayback.idle,
    action: boundPlayback.action,
    emotion: boundBehavior.emotion,
    lastSit: boundSeat.wasSitting,
    sitDeadline: boundSeat.variationDeadline,
    sitVariation: boundSeat.intent.random,
    surface: boundSeat.surface,
  }),
  patch: (update) => {
    if ("emotion" in update) boundBehavior.emotion = update.emotion;
    if ("random" in update) boundPlayback.randomIdle = update.random;
    if ("reacting" in update) boundBehavior.reacting = update.reacting;
    if ("pause" in update) boundPlayback.paused = update.pause;
    if ("pauseEnd" in update) boundPlayback.pauseUntil = update.pauseEnd;
    if ("sitDeadline" in update)
      boundSeat.variationDeadline = update.sitDeadline;
    if ("lastSit" in update) boundSeat.wasSitting = update.lastSit;
    if ("sitVariation" in update) boundSeat.intent.random = update.sitVariation;
  },
  volley: {
    owns: (id) => sceneAnim.isVolley(id),
    interrupt: interruptAnimationsForVolleyBall,
  },
  activityOwns: shouldYieldBodyToActivity,
  music: tickMusicDance,
  startRest: maybeStartAutonomousRest,
  locomotion: {
    busy: isAvatarLocomotionBusy,
    canRoam: canIdleRoamAround,
    walk: (timestamp, deltaTime, t) =>
      handleIdleWalking(timestamp, deltaTime, t, boundRig.bones),
  },
  pose: { bones: setBonesToIdle, normal: (t) => defineExpression("normal", t) },
  playlist: (t) => idlePlaylist.tick(t),
  sitting: {
    choose: randomSittingPoseId,
    instance: (id) => avatarInstances.get(id),
    startReading: maybeStartSittingRead,
  },
  pauseExtension: () => IDLE_WALK_CONFIG.pauseExtension,
  randomBetween,
});
function tickIdleBody(deltaTime, t) {
  idlePolicy.tick(deltaTime, t);
}

function isSpeechTagReactionPlaybackActive() {
  return reactionPlayback.tagsActive;
}

function getSpeechReactionTimelineElapsedMs() {
  const elapsedSec = getSpeechPlaybackElapsedSec();
  if (elapsedSec > 0) return elapsedSec * 1000;
  if (speechLipSync.startedAtSec > 0)
    return Math.max(
      0,
      (performance.now() / 1000 - speechLipSync.startedAtSec) * 1000,
    );
  return 0;
}

function isUserSpeechReplyActive() {
  return isSpeaking || speechTurnController?.isSpeechPipelineActive?.();
}

function getAikoMateGlobalBoneXYPrecise(bone, camera) {
  if (!bone) return null;
  const point = projection.nodeToGlobal(bone, camera, renderer, {
    round: false,
  });
  return point ? { globalX: point.x, globalY: point.y } : null;
}

function getAikoMateGlobalBoneXY(bone, camera) {
  const point = getAikoMateGlobalBoneXYPrecise(bone, camera);
  if (!point) return null;
  return {
    globalX: Math.round(point.globalX),
    globalY: Math.round(point.globalY),
  };
}

function worldToCanvas(...args) {
  return projection.worldToCanvas(...args);
}

function worldPointToCanvas(point) {
  return projection.worldPointToCanvas(point);
}

function globalMouseToCanvas(mouse, bounds) {
  return avatarHitTesting.canvasPoint(mouse, bounds);
}
function isMouseNearAvatar(
  mouse,
  body,
  _camera,
  _renderer,
  bounds,
  windowPoint = null,
) {
  return avatarHitTesting.near(mouse, body, bounds, windowPoint);
}

function cancelPetReaction(instance, options) {
  return petReactions.cancel(instance, options);
}

function preparePetReaction(instance, state) {
  return petPose.prepare(instance, state);
}
function restorePetReaction(instance, state, options) {
  return petPose.restore(instance, state, options);
}

function updatePetting(mouse, nearHead) {
  pettingControl.update(mouse, nearHead);
}
async function registerPet(instance) {
  await pettingControl.register(instance);
}

document.addEventListener("aikomate:intimacy-progress", (event) => {
  const avatarId = String(event?.detail?.avatarId || "").trim();
  if (!avatarId) return;
  const hubId = primaryAvatarId;
  if (hubId !== avatarId) return;
  loadHubOwnerStatsAndIntimacy(avatarId);
});

// Shared props: spawning, held input, room physics, and consumable ownership.

const objectSpawning = createPhysicsObjectSpawning({
  binding: {
    read: () => ({
      key: physicsObjectState.key,
      object: physicsObjectState.object,
      volley: physicsObjectState.volley,
    }),
    write: (patch) => {
      if ("key" in patch) physicsObjectState.key = patch.key;
      if ("object" in patch) physicsObjectState.object = patch.object;
      if ("volley" in patch) physicsObjectState.volley = patch.volley;
    },
  },
  scene: () => scene,
  discoverVolley: getVolleyBallInstance,
  radius: computeBallRadiusFromInstance,
  metadata: (key) => consumableSpawnMeta[key],
  placement: {
    ball: getBeachBallSpawnPosition,
    food: getConsumableSpawnPosition,
  },
  motion: {
    reset: resetBallMotionState,
    clearGrab: () => physicsGrabOffset.set(0, 0, 0),
    radius: (value) => {
      physicsObjectState.radius = value;
    },
    depth: (value) => {
      physicsObjectState.planeZ = value;
    },
  },
  compile: compileConsumableInstance,
});

const consumables = createConsumablePool({
  getRaw: (key) => objectCache[key],
  getDefinition: (key) => CONSUMABLE_DEFINITIONS[key],
  getScene: () => scene,
  instances: objectInstances,
  register: objectLibrary.register,
  releaseInstance: objectLibrary.release,
  compile: compileConsumableInstance,
  onRelease: (object) => {
    objectSpawning.forget(object);
    if (physicsObjectState.object === object)
      releaseActivePhysicsObjectReference(object);
  },
  defaultLightFactor: CONSUMABLE_DEFAULT_LIGHT_FACTOR,
});
const consumableSpawnMeta = consumables.metadata;

/** Hold snacks near the offer/reach depth so Z does not need arrow-key tuning to give. */
const CONSUMABLE_GRAB_TARGET_Z = 1.55 + WORLD_Z_PLATFORM_OFFSET;
const CONSUMABLE_GRAB_Z_EASE_DURATION = 0.5;
const CONSUMABLE_SPAWN_DEPTH = 2 + WORLD_Z_PLATFORM_OFFSET;
const CONSUMABLE_SPAWN_SCREEN_OFFSET_PX = 56;
const CONSUMABLE_BOUNCE = 0.38;
const CONSUMABLE_PLANAR_DAMPING = 0.72;
const CONSUMABLE_REST_VELOCITY_Y = 0.001;
const CONSUMABLE_REST_PLANAR_SPEED = 0.0025;
const CONSUMABLE_FLOOR_CONTACT_EPS = 0.02;

const physicsObjectState = createPhysicsObjectState();

function getVolleyBallInstance() {
  return physicsObjectLifecycle.getVolley();
}

/** Point grab/physics back at the volleyball when a consumable is removed. */
function restoreVolleyBallAsActivePhysicsObject() {
  return physicsObjectLifecycle.restoreVolley();
}

function releaseActivePhysicsObjectReference(obj) {
  return physicsObjectLifecycle.release(obj);
}

function assignPhysicsObjectRoomFromAvatar(instance = null) {
  return propRoomMembership.assign(instance);
}
function commitPhysicsObjectRoomAfterUserDrag() {
  return propRoomMembership.commitDrop();
}
function clearPhysicsObjectRoom() {
  propRoomMembership.clear();
}
function isAvatarInPhysicsObjectRoom(instance) {
  return propRoomMembership.includes(instance);
}
function getPreferredAvatarInPhysicsObjectRoom() {
  return propRoomMembership.preferred();
}

const consumableGrabZAnim = {
  active: false,
  from: 0,
  to: CONSUMABLE_GRAB_TARGET_Z,
  time: 0,
  duration: CONSUMABLE_GRAB_Z_EASE_DURATION,
  ease: "easeOut",
};

const consumableDrag = createConsumableDrag({
  state: consumableGrabZAnim,
  object: () => physicsObjectState.object,
  held: isConsumableGrabActive,
  focused: getFocusedAvatarInstance,
  standing: isAvatarStandingOnSurface,
  lockedDepth: getAvatarStandLockedZ,
  depth: {
    read: () => physicsObjectState.planeZ,
    write: (value) => {
      physicsObjectState.planeZ = value;
    },
  },
  pointer: {
    read: () => ({
      x: globalMouseX,
      y: globalMouseY,
      scaleFactor: globalMouseScale,
    }),
    bounds: getWindowBoundsCached,
    toWindow: getGlobalMouseWindowPoint,
  },
  hovered: findHoveredConsumableDragAvatar,
  move: moveBallToMouse,
  grabDepth: CONSUMABLE_GRAB_TARGET_Z,
  offerDepth: CONSUMABLE_OFFER_TARGET_Z,
});

const physicsGrabOffset = new THREE.Vector3();

const heldObjectInput = createHeldObjectInput({
  target: window,
  pointer: {
    update: updateMouseStateFromEvent,
    bounds: getWindowBoundsCached,
    read: () => ({
      x: globalMouseX,
      y: globalMouseY,
      scaleFactor: globalMouseScale,
    }),
  },
  blocked: (event) =>
    isEventOverAvatarUi(event) ||
    isEventOverBoneDebugControls(event) ||
    isPropGizmoHovering(),
  pick: pickPhysicsObjectGrabTarget,
  physics: {
    read: () => ({
      grabbed: physicsObjectState.grabbed,
      object: physicsObjectState.object,
    }),
    hold: () => {
      physicsObjectState.grabbed = true;
      physicsObjectState.inFlight = false;
      physicsObjectState.velocity.x =
        physicsObjectState.velocity.y =
        physicsObjectState.velocity.z =
          0;
    },
  },
  consumable: {
    prepare: (event) => {
      physicsObjectState.planeZ = physicsObjectState.object.position.z;
      resetBallWheelThrowAccum();
      const point = screenPointToWorldOnPlane(
        event.clientX,
        event.clientY,
        physicsObjectState.planeZ,
      );
      if (point) {
        physicsGrabOffset.copy(physicsObjectState.object.position).sub(point);
        physicsGrabOffset.z = 0;
      } else physicsGrabOffset.set(0, 0, 0);
    },
    easeDepth: startConsumableGrabDepthEase,
    grabActive: isConsumableGrabActive,
    physicsActive: isConsumablePhysicsActive,
    move: updateHeldConsumablePlacement,
    release: releaseConsumableGrab,
  },
  volley: {
    prepare: () => {
      restoreVolleyBallAsActivePhysicsObject();
      const instance = getPreferredAvatarInPhysicsObjectRoom();
      if (instance)
        runWithAvatarInstance(instance, interruptAnimationsForVolleyBall);
    },
    place: () => {
      physicsObjectState.placed = true;
      setVolleyBallPickupDepth();
    },
    start: startVolleyRally,
    move: moveBallToMouse,
    release: releaseGrabbedBall,
  },
  // Depth input is constructed next; event handlers resolve it only after attach.
  depth: {
    resetWheel: resetBallWheelThrowAccum,
    refresh: refreshHeldDepthKeyStart,
    addWheel: (event) => depthInput.addWheel(event),
    releaseIntent: (time) => depthInput.releaseIntent(time),
  },
  avatar: {
    dragged: getDragOwnerInstance,
    adjustDepth: (instance, delta) =>
      runWithAvatarInstance(instance, () =>
        adjustAvatarDepthTargetByLogDelta(delta),
      ),
  },
  viewportHeight: () => window.innerHeight,
  depthSensitivity: AVATAR_DEPTH_WHEEL_LOG_SENSITIVITY,
});
const depthInput = createDepthInput({
  platform: window.electronAPI?.platform,
  viewportHeight: () => window.innerHeight,
  read: () => ({
    dragging,
    model: boundRig.model,
    grabbed: physicsObjectState.grabbed,
    consumable: isConsumablePhysicsActive(),
  }),
  adjustAvatarDepth: adjustAvatarDepthTargetByWorldDelta,
  releaseBall: (velocity, time, assisted) =>
    releaseGrabbedBall(velocity, time, assisted),
  releaseConsumable: (time) => releaseConsumableGrab(time),
});
window.addEventListener("blur", () => depthInput.reset());
window.addEventListener("beforeunload", () => depthInput.reset());
// Earlier pipeline adapters defer access until startup has constructed this owner.
function refreshHeldDepthKeyStart() {
  depthInput.refresh();
}
function resetBallWheelThrowAccum() {
  depthInput.resetWheel();
}
function tickBallWheelThrowRelease(now) {
  depthInput.tickWheel(now);
}
function updateHeldDepthKeyControl(dt) {
  depthInput.tickAvatar(dt);
}

const ballRelease = createBallRelease({
  getContext: () => ({
    grabbed: physicsObjectState.grabbed,
    consumable: isConsumablePhysicsActive(),
    offerActive: consumableOffer.active,
    primaryId: primaryAvatarId,
    simulationTime,
  }),
  readPointer: heldObjectInput.snapshot,
  commitRoom: commitPhysicsObjectRoomAfterUserDrag,
  clearMomentum: () => heldObjectInput.clearMomentum(),
  rally: volleyRally,
  consumable: {
    nearHand: isConsumableNearAvatarHand,
    accept: acceptConsumableOffer,
    finish: (velocity) => {
      Object.assign(physicsObjectState.velocity, velocity);
      physicsObjectState.inFlight = false;
      physicsObjectState.grabbed = false;
      resetBallWheelThrowAccum();
      physicsGrabOffset.set(0, 0, 0);
      consumableGrabZAnim.active = false;
      heldObjectInput.clearMomentum({ resetTime: true });
    },
  },
  volley: {
    prepare: promoteVolleyToWaitThrowIfAtMark,
    predict: predictVolleyArrivalStyle,
    setStyle: (style) => {
      volleyHitStyle = style;
    },
    resetHit: resetVolleyHitPoseClip,
    clipSpeed: (style) =>
      (style === 2 ? VOLLEY_JUMPING_CLIP : VOLLEY_CLIP).speed,
    claim: (id) => sceneAnim.claimVolley(id),
    applyHit: (instance) => {
      const apply = () => {
        boundBehavior.emotion = "playVolley";
        boundBehavior.reacting = true;
        boundPlayback.randomIdle = false;
      };
      if (instance?.id && instance.id !== primaryAvatarId)
        runWithAvatarInstance(instance, apply);
      else apply();
    },
    finish: (velocity, depth, time) => {
      physicsObjectState.grabbed = false;
      applyVolleyThrowVelocity(velocity, depth);
      physicsObjectState.placed = false;
      touchVolleyPlaySession();
      heldObjectInput.setMomentum(velocity, time);
      resetBallWheelThrowAccum();
    },
  },
});
function releaseConsumableGrab(now) {
  return ballRelease.releaseConsumable(now);
}
function releaseGrabbedBall(zVelocity, now, depthAssistedThrow) {
  return ballRelease.releaseVolley(zVelocity, now, depthAssistedThrow);
}

const BALL_SCREEN_HIT_RADIUS = 5;

const BOUNDARY_RADIUS_FACTOR = 0.57;
/** Physics objects occupy the same room depth as avatars. */
const BALL_Z_MIN = WORLD_DEPTH_MIN;
const BALL_Z_MAX = WORLD_DEPTH_MAX;
const BOUNDARY_BOUNCE = 0.7;

const physicsObjectLifecycle = createPhysicsObjectLifecycle({
  state: physicsObjectState,
  active: activeObjects,
  instances: objectInstances,
  isConsumableKey: isConsumableObjectKey,
  forget: (object) => objectSpawning.forget(object),
  clearRoom: clearPhysicsObjectRoom,
  measureRadius: computeBallRadiusFromInstance,
  worldBox: getPhysicsObjectWorldBox,
  viewBounds: getViewBoundsForPhysicsObject,
  tuning: {
    consumableBounce: CONSUMABLE_BOUNCE,
    volleyBounce: BOUNDARY_BOUNCE,
    floorContactEpsilon: CONSUMABLE_FLOOR_CONTACT_EPS,
    restPlanarSpeed: CONSUMABLE_REST_PLANAR_SPEED,
    restVerticalSpeed: CONSUMABLE_REST_VELOCITY_Y,
  },
});

/** Volleyball shares the avatar back limit and bounces at its fixed pickup depth. */
function getVolleyBallDepthLimits() {
  return { minZ: AVATAR_DEPTH_MIN, maxZ: VOLLEY_PICKUP_Z };
}

function getConsumableBallDepthLimits(margin) {
  return { minZ: BALL_Z_MIN + margin, maxZ: BALL_Z_MAX - margin };
}

function isConsumablePhysicsActive() {
  return physicsObjectLifecycle.consumable();
}

function getBallRestitution() {
  return physicsObjectLifecycle.restitution();
}

function isConsumableGrabActive() {
  return physicsObjectLifecycle.heldConsumable();
}

const _tmpBoneWorld = new THREE.Vector3();

const _tmpAxisScreenVec = new THREE.Vector2();
const BALL_HITBOX_SCALE = 0.6;

// One assembly connects ball geometry, prediction and scoped avatar contacts.
const {
  flight: ballFlight,
  boundaries: ballBoundaries,
  prediction: volleyPrediction,
  receivers: volleyReceivers,
  geometry: physicsObjectGeometry,
  collision: avatarBallCollision,
  contacts: avatarBallContacts,
} = createBallPhysicsScene({
  ball: physicsObjectState,
  discarding: () => consumableThrow.active,
  session: () => volleyPlaySession,
  scene: {
    ready: () => Boolean(renderer && camera),
    canvasRect: getCanvasRectCached,
    projectPoint: worldPointToCanvas,
    unprojectPoint: screenPointToWorldOnPlane,
    projectObject: (object) => worldToCanvas(object, camera, renderer),
    ensureCameraBasis,
    cameraBasis: () => {
      ensureCameraBasis();
      return { right: _tmpCameraRight, up: _tmpCameraUp };
    },
  },
  room: {
    display: () =>
      isMultiMonitorActive()
        ? getPhysicsObjectRoomDisplay()
        : getPrimaryDisplayCached(),
    clientRect: getDisplayClientRect,
    viewBounds: getViewBoundsForPhysicsObject,
    inRoom: isAvatarInPhysicsObjectRoom,
  },
  avatar: {
    instances: avatarInstances,
    primaryId: () => primaryAvatarId,
    rig: boundRig,
    behavior: boundBehavior,
    withInstance: runWithAvatarInstance,
    hitbox: computeBoneHitboxMeta,
  },
  consumable: {
    active: isConsumablePhysicsActive,
    restitution: getBallRestitution,
    resting: isConsumableRestingOnFloor,
    depthLimits: getConsumableBallDepthLimits,
  },
  volley: {
    rally: volleyRally,
    depthLimits: getVolleyBallDepthLimits,
    launch: launchVolleyReturnBall,
  },
  time: () => simulationTime,
  tuning: {
    radiusFactor: BOUNDARY_RADIUS_FACTOR,
    depthMin: BALL_Z_MIN,
    depthMax: BALL_Z_MAX,
    planarDamping: CONSUMABLE_PLANAR_DAMPING,
    restVelocityY: CONSUMABLE_REST_VELOCITY_Y,
    minimumScreenRadius: BALL_SCREEN_HIT_RADIUS,
    hitboxScale: BALL_HITBOX_SCALE,
    repelCooldownMs: AVATAR_VOLLEY_REPEL_COOLDOWN_MS,
  },
});

function applyVolleyThrowVelocity(releaseVelocity, zVelocity) {
  const k = deriveVolleyThrowKinematics(releaseVelocity, zVelocity);
  physicsObjectState.velocity.x = k.vx;
  physicsObjectState.velocity.y = k.vy;
  physicsObjectState.velocity.z = k.vz;
  physicsObjectState.inFlight = k.inFlight;
}

function predictVolleyArrivalStyle(releaseVelocity, zVelocity) {
  const k = deriveVolleyThrowKinematics(releaseVelocity, zVelocity);
  return simulateBallReachStyle(k.vx, k.vy, k.vz, k.inFlight);
}

function simulateBallReachStyle(...args) {
  return volleyReceivers.select(...args);
}

function prepareConsumableSpawnTemplate(key) {
  return consumables.prepare(key);
}

function compileConsumableInstance(instance) {
  if (!instance || !renderer) return Promise.resolve();
  if (typeof renderer.compileAsync === "function") {
    return renderer.compileAsync(instance, camera, scene);
  }
  renderer.compile?.(instance, camera, scene);
  return Promise.resolve();
}

function primeConsumablePoolInstance(key) {
  return consumables.prime(key);
}

function releasePooledConsumableInstance(key, obj) {
  return consumables.release(key, obj);
}

function getPhysicsObjectWorldBox() {
  return physicsObjectGeometry.worldBox();
}
function getPhysicsObjectCollisionCenter(target = _tmpBoneWorld) {
  return physicsObjectGeometry.collisionCenter(target);
}
function getPhysicsObjectDepthHalf() {
  return physicsObjectGeometry.depthHalf();
}
function getPhysicsObjectScreenRadius() {
  return physicsObjectGeometry.screenRadius();
}

function isConsumableRestingOnFloor(bounds = null) {
  return physicsObjectLifecycle.resting(bounds);
}

function settleConsumableIfResting() {
  return physicsObjectLifecycle.settle();
}

function screenPointToWorldOnPlane(...args) {
  return projection.screenPointToWorldOnPlane(...args);
}

const interactionPlacement = createInteractionPlacement({
  avatars: {
    focused: getFocusedAvatarInstance,
    active: getActiveAvatarInstanceForBounds,
    walkBounds: getEffectiveWalkBoundsForAvatar,
    standing: isAvatarStandingOnSurface,
    lockedDepth: getAvatarStandLockedZ,
    surfaceBounds: getStandSurfaceWorldXBounds,
    visible: isAvatarWorldPositionVisible,
    standingY: getAvatarStandRootYAtDepth,
    reference: (fallback) =>
      primaryAvatarId ? avatarInstances.get(primaryAvatarId) : fallback,
  },
  rooms: {
    assign: assignPhysicsObjectRoomFromAvatar,
    displayRect: getDisplayClientRect,
    multi: isMultiMonitorActive,
    avatarDisplay: getDisplayForAvatar,
    primary: getPrimaryDisplayCached,
    cachedCanvasRect: getCanvasRectCached,
    avatarRect: getClientRectForAvatarDisplay,
    canvasRect: () => renderer.domElement.getBoundingClientRect(),
  },
  projection: {
    unproject: screenPointToWorldOnPlane,
    project: worldPointToCanvas,
    worldBounds: getBallWorldBounds,
  },
  marks: () => volleyRally.marks,
  tuning: {
    spawnDepth: CONSUMABLE_SPAWN_DEPTH,
    spawnScreenOffset: CONSUMABLE_SPAWN_SCREEN_OFFSET_PX,
    consumableDepth: CONSUMABLE_OFFER_TARGET_Z,
    minimumConsumableDepth: 0.35 + WORLD_Z_PLATFORM_OFFSET,
    volleyDepth: VOLLEY_MARK_Z,
    volleyX: VOLLEY_MARK_X,
    volleySpawnDepth: 0.4 + WORLD_Z_PLATFORM_OFFSET,
    roomEdgeInsetPx: CONSUMABLE_OFFER_ROOM_EDGE_INSET_PX,
  },
});

function getConsumableSpawnPosition() {
  return interactionPlacement.spawnConsumable();
}
function getConsumableOfferTargetXZ(instance = null) {
  return interactionPlacement.consumableTarget(instance);
}
function getVolleyMarkXZ(instance = null) {
  return interactionPlacement.volleyTarget(instance);
}

function listOnSceneConsumableParticipants() {
  const ids = [];
  for (const [id, instance] of avatarInstances) {
    if (instance?.vrm?.scene && isAvatarInPhysicsObjectRoom(instance))
      ids.push(id);
  }
  return ids;
}

function startConsumableOffer(objectKey) {
  // Snack reach preempts speech body on every on-scene avatar.
  const ids = listOnSceneConsumableParticipants();
  sceneAnim.clearSpeechBody(ids);
  try {
    cancelSpeechReactionTimeline();
  } catch {
    /* ignored */
  }
  activateConsumableOffer(objectKey);
}

function avatarNeedsStandUpForConsumable(instance) {
  return consumablePosture.needsStandUp(instance);
}
function beginStandUpBeforeConsumable(instance) {
  return consumablePosture.standUp(instance);
}
function beginOsSeatStandUp(instance) {
  return seatTransitions.standUp(instance);
}
function prepareAvatarForConsumableWalk(instance) {
  return consumablePosture.prepareWalk(instance);
}

function activateConsumableOffer(objectKey) {
  offerController.activate(objectKey);
}

const {
  rewards: consumableRewards,
  completion: mealCompletion,
  attachment: consumableAttachment,
  presentation: consumablePresentation,
  targeting: consumableTargeting,
  handoff: consumableHandoff,
} = createConsumableScene({
  offer: consumableOffer,
  instances: avatarInstances,
  scope: runWithAvatarInstance,
  rig: boundRig,
  behavior: boundBehavior,
  playback: boundPlayback,
  ball: physicsObjectState,
  stats: {
    roster: {
      read: () => lastKnownAvatarsList,
      write: (value) => {
        lastKnownAvatarsList = value;
      },
    },
    active: {
      id: getActiveAvatarStatsId,
      set: setActiveAvatarStats,
      load: loadHubOwnerStatsAndIntimacy,
    },
    primaryId: () => primaryAvatarId,
    boost: applyConsumableStatBoost,
    bumpIntimacy: bumpIntimacyProgressForAvatar,
    intimacy: intimacyState,
  },
  speech: {
    speaking: () => isSpeaking,
    performer: speechPerformer,
    performerId: () => speechPerformerId,
    lipSync: speechLipSync,
    clearPerformer: clearSpeechPerformerAvatar,
    pending: () => speechEventGate.hasPending(),
    flush: flushDeferredSpeech,
  },
  motion: {
    grabEase: consumableGrabZAnim,
    throwing: consumableThrow,
    grabOffset: physicsGrabOffset,
    clearStaleDragging: () => clearAvatarDraggingExcept(dragOwnerId),
    clearWalking: clearIdleRoamLocomotion,
  },
  roots: {
    sync: syncAvatarRootOffsetsFromScene,
    replant: requestStandContactReplant,
    confine: (instance) => enforceAvatarRoomBounds(instance, "snap"),
  },
  objects: { has: (key) => activeObjects.has(key), remove: removeObject },
  reset: {
    clips: resetAllConsumableClipTimelines,
    mouth: resetIdleMouthVisemes,
  },
  attachment: {
    key: getActiveConsumableObjectKey,
    definition: getConsumableDefinition,
    transform: getPropAttachTransform,
    kind: getConsumableKind,
    gizmoDragging: isPropGizmoDraggingConsumable,
  },
  targeting: {
    ready: () => Boolean(physicsObjectState.object && camera && renderer),
    multiMonitor: isMultiMonitorActive,
    center: () => getPhysicsObjectCollisionCenter(_tmpBoneWorld),
    screenRadius: getPhysicsObjectScreenRadius,
    depthHalf: getPhysicsObjectDepthHalf,
    inRoom: isAvatarInPhysicsObjectRoom,
    project: worldPointToCanvas,
    hitbox: computeBoneHitboxMeta,
  },
  handoff: {
    accept: (recipient, key) => offerController.accept(recipient, key),
    stopSpeech: forceStopAvatarSpeech,
    discardSpeech: discardViewerSpeechPlayback,
    selectSpeaker: setSpeechPerformerAvatar,
    edgeBlend: beginConsumableClipEdgeSoftBlend,
    resetWheel: resetBallWheelThrowAccum,
    supported: isAvatarStandingOnSurface,
    consumePose: consumingReaction,
    applyPose: (...args) => applyPoseBuffer(...args),
  },
  coordinator: sceneAnim,
  endOffer: () => offerController.end(),
});
function ensureConsumableStatBoostApplied(objectKey) {
  consumableRewards.apply(objectKey);
}

function isConsumableEndingAnimationInProgress() {
  return (
    consumableOffer.active &&
    consumableOffer.phase === "consuming" &&
    consumableOffer.consumeStep === "ending"
  );
}

/** Drop run-jump / drift leftovers and sync offsets without moving the visible root. */
function syncAvatarRootOffsetsFromScene(instance) {
  if (!instance?.vrm?.scene || !boundRig.model) return;
  const pos = boundRig.model.scene.position;
  const worldY = pos.y;
  entryRise.cancel(boundRig.model);
  boundMotion.root.y.offset = 0;
  boundMotion.root.y.appliedOffset = 0;
  boundMotion.root.y.from = 0;
  boundMotion.root.y.target = 0;
  boundMotion.root.y.elapsed = 0;
  boundMotion.root.y.duration = 0;
  pos.y = worldY;
  instance.offsetX = pos.x;
  instance.offsetY = worldY - AVATAR_STAND_Y;
  instance.offsetZ = pos.z;
  instance.lastAppliedConfigPosition = {
    x: instance.offsetX,
    y: instance.offsetY,
    z: instance.offsetZ,
  };
  resetHipSwingOriginFromAvatar(boundRig.model);
}

function settleAvatarRootAfterConsumableCancel(instance) {
  if (!instance?.vrm?.scene) return;
  runWithAvatarInstance(instance, () => {
    syncAvatarRootOffsetsFromScene(instance);
  });
}

function endConsumableOffer(skipRemove = false) {
  mealCompletion.end(skipRemove);
}

function suspendConsumableForIncomingSpeech() {
  // Walk / arms-out wait intentionally allows speech. Only consuming blocks it.
  return;
}

/** Hand attachment follows the meal recipient, independently of permanent focus. */
function withConsumableAttachAvatar(fn) {
  return consumablePresentation.withRecipient(fn);
}

function startConsumableGrabDepthEase() {
  consumableDrag.begin();
}
function tickConsumableGrabDepth(dt) {
  consumableDrag.tick(dt);
}
function updateHeldConsumablePlacement() {
  consumableDrag.place();
}

function attachConsumableBetweenHands() {
  consumablePresentation.attach();
}
function usesLeftHandAttachForActiveConsumable() {
  return consumableAttachment.isLeftHand();
}
function getConsumableAttachKind() {
  return consumablePresentation.kind();
}

// Callbacks read the recipient binding established by withConsumableAttachAvatar.

function getConsumableHandAttachOffset() {
  return consumableAttachment.offset();
}

function tickConsumableHandsAttachment() {
  consumablePresentation.tick();
}
function updateConsumableHandsAttachment(offset) {
  return consumableAttachment.update(offset);
}
function showActiveConsumableDuringConsume() {
  consumablePresentation.show();
}
function hideActiveConsumableDuringConsume() {
  consumablePresentation.hide();
}

/** Clip-event adapter: release the held prop into its scripted discard arc. */
function throwActiveConsumable(options = {}) {
  return consumableDiscard.launch(options);
}

/** Query without changing focus; the offer controller commits the eventual recipient. */
function findBestConsumableGiveTarget(worldPos = null) {
  return consumableTargeting.find(worldPos);
}

function isConsumableNearAvatarHand() {
  if (!physicsObjectState.object) return false;
  return Boolean(findBestConsumableGiveTarget());
}

/** If a consumable is near a non-focused avatar's hands, route accept emotion to that avatar. */
function resolveConsumableHandAvatar() {
  const found = findBestConsumableGiveTarget();
  return found?.instance || null;
}

function acceptConsumableOffer() {
  return consumableHandoff.accept();
}

/** Eating owns speech, physics and the recipient's body until the clip ends. */
function stopSpeechForConsumable() {
  return consumableHandoff.stopSpeech();
}

function prepareConsumableHandoff() {
  return consumableHandoff.prepare();
}

function bindConsumableRecipient(recipient) {
  return consumableHandoff.bind(recipient);
}

function resetBallMotionState() {
  volleyRally.userReturn = null;
  physicsObjectState.velocity.x = 0;
  physicsObjectState.velocity.y = 0;
  physicsObjectState.velocity.z = 0;
  physicsObjectState.inFlight = false;
  physicsObjectState.grabbed = false;
  physicsObjectState.placed = true;
}

function getBeachBallSpawnPosition() {
  return interactionPlacement.spawnVolley();
}

function spawnBeachBallInstance(instance) {
  objectSpawning.ball(instance);
}
function spawnConsumableInstance(...args) {
  objectSpawning.food(...args);
}

const objectPicker = createObjectPicker({
  object: () => physicsObjectState.object,
  volley: getVolleyBallInstance,
  consumable: isConsumablePhysicsActive,
  ensureCamera: ensureCameraMatrixWorld,
  pointer: globalMouseToCanvas,
  projectObject: (object) => worldToCanvas(object, camera, renderer),
  projectPoint: worldPointToCanvas,
  geometry: {
    center: getPhysicsObjectCollisionCenter,
    screenRadius: getPhysicsObjectScreenRadius,
    sphereRadius: getBallScreenMetricsForInstance,
    collisionRadius: getBallCollisionRadius,
  },
  hitboxScale: BALL_HITBOX_SCALE,
  minimumRadius: BALL_SCREEN_HIT_RADIUS,
});
const objectPointerMotion = createObjectPointerMotion({
  object: () => physicsObjectState.object,
  camera: () => camera,
  canvasRect: () => renderer.domElement.getBoundingClientRect(),
  grab: () => ({
    enabled: isConsumableGrabActive(),
    offset: physicsGrabOffset,
    depth: physicsObjectState.planeZ,
  }),
  roll: () => ({
    velocity: physicsObjectState.velocity,
    radius: physicsObjectState.radius,
  }),
});

function getBallScreenMetricsForInstance(ball) {
  return physicsObjectGeometry.sphereRadiusFor(ball);
}
function isMouseNearAnyGrabbableBall(...args) {
  return objectPicker.any(...args);
}
function pickPhysicsObjectGrabTarget(...args) {
  return objectPicker.pick(...args);
}
function moveBallToMouse(event) {
  objectPointerMotion.move(event);
}
function rotateBeachBall() {
  objectPointerMotion.rotate();
}

function getBallCollisionRadius() {
  return physicsObjectGeometry.collisionRadius();
}

function computeBoneHitboxMeta(boneName) {
  return avatarGeometry.hitbox(boneName);
}

function handleAvatarCollision() {
  avatarBallContacts.resolve();
}

function resolveBoundaryCollision() {
  ballBoundaries.resolve();
}

/** Preserve the ball's screen path when depth changes under a perspective camera. */
function getVolleyPositionAtDepthWithoutScreenDrift(...args) {
  return ballFlight.positionAtDepth(...args);
}

const objectPhysicsStep = createObjectPhysicsStep({
  read: () => ({
    object: physicsObjectState.object,
    velocity: physicsObjectState.velocity,
    inFlight: physicsObjectState.inFlight,
    planeZ: physicsObjectState.planeZ,
    grabbed: physicsObjectState.grabbed,
    placed: physicsObjectState.placed,
    dragOwner: dragOwnerId,
    attached: consumableOffer.attachedToHands,
    throwing: consumableThrow,
    radius: physicsObjectState.radius,
  }),
  isConsumable: isConsumablePhysicsActive,
  teamPass: tickVolleyTeamPass,
  userReturn: tickVolleyUserReturn,
  integrate: (state, options) => ballFlight.integrate(state, options),
  writeFlight: (state) => {
    physicsObjectState.inFlight = state.ballInFlight;
    physicsObjectState.planeZ = state.ballPlaneZ;
  },
  depthLimits: getConsumableBallDepthLimits,
  radiusFactor: BOUNDARY_RADIUS_FACTOR,
  throwGravity: CONSUMABLE_THROW_GRAVITY,
  boundary: resolveBoundaryCollision,
  contact: handleAvatarCollision,
  settle: settleConsumableIfResting,
  rotate: rotateBeachBall,
  discard: () => consumableDiscard.tick(),
});
function updateBallPhysics() {
  objectPhysicsStep.tick();
}

function clearPhoneHandAttachmentsForAvatar(avatarId) {
  heldProps.clear("phone", avatarId);
}

function clearPhoneHandAttachments() {
  heldProps.clearKind("phone");
}

function removePhoneForActiveAvatar() {
  const ownerId = activeAnimInstanceId || primaryAvatarId;
  if (ownerId) clearPhoneHandAttachmentsForAvatar(ownerId);
}

function clearPlushieAttachmentsForAvatar(avatarId) {
  heldProps.clear("plushie", avatarId);
}

function clearPlushieAttachments() {
  heldProps.clearKind("plushie");
}

function removePlushieForActiveAvatar() {
  const ownerId = activeAnimInstanceId || primaryAvatarId;
  if (ownerId) clearPlushieAttachmentsForAvatar(ownerId);
}

function tickPlushSway(dt) {
  heldProps.tickSway(dt);
}

async function spawnPlushie(ownerId = activeAnimInstanceId || primaryAvatarId) {
  return heldProps.spawn("plushie", ownerId);
}

function getBookHandAttachParent(
  ownerVrm = boundRig.model,
  ownerBody = boundRig.bones,
) {
  return heldPropParent("book", ownerVrm, ownerBody);
}

function syncReadingBookAttachFrame(avatarId) {
  heldProps.syncBookFrame(avatarId);
}

function tickReadingBookAttachFrames() {
  heldProps.tickBookFrames();
}

const readingActivity = createReadingActivity({
  sessions: readingOverlayByAvatar,
  getInstance: (id) => avatarInstances.get(id),
  withAvatar: runWithAvatarInstance,
  getState: () => ({
    idle: boundPlayback.idle,
    queue: boundPlayback.queue,
    action: boundPlayback.action,
  }),
  setIdle: (value) => {
    boundPlayback.idle = value;
  },
  playClip: (file, { onStart = null, onFinish = null, ...options }) =>
    playVRMA(getVrmaUrl(file), 0, null, onStart, onFinish, options),
  cancelOverlay: (session) => vrmaPlayer.cancelOverlay(session),
  stopPrimary: () => stopCurrentVRMA(true, true),
  isReadingAction: isReadingVrmaAction,
  settleStanding: () => {
    beginVrmaToIdleSoftBlend();
    writePoseBindBaseline(1, -2);
    boundPlayback.paused = true;
    boundPlayback.pauseUntil = performance.now() + 5000;
  },
  props: heldProps,
});

function isReadingIdleActive(
  avatarId = activeAnimInstanceId || primaryAvatarId,
) {
  return readingActivity.isActive(avatarId);
}

function stopReadingOverlayAction(avatarId, immediate = true) {
  return readingActivity.stopOverlay(avatarId, immediate);
}

function clearReadingBookForAvatar(avatarId) {
  heldProps.clear("book", avatarId);
}

function stopReadingIdleForAvatar(avatarId, options = {}) {
  return readingActivity.stop(avatarId, options);
}

function removeBookForActiveAvatar() {
  const ownerId = activeAnimInstanceId || primaryAvatarId;
  if (ownerId) stopReadingIdleForAvatar(ownerId, { keepBook: false });
}

function tickReadingBookOpen(step) {
  heldProps.tickBookOpen(step);
}

function startStandingReadingIdle(t) {
  return readingActivity.startStanding(
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    t,
  );
}

function maybeStartSittingRead(instance) {
  return readingActivity.maybeSit(instance, {
    dragging,
    chasing: boundMotion.chasing,
    sitting: boundSeat.intent.isSitting,
    blocked: consumableOffer.active || volleyRally.active,
    emotion: boundBehavior.emotion,
  });
}

async function spawnPhone(
  name = "phone",
  ownerId = activeAnimInstanceId || primaryAvatarId,
) {
  return heldProps.spawn("phone", ownerId, { name });
}

heldObjectInput.attach();

function updateInteraction() {
  return pointerInteraction.query();
}

const frameTail = createViewerFrameTail({
  avatars: {
    primary: () =>
      primaryAvatarId ? avatarInstances.get(primaryAvatarId) : null,
    dragged: getDragOwnerInstance,
    scope: runWithAvatarInstance,
  },
  simulation: {
    dragStep: simulateSecondaryDragStep,
    time: () => simulationTime,
    standingY: () => AVATAR_STAND_Y,
    approaching: isConsumableApproachWalkActive,
  },
  secondary: updateNonFocusedAvatarsFrame,
  watchdog: tickThinkingHoldWatchdog,
  attachments: {
    readingOpen: tickReadingBookOpen,
    readingAttach: tickReadingBookAttachFrames,
    plush: tickPlushSway,
  },
  presentation: {
    heartbeat: () => maybeAnimHeartbeat(animationDiagnostics.rows),
    shadow: fitShadowToViewer,
    hitboxesEnabled: () => hitboxDebug.enabled,
    avatarHitboxes: updateHitboxOverlays,
    ballHitbox: updateBallHitboxOverlay,
    boundsEnabled: () =>
      boundsDebug.boundsEnabled || boundsDebug.sitCornerEnabled,
    bounds: updateBoundsOverlays,
    tutorial: () => {},
    homeDropZone: refreshHomeIslandDropZonePosition,
    sleep: tickSleepZzzOverlay,
    bones: updateBoneDebugControls,
    gizmo: updatePropTransformGizmo,
    sendBones: sendViewerBoneDebugState,
    sendHitboxes: sendViewerHitboxDebugState,
    sendProps: sendViewerPropDebugState,
    sendSeat: sendViewerSitCornerDebugState,
  },
});

const frameLoop = createViewerFrameLoop({
  startTime: frameClockStartedAt,
  fpsStartTime: frameFpsStartedAt,
  trackActivity: syncTrackingActivity,
  targetFps: (now) => getTargetFps(isRendererActive(now)),
  fixedStep: () => (getEffectivePerformanceMode() === 2 ? 1 / 45 : 1 / 60),
  updateStats: (delta) =>
    tickAvatarStats(delta, {
      skipEnergyDecay: isAvatarSleeping(
        avatarInstances.get(getActiveAvatarStatsId()),
      ),
    }),
  prepare: prepareViewerFrame,
  simulate: simulatePrimaryAvatarStep,
  after: finishViewerFrame,
  empty: renderEmptyViewerFrame,
  present: presentViewerFrame,
  render: () => renderer.render(scene, camera),
  onScheduled: (id) => {
    _frameId = id;
  },
});

function prepareViewerFrame() {
  const shouldLock = updateInteraction() || isUserErrorDialogVisible();
  if (shouldLock !== isClickLocked && !dragging && !dragOwnerId) {
    isClickLocked = shouldLock;
    window.electronAPI?.setClickLock?.(isClickLocked);
  }

  if (!boundRig.model) return false;

  // Don't leave reflecting posed for the full multi-minute request timeout.
  tickThinkingHoldWatchdog();

  // Pitch/yaw / depth size for the focused (or currently global) avatar.
  refreshMouseRelativeToActiveAvatar();
  refreshAvatarDepthSize();
  updatePropTransformGizmo();

  return true;
}

function renderEmptyViewerFrame(frame) {
  frameTail.empty(frame);
}

function simulatePrimaryAvatarStep(step, time) {
  primaryPipeline.step(step, time);
}

function finishViewerFrame(frame) {
  frameTail.after(frame);
}
function presentViewerFrame() {
  frameTail.present();
}

const { writePose, applyPoseBuffer, blendPose, applyPose } = createPoseComposer(
  {
    getBuffer: () => boundMotion.pose,
    getBaseQuaternion: getPoseBaseQuat,
    getWritePolicy: () => ({
      mergeBase: null,
      lowerBodyOnly: seatedPose.lowerBodyOnly,
    }),
    getBlendPolicy: () => ({
      speed: getPoseBlendSpeed(),
      settleLeftovers: isVrmaToIdleSoftBlendActive(),
      skipUpperForOverlay:
        isPetSitUpperOverlayActive() || isReadingIdleActive(),
    }),
  },
);

const poseTimeline = createPoseTimeline({
  getActiveAvatarId: () => activeAnimInstanceId || primaryAvatarId,
  onExpression: (expression, time) => defineExpression(expression, time),
});
const {
  resetClipTimelineStateForAllAvatars,
  getActiveAvatarClipLocalTime,
  isClipComplete,
} = poseTimeline;
const poseClips = createPoseClipPlayer({
  getContext: () => ({
    avatarId: activeAnimInstanceId || primaryAvatarId,
    mouse,
    factor: boundRig.factor,
    version: boundRig.version,
  }),
  timeline: poseTimeline,
  blendPose,
  applyPose,
});

function syncAvatarVrmConvention(instance = null) {
  return avatarRig.syncConvention(instance);
}

// Authored pose libraries share the currently bound VRM convention.

const { BREATHING_CLIP, BREATHING_POSES } = createBreathingPoses({
  getVrmFactor: () => boundRig.factor,
});

const {
  VOLLEY_JUMPING_CLIP,
  VOLLEY_JUMPING_POSES,
  VOLLEY_CLIP,
  VOLLEY_WAIT_CLIP,
  VOLLEY_POSES,
} = createVolleyballPoses({
  getVrmFactor: () => boundRig.factor,
  setAvatarYTarget,
  launchVolleyReturnBall,
});

/** Looped hold on volleyReady during waitThrow — continuous clip, handoff matches hit clip start. */

function resetVolleyWaitPoseClip(avatarId = null) {
  if (avatarId) {
    VOLLEY_WAIT_CLIP._perAvatarRuntime?.delete(avatarId);
  } else {
    resetClipTimelineStateForAllAvatars(VOLLEY_WAIT_CLIP);
  }
}

function resetVolleyHitPoseClip(avatarId) {
  for (const clip of [VOLLEY_CLIP, VOLLEY_JUMPING_CLIP]) {
    if (avatarId) clip._perAvatarRuntime?.delete(avatarId);
    else resetClipTimelineStateForAllAvatars(clip);
  }
}

function resetVolleyPoseClips() {
  resetVolleyHitPoseClip(null);
  resetVolleyWaitPoseClip();
}

/** Return to the middle of the ball's play display at the user's pickup depth. */
function applyVolleyBallToUserParabola() {
  return volleyUserReturn.apply();
}

function setVolleyBallPickupDepth() {
  volleyUserReturn.pickup();
}

function tickVolleyUserReturn() {
  return volleyUserReturn.tick();
}

function launchVolleyReturnBall() {
  return volleyReturnLauncher.launch();
}

const volleyTeamPasses = createVolleyTeamPasses({
  instances: avatarInstances,
  rally: volleyRally,
  inRoom: (instance) => isAvatarInPhysicsObjectRoom(instance),
  getBall: () => physicsObjectState.object,
  velocity: physicsObjectState.velocity,
  rootOffset: (instance) =>
    instance.vrm === boundRig.model
      ? boundMotion.root.y.appliedOffset
      : instance.runtime?.motion?.y.appliedOffset,
  catchHeight: () => VOLLEY_CATCH_AABB_Y_CENTER_OFF,
  boundsAtDepth: (depth) => getBallWorldBounds(depth),
  radius: () => physicsObjectState.radius,
  setInFlight: (value) => {
    physicsObjectState.inFlight = value;
  },
  rotate: () => rotateBeachBall(),
  prepareReceiver: (...args) => receiveVolleyTeamPass(...args),
  returnFromReceiver: (instance) =>
    runWithAvatarInstance(instance, launchVolleyReturnBall),
  returnToUser: () => applyVolleyBallToUserParabola(),
  touch: () => touchVolleyPlaySession(),
});

function getVolleyPassCandidates(senderId) {
  return volleyTeamPasses.candidates(senderId);
}
function getVolleyTeamFlightFrames(...args) {
  return volleyTeamPasses.flightFrames(...args);
}
function startVolleyTeamPass(receiver) {
  return volleyTeamPasses.start(receiver);
}
function tickVolleyTeamPass() {
  return volleyTeamPasses.tick();
}

function receiveVolleyTeamPass(...args) {
  volleyPassHandoff.receive(...args);
}
function seedVolleyHitTimeline(...args) {
  volleyPassHandoff.seed(...args);
}

function syncVolleyFormation() {
  volleyFormation.sync();
}
function touchVolleyPlaySession() {
  volleyIdleSession.touch();
}

function checkVolleyPlaySessionIdle() {
  volleyIdleSession.tick();
}

function isAvatarNearVolleyMark(instance = null) {
  const avatar = instance || getActiveAvatarInstanceForBounds();
  const pos = avatar?.vrm?.scene?.position;
  if (!pos) return false;
  const mark = getVolleyMarkXZ(avatar);
  const radius =
    volleyRally.marks.size > 1 ? 0.12 : VOLLEY_MARK_SKIP_WALK_RADIUS;
  return Math.hypot(mark.x - pos.x, mark.z - pos.z) <= radius;
}

const volleyParticipants = createVolleyParticipants({
  instances: avatarInstances,
  rally: volleyRally,
  sessionActive: () => volleyPlaySession,
  inRoom: (instance) => isAvatarInPhysicsObjectRoom(instance),
  nearMark: (instance) => isAvatarNearVolleyMark(instance),
  standUp: (instance) => beginStandUpBeforeConsumable(instance),
  activity: {
    claim: (id) => sceneAnim.claimVolley(id),
    release: (id) => sceneAnim.releaseVolley(id),
    releaseDrag: (id) => sceneAnim.releaseDrag(id),
    releaseSpeech: (id) => sceneAnim.releaseSpeechBody(id, null),
  },
  animation: {
    prepare: (instance, afterDrag) =>
      runWithAvatarInstance(instance, () => {
        interruptAnimationsForVolleyBall();
        if (afterDrag) {
          beginVrmaToIdleSoftBlend();
          writePoseBindBaseline(1, -2);
        } else clearAvatarYMotionForConsumableApproach();
      }),
    clearHit: (instance) =>
      runWithAvatarInstance(instance, clearActiveVolleyHitRootMotion),
    resetHit: (id) => resetVolleyHitPoseClip(id),
    resetWait: (id) => resetVolleyWaitPoseClip(id),
    stopWalk: (instance) =>
      runWithAvatarInstance(instance, stopVolleyApproachWalk),
  },
  replant: (runtime) => requestStandContactReplant(runtime),
  touch: () => touchVolleyPlaySession(),
});

window.addEventListener("beforeunload", () => volleyParticipants.dispose());

function startVolleyParticipants() {
  volleyParticipants.start();
}
function suspendVolleyParticipantForDrag(instance) {
  return volleyParticipants.suspend(instance);
}
function restoreVolleyParticipantAfterDrag(instance) {
  return volleyParticipants.restore(instance);
}
function releaseVolleyParticipants() {
  volleyParticipants.release();
}

const volleySession = createVolleyRally({
  rally: volleyRally,
  read: () => ({
    model: boundRig.model,
    ball: physicsObjectState.object,
    id: activeAnimInstanceId || primaryAvatarId,
    body: boundRig.bones,
    walking: boundLocomotion.walking,
    inMotion: boundLocomotion.moving,
    file: boundPlayback.locomotionFile,
    style: volleyHitStyle,
    motion: boundMotion.root,
  }),
  runtime: getActiveAvatarRuntime,
  instances: avatarInstances,
  scope: runWithAvatarInstance,
  session: {
    active: () => volleyPlaySession,
    set: (value) => {
      volleyPlaySession = value;
    },
    touch: touchVolleyPlaySession,
  },
  participants: {
    start: startVolleyParticipants,
    release: releaseVolleyParticipants,
  },
  preferred: getPreferredAvatarInPhysicsObjectRoom,
  syncFormation: syncVolleyFormation,
  freeDepth: ensureVolleyParticipantDepthFreedom,
  mark: getVolleyMarkXZ,
  nearMark: isAvatarNearVolleyMark,
  move: tickAvatarMoveTo,
  stopClip: stopLocomotionVrma,
  setInMotion: (value) => {
    boundLocomotion.moving = value;
  },
  setWalkReason: (value) => {
    pendingWalkReason = value;
  },
  setReacting: (value) => {
    boundBehavior.reacting = value;
  },
  setRandom: (value) => {
    boundPlayback.randomIdle = value;
  },
  emotion: () => boundBehavior.emotion,
  setEmotion: (value) => {
    boundBehavior.emotion = value;
  },
  interrupt: interruptAnimationsForVolleyBall,
  replant: requestStandContactReplant,
  poses: {
    wait: (time) =>
      playPoseClip(
        VOLLEY_WAIT_CLIP,
        time,
        { priority: 90, animationId: 21 },
        VOLLEY_POSES,
        4,
        1,
      ),
    hit: (time) => playingVolley(boundRig.model, time, boundRig.bones),
    normal: (time) => defineExpression("normal", time),
    hitClip: () => VOLLEY_CLIP,
    jumpClip: () => VOLLEY_JUMPING_CLIP,
    seed: seedVolleyHitTimeline,
    localTime: getActiveAvatarClipLocalTime,
    resetHit: resetVolleyHitPoseClip,
    resetWait: resetVolleyWaitPoseClip,
    resetAll: resetVolleyPoseClips,
  },
  turn: {
    finish: finalizePostWalkTurnFacing,
    delta: shortestYawDelta,
    forward: getAvatarForwardYaw,
    cooldown: isPostWalkTurnCooldownActive,
    clearCooldown: clearPostWalkTurnCooldown,
    faceCamera: tickAvatarFaceCamera,
  },
  runDistance: VOLLEY_RUN_DISTANCE_THRESHOLD,
  skipWalkRadius: VOLLEY_MARK_SKIP_WALK_RADIUS,
  faceDoneYaw: MOVE_FACE_CAMERA_DONE_RAD,
});
function stopVolleyApproachWalk() {
  volleySession.stopApproach();
}
function promoteVolleyToWaitThrowIfAtMark() {
  return volleySession.canReceive();
}
function clearActiveVolleyHitRootMotion() {
  volleySession.clearRoot();
}
function startVolleyRally() {
  return volleySession.start();
}
function endVolleyRally() {
  volleySession.end();
}

function isConsumableOfferFacingLocked() {
  return Boolean(
    consumableOffer.active && consumableOffer.phase !== "consuming",
  );
}

window.__isConsumableOfferFacingLocked = isConsumableOfferFacingLocked;

function getConsumableRoomLocalTargetY(instance, depth) {
  return interactionPlacement.consumableTargetY(instance, depth);
}

/** Stop an older pose/root tween from fighting the one-time consumable Y approach. */
function clearAvatarYMotionForConsumableApproach() {
  entryRise.cancel(boundRig.model);
  boundMotion.root.y.offset = 0;
  boundMotion.root.y.appliedOffset = 0;
  boundMotion.root.y.from = 0;
  boundMotion.root.y.target = 0;
  boundMotion.root.y.elapsed = 0;
  boundMotion.root.y.duration = 0;
}

function isConsumableApproachWalkActive(instance = null) {
  const inst =
    instance ||
    (activeAnimInstanceId ? avatarInstances.get(activeAnimInstanceId) : null);
  const id = inst?.id || activeAnimInstanceId || primaryAvatarId;
  if (!id) return false;
  const state = consumableOffer.byAvatar.get(id);
  return Boolean(consumableOffer.active && state?.phase === "walk");
}

const consumableApproach = createConsumableApproach({
  states: () => consumableOffer.byAvatar,
  instance: (id) => avatarInstances.get(id),
  read: () => ({ model: boundRig.model, body: boundRig.bones }),
  supported: isAvatarStandingOnSurface,
  prepare: () => {
    stopCurrentVRMA(true, true);
    boundBehavior.reacting = true;
    boundPlayback.randomIdle = false;
    boundBehavior.emotion = "extendingArms";
  },
  expression: (time) => defineExpression("normal", time),
  turn: {
    active: isAvatarPostWalkTurnActive,
    target: () => boundLocomotion.turn.targetYaw,
    forward: getAvatarForwardYaw,
    delta: shortestYawDelta,
    finish: finalizePostWalkTurnFacing,
    clearCooldown: clearPostWalkTurnCooldown,
    facingLocked: isConsumableOfferFacingLocked,
    minYaw: POST_WALK_TURN_MIN_YAW,
    doneYaw: MOVE_FACE_CAMERA_DONE_RAD,
    step: processPostWalkTurnClip,
    faceCamera: tickAvatarFaceCamera,
  },
  prepareWalk: () => {
    pendingWalkReason = "consumable";
    boundLocomotion.walking.keepUserZ = Boolean(
      getActiveAvatarRuntime()?.isStandingOnSurface,
    );
  },
  move: tickAvatarMoveTo,
  waitingPose: (time) =>
    playPoseClip(
      consumablePoseCatalog.reach.clip,
      time,
      {
        priority: 100,
        animationId: consumablePoseCatalog.reach.animationId,
        allowMerge: true,
      },
      consumablePoseCatalog.reach.poses,
      6,
      CONSUMABLE_POSE_CLIP_INTENSITY,
      0.5,
    ),
  edgeBlend: beginConsumableClipEdgeSoftBlend,
  runDistance: CONSUMABLE_OFFER_RUN_DISTANCE,
  arriveRadius: CONSUMABLE_OFFER_ARRIVE_RADIUS,
});
function updateOneConsumableOfferParticipant(avatarId, deltaTime, t) {
  consumableApproach.tick(avatarId, deltaTime, t);
}

function updateConsumableOffer(deltaTime, t) {
  offerController.update(deltaTime, t);
}

function updateConsumableRecipient(recipientId, deltaTime, t) {
  return consumableHandoff.updateRecipient(recipientId, deltaTime, t);
}

const postMealReactions = createPostMealReactions({
  instances: avatarInstances,
  withInstance: runWithAvatarInstance,
  claim: (id) => sceneAnim.claimPostMeal(id),
  release: (id) => sceneAnim.releasePostMeal(id),
  prepare: () => {
    stopCurrentVRMA(true, true);
    clearIdleRoamLocomotion();
    boundPlayback.idle = null;
    boundPlayback.locked = true;
    boundPlayback.randomIdle = false;
  },
  resetPose: () => {
    boundBehavior.emotion = "neutral";
    boundBehavior.reacting = false;
    boundPlayback.locked = false;
    beginVrmaToIdleSoftBlend();
  },
  play: (file, callbacks) =>
    playVRMA(getVrmaUrl(file), 0, null, null, callbacks.onFinish, {
      mode: "once",
      onCancel: callbacks.onCancel,
    }),
  stop: () => stopCurrentVRMA(true, true),
  epoch: getVrmaPlayEpoch,
  snapshot: (instance) => vrmaPlayer.snapshot(instance),
  choose: chooseWithoutImmediateRepeat,
  config: POST_MEAL_REACTIONS,
});
window.addEventListener("beforeunload", () => postMealReactions.dispose());

function playPostMealReactionBeat(eaterId, observerIds) {
  return postMealReactions.beat(eaterId, observerIds);
}

/**
 * Drop meal reach leftovers on everyone who did not get the snack so they can
 * idle / speak / be dragged while the recipient chews.
 */
function releaseNonRecipientFromConsumable(avatarId) {
  consumablePosture.release(avatarId);
}

function updateVolleyRally(deltaTime, t) {
  volleySession.tick(deltaTime, t);
}

const {
  WALKINGJUMPING_POSES,
  WALKINGJUMPING_CLIP,
  TURNING_LEFT_CLIP,
  TURNING_RIGHT_CLIP,
  TURNING_POSES,
} = createLocomotionPoses({
  getVrmFactor: () => boundRig.factor,
  setAvatarYTarget,
  setAvatarXTarget,
  commitAvatarXOffset,
});

function playPoseClip(
  clip,
  time,
  options,
  poses,
  rhythm = 4,
  intensity = 9.5,
  angleFactor = 1,
) {
  return poseClips.play(
    clip,
    time,
    options,
    poses,
    rhythm,
    intensity,
    angleFactor,
  );
}

function playPoseClipAdditive(
  clip,
  time,
  options,
  poses,
  rhythm = 4,
  intensity = 9.5,
  angleFactor = 1,
) {
  return poseClips.playAdditive(
    clip,
    time,
    options,
    poses,
    rhythm,
    intensity,
    angleFactor,
  );
}

function updatePhysics(dt) {
  dragMotion.stepPointer(dt);
}

function trackMovement(event) {
  const pointer =
    dragMode === "window"
      ? (getGlobalMouseDesktopPoint(getTrackedGlobalMouse()) ?? {
          x: event.screenX,
          y: event.screenY,
        })
      : { x: event.clientX, y: event.clientY };

  const applyTrack = () => dragMotion.trackPointer(pointer);

  // Always feed the avatar currently being dragged — not whoever happens to own globals.
  const dragInst = getDragOwnerInstance();
  if (dragInst) {
    runWithAvatarInstance(dragInst, applyTrack);
  } else {
    applyTrack();
  }
}

document.addEventListener("mousemove", trackMovement);

function distanceBetweenBones(...args) {
  return avatarGeometry.distanceBetweenBones(...args);
}

function updateCanvasDragTarget(event) {
  if (event)
    dragMotion.updateCanvasPointer({ x: event.clientX, y: event.clientY });
}

function alignHandWithMouse(event) {
  if (!event) return;
  alignHandToCanvasPointer(event.clientX, event.clientY);
}

function alignHandToCanvasPointer(x, y) {
  return dragMotion.alignHand(x, y);
}

function resetAlignmentState() {
  dragMotion.resetAlignment();
}

/** Bake the visible drag position and clear unfinished spring travel. */
function commitCanvasDragPosition() {
  dragMotion.commitCanvas();
}

const dragReleaseLock = createDragReleaseLock({
  avatars: () => avatarInstances,
  ids: () => ({
    drag: dragOwnerId,
    active: activeAnimInstanceId,
    primary: primaryAvatarId,
  }),
  hips: () => boundRig.bones?.hips,
  blocked: () =>
    isPostWalkTurnRootLocked() ||
    boundSeat.intent.isSitting ||
    boundSeat.surface ||
    boundLocomotion.walking.shouldWalk ||
    boundLocomotion.walking.isWalking ||
    boundLocomotion.moving ||
    boundLocomotion.retreatActive,
  now: () => performance.now(),
});

function captureDragReleaseHipLock(instance = null) {
  dragReleaseLock.capture(instance);
}
function clearDragReleaseHipLock(instance = null) {
  dragReleaseLock.clear(instance);
}
function applyDragReleaseHipLock(instance = null) {
  dragReleaseLock.apply(instance);
}

function applyCanvasDrag(dt) {
  dragMotion.stepCanvas(dt);
}

const draggingPose = createDraggingPose({
  getContext: () => ({
    body: boundRig.bones,
    state: boundMotion.drag,
    size: boundMotion.depth.size,
    factor: boundRig.factor,
  }),
  getCanvasMouse: canvasPointer.forDrag,
  projectBone: (bone) => projectBoneToScreen(bone, camera, renderer),
  writePose,
  idleFingers: setFingerToIdle,
});
function draggingAnimation(t) {
  draggingPose(t);
}

const { idleWalking, roamTargets, emotionRoaming, avatarFacing, locomotion } =
  createLocomotionScene({
    rig: boundRig,
    locomotionState: boundLocomotion,
    playback: boundPlayback,
    seat: boundSeat,
    behavior: boundBehavior,
    rally: volleyRally,
    instances: avatarInstances,
    runtime: getActiveAvatarRuntime,
    canvas: () => boundMotion.drag.canvas,
    scope: runWithAvatarInstance,
    markers: {
      get nextCheck() {
        return boundLocomotion.idleNextCheck;
      },
      set nextCheck(value) {
        boundLocomotion.idleNextCheck = value;
      },
      get reason() {
        return pendingWalkReason;
      },
      set reason(value) {
        pendingWalkReason = value;
      },
      get boundaryActive() {
        return boundLocomotion.retreatActive;
      },
      get avoidance() {
        return {
          until: boundLocomotion.avoidUntil,
          dx: boundLocomotion.avoidX,
          dz: boundLocomotion.avoidZ,
        };
      },
      set swayX(value) {
        boundMotion.hipOriginX = value;
      },
      set swayZ(value) {
        boundMotion.hipOriginZ = value;
      },
    },
    flags: () => ({
      dragging,
      chasing: boundMotion.chasing,
      speaking: isSpeaking,
    }),
    turn: {
      active: isAvatarPostWalkTurnActive,
      busy: isAvatarLocomotionBusy,
      cooldown: isPostWalkTurnCooldownActive,
      locked: isPostWalkTurnRootLocked,
      clearCooldown: clearPostWalkTurnCooldown,
      finish: finalizePostWalkTurnFacing,
      queue: queueRootLockedFaceTurn,
      forwardYaw: getAvatarForwardYaw,
      sleepYaw: getAvatarSleepYaw,
      yawDelta: shortestYawDelta,
      request: requestAvatarFaceTurn,
      restore: restoreFacingToScreen,
      minYaw: POST_WALK_TURN_MIN_YAW,
      retargetMinYaw: POST_WALK_TURN_RETARGET_MIN_YAW,
    },
    geometry: {
      bounds: getLocomotionWalkBounds,
      liveBounds: getEffectiveWalkBoundsForWalking,
      surfaceBounds: getStandSurfaceWorldXBounds,
      constrain: constrainWalkTargetToStandSurface,
      allowed: isIdleWalkTargetAllowed,
    },
    recovery: {
      boundary: finishBoundaryRetreatRecovery,
      drag: finishDragRecoveryIfNeeded,
      queueBoundary: maybeQueueWalkAwayFromWindowBoundary,
    },
    interaction: {
      tutorial: () => false,
      clearRoam: clearIdleRoamLocomotion,
      facingLocked: isConsumableOfferFacingLocked,
      dragOwner: isDragOwnerId,
      pointer: isPointerGrabActive,
      approaching: isConsumableApproachWalkActive,
    },
    animation: {
      controller: getActiveAnimController,
      layers: ANIM_LAYER,
      play: (file, options) =>
        playVRMA(getVrmaUrl(file), 0, null, null, null, options),
      stop: () => stopCurrentVRMA(true, true),
      jump: walkingJumping,
      expression: defineExpression,
      resetAlignment: resetAlignmentState,
    },
    move: tickAvatarMoveTo,
    pickIdle: pickIdleWalkTarget,
    cooldown: scheduleIdleWalkCooldown,
    config: IDLE_WALK_CONFIG,
    log: {
      event: faceTurnLog,
      walk: logAvatarWalk,
      info: (...args) => console.log(...args),
    },
  });

function handleIdleWalking(now, deltaTime, time, body) {
  return idleWalking.tick(now, deltaTime, time, body);
}

function isAvatarPostWalkTurnActive() {
  return (
    boundLocomotion.turn.phase === FACE_TURN_PHASE.SETTLE ||
    boundLocomotion.turn.phase === FACE_TURN_PHASE.TURN
  );
}

function isAvatarLocomotionBusy() {
  return Boolean(
    boundLocomotion.walking.shouldWalk ||
    boundLocomotion.walking.isWalking ||
    isAvatarPostWalkTurnActive(),
  );
}

/** True when the avatar may pick a random roam target and walk/run toward it. */
function canIdleRoamAround() {
  if (!boundRig.model || boundBehavior.emotion !== "neutral") return false;
  // Walk/run startup is expensive — never kick it off on the speech→idle frame burst.
  if (performance.now() < speechIdleSettle.until) return false;
  if (
    isSpeaking ||
    dragging ||
    boundSeat.intent.isSitting ||
    boundSeat.surface ||
    boundMotion.chasing
  )
    return false;
  if (boundPlayback.locked) return false;
  if (volleyRally.active || volleyPlaySession) return false;
  if (shouldYieldBodyToActivity()) return false;
  const ctrl = getActiveAnimController();
  if (ctrl?.has(ANIM_LAYER.SPEECH_EMOTION) || ctrl?.has(ANIM_LAYER.OVERRIDE))
    return false;
  if (isPointerGrabActive() || physicsObjectState.grabbed) return false;
  if (boundPlayback.action) return false;
  if (boundPlayback.idle && !boundPlayback.idle.isVrma) return false;
  return true;
}

function pickIdleWalkTarget() {
  const target = roamTargets.pickIdle();
  if (!target) return false;
  Object.assign(boundLocomotion.walking, {
    targetX: target.x,
    targetY: target.y,
    targetZ: target.z,
  });
  return true;
}

function requestAvatarFaceTurn(targetYaw) {
  return avatarFacing.request(targetYaw);
}
function faceAvatarTowardAvatar(fromId, toId) {
  return avatarFacing.toward(fromId, toId);
}
function faceAvatarsTowardEachOther(a, b) {
  return avatarFacing.eachOther(a, b);
}
function faceAllAvatarsTowardCamera() {
  return avatarFacing.camera();
}

window.__faceAvatarsTowardEachOther = faceAvatarsTowardEachOther;
window.__faceAvatarTowardAvatar = faceAvatarTowardAvatar;
window.__faceAllAvatarsTowardCamera = faceAllAvatarsTowardCamera;

window.__animDebug = false;
window.__setAnimDebug = setAnimDebugEnabled;
window.__dumpAnimLayers = animationDiagnostics.dump;
window.__getAnimController = getAnimController;
window.__sceneAnim = sceneAnim;
window.__requestAvatarFaceTurn = (avatarId, targetYaw) => {
  const id = String(avatarId || "").trim();
  const instance = id ? avatarInstances.get(id) : null;
  if (!instance?.vrm) {
    return requestAvatarFaceTurn(targetYaw);
  }
  let ok = false;
  runWithAvatarInstance(instance, () => {
    ok = requestAvatarFaceTurn(targetYaw);
  });
  return ok;
};

/** Advance the bound avatar through the locomotion owner's move/arrival policy. */
function tickAvatarMoveTo(t, dt, body, targetX, targetZ, options = {}) {
  return locomotion.moveTo({
    time: t,
    delta: dt,
    body,
    targetX,
    targetZ,
    ...options,
  });
}

/**
 * Finish facing the camera after locomotion. Always uses the turn clip for any
 * remaining yaw — soft root-yaw blends are reserved for drag / tiny leftovers
 * after a clip finishes.
 * @returns {boolean} true when facing is settled
 */
function tickAvatarFaceCamera(dt, targetYaw = getAvatarForwardYaw()) {
  return locomotion.faceCamera(targetYaw);
}

function emotionRoamWalkingTick(...args) {
  emotionRoaming.tick(...args);
}

function restoreFacingToScreen(
  deltaTime,
  targetYaw = getAvatarForwardYaw(),
  speed = 2.8,
) {
  return locomotion.restoreFacing(deltaTime, targetYaw, speed);
}

function maintainSettledAvatarFacing(instance, deltaTime) {
  avatarFacing.maintain(instance, deltaTime);
}

// walking animation

function stopLocomotionVrma(options = {}) {
  return locomotion.stopClip(options);
}

function walkingJumping(t, vrm, body, dt) {
  playPoseClip(
    WALKINGJUMPING_CLIP,
    t,
    { priority: 80, animationId: 23, allowMerge: true },
    WALKINGJUMPING_POSES,
    6,
    1.8,
  );
}

const mouseFollow = createMouseFollow({
  getContext: () => ({
    state: getActiveAvatarRuntime(),
    size: boundMotion.depth.size,
    heading: boundLocomotion.heading,
    mouse,
    factor: boundRig.factor,
    petting: pettingInteraction,
  }),
  isNearHead: (head, radius) =>
    canvasPointer.nearBone(head, camera, renderer, radius),
  getCanvasMouse: canvasPointer.current,
  projectBone: (bone) => projectBoneToScreen(bone, camera, renderer),
  writePose,
});
function followMouse(...args) {
  return mouseFollow(...args);
}

function projectBoneToScreen(...args) {
  return projection.projectBoneToScreen(...args);
}

function smoothAvatarXZ(...args) {
  rootPlacement.smooth(...args);
}
function resetHipSwingOriginFromAvatar(vrmOrNull = boundRig.model) {
  rootPlacement.resetOrigin(vrmOrNull);
}
function applyAvatarYOffset() {
  rootPlacement.applyOffsets();
}

const hipSway = createHipSway({
  getContext: () => ({
    walking: boundLocomotion.walking,
    moving: boundLocomotion.moving,
    retreating: boundLocomotion.retreatActive,
    mouse,
    version: boundRig.version,
    factor: boundRig.factor,
  }),
  isTurning: isAvatarPostWalkTurnActive,
  getOrigin: () => ({ x: boundMotion.hipOriginX, z: boundMotion.hipOriginZ }),
  setOrigin: (x, z) => {
    boundMotion.hipOriginX = x;
    boundMotion.hipOriginZ = z;
  },
  smoothRoot: smoothAvatarXZ,
  writePose,
});
function hipSwing(...args) {
  return hipSway.update(...args);
}

const consumablePoseCatalog = createConsumablePoseCatalog({
  getVrmFactor: () => boundRig.factor,
  hide: hideActiveConsumableDuringConsume,
  show: showActiveConsumableDuringConsume,
  throwItem: throwActiveConsumable,
});

const consumablePlayback = createConsumablePlayback({
  sequences: consumablePoseCatalog.sequences,
  reachClip: consumablePoseCatalog.reach.clip,
  offer: consumableOffer,
  playPose: playPoseClip,
  idleFingers: setFingerToIdle,
  isComplete: isClipComplete,
  resetTimeline: resetClipTimelineStateForAllAvatars,
  attachKind: getConsumableAttachKind,
  leftHandAttachment: usesLeftHandAttachForActiveConsumable,
  edgeBlend: beginConsumableClipEdgeSoftBlend,
  idleBlend: beginVrmaToIdleSoftBlend,
  endOffer: endConsumableOffer,
  boostStats: ensureConsumableStatBoostApplied,
  postMeal: playPostMealReactionBeat,
  proactive: {
    trigger: triggerAfterMealProactive,
    itemName: getConsumableProactiveItemName,
    force: () => false,
  },
  intensity: CONSUMABLE_POSE_CLIP_INTENSITY,
});
window.addEventListener("beforeunload", () => consumablePlayback.dispose());

function resetAllConsumableClipTimelines() {
  consumablePlayback.resetAll();
}

function consumingReaction(vrm, time, deltaTime, body) {
  consumablePlayback.play(consumableOffer.kind, time);
}

/**
 * Map a remembered sit/stand ledge onto the live OS catalog.
 * Returns the live surface (current bounds) or null when the ledge is gone.
 */
function refreshMatchToLiveSurface(match) {
  return surfaceMatches.refresh(match);
}

/**
 * A window top may span monitors, so room ownership must come from its actual
 * desktop segment instead of one displayId chosen from the window's left edge.
 */

function sittableAreas() {
  const match = surfaceMatches.findSeat();
  if (match) normalizeSittingPoseForSurface(match.surface?.type);
  return match;
}

function getActiveAvatarRuntime() {
  if (activeAnimInstanceId && avatarInstances.has(activeAnimInstanceId)) {
    return avatarInstances.get(activeAnimInstanceId).runtime;
  }
  if (primaryAvatarId && avatarInstances.has(primaryAvatarId)) {
    return avatarInstances.get(primaryAvatarId).runtime;
  }
  return null;
}

function getSitSurfaceKey(match) {
  return surfaceMatches.seatKey(match);
}

function clearActiveAvatarSitSnap() {
  seatAnchor.clear();
}

function getDisplayBoundsForSitSurface(surface) {
  if (surface?.displayId != null) {
    const display = findDisplayById(surface.displayId);
    if (display?.bounds) return display.bounds;
  }
  const leftX = Number(surface?.leftX);
  const rightX = Number(surface?.rightX);
  if (Number.isFinite(leftX) && Number.isFinite(rightX) && rightX > leftX) {
    return { x: leftX, width: rightX - leftX };
  }
  return null;
}

function getTaskbarCornerAssistPoints(surface) {
  const bounds = getDisplayBoundsForSitSurface(surface);
  if (!bounds) return null;
  const insets = getSitCornerInsetsForDisplay(
    sitCornerAssistSettings,
    surface?.displayId,
  );
  const leftX = resolveCornerSitGlobalX(bounds, "left", insets.leftInsetPx);
  const rightX = resolveCornerSitGlobalX(bounds, "right", insets.rightInsetPx);
  if (!Number.isFinite(leftX) || !Number.isFinite(rightX)) return null;
  return { bounds, insets, leftX, rightX };
}

function clearActiveAvatarSitState(options) {
  resetSeat(options);
}

function claimActiveAvatarSitAnimation() {
  seatTransitions.claim();
}

const surfaceIntent = createSurfaceIntent({
  state: {
    avatarId: () => activeAnimInstanceId || primaryAvatarId,
    runtime: getActiveAvatarRuntime,
    position: () => boundRig.model?.scene?.position,
    dragging: () => dragging,
    get seated() {
      return boundSeat.intent.isSitting;
    },
    set seated(value) {
      boundSeat.intent.isSitting = value;
    },
    get match() {
      return boundSeat.surface;
    },
    set match(value) {
      boundSeat.surface = value;
    },
    get sitTimer() {
      return boundSeat.checkTimer;
    },
    set sitTimer(value) {
      boundSeat.checkTimer = value;
    },
  },
  activity: {
    restActive: (id) => isAutonomousRestActive(avatarInstances.get(id)),
    volleyBlocks: (id) =>
      Boolean(
        id &&
        (sceneAnim.isVolley(id) ||
          (volleyRally.active && volleyRally.ownerId === id)),
      ),
    entry: isActiveAvatarEntryActive,
    fall: isActiveAvatarFallActive,
    sitDisabled: isActiveAvatarSitDisabled,
    petKeepsSeat: isPetReactionKeepingSit,
    volleyRootMotion: isVolleyHitRootMotionActive,
  },
  surfaces: {
    refresh: refreshMatchToLiveSurface,
    requestRefresh: requestSitSurfacesRefresh,
    lost: markSurfaceSupportLost,
    allowsStand: surfaceAllowsStanding,
  },
  seat: {
    clear: clearActiveAvatarSitState,
    clearSnap: clearActiveAvatarSitSnap,
    find: sittableAreas,
    retain: retainSitSurfaceDuringSnap,
    claim: claimActiveAvatarSitAnimation,
    rememberFootprint: (id) => {
      const instance = avatarInstances.get(id);
      if (instance) rememberStandingFootprint(instance);
    },
    rise: (id) => beginOsSeatStandUp(avatarInstances.get(id)),
    stopClip: (runtime, id) => {
      stopCurrentVRMA(true, true);
      runtime.sitVrmaFile = null;
      runtime.sitCornerSide = null;
      boundPlayback.locked = false;
      if (id) sceneAnim.releaseSit(id);
    },
  },
  stand: {
    clear: clearActiveAvatarStandState,
    find: standableAreas,
    retain: retainStandSurfaceDuringSnap,
    cacheContact: cacheStandContactOffset,
    clearYMotion: () => {
      for (const key of [
        "offset",
        "appliedOffset",
        "from",
        "target",
        "elapsed",
        "duration",
      ])
        boundMotion.root.y[key] = 0;
    },
  },
  hip: () =>
    boundRig.bones?.hips && camera
      ? getAikoMateGlobalBoneXYPrecise(boundRig.bones.hips, camera)
      : null,
  heading: () => {
    boundLocomotion.heading = avatarGeometry.shoulderPointerAngle(
      lastMouseX,
      lastMouseY,
    );
  },
  log: logAvatarSurfaceSupport,
  goodScans: STAND_ENGAGE_GOOD_SCANS,
});

function updateActiveAvatarSitIntent(step, options) {
  surfaceIntent.sit(step, options);
}

/**
 * Keep a seat through brief hip-assist / pose misses, but stand when the
 * underlying window/taskbar surface disappears (closed, minimized, fullscreen)
 * or when hips clearly leave the seat.
 */
function retainSitSurfaceDuringSnap(nextMatch) {
  return surfaceMatches.retainSeat(nextMatch);
}

/**
 * Resolve a fixed target from the matched surface and pull this avatar's hips
 * onto the seat line (surface.topY - sit lift). Corner taskbar seats also
 * ease laterally onto the DevTool assist X.
 */
function assistAvatarHipToSitSurface(match) {
  seatAnchor.assist(match);
}

function isAvatarStandingOnSurface(instance = null) {
  const inst = instance || getActiveAvatarInstanceForBounds();
  return Boolean(inst?.runtime?.isStandingOnSurface);
}

function getAvatarStandLockedZ(instance = null) {
  const inst = instance || getActiveAvatarInstanceForBounds();
  return surfaceCoordinate(inst?.runtime?.standSnapLockedZ);
}

function getStandAssistTargetLiftPx(surfaceType = null) {
  return Number(STAND_ASSIST_SURFACE_LIFT_PX[surfaceType]) || 0;
}

function getLiveFootContactWorld() {
  return footContact.live();
}

function cacheStandContactOffset(runtime) {
  footContact.cache(runtime);
}

/**
 * After consumable/volley/idle poses, live feet can leave the latched contact.
 * Replant only when both feet are planted (level) and idle — then re-assist.
 */
function requestStandContactReplant(runtime) {
  footContact.requestReplant(runtime);
}

function getStandContactGlobalXY(runtime, options) {
  return footContact.global(runtime, options);
}

function bothFeetNearSurface(surface, threshold, margin) {
  return footContact.bothNear(surface, threshold, margin);
}

function getStandSurfaceKey(match) {
  return surfaceMatches.standKey(match);
}

function clearActiveAvatarStandState() {
  standAnchor.clear();
}

function surfaceAllowsStanding(surface, runtime = null) {
  // Window tops and the bottom dock/taskbar are both standable.
  // (Dock used to require standFromFall only — that blocked all dock stands
  // when fall never targeted a missing auto-hide taskbar.)
  return Boolean(surface);
}

function standableAreas() {
  return surfaceMatches.findStand();
}

function retainStandSurfaceDuringSnap(nextMatch) {
  return surfaceMatches.retainStand(nextMatch);
}

function updateActiveAvatarStandIntent(step) {
  surfaceIntent.stand(step);
}

function getFootContactWorldYDeltaForGlobalTarget(target, runtime) {
  return footContact.worldYDelta(target, runtime);
}

function assistAvatarFeetToStandSurface(match) {
  standAnchor.assist(match);
}

function getStandSurfaceWorldXBounds(runtime, planeZ = null) {
  return standAnchor.bounds(runtime, planeZ);
}

/** Clamp walk targets to the user-set depth and, when standing, the surface X. */
function constrainWalkTargetToStandSurface(tx, tz) {
  return constrainWalkTarget(tx, tz, {
    runtime: getActiveAvatarRuntime(),
    walking: boundLocomotion.walking,
    position: boundRig.model?.scene?.position,
    surfaceBounds: getStandSurfaceWorldXBounds,
  });
}

function enforceStandSurfaceRootConstraints() {
  standAnchor.enforce();
}

function playingVolley(vrm, t, body) {
  // Catching low balls or jumping to catch high balls
  // 1: Catching low balls
  // 2: Jumping to catch high balls
  // volleyHitStyle = 2;
  if (volleyHitStyle === 1) {
    playPoseClip(
      VOLLEY_CLIP,
      t,
      { priority: 90, animationId: 21 },
      VOLLEY_POSES,
    );
  } else {
    playPoseClip(
      VOLLEY_JUMPING_CLIP,
      t,
      { priority: 90, animationId: 21 },
      VOLLEY_JUMPING_POSES,
    );
  }
  setFingerToIdle(t, 1, 90, 21);
}

// --------------------------- AikoMate actions ---------------------------

// Controllers constructed earlier call these only once the viewer is initialized.
function getActiveVrmaFaceMode() {
  return facePosePolicy.mode();
}
function shouldSkipLookAtForFaceMode() {
  return facePosePolicy.skipLookAt();
}
function syncLookAtForFaceMode() {
  facePosePolicy.syncLookAt();
}
function applyPostMixerFace(...args) {
  facePosePolicy.postMixer(...args);
}

const gaze = createGazeController({
  getContext: (model) => {
    const instance = activeAnimInstanceId
      ? avatarInstances.get(activeAnimInstanceId)
      : null;
    if (instance) ensureInstanceLookAt(instance);
    const target = instance?.lookTarget || boundRig.lookTarget;
    if (target) boundRig.lookTarget = target;
    return {
      head: model.humanoid?.getNormalizedBoneNode("head"),
      target,
      version: boundRig.version,
    };
  },
  getPointer: () => ({ x: lastMouseX, y: lastMouseY }),
  getViewport: () => ({
    width: renderer.domElement.clientWidth,
    height: renderer.domElement.clientHeight,
  }),
  getCamera: () => camera,
});
const updateRandomLook = gaze.updateRandomLook;
const updateEyesFromMouse = gaze.updateEyesFromMouse;

function setBlinkRhythm(value) {
  blinkState.rhythm = THREE.MathUtils.clamp(value, 0, 1);
}

// --------------------------- Speech playback and visemes ---------------------------

function cancelSpeechReactionTimeline() {
  reactionPlayback.cancel();
}

function setSpeechAudioChunk(data) {
  if (data?.playing) ensureSpeechPerformerFromEvent(data);
  speechLipSync.audioChunk(data);
}

async function tryStartLipSyncAnimation(options = {}) {
  return speechLipSync.start(options);
}

const reactionScene = createReactionSceneBinding({
  read: () => ({
    behavior: boundBehavior,
    playback: boundPlayback,
    model: boundRig.model,
    local: true,
    speaking: isSpeaking,
    lipSync: speechLipSync,
    performerId: speechPerformerId,
    primaryId: primaryAvatarId,
  }),
  inputs: {
    micRecording: isComposeMicRecordingActive,
    userSpeech: isUserSpeechReplyActive,
    speechTags: isSpeechTagReactionPlaybackActive,
    tutorialBlocked: () => false,
    userPriority: isUserTurnPriorityActive,
  },
  stopClip: () => stopCurrentVRMA(true, true),
  isDragOwner: isDragOwnerId,
  releaseEntry: (id) => sceneAnim.releaseEntry(id),
  claimBody: claimSpeechBodyForActiveAvatar,
});

const reactionControl = createReactionControl({
  read: reactionScene.control.read,
  micRecording: isComposeMicRecordingActive,
  speechTags: isSpeechTagReactionPlaybackActive,
  userSpeech: isUserSpeechReplyActive,
  composeSession: getComposeTurnSession,
  pipelineActive: () => speechTurnController?.isSpeechPipelineActive?.(),
  groupBusy: isGroupConversationBusy,
  proactiveActive: isActiveProactiveSpeechTurn,
  cancelSequence: cancelAvatarReactionSequence,
  cancelTimeline: cancelSpeechReactionTimeline,
  clearReaction: reactionScene.control.clearReaction,
  resetIdle: reactionScene.control.resetIdle,
  releaseBody: () => releaseSpeechBodyForActiveAvatar(null),
  softIdle: beginSoftIdleAfterSpeech,
  instances: avatarInstances,
  bindPrimary: bindPrimaryAvatar,
  withInstance: runWithAvatarInstance,
  faceForward: (instance) =>
    requestAvatarFaceTurn(getAvatarForwardYaw(instance.version)),
  play: playReactions,
  setPerformer: setSpeechPerformerAvatar,
  thinkingInstructions: THINKING_REACTION_INSTRUCTIONS,
});
const reactionSequences = createReactionSequences({
  getPublishedInstance: (id) => avatarInstances.get(id),
  withInstance: runWithAvatarInstance,
  readState: reactionScene.sequence.readState,
  setSource: reactionScene.sequence.setSource,
  setEmotion: reactionScene.sequence.setEmotion,
  prepare: reactionScene.sequence.prepare,
  releaseStale: releaseStaleNonSpeechReactions,
  releaseHeld: releaseHeldEmotionReactions,
  releaseNeutral: applyNeutralReactionRelease,
  awaitingReply: isAwaitingAvatarSpeechReply,
  log: (...args) => console.log("[reaction]", ...args),
});
window.addEventListener("beforeunload", () => reactionSequences.dispose());
function cancelAvatarReactionSequence(
  instance = avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
) {
  reactionSequences.cancel(instance || null);
}
const routeBackendReaction = createReactionRouter({
  getContext: reactionScene.routingContext,
  getInstance: (id) => avatarInstances.get(id),
  ensurePerformer: ensureSpeechPerformerFromEvent,
  trackBackground: (id) => speechPerformer.trackBackground(id),
  noteThinking: noteThinkingHoldStart,
  play: (instance, instructions, source) =>
    instance
      ? runWithAvatarInstance(instance, () =>
          playReactions(instructions, source),
        )
      : playReactions(instructions, source),
});

const buildSpeechReactions = createSpeechReactionPlanner({
  isKnownReaction: (tag) => Boolean(resolveReactionAnimation(tag)),
});
const sentenceReactions = createSentenceReactions({
  read: () => ({ local: true, duration: lastSpeechAudioDuration }),
  speaker: () =>
    avatarInstances.get(
      speechPerformerId || activeAnimInstanceId || primaryAvatarId,
    ),
  published: (id) => avatarInstances.get(id),
  sequenceGeneration: (instance) => reactionSequences.generation(instance),
  timeline: speechTimeline,
  tagActive: isSpeechTagReactionPlaybackActive,
  userReplyActive: isUserSpeechReplyActive,
  elapsedMs: getSpeechReactionTimelineElapsedMs,
  plan: (text, duration) => buildSpeechReactions(text, DEFAULT_WPM, duration),
  claim: (instance) =>
    sceneAnim.claimSpeechBody(instance.id, ANIM_REASON.SPEECH_REACTIONS),
  release: (instance) =>
    sceneAnim.releaseSpeechBody(instance.id, ANIM_REASON.SPEECH_REACTIONS),
  onTimeline: (tags) => speechTurnLog("reaction", "timeline", { tags }),
  onError: (error) =>
    console.warn(
      "[speech-reactions] playback failed:",
      error?.message || error,
    ),
});
window.addEventListener("beforeunload", () => sentenceReactions.dispose());
/** True from speech start until end_speech — keeps tag reactions alive through playback gaps. */
const reactionPlayback = createSpeechReactionPlayback({
  instances: avatarInstances,
  performer: speechPerformer,
  performerId: () => speechPerformerId,
  behavior: boundBehavior,
  scope: runWithAvatarInstance,
  sentences: sentenceReactions,
  cancelSequence: cancelAvatarReactionSequence,
  resetBody: resetSpeechVrmaState,
  releaseBody: releaseSpeechBodyForActiveAvatar,
  claimBody: claimSpeechBodyForActiveAvatar,
});
function resetSpeechVrmaState(options = {}) {
  speechBody.reset(
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    options,
  );
}

function ensureSpeechVrmaForEmotion(emotion) {
  return speechBody.ensure(
    avatarInstances.get(activeAnimInstanceId || primaryAvatarId),
    emotion,
  );
}

function beginLocalSpeechTalkativeReaction() {
  reactionPlayback.beginLocal();
}

const sentenceSpeech = createSentenceSpeechStream({
  onUpdate: (phonemes) => {
    currentSpeech = applySpeechPauses(phonemes, lastSpeechAudioDuration);
  },
});
const resetChunkedSentenceSpeech = sentenceSpeech.reset;
const cacheSentenceFallback = sentenceSpeech.cacheFallback;
const consumeSentenceChunkMeta = sentenceSpeech.consumeMeta;
const finalizeSentenceChunkedState = sentenceSpeech.finishSentence;
const speechEventGate = createSpeechEventGate({
  getContext: () => ({
    performerId: speechPerformerId,
    primaryId: primaryAvatarId,
    userPriority: isUserTurnPriorityActive(),
    micRecording: isComposeMicRecordingActive(),
    replyActive: isUserSpeechReplyActive(),
    consuming: isConsumableAnimationBlockingSpeech(),
    recipientId: consumableOffer.recipientId,
    greetingDeferred: isGreetingPlaybackDeferred(),
  }),
  getInstance: (id) => avatarInstances.get(id),
  wakeRest: beginAutonomousRestExit,
  dispatch: dispatchIncomingWsEvent,
  discard: discardViewerSpeechPlayback,
  log: (message, detail) => speechTurnLog("gating", message, detail),
});
window.addEventListener("beforeunload", () => speechEventGate.dispose());

const backendInbound = createInboundQueue({
  onJson: handleIncomingWsData,
  getBinaryContext: () => sentenceSpeech.generation,
  onBinary: (_buffer, generation) => sentenceSpeech.consumeBinary(generation),
});

const backendConnection = createBackendConnection({
  resolveUrl: (options) => window.electronAPI.getWebSocketUrl(options),
  onReset: () => {
    backendInbound.reset();
    resetChunkedSentenceSpeech();
    speechEventGate.clear();
  },
  onMessage: (payload) => backendInbound.enqueue(payload),
  onConnectError: (error) => {
    console.error("Failed to connect WS:", error);
    appendAikoMateClientLog(
      `[viewer] WS connect failed: ${error?.message || error}`,
    );
  },
});
window.addEventListener("beforeunload", () => backendConnection.dispose());

const speechPlayback = createSpeechPlaybackLifecycle({
  createController: createSpeechTurnController,
  state: {
    read: () => ({
      local: true,
      speaking: isSpeaking,
      performerId: speechPerformerId,
      activeId: activeAnimInstanceId,
      primaryId: primaryAvatarId,
      model: boundRig.model,
      duration: lastSpeechAudioDuration,
    }),
    clearPhonemes: () => {
      currentSpeech = null;
    },
    resetSentences: () => sentenceReactions.clearSentences(),
    updatePhonemes: (data, initial = false) => {
      currentSpeech = applySpeechPauses(data.phonemes, data.audioDuration);
      lastSpeechAudioDuration =
        data.audioDuration ?? (initial ? 0 : lastSpeechAudioDuration);
    },
    resetDuration: () => {
      lastSpeechAudioDuration = 0;
    },
    enableTags: () => {
      reactionPlayback.tagsActive = true;
    },
    invalidateReactions: () => sentenceReactions.invalidateTimeline(),
    queueSentence: (text) => sentenceReactions.enqueue(text),
  },
  instances: avatarInstances,
  performer: {
    ensure: ensureSpeechPerformerFromEvent,
    clearHold: clearAvatarSpeechHoldState,
    clear: clearSpeechPerformerAvatar,
    clearBackground: clearAllBackgroundThinking,
  },
  lip: {
    player: speechLipSync,
    settleMouth: settleSpeechMouthOnVrm,
    resolveModel: resolveSpeechLipSyncVrm,
    resetClock: resetSpeechLipSyncClock,
    resetTracking: resetLocalSpeechAudioTracking,
    start: tryStartLipSyncAnimation,
    ensureLoop: ensureSpeechLipSyncLoop,
    audioChunk: setSpeechAudioChunk,
  },
  reactions: {
    preparePlayback: prepareViewerForSpeechPlayback,
    prepareTurn: prepareSpeechReactionPlayback,
    claimBody: () =>
      claimSpeechBodyForActiveAvatar(ANIM_REASON.SPEECH_REACTIONS),
    plan: (text, duration) => buildSpeechReactions(text, DEFAULT_WPM, duration),
    playTags: playSpeechReactionsTimeline,
    cancelTimeline: cancelSpeechReactionTimeline,
    cancelTimelinePlayer: () => speechTimeline.cancel(),
    resetBody: (instance, options) => speechBody.reset(instance, options),
    releaseHeld: releaseHeldEmotionReactions,
  },
  captions: {
    start: onSpeechCaptionsStart,
    sentence: onSpeechCaptionsSentence,
    updateDuration: onSpeechCaptionsUpdateDuration,
    playbackEnd: onSpeechCaptionsPlaybackEnd,
    end: onSpeechCaptionsEnd,
    stop: stopSpeechCaptions,
  },
  chunks: {
    reset: resetChunkedSentenceSpeech,
    cacheFallback: cacheSentenceFallback,
    consumeMeta: consumeSentenceChunkMeta,
    finishSentence: finalizeSentenceChunkedState,
  },
  clearPriority: clearUserTurnPriority,
  suspendConsumable: suspendConsumableForIncomingSpeech,
  clearGate: () => speechEventGate.clear(),
  mouthPose,
  captureRuntime: captureGlobalsToRuntime,
  emitEnded: (detail) =>
    document.dispatchEvent(
      new CustomEvent("aikomate:avatar-speech-ended", { detail }),
    ),
  log: (event, detail) => {
    if (event === "ended") console.log("[JavaScript]Speech ended");
    else if (event === "waiting-phonemes")
      speechTurnLog("lipsync", "deferred playback — waiting for phonemes");
    else if (event === "sentence") speechTurnLog("caption", "sentence", detail);
    else speechTurnLog("lifecycle", "force_stop", detail);
  },
});
window.addEventListener("beforeunload", () => speechPlayback.dispose());

function finishViewerSpeechPlaybackFromHint() {
  speechPlayback.playbackHint();
}

/** Prefer speaker from WS speech events when group mode stamps avatar_id. */
function ensureSpeechPerformerFromEvent(data) {
  const speakerId = getSpeechEventSpeakerId(data);
  if (!speakerId) return;
  setSpeechPerformerAvatar(speakerId);
}

function initSpeechTurnController() {
  speechTurnController = speechPlayback.initialize();
}
function discardViewerSpeechPlayback() {
  speechPlayback.discardTurn();
}
function forceStopAvatarSpeech(options = {}) {
  speechPlayback.forceStop(options);
}

window.__forceStopAvatarSpeech = forceStopAvatarSpeech;

function beginSoftIdleAfterSpeech() {
  speechIdleSettle.begin();
}

function flushDeferredSpeech() {
  speechEventGate.flush();
}

const backendEvents = createBackendEvents({
  speechEvents: SPEECH_TURN_EVENTS,
  controller: () => speechTurnController,
  reaction: routeBackendReaction,
  roster: {
    read: () => lastKnownAvatarsList,
    write: (value) => {
      lastKnownAvatarsList = value;
    },
  },
  active: () => ({ id: primaryAvatarId, state: intimacyState }),
  persist: (value) => window.electronAPI.updateGeneralConfig(value),
});
function dispatchIncomingWsEvent(...args) {
  backendEvents.dispatch(...args);
}

function handleIncomingWsData(data) {
  speechEventGate.handle(data);
}

setSessionGreetingPlaybackReleaseCallback(flushDeferredSpeech);

const speechPriorityInput = bindSpeechPriorityInput({
  target: document,
  resetRest: resetIdleAutonomousRestTimers,
  wakeRest: wakeAllAutonomousRest,
  clearDeferred: () => speechEventGate.clear(),
  stop: forceStopAvatarSpeech,
  discard: discardViewerSpeechPlayback,
  blocked: (event) =>
    isEventOverAvatarUi(event) ||
    isEventOverBoneDebugControls(event) ||
    isPropGizmoHovering(),
  samplePointer: updateMouseStateFromEvent,
  pick: () =>
    findAvatarInstanceAtGlobalMouse(
      { x: globalMouseX, y: globalMouseY },
      getWindowBoundsCached(),
    ),
  restActive: isAutonomousRestActive,
  onVoice: reactionControl.onVoice,
  onThinking: reactionControl.onThinking,
});

function connectWebSocket() {
  return backendConnection.connect();
}

function releaseHeldEmotionReactions(options = {}) {
  reactionControl.releaseHeld(options);
}
function isUserMicHearingHoldActive() {
  return reactionControl.micHeld();
}
function releaseStaleNonSpeechReactions() {
  reactionControl.releaseStale();
}
function isAwaitingAvatarSpeechReply() {
  return reactionControl.awaitingReply();
}
function applyNeutralReactionRelease() {
  reactionControl.releaseNeutral();
}

function playReactions(instructions, source = "python") {
  const instance = avatarInstances.get(activeAnimInstanceId || primaryAvatarId);
  return reactionSequences.run(instance, instructions, source);
}

function playSpeechReactionsTimeline(reactions) {
  return sentenceReactions.play(reactions);
}

function syncAvatarDepthTargetToScene(force = false) {
  avatarDepth.sync(force);
}

function adjustAvatarDepthTargetByWorldDelta(delta) {
  avatarDepth.addWorldDelta(delta);
}

function adjustAvatarDepthTargetByLogDelta(delta) {
  avatarDepth.addLogDelta(delta);
}

function updateAvatarTilt(dt) {
  avatarDepth.tick(dt);
}

const localInput = bindLocalInput({
  target: window,
  markInput: markUserInput,
  blocked: (event) =>
    isEventOverAvatarUi(event) ||
    isEventOverBoneDebugControls(event) ||
    isPropGizmoHovering(),
  grabbed: () => physicsObjectState.grabbed,
  pick: (event) =>
    findAvatarInstanceAtGlobalMouse(
      { x: globalMouseX, y: globalMouseY },
      getWindowBoundsCached(),
      { windowPoint: { x: event.clientX, y: event.clientY } },
    ),
  lock: () => {
    isClickLocked = true;
    window.electronAPI?.setClickLock?.(true);
  },
  drag: {
    owner: () => dragOwnerId,
    active: () => dragging,
    overUi: isEventOverAvatarUi,
    begin: beginAvatarDrag,
    move: updateAvatarDragMove,
    end: endAvatarDrag,
    moveCanvas: updateCanvasDragTarget,
    clearCanvasPointer: () => {
      boundMotion.drag.canvas.lastPointer = null;
    },
    commitCanvas: () => {
      dragging = false;
      commitCanvasDragPosition();
    },
  },
  depth: depthInput,
});

const homeContextMenu = bindHomeContextMenu({
  document,
  window,
  overHome: isPointerOverAvatarIslandHub,
  pick: (event) => {
    const bounds = getWindowBoundsCached(),
      mouse = { x: globalMouseX, y: globalMouseY };
    const windowPoint = { x: event.clientX, y: event.clientY };
    return (
      findAvatarInstanceAtGlobalMouse(mouse, bounds, { windowPoint }) ||
      (boundRig.model &&
      primaryAvatarId &&
      isMouseNearAvatar(
        mouse,
        boundRig.bones,
        camera,
        renderer,
        bounds,
        windowPoint,
      )
        ? avatarInstances.get(primaryAvatarId)
        : null)
    );
  },
  focus: (id) => {
    window.electronAPI?.updateGeneralConfig?.({ focusedAvatarId: id });
    loadFocusedAvatarStatsAndIntimacy(id);
  },
  tutorial: () => false,
  home: {
    visible: isHomeIslandVisible,
    open: openHomeIsland,
    toggle: toggleHomeIsland,
  },
});

const viewerStartup = createViewerStartup({
  readConfig: () =>
    window.electronAPI?.getGeneralConfig?.() || Promise.resolve({}),
  syncAvatars: syncAvatarInstancesFromConfig,
  proactive: () =>
    initProactiveChat({
      isTurnBusy: () => viewerProactiveTurnBusy,
      setTurnBusy: (busy) => {
        viewerProactiveTurnBusy = Boolean(busy);
      },
      markTurnStarted,
    }),
  voice: initLocalVoiceStartupTracking,
  dialog: initUserErrorDialog,
  subscribeErrors: (callback) => window.electronAPI?.onUserError?.(callback),
  showError: showUserError,
  speech: initSpeechTurnController,
});

ensureHomeIslandReady({ openCentered: true });

markViewerModuleReady();

void viewerStartup.start().catch((error) => {
  console.error("[viewer] service startup failed:", error);
});

window.addEventListener("beforeunload", () => {
  viewerStartup.dispose();
  viewerControls.dispose();
  backendEvents.dispose();
  speechPriorityInput.dispose();
  homeContextMenu.dispose();
  consumableRewards.dispose();
  pettingControl.dispose();
  nativeTracking.dispose();
  pointerTracking.dispose();
  heldObjectInput.dispose();
  localInput.dispose();
  hitboxDebug.dispose();
  avatarRosterSync.dispose();
  frameLoop.dispose();
  // Spawn and pool warmup compiles still reference shared asset resources.
  void objectSpawning.dispose()
    .then(() => consumables.dispose())
    .finally(() => objectLibrary.dispose());
});
