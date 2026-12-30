# Graph Report - RoundX-React  (2026-12-29)

## Corpus Check
- 226 files · ~242,383 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 34 file(s) not represented in the graph (top: .xml 24, (none) 7, .jsonc 1)

## Summary
- 3960 nodes · 8262 edges · 250 communities (81 shown, 169 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 99 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42987cf9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- FightNotification.kt
- translations.ts
- View
- package.json
- ServiceWorkerGlobalScope
- Event
- FightActivityAttributes
- src/accounts/firebase.ts
- cito-decode.ts
- useMmaData.ts
- fight/[id].tsx
- accounts.spec.ts
- data-store.ts
- ArtifactsRepo
- useTheme
- httpCache.ts
- expo
- createCitoProvider
- compilerOptions
- backend/package.json
- Console
- src/mma.ts
- TransformStream
- URL
- LiveUpdates
- LiveActivityEvent
- LiveUpdates.kt
- URLSearchParams
- index.ts
- Container
- DurableObjectStorage
- MmaDataStore
- BrowserRun
- Element
- Headers
- SubtleCrypto
- I18nContext.tsx
- contract.ts
- StreamError
- Blob
- Body
- FormData
- URLPattern
- DurableObjectState
- Flagship
- live-activity-lab.tsx
- WorkerEntrypoint
- Span
- useTheme
- RafDetails.tsx
- index.tsx
- R2ObjectBody
- Socket
- AgentMemoryProfile
- ByteLengthQueuingStrategy
- WritableStream
- DurableObjectTransaction
- ReadableStream
- WorkflowInstance
- WritableStreamDefaultWriter
- tsconfig.json
- Ai
- AiSearchInstance
- FederatedCredentialBinding
- BrowserRunDevtools
- DurableObject
- DurableObject
- DurableObjectNamespace
- R2Bucket
- Vectorize
- scripts
- PipelineTransformationEntrypoint
- AiSearchNamespace
- ReadableStreamBYOBReader
- VectorizeIndex
- app.config.js
- AiSearchItem
- AiSearchItems
- Artifacts
- D1Database
- D1PreparedStatement
- ImageHandle
- KVNamespace
- ReadableByteStreamController
- ReadableStreamDefaultReader
- StreamBinding
- StreamScopedCaptions
- TextDecoder
- Tracing
- ActivityError
- interface
- interface
- interface
- AiGateway
- Comment
- DurableObjectFacets
- ForwardableEmailMessage
- ExecutionContext
- HostedImagesBinding
- HTMLRewriter
- HTMLRewriterDocumentContentHandlers
- ReadableStreamBYOBRequest
- ReadableStreamDefaultController
- StreamLiveInputHandle
- StreamLiveInputOutputs
- StreamVideoHandle
- StreamWatermarks
- SyncKvStorage
- Text
- TextEncoder
- TransformStreamDefaultController
- Table
- Workflow
- ActivityError
- LiveActivitySubscriptions
- allowBuilds
- AbortController
- AiSearchJob
- AiSearchJobs
- AutoRAG
- Cache
- Crypto
- live-activities.node.mjs
- EndTag
- EventContext
- EventPluginContext
- ExecProcess
- HTMLRewriterElementContentHandlers
- ImagesBinding
- ImageTransformationResult
- ImageTransformer
- MediaTransformationResult
- activity-lab.spec.ts
- Queue
- R2MultipartUpload
- StreamScopedDownloads
- live-activities-cito.spec.ts
- WebSocketRequestResponsePair
- vitest
- Message
- AgentMemoryNamespace
- BasicImageTransformations
- CacheContext
- NodeStyleServer
- withLiveActivities.js
- WorkflowEntrypoint
- WorkflowStep
- ColoLocalActorNamespace
- DurableObjectId
- HelloWorldBinding
- HyperdriveDynamicApi
- MediaTransformer
- ToMarkdownService
- MessageBatch
- RequestInitCfPropertiesVaryHeader
- SqlStorage
- StreamLiveInputs
- scripts
- Global
- Memory
- WorkerLoader
- WorkerStub
- WritableStreamDefaultController
- AnalyticsEngineDataset
- AnalyticsSQLBinding
- ArtifactsTreeEntry
- __BaseEnv_Env
- CacheStorage
- Pipeline
- NonRetryableError
- CloudflareAccessContext
- DispatchNamespace
- DocumentEnd
- DOMException
- EventListenerObject
- Hyperdrive
- IncomingRequestCfPropertiesBotManagement
- MediaBinding
- MediaTransformationGenerator
- MessageChannel
- Navigator
- OidcTokenBinding
- R2Checksums
- RateLimit
- RealtimeKitBinding
- ResponseFunctionToolCall
- StubBase
- ScheduledController
- Scheduler
- SecretsStoreSecret
- SendEmail
- StreamLiveInputVideos
- StreamVideos
- TraceItemFetchEventInfoRequest
- UnsafeTraceMetrics
- CompileError
- Instance
- RuntimeError
- WebSearch
- allowBuilds
- Base_Ai_Cf_Google_Gemma_4_26B_A4B_It
- __DURABLE_OBJECT_BRAND
- onRequest
- __RPC_STUB_BRAND
- __RPC_TARGET_BRAND
- __WORKER_ENTRYPOINT_BRAND
- __WORKFLOW_ENTRYPOINT_BRAND
- FightState
- LiveActivityAppearanceObserver
- FightPresentation
- RafRankingsScreen.tsx
- httpMmaProvider.ts
- QueryOptions
- RoundXLiveActivitiesModule.swift
- OrganizationSelector.tsx
- AccountContext.tsx
- AndroidLiveUpdatesModule
- tab-content.android.ts
- RemoteLiveUpdates.kt
- httpMmaProvider.ts
- mmaProvider.ts
- useI18n
- index.spec.ts
- events.tsx
- Phase
- Performance
- frontend.test.mjs
- favoritesStore.ts
- FightActivityPreviews
- D1DatabaseSession
- RafTabs.tsx
- RoundXLiveUpdatesModule.kt
- RafRankingsScreen.tsx
- routes.ts
- fcm.ts
- ExtendableEvent
- Module
- cito-source.ts
- favorites.tsx
- Key
- .urlSession
- mma-fixtures.mjs
- android-activity-lab.spec.ts
- sql.d.ts
- Portrait
- ActivityPresentation
- invalidData

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 122 edges
2. `useI18n()` - 105 edges
3. `Text()` - 98 edges
4. `react-native` - 67 edges
5. `react` - 57 edges
6. `MmaDataStore` - 51 edges
7. `AppIcon()` - 47 edges
8. `typography` - 37 edges
9. `FightActivityAttributes` - 35 edges
10. `QueryOptions` - 34 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpMmaProvider`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpMmaProvider.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `FighterProfile` --references--> `FighterCareerStats`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `FighterProfile` --references--> `GenderCategory`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts

## Import Cycles
- None detected.

## Communities (250 total, 169 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1017): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1009 more)

### Community 3 - "View"
Cohesion: 0.12
Nodes (23): ClockDisplay, .body, CornerMatchup, .body, .resultAccessibilityLabel, .resultIndicator, EventName, .body (+15 more)

### Community 4 - "package.json"
Cohesion: 0.04
Nodes (74): { defineConfig }, expoConfig, dependencies, expo-blur@~58.0.7, expo-constants@~58.0.16, expo-device@~58.0.5, expo-font@~58.0.12, expo-glass-effect@~58.0.6 (+66 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.06
Nodes (6): CloseEvent, CustomEvent, ErrorEvent, Event, MessageEvent, PromiseRejectionEvent

### Community 7 - "FightActivityAttributes"
Cohesion: 0.13
Nodes (24): FightActivityAttributes, .activityKey, .allowsParallelLabActivity, Appearance, dark, light, Clock, CompletedBout (+16 more)

### Community 8 - "src/accounts/firebase.ts"
Cohesion: 0.20
Nodes (19): AccountError, AccountErrorCode, activeFirebaseUser(), callFirebase(), deleteFirebaseUser(), firebaseProfile(), FirebaseUser, Identity (+11 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.13
Nodes (40): load(), bool(), centimeters(), cornerSummary(), date(), division(), eventSummary(), fight() (+32 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.16
Nodes (28): foregroundSnapshot(), initial(), Loader, loadHome(), loadLive(), noLiveSnapshot(), pollingDates(), serverForeground() (+20 more)

### Community 11 - "fight/[id].tsx"
Cohesion: 0.07
Nodes (39): react-native-reanimated, comparison(), styles, BroadcastSkeleton(), styles, Props, styles, activate (+31 more)

### Community 12 - "accounts.spec.ts"
Cohesion: 0.20
Nodes (5): jwk, profile(), StubUser, token(), users

### Community 13 - "data-store.ts"
Cohesion: 0.10
Nodes (27): CachedData, CacheEntry, inRafWindow(), rafWindowStart(), RankingsCache, RankingsEnv, ApiError, Failure (+19 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "useTheme"
Cohesion: 0.10
Nodes (49): @expo/ui, react, react-native, react-native-safe-area-context, SEGMENTS, styles, styles, styles (+41 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.11
Nodes (13): QueryState, ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight, HttpCache, isLocalHttpUrl() (+5 more)

### Community 17 - "expo"
Cohesion: 0.08
Nodes (25): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, reactCompiler (+17 more)

### Community 18 - "createCitoProvider"
Cohesion: 0.22
Nodes (3): createCitoProvider(), event(), list()

### Community 19 - "compilerOptions"
Cohesion: 0.08
Nodes (23): compilerOptions, types, exclude, extends, include, compilerOptions, allowJs, allowSyntheticDefaultImports (+15 more)

### Community 20 - "backend/package.json"
Cohesion: 0.17
Nodes (15): dependencies, jose@^6.3.1, devDependencies, @cloudflare/vitest-plugin@^1.4.3, @types/node@^26.6.12, typescript@^5.5.2, wrangler@^4.176.1, typescript (+7 more)

### Community 22 - "src/mma.ts"
Cohesion: 0.09
Nodes (32): divisions, EventSummary, Fight, FightHistory, FightResult, LiveFight, MmaProvider, NullableFields (+24 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 26 - "LiveActivityEvent"
Cohesion: 0.14
Nodes (8): ActivityCard, ReadResult, activityStart(), json(), LiveActivityEvent, rejected(), Platform, FightSnapshot

### Community 29 - "index.ts"
Cohesion: 0.35
Nodes (16): badRequest(), division(), events(), fail(), fetch(), home(), id(), jsonHeaders (+8 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.09
Nodes (11): cacheKey(), display(), eventWindowStart(), inEventWindow(), MmaDataStore, cached(), LiveBoard, MmaEvent (+3 more)

### Community 37 - "I18nContext.tsx"
Cohesion: 0.11
Nodes (21): styles, androidLiveUpdates, AndroidLiveUpdateStyle, androidLiveUpdateStyleLabels, arabicDual, Count, few, I18nContext (+13 more)

### Community 38 - "contract.ts"
Cohesion: 0.10
Nodes (11): liveFightActivity, NativeActivityModule, ActivityStart, EventBout, Fighter, LiveFightAttributes, Matchup, Portrait (+3 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "live-activity-lab.tsx"
Cohesion: 0.10
Nodes (27): AndroidLiveUpdateLab(), AndroidLiveUpdateLabRoute(), remoteOrigin, remoteUrl, styles, LiveActivityLab(), LiveActivityLabRoute(), styles (+19 more)

### Community 49 - "useTheme"
Cohesion: 0.11
Nodes (19): expo-image, LanguageScreen(), normalize(), SettingsScreen(), AccountAction(), AccountAvatar(), AccountSetting(), styles (+11 more)

### Community 50 - "RafDetails.tsx"
Cohesion: 0.14
Nodes (31): HomeScreen(), athletePortrait(), featuredBout(), ComparisonRow(), detail, loadRafRankings(), RafAthleteContent(), RafAthleteScreen() (+23 more)

### Community 51 - "index.tsx"
Cohesion: 0.19
Nodes (19): expo-router, noFights, styles, UfcHomeScreen(), setFightPortraitPreview(), styles, HomePressable(), FollowingEvent() (+11 more)

### Community 55 - "ByteLengthQueuingStrategy"
Cohesion: 0.22
Nodes (3): ByteLengthQueuingStrategy, CountQueuingStrategy, QueuingStrategy

### Community 61 - "tsconfig.json"
Cohesion: 0.22
Nodes (8): expo/tsconfig.base, compilerOptions, paths, strict, exclude, extends, include, @/assets/*

### Community 64 - "FederatedCredentialBinding"
Cohesion: 0.25
Nodes (6): AnthropicCredentialBinding, AwsCredentialBinding, AzureCredentialBinding, FederatedCredentialBinding, GcpCredentialBinding, OpenAiCredentialBinding

### Community 71 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, android, ios, lint, reset-project, start, test, web

### Community 91 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 92 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 93 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 114 - "ActivityError"
Cohesion: 0.15
Nodes (12): ActivityError, alreadyStarted, busy, disabled, .errorDescription, eventAlreadyStarted, eventFinished, invalidSnapshot (+4 more)

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 123 - "live-activities.node.mjs"
Cohesion: 0.14
Nodes (11): ApnsEnv, apnsPayload(), ApnsTransport, base64url(), encode(), Delivery, now(), event (+3 more)

### Community 133 - "activity-lab.spec.ts"
Cohesion: 0.16
Nodes (12): advance(), key, newToken, oldToken, other, owner, pushBodies, request() (+4 more)

### Community 137 - "live-activities-cito.spec.ts"
Cohesion: 0.16
Nodes (10): completedFight, corners, fighter, mediaRankings, pastEvent, scheduledEvent(), upstream(), invalid (+2 more)

### Community 139 - "vitest"
Cohesion: 0.29
Nodes (4): vitest@~5.0.3, apns, fcm, vitest

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 145 - "withLiveActivities.js"
Cohesion: 0.12
Nodes (8): fs, { IOSConfig, withEntitlementsPlist, withInfoPlist, withXcodeProject }, path, resources, sources, expo@~58.1.2, { withAppDelegate }, expo

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 158 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 200 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, @firebase/util, protobufjs, minimumReleaseAgeExclude

### Community 208 - "FightState"
Cohesion: 0.38
Nodes (4): FightState, number(), objectOrNull(), text()

### Community 210 - "FightPresentation"
Cohesion: 0.16
Nodes (12): FightPresentation, .clockPlaceholder, .isLive, .left, .phaseLabel, .resultCaption, .right, .roundDescription (+4 more)

### Community 211 - "RafRankingsScreen.tsx"
Cohesion: 0.08
Nodes (20): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+12 more)

### Community 212 - "httpMmaProvider.ts"
Cohesion: 0.22
Nodes (4): HttpMmaProvider, optional(), profile(), summary()

### Community 214 - "RoundXLiveActivitiesModule.swift"
Cohesion: 0.15
Nodes (9): ActivityKit, ExpoModulesCore, Foundation, RoundXLiveActivitiesModule, FightActivityWidget, Security, SwiftUI, UIKit (+1 more)

### Community 215 - "OrganizationSelector.tsx"
Cohesion: 0.08
Nodes (45): fonts, ReadyNavigator(), RootLayout(), RootNavigator(), TabsLayout(), AppTabs(), FloatingDock(), routes (+37 more)

### Community 216 - "AccountContext.tsx"
Cohesion: 0.11
Nodes (30): firebase, AccountContext, AccountContextValue, AccountLoad, AccountProvider(), leaveSession(), perform(), Operation (+22 more)

### Community 218 - "tab-content.android.ts"
Cohesion: 0.40
Nodes (3): androidDock, tabContentInsetAdjustment, tabContentTopSpacing

### Community 219 - "RemoteLiveUpdates.kt"
Cohesion: 0.07
Nodes (4): RemoteFollow, RemoteFollowWorker, RemoteLiveUpdates, RoundXMessagingService

### Community 221 - "httpMmaProvider.ts"
Cohesion: 0.09
Nodes (17): FighterComparisonProfile, FighterProfile, FighterSummary, loadFightersMap(), ComparisonSource, emptyRecord, HomeDto, unknownFighter (+9 more)

### Community 222 - "mmaProvider.ts"
Cohesion: 0.11
Nodes (11): MonthGroup, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, fightersById, mmaProvider, MockMmaProvider (+3 more)

### Community 223 - "useI18n"
Cohesion: 0.10
Nodes (65): FightDetailScreen(), SummaryMetric(), FighterProfileScreen(), EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, EventCard (+57 more)

### Community 224 - "index.spec.ts"
Cohesion: 0.13
Nodes (16): BoutRow, CardFixture, cards, citoCard(), officialPages(), calls, cloudflare:workers, ProvidedEnv (+8 more)

### Community 225 - "events.tsx"
Cohesion: 0.12
Nodes (43): EventDetailScreen(), FavoritesScreen(), openProfile(), EventsScreen(), styles, UfcEventsScreen(), FightersScreen(), MEN_DIVISIONS (+35 more)

### Community 226 - "Phase"
Cohesion: 0.29
Nodes (7): Phase, finished, .hasClock, intermission, live, paused, upcoming

### Community 228 - "frontend.test.mjs"
Cohesion: 0.11
Nodes (26): FighterPhoto, PortraitFighter, Props, styles, bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets (+18 more)

### Community 229 - "favoritesStore.ts"
Cohesion: 0.16
Nodes (12): createFavoritesStore(), load(), publish(), save(), favoriteKey(), FavoritesState, FavoritesStorage, isSameFavorite() (+4 more)

### Community 230 - "FightActivityPreviews"
Cohesion: 0.24
Nodes (3): FightActivityPreviews, Demo, .previews

### Community 232 - "RafTabs.tsx"
Cohesion: 0.21
Nodes (21): boutPresentation(), eventPresentation(), openRafAthlete(), openRafBout(), openRafEvent(), status(), allEvents(), DirectoryRow (+13 more)

### Community 234 - "RafRankingsScreen.tsx"
Cohesion: 0.13
Nodes (19): groups, RafRankingsScreen(), presentation(), rankings(), rafRankingLabels, RafDirectory, RafCard, RafDivision (+11 more)

### Community 235 - "routes.ts"
Cohesion: 0.16
Nodes (19): apnsConfigured(), activityEnabled(), ActivityReply, ANDROID_DEMO_EVENT, DEMO_EVENT, demoSteps, LiveActivitiesEnv, Subscription (+11 more)

### Community 236 - "fcm.ts"
Cohesion: 0.29
Nodes (8): FcmTransport, retryAt(), ActivityTransport, base64url(), DeliveryResult, encode(), pkcs8(), PushUpdate

### Community 237 - "ExtendableEvent"
Cohesion: 0.17
Nodes (6): EmailEvent, ExtendableEvent, FetchEvent, QueueEvent, ScheduledEvent, TailEvent

### Community 239 - "cito-source.ts"
Cohesion: 0.26
Nodes (13): boutFor(), bouts(), citoSnapshot(), explicitActive(), fighter(), Input, match(), matchup() (+5 more)

### Community 240 - "favorites.tsx"
Cohesion: 0.24
Nodes (11): styles, HeartButton(), styles, ToggleFavoriteButton(), favoritesStore, useFavorites(), FavoriteLabels, favoriteLabels (+3 more)

### Community 241 - "Key"
Cohesion: 0.50
Nodes (3): Key, token, version

### Community 243 - "mma-fixtures.mjs"
Cohesion: 0.15
Nodes (12): blue, event, fight, fixtures, live, meta, past, profile (+4 more)

### Community 244 - "android-activity-lab.spec.ts"
Cohesion: 0.25
Nodes (10): advance(), event(), key, other, owner, request(), runAlarm(), sent (+2 more)

### Community 246 - "Portrait"
Cohesion: 0.25
Nodes (8): Portrait, .assetName, evloev, .isStanding, johnson, makhachev, moreno, topuria

### Community 250 - "ActivityPresentation"
Cohesion: 0.50
Nodes (3): .content, ActivityPresentation, .body

### Community 251 - "invalidData"
Cohesion: 0.18
Nodes (14): invalidData(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete(), AthleteText, BoardText (+6 more)

## Knowledge Gaps
- **61 isolated node(s):** `RFC-2253`, `RFC-3339`, `RFC-5246`, `RFC-9440`, `alreadyStarted` (+56 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2375 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **169 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `URL` connect `URL` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **What connects `RFC-2253`, `RFC-3339`, `RFC-5246` to the rest of the system?**
  _61 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019588638589618022 - nodes in this community are weakly interconnected._
- **Why does `SubtleCrypto` connect `SubtleCrypto` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `FightNotification.kt` be split into smaller, more focused modules?**
  _Cohesion score 0.11553030303030302 - nodes in this community are weakly interconnected._
- **Why does `ArtifactsRepo` connect `ArtifactsRepo` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `translations.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._