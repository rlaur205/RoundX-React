# Graph Report - RoundX-React  (2026-12-28)

## Corpus Check
- 204 files · ~228,308 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 34 file(s) not represented in the graph (top: .xml 24, (none) 7, .jsonc 1)

## Summary
- 3753 nodes · 7768 edges · 238 communities (70 shown, 168 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 91 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f9ae5c8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- FightNotification.kt
- useSettings.tsx
- View
- package.json
- ServiceWorkerGlobalScope
- Event
- FightActivityAttributes
- RafDetails.tsx
- cito-decode.ts
- useMmaData.ts
- useTheme
- FightMetrics
- data-store.ts
- ArtifactsRepo
- AppIcon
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
- httpMmaProvider.ts
- NativeActivityModule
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
- devDependencies
- frontend.test.mjs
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
- D1DatabaseSession
- EndTag
- EventContext
- EventPluginContext
- ExecProcess
- HTMLRewriterElementContentHandlers
- ImagesBinding
- ImageTransformationResult
- ImageTransformer
- MediaTransformationResult
- Performance
- Queue
- R2MultipartUpload
- StreamScopedDownloads
- Module
- WebSocketRequestResponsePair
- Portrait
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
- react-native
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
- pnpm-workspace.yaml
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
- rafFixtures.ts
- HttpMmaProvider
- QueryOptions
- RoundXLiveActivitiesModule.swift
- OrganizationSelector.tsx
- app/_layout.tsx
- AndroidLiveUpdatesModule
- tab-content.android.ts
- translations.ts
- mmaProvider.ts
- index.spec.ts
- activity-lab.spec.ts
- favoritesStore.ts
- FightActivityPreviews
- RoundXLiveUpdatesModule.kt
- event.ts
- apns.ts
- ExtendableEvent
- live-activities-cito.spec.ts
- cito-source.ts
- favorites.tsx
- Key
- .urlSession
- vitest
- scripts
- card-fixtures.ts
- .body
- invalidData

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 118 edges
2. `useI18n()` - 103 edges
3. `Text()` - 94 edges
4. `react-native` - 64 edges
5. `react` - 55 edges
6. `MmaDataStore` - 51 edges
7. `AppIcon()` - 47 edges
8. `typography` - 36 edges
9. `FightActivityAttributes` - 35 edges
10. `QueryOptions` - 34 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpMmaProvider`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpMmaProvider.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `EventSummary` --references--> `FightStatus`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `harness()` --calls--> `HttpCache`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpCache.ts

## Import Cycles
- None detected.

## Communities (238 total, 168 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1015): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1007 more)

### Community 2 - "useSettings.tsx"
Cohesion: 0.13
Nodes (26): Props, SettingsContext, SettingsContextValue, SettingsProvider(), DeviceLocale, identifyLocale(), LanguagePreference, languages (+18 more)

### Community 3 - "View"
Cohesion: 0.13
Nodes (20): ClockDisplay, .body, CornerMatchup, .body, .resultAccessibilityLabel, .resultIndicator, EventName, .body (+12 more)

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, expo-blur@~58.0.7, expo-constants@~58.0.16, expo-device@~58.0.5, expo-glass-effect@~58.0.6, expo-haptics@~58.0.8, expo-image@~58.0.19, expo-linking@~58.0.17 (+35 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.06
Nodes (6): CloseEvent, CustomEvent, ErrorEvent, Event, MessageEvent, PromiseRejectionEvent

### Community 7 - "FightActivityAttributes"
Cohesion: 0.10
Nodes (31): FightActivityAttributes, .activityKey, .allowsParallelLabActivity, Appearance, dark, light, Clock, CompletedBout (+23 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.06
Nodes (114): expo-router, EventDetailScreen(), EventsScreen(), styles, UfcEventsScreen(), FightersScreen(), MEN_DIVISIONS, styles (+106 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.13
Nodes (40): load(), bool(), centimeters(), cornerSummary(), date(), division(), eventSummary(), fight() (+32 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.12
Nodes (34): foregroundSnapshot(), initial(), Loader, loadHome(), loadLive(), noLiveSnapshot(), pollingDates(), serverForeground() (+26 more)

### Community 11 - "useTheme"
Cohesion: 0.07
Nodes (83): comparison(), FightDetailScreen(), SummaryMetric(), FighterProfileScreen(), styles, EventMainBoutCard(), styles, CareerStatsCard (+75 more)

### Community 12 - "FightMetrics"
Cohesion: 0.29
Nodes (4): FightMetrics, .body, .left, .right

### Community 13 - "data-store.ts"
Cohesion: 0.11
Nodes (24): CachedData, CacheEntry, inRafWindow(), rafWindowStart(), RankingsCache, RankingsEnv, ApiError, Failure (+16 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "AppIcon"
Cohesion: 0.16
Nodes (21): EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, EventCard, styles, FeaturedEventCard(), styles (+13 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.10
Nodes (13): ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight, HttpCache, isLocalHttpUrl(), RequestError (+5 more)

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
Cohesion: 0.21
Nodes (12): devDependencies, @cloudflare/vitest-plugin@^1.4.3, @types/node@^26.6.12, typescript@^5.5.2, wrangler@^4.176.1, typescript, name, private (+4 more)

### Community 22 - "src/mma.ts"
Cohesion: 0.15
Nodes (16): EventSummary, applyBout(), applyCard(), applyFight(), applySchedule(), collect(), getPage(), loadOfficialCard() (+8 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 26 - "LiveActivityEvent"
Cohesion: 0.19
Nodes (3): json(), LiveActivityEvent, rejected()

### Community 29 - "index.ts"
Cohesion: 0.35
Nodes (16): badRequest(), division(), events(), fail(), fetch(), home(), id(), jsonHeaders (+8 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.09
Nodes (12): cacheKey(), display(), eventWindowStart(), inEventWindow(), MmaDataStore, cached(), LiveBoard, MmaEvent (+4 more)

### Community 37 - "httpMmaProvider.ts"
Cohesion: 0.09
Nodes (26): divisions, Fight, FighterComparisonProfile, FighterProfile, FighterSummary, FightHistory, FightResult, LiveFight (+18 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "live-activity-lab.tsx"
Cohesion: 0.09
Nodes (31): expo@~58.1.2, expo, AndroidLiveUpdateLab(), AndroidLiveUpdateLabRoute(), styles, LiveActivityLab(), LiveActivityLabRoute(), styles (+23 more)

### Community 49 - "devDependencies"
Cohesion: 0.18
Nodes (11): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, typescript@~6.0.3, typescript (+3 more)

### Community 51 - "frontend.test.mjs"
Cohesion: 0.09
Nodes (22): bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets, preferredStandingPortrait(), standingPortraitUrl(), ufcPortraitCdn(), keys (+14 more)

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

### Community 139 - "Portrait"
Cohesion: 0.25
Nodes (8): Portrait, .assetName, evloev, .isStanding, johnson, makhachev, moreno, topuria

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 145 - "withLiveActivities.js"
Cohesion: 0.15
Nodes (5): fs, { IOSConfig, withEntitlementsPlist, withInfoPlist, withXcodeProject }, path, resources, sources

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 158 - "react-native"
Cohesion: 0.06
Nodes (85): expo-localization, react, react-native, react-native-reanimated, SEGMENTS, styles, styles, styles (+77 more)

### Community 208 - "FightState"
Cohesion: 0.38
Nodes (4): FightState, number(), objectOrNull(), text()

### Community 210 - "FightPresentation"
Cohesion: 0.19
Nodes (10): FightPresentation, .clockPlaceholder, .isLive, .phaseLabel, .resultCaption, .roundDescription, .totalRounds, .usesFullPortraits (+2 more)

### Community 211 - "rafFixtures.ts"
Cohesion: 0.08
Nodes (20): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+12 more)

### Community 212 - "HttpMmaProvider"
Cohesion: 0.24
Nodes (4): HttpMmaProvider, optional(), profile(), summary()

### Community 214 - "RoundXLiveActivitiesModule.swift"
Cohesion: 0.20
Nodes (8): ActivityKit, ExpoModulesCore, Foundation, RoundXLiveActivitiesModule, Security, SwiftUI, UIKit, WidgetKit

### Community 215 - "OrganizationSelector.tsx"
Cohesion: 0.11
Nodes (23): react-native-safe-area-context, LanguageScreen(), normalize(), styles, TabsLayout(), AppTabs(), FloatingDock(), routes (+15 more)

### Community 216 - "app/_layout.tsx"
Cohesion: 0.11
Nodes (21): expo-font@~58.0.12, @expo-google-fonts/barlow-condensed@^0.4.1, @expo-google-fonts/plus-jakarta-sans@^0.4.2, expo-splash-screen@~58.0.15, expo-status-bar@~58.0.6, @react-native-async-storage/async-storage@2.2.0, react-native-gesture-handler@~3.3.0, expo-font (+13 more)

### Community 218 - "tab-content.android.ts"
Cohesion: 0.40
Nodes (3): androidDock, tabContentInsetAdjustment, tabContentTopSpacing

### Community 222 - "mmaProvider.ts"
Cohesion: 0.09
Nodes (14): MonthGroup, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, loadFightersMap(), MmaDataProvider, fightersById (+6 more)

### Community 224 - "index.spec.ts"
Cohesion: 0.18
Nodes (11): calls, cloudflare:workers, ProvidedEnv, official, officialCalls, outbound, rafAthlete, rafBout (+3 more)

### Community 227 - "activity-lab.spec.ts"
Cohesion: 0.16
Nodes (12): advance(), key, newToken, oldToken, other, owner, pushBodies, request() (+4 more)

### Community 229 - "favoritesStore.ts"
Cohesion: 0.14
Nodes (16): createFavoritesStore(), load(), publish(), save(), favoriteKey(), FavoritesState, FavoritesStorage, isSameFavorite() (+8 more)

### Community 230 - "FightActivityPreviews"
Cohesion: 0.24
Nodes (3): FightActivityPreviews, Demo, .previews

### Community 235 - "event.ts"
Cohesion: 0.16
Nodes (18): apnsConfigured(), ActivityReply, DEMO_EVENT, demoSteps, LiveActivitiesEnv, Subscription, subscriptionHistory, activityError() (+10 more)

### Community 236 - "apns.ts"
Cohesion: 0.12
Nodes (12): ActivityTransport, ApnsEnv, apnsPayload(), ApnsTransport, base64url(), Delivery, encode(), PushUpdate (+4 more)

### Community 237 - "ExtendableEvent"
Cohesion: 0.17
Nodes (6): EmailEvent, ExtendableEvent, FetchEvent, QueueEvent, ScheduledEvent, TailEvent

### Community 238 - "live-activities-cito.spec.ts"
Cohesion: 0.15
Nodes (10): completedFight, corners, fighter, mediaRankings, pastEvent, scheduledEvent(), upstream(), invalid (+2 more)

### Community 239 - "cito-source.ts"
Cohesion: 0.17
Nodes (17): ActivityCard, ReadResult, activityStart(), boutFor(), bouts(), citoSnapshot(), explicitActive(), fighter() (+9 more)

### Community 240 - "favorites.tsx"
Cohesion: 0.11
Nodes (21): FavoritesScreen(), openProfile(), styles, HeartButton(), styles, ToggleFavoriteButton(), useFavorites(), arabicDual (+13 more)

### Community 241 - "Key"
Cohesion: 0.50
Nodes (3): Key, token, version

### Community 244 - "vitest"
Cohesion: 0.33
Nodes (3): vitest@~5.0.3, apns, vitest

### Community 245 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 246 - "card-fixtures.ts"
Cohesion: 0.33
Nodes (5): BoutRow, CardFixture, cards, citoCard(), officialPages()

### Community 250 - ".body"
Cohesion: 0.25
Nodes (5): .content, ActivityPresentation, .body, FightActivityWidget, .body

### Community 251 - "invalidData"
Cohesion: 0.18
Nodes (14): invalidData(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete(), AthleteText, BoardText (+6 more)

## Knowledge Gaps
- **61 isolated node(s):** `RFC-2253`, `RFC-3339`, `RFC-5246`, `RFC-9440`, `alreadyStarted` (+56 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2313 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **168 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Container` connect `Container` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **What connects `RFC-2253`, `RFC-3339`, `RFC-5246` to the rest of the system?**
  _61 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.001962708537782139 - nodes in this community are weakly interconnected._
- **Why does `ArtifactsRepo` connect `ArtifactsRepo` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `FightNotification.kt` be split into smaller, more focused modules?**
  _Cohesion score 0.11553030303030302 - nodes in this community are weakly interconnected._
- **Why does `DurableObjectState` connect `DurableObjectState` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `useSettings.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12903225806451613 - nodes in this community are weakly interconnected._