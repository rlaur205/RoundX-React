# Graph Report - RoundX-React  (2026-12-27)

## Corpus Check
- 179 files · ~210,410 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .jsonc 1, .podspec 1)

## Summary
- 3371 nodes · 6837 edges · 220 communities (60 shown, 160 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a8049df0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- useTheme
- sumKnown
- FightPresentation
- package.json
- ServiceWorkerGlobalScope
- Event
- FightActivityAttributes
- RafDetails.tsx
- cito-decode.ts
- useMmaData.ts
- app/_layout.tsx
- MmaEvent
- data-store.ts
- ArtifactsRepo
- httpMmaProvider.ts
- httpCache.ts
- expo
- index.spec.ts
- compilerOptions
- backend/package.json
- Console
- src/mma.ts
- TransformStream
- URL
- fight/[id].tsx
- translations.ts
- invalidData
- URLSearchParams
- index.ts
- Container
- DurableObjectStorage
- MmaDataStore
- BrowserRun
- Element
- Headers
- SubtleCrypto
- useSettings.tsx
- FighterPhoto.tsx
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
- useI18n
- mma-fixtures.mjs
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
- FightActivities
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
- FightActivityWidget.swift
- httpRafProvider.ts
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
- .body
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
- ActivityError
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
- scripts
- formatters.ts
- useTheme
- rafFixtures.ts
- HttpMmaProvider
- QueryOptions
- FightActivityPreviews
- favoritesStore.ts
- mmaData.ts
- PortraitSilhouette
- tab-content.android.ts

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 112 edges
2. `useI18n()` - 97 edges
3. `Text()` - 90 edges
4. `react-native` - 61 edges
5. `react` - 52 edges
6. `MmaDataStore` - 48 edges
7. `AppIcon()` - 47 edges
8. `QueryOptions` - 34 edges
9. `typography` - 34 edges
10. `Fighter` - 33 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpMmaProvider`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpMmaProvider.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `EventSummary` --references--> `FightStatus`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `FightActivityPreviews` --calls--> `FightActivityAttributes`  [INFERRED]
  modules/roundx-live-activities/widget/FightActivityPreviews.swift → modules/roundx-live-activities/ios/FightActivityAttributes.swift

## Import Cycles
- None detected.

## Communities (220 total, 160 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1013): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1005 more)

### Community 1 - "useTheme"
Cohesion: 0.12
Nodes (37): FavoritesScreen(), openProfile(), styles, EventsScreen(), styles, UfcEventsScreen(), FightersScreen(), MEN_DIVISIONS (+29 more)

### Community 2 - "sumKnown"
Cohesion: 0.67
Nodes (4): sumKnown(), sum(), add(), addTarget()

### Community 3 - "FightPresentation"
Cohesion: 0.12
Nodes (26): Color, FightClock, .body, FightCorner, .body, .marker, FightPalette, FightPortrait (+18 more)

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, expo-blur@~58.0.7, expo-constants@~58.0.16, expo-device@~58.0.5, expo-glass-effect@~58.0.6, expo-haptics@~58.0.8, expo-image@~58.0.19, expo-linking@~58.0.17 (+35 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.04
Nodes (12): CloseEvent, CustomEvent, EmailEvent, ErrorEvent, Event, ExtendableEvent, FetchEvent, MessageEvent (+4 more)

### Community 7 - "FightActivityAttributes"
Cohesion: 0.12
Nodes (21): FightActivityAttributes, Clock, ContentState, .countdown, .sampleDate, .staleDate, Fighter, FightStats (+13 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.13
Nodes (48): expo-router, athletePortrait(), boutPresentation(), eventPresentation(), featuredBout(), openRafAthlete(), openRafBout(), openRafEvent() (+40 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.14
Nodes (40): load(), bool(), centimeters(), cornerSummary(), date(), division(), event(), eventSummary() (+32 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.14
Nodes (29): foregroundSnapshot(), initial(), Loader, loadHome(), loadLive(), noLiveSnapshot(), pollingDates(), serverForeground() (+21 more)

### Community 11 - "app/_layout.tsx"
Cohesion: 0.11
Nodes (21): expo-font@~58.0.12, @expo-google-fonts/barlow-condensed@^0.4.1, @expo-google-fonts/plus-jakarta-sans@^0.4.2, expo-splash-screen@~58.0.15, expo-status-bar@~58.0.6, @react-native-async-storage/async-storage@2.2.0, react-native-gesture-handler@~3.3.0, expo-font (+13 more)

### Community 12 - "MmaEvent"
Cohesion: 0.09
Nodes (21): FighterComparisonProfile, MonthGroup, FightPortraitPreview, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, loadFightersMap() (+13 more)

### Community 13 - "data-store.ts"
Cohesion: 0.10
Nodes (25): CachedData, CacheEntry, RankingsCache, RankingsEnv, ReadResult, ApiError, Failure, MmaProvider (+17 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "httpMmaProvider.ts"
Cohesion: 0.10
Nodes (30): divisions, Fight, FighterProfile, FighterSummary, FightHistory, FightResult, LiveBoard, NullableFields (+22 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.10
Nodes (14): QueryState, ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight, HttpCache, isLocalHttpUrl() (+6 more)

### Community 17 - "expo"
Cohesion: 0.08
Nodes (24): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, predictiveBackGestureEnabled, reactCompiler, typedRoutes (+16 more)

### Community 18 - "index.spec.ts"
Cohesion: 0.10
Nodes (23): BoutRow, CardFixture, cards, citoCard(), officialPages(), completedFight, corners, fighter (+15 more)

### Community 19 - "compilerOptions"
Cohesion: 0.08
Nodes (23): compilerOptions, types, exclude, extends, include, compilerOptions, allowJs, allowSyntheticDefaultImports (+15 more)

### Community 20 - "backend/package.json"
Cohesion: 0.16
Nodes (15): devDependencies, @cloudflare/vitest-plugin@^1.4.3, @types/node@^26.6.12, typescript@^5.5.2, vitest@~5.0.3, wrangler@^4.176.1, name, private (+7 more)

### Community 22 - "src/mma.ts"
Cohesion: 0.16
Nodes (16): EventSummary, applyBout(), applyCard(), applyFight(), applySchedule(), collect(), getPage(), loadOfficialCard() (+8 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 25 - "fight/[id].tsx"
Cohesion: 0.07
Nodes (71): expo-localization, react, react-native, styles, styles, styles, themes, styles (+63 more)

### Community 26 - "translations.ts"
Cohesion: 0.08
Nodes (7): ApiLabel, apiLabels, Method, methods, I18nContextValue, Translations, translations

### Community 27 - "invalidData"
Cohesion: 0.11
Nodes (16): createCitoProvider(), invalidData(), list(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete() (+8 more)

### Community 29 - "index.ts"
Cohesion: 0.32
Nodes (17): failures, badRequest(), division(), events(), fail(), fetch(), home(), id() (+9 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.09
Nodes (13): cacheKey(), display(), eventWindowStart(), inEventWindow(), inRafWindow(), MmaDataStore, cached(), rafWindowStart() (+5 more)

### Community 37 - "useSettings.tsx"
Cohesion: 0.16
Nodes (20): SettingsContext, SettingsContextValue, SettingsProvider(), DeviceLocale, identifyLocale(), LanguagePreference, languages, readLanguagePreference() (+12 more)

### Community 38 - "FighterPhoto.tsx"
Cohesion: 0.20
Nodes (8): bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets, preferredStandingPortrait(), ufcPortraitCdn(), currentBustRatio(), fetchRafFixture()

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "live-activity-lab.tsx"
Cohesion: 0.12
Nodes (15): LiveActivityLab(), LiveActivityLabRoute(), styles, Fighter, FightSnapshot, liveFightActivity, LiveFightAttributes, NativeActivityModule (+7 more)

### Community 49 - "devDependencies"
Cohesion: 0.22
Nodes (9): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, eslint, eslint-config-expo (+1 more)

### Community 50 - "useI18n"
Cohesion: 0.09
Nodes (60): comparison(), FightDetailScreen(), SummaryMetric(), FighterProfileScreen(), styles, EventMainBoutCard(), styles, CareerStatsCard (+52 more)

### Community 51 - "mma-fixtures.mjs"
Cohesion: 0.15
Nodes (12): blue, event, fight, fixtures, live, meta, past, profile (+4 more)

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

### Community 114 - "FightActivityWidget.swift"
Cohesion: 0.24
Nodes (6): ActivityKit, ExpoModulesCore, Foundation, RoundXLiveActivitiesModule, SwiftUI, WidgetKit

### Community 115 - "httpRafProvider.ts"
Cohesion: 0.19
Nodes (16): sameRafAthlete(), RafDirectory, RafAthlete, RafBout, RafCard, RafDivision, RafDivisionDetail, RafEvent (+8 more)

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 139 - ".body"
Cohesion: 0.22
Nodes (5): .content, ActivityPresentation, .body, FightActivityWidget, .body

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 145 - "withLiveActivities.js"
Cohesion: 0.13
Nodes (7): fs, { IOSConfig, withInfoPlist, withXcodeProject }, path, resources, sources, expo@~58.1.2, expo

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 158 - "ActivityError"
Cohesion: 0.20
Nodes (9): ActivityError, alreadyStarted, busy, disabled, .errorDescription, invalidSnapshot, notFound, oldSnapshot (+1 more)

### Community 208 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 209 - "formatters.ts"
Cohesion: 0.11
Nodes (29): EventDetailScreen(), SEGMENTS, styles, EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, EventCard (+21 more)

### Community 210 - "useTheme"
Cohesion: 0.06
Nodes (58): react-native-reanimated, react-native-safe-area-context, LanguageScreen(), normalize(), HomeScreen(), noFights, styles, UfcHomeScreen() (+50 more)

### Community 211 - "rafFixtures.ts"
Cohesion: 0.08
Nodes (19): arman, athletes, belal, bout(), colby, divisions, events, henry (+11 more)

### Community 212 - "HttpMmaProvider"
Cohesion: 0.18
Nodes (8): standingPortraitUrl(), useHistoricalEventSearch(), HttpMmaProvider, isSearchable(), normalizeMmaQuery(), optional(), profile(), summary()

### Community 213 - "QueryOptions"
Cohesion: 0.19
Nodes (8): loadRafRankings(), rankings(), allEvents(), divisions(), loadLive(), HttpRafProvider, getRafProvider(), QueryOptions

### Community 215 - "favoritesStore.ts"
Cohesion: 0.13
Nodes (15): createFavoritesStore(), load(), publish(), save(), favoriteKey(), FavoritesState, FavoritesStorage, isSameFavorite() (+7 more)

### Community 216 - "mmaData.ts"
Cohesion: 0.38
Nodes (5): API_CONFIG, useMockMmaData, cache, http, raf

### Community 218 - "tab-content.android.ts"
Cohesion: 0.40
Nodes (3): androidDock, tabContentInsetAdjustment, tabContentTopSpacing

## Knowledge Gaps
- **41 isolated node(s):** `topuria`, `evloev`, `.assetName`, `upcoming`, `live` (+36 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2181 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **160 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Element` connect `Element` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `topuria`, `evloev`, `.assetName` to the rest of the system?**
  _41 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019665683382497543 - nodes in this community are weakly interconnected._
- **Why does `ReadableStream` connect `ReadableStream` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `useTheme` be split into smaller, more focused modules?**
  _Cohesion score 0.12173913043478261 - nodes in this community are weakly interconnected._
- **Why does `URL` connect `URL` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `FightPresentation` be split into smaller, more focused modules?**
  _Cohesion score 0.11806543385490754 - nodes in this community are weakly interconnected._