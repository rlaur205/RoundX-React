# Graph Report - RoundX-React  (2026-12-28)

## Corpus Check
- 184 files · ~215,398 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .jsonc 1, .podspec 1)

## Summary
- 3480 nodes · 7097 edges · 241 communities (65 shown, 176 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 84 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4db7dac0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- Text
- useSettings.tsx
- View
- dependencies
- ServiceWorkerGlobalScope
- Event
- FightActivityAttributes
- RafDetails.tsx
- cito-decode.ts
- useMmaData.ts
- react-native
- events.tsx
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
- RafTabs.tsx
- regions.ts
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
- translations.ts
- RafRankingsScreen.tsx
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
- FightCardRow.tsx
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
- createCitoProvider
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
- favorites.tsx
- Message
- AgentMemoryNamespace
- BasicImageTransformations
- CacheContext
- NodeStyleServer
- render-proposals.mjs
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
- useI18n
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
- expo-device@~58.0.5
- LiveActivityAppearanceObserver
- expo-glass-effect@~58.0.6
- rafFixtures.ts
- HttpMmaProvider
- QueryOptions
- FightActivityPreviews
- I18nContext.tsx
- @expo-google-fonts/barlow-condensed
- expo
- tab-content.android.ts
- package.json
- react-dom@19.3.0
- @expo-google-fonts/plus-jakarta-sans
- Fighter
- expo-haptics
- expo-image
- expo-linking@~58.0.17
- expo-splash-screen
- expo-status-bar
- @expo/ui
- favoritesStore.ts
- @react-native-async-storage/async-storage
- react-native-gesture-handler
- react-native-svg
- react-native-worklets
- .content
- mmaData.ts
- frontend.test.mjs
- languages.ts
- MmaDataProvider
- formatHistoryDate
- HomeSnapshot

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 112 edges
2. `useI18n()` - 97 edges
3. `Text()` - 90 edges
4. `react-native` - 61 edges
5. `react` - 52 edges
6. `MmaDataStore` - 48 edges
7. `AppIcon()` - 47 edges
8. `FightActivityAttributes` - 35 edges
9. `QueryOptions` - 34 edges
10. `typography` - 34 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpMmaProvider`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpMmaProvider.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `harness()` --calls--> `HttpCache`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpCache.ts
- `RankingBoard` --references--> `GenderCategory`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts

## Import Cycles
- None detected.

## Communities (241 total, 176 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1014): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1006 more)

### Community 1 - "Text"
Cohesion: 0.16
Nodes (34): HomeScreen(), noFights, styles, UfcHomeScreen(), EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle (+26 more)

### Community 2 - "useSettings.tsx"
Cohesion: 0.17
Nodes (20): Props, SettingsContext, SettingsContextValue, SettingsProvider(), LanguagePreference, DEFAULT_SETTINGS, loadSettings(), pendingWrite (+12 more)

### Community 3 - "View"
Cohesion: 0.08
Nodes (37): ClockDisplay, .body, CornerMatchup, .body, .resultAccessibilityLabel, .resultIndicator, EventName, .body (+29 more)

### Community 4 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, expo-font@~58.0.12, expo-localization@~58.0.5, expo-router@~58.0.35, expo-symbols@~58.0.5, react@19.3.0, react-native@0.88.2, react-native-reanimated@4.7.1 (+8 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.04
Nodes (12): CloseEvent, CustomEvent, EmailEvent, ErrorEvent, Event, ExtendableEvent, FetchEvent, MessageEvent (+4 more)

### Community 7 - "FightActivityAttributes"
Cohesion: 0.08
Nodes (39): FightActivityAttributes, .activityKey, .allowsParallelLabActivity, Appearance, dark, light, Clock, CompletedBout (+31 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.16
Nodes (20): ComparisonRow(), detail, loadRafRankings(), RafAthleteContent(), RafAthleteScreen(), RafBasicAthlete(), RafBoutContent(), chart() (+12 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.14
Nodes (38): load(), bool(), centimeters(), cornerSummary(), date(), division(), eventSummary(), fight() (+30 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.15
Nodes (26): foregroundSnapshot(), initial(), Loader, loadLive(), noLiveSnapshot(), pollingDates(), serverForeground(), subscribeForeground() (+18 more)

### Community 11 - "react-native"
Cohesion: 0.08
Nodes (42): react-native, styles, PortraitFighter, Props, styles, styles, CornerComparison, Props (+34 more)

### Community 12 - "events.tsx"
Cohesion: 0.12
Nodes (43): expo-router, EventDetailScreen(), SEGMENTS, styles, FighterProfileScreen(), styles, EventsScreen(), styles (+35 more)

### Community 13 - "data-store.ts"
Cohesion: 0.12
Nodes (25): CachedData, CacheEntry, RankingsCache, RankingsEnv, ApiError, Failure, Organization, RAF (+17 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "httpMmaProvider.ts"
Cohesion: 0.17
Nodes (9): FighterComparisonProfile, FightHistory, ResponseMeta, ComparisonSource, emptyRecord, HomeDto, unknownFighter, FightDetail (+1 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.11
Nodes (12): QueryState, ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight, HttpCache, isLocalHttpUrl() (+4 more)

### Community 17 - "expo"
Cohesion: 0.08
Nodes (24): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, predictiveBackGestureEnabled, reactCompiler, typedRoutes (+16 more)

### Community 18 - "index.spec.ts"
Cohesion: 0.09
Nodes (23): BoutRow, CardFixture, cards, citoCard(), officialPages(), completedFight, corners, fighter (+15 more)

### Community 19 - "compilerOptions"
Cohesion: 0.08
Nodes (23): compilerOptions, types, exclude, extends, include, compilerOptions, allowJs, allowSyntheticDefaultImports (+15 more)

### Community 20 - "backend/package.json"
Cohesion: 0.12
Nodes (20): devDependencies, @cloudflare/vitest-plugin@^1.4.3, @types/node@^26.6.12, typescript@^5.5.2, vitest@~5.0.3, wrangler@^4.176.1, typescript, name (+12 more)

### Community 22 - "src/mma.ts"
Cohesion: 0.08
Nodes (34): divisions, EventSummary, Fight, FighterProfile, FighterSummary, FightResult, MmaProvider, NullableFields (+26 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 25 - "RafTabs.tsx"
Cohesion: 0.25
Nodes (22): athletePortrait(), boutPresentation(), eventPresentation(), featuredBout(), openRafAthlete(), openRafBout(), openRafEvent(), status() (+14 more)

### Community 26 - "regions.ts"
Cohesion: 0.38
Nodes (5): regionLocales, regionRows, codesByName, namesByCode, normalize()

### Community 27 - "invalidData"
Cohesion: 0.18
Nodes (14): invalidData(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete(), AthleteText, BoardText (+6 more)

### Community 29 - "index.ts"
Cohesion: 0.29
Nodes (18): ReadResult, failures, badRequest(), division(), events(), fail(), fetch(), home() (+10 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.08
Nodes (14): cacheKey(), display(), eventWindowStart(), inEventWindow(), inRafWindow(), MmaDataStore, cached(), rafWindowStart() (+6 more)

### Community 38 - "RafRankingsScreen.tsx"
Cohesion: 0.17
Nodes (17): useOrganizationReady(), groups, RafRankingsScreen(), presentation(), rankings(), RafEventList(), RafEventsScreen(), RafHeading() (+9 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "live-activity-lab.tsx"
Cohesion: 0.08
Nodes (23): LiveActivityLab(), LiveActivityLabRoute(), styles, EventBout, Fighter, FightSnapshot, liveFightActivity, LiveFightAttributes (+15 more)

### Community 49 - "devDependencies"
Cohesion: 0.18
Nodes (11): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, typescript@~6.0.3, typescript (+3 more)

### Community 50 - "FightCardRow.tsx"
Cohesion: 0.12
Nodes (33): EventMainBoutCard(), styles, FighterAvatar(), FighterPhoto, FighterProfileHero, FighterRow, styles, FightCardRow (+25 more)

### Community 51 - "frontend.test.mjs"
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

### Community 114 - "ActivityError"
Cohesion: 0.15
Nodes (12): ActivityError, alreadyStarted, busy, disabled, .errorDescription, eventAlreadyStarted, eventFinished, invalidSnapshot (+4 more)

### Community 115 - "createCitoProvider"
Cohesion: 0.22
Nodes (3): createCitoProvider(), event(), list()

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 139 - "favorites.tsx"
Cohesion: 0.27
Nodes (11): FavoritesScreen(), openProfile(), styles, HeartButton(), OpenFavoritesButton(), styles, ToggleFavoriteButton(), favoritesStore (+3 more)

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 145 - "render-proposals.mjs"
Cohesion: 0.08
Nodes (27): catalog, clock(), clockFace(), corner(), css, demo, destination, header() (+19 more)

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 158 - "useI18n"
Cohesion: 0.09
Nodes (49): react-native-reanimated, comparison(), FightDetailScreen(), styles, SummaryMetric(), CareerStatsCard, styles, WinDistributionCard (+41 more)

### Community 209 - "LiveActivityAppearanceObserver"
Cohesion: 0.11
Nodes (9): ActivityKit, ExpoModulesCore, Foundation, LiveActivityAppearanceObserver, RoundXLiveActivitiesAppDelegateSubscriber, RoundXLiveActivitiesModule, SwiftUI, UIKit (+1 more)

### Community 211 - "rafFixtures.ts"
Cohesion: 0.07
Nodes (34): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+26 more)

### Community 212 - "HttpMmaProvider"
Cohesion: 0.20
Nodes (6): preferredStandingPortrait(), standingPortraitUrl(), HttpMmaProvider, optional(), profile(), summary()

### Community 213 - "QueryOptions"
Cohesion: 0.22
Nodes (7): divisions(), RafDirectoryScreen(), useHistoricalEventSearch(), isSearchable(), normalizeMmaQuery(), HttpRafProvider, QueryOptions

### Community 214 - "FightActivityPreviews"
Cohesion: 0.24
Nodes (3): FightActivityPreviews, Demo, .previews

### Community 215 - "I18nContext.tsx"
Cohesion: 0.06
Nodes (50): react, react-native-safe-area-context, LanguageScreen(), normalize(), styles, fonts, ReadyNavigator(), RootLayout() (+42 more)

### Community 218 - "tab-content.android.ts"
Cohesion: 0.40
Nodes (3): androidDock, tabContentInsetAdjustment, tabContentTopSpacing

### Community 219 - "package.json"
Cohesion: 0.15
Nodes (12): expo-blur@~58.0.7, expo-constants@~58.0.16, expo-system-ui@~58.0.7, expo-web-browser@~58.1.0, main, name, private, version (+4 more)

### Community 222 - "Fighter"
Cohesion: 0.12
Nodes (12): MonthGroup, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, useRankingsData(), fightersById, mmaProvider (+4 more)

### Community 229 - "favoritesStore.ts"
Cohesion: 0.14
Nodes (15): createFavoritesStore(), load(), publish(), save(), favoriteKey(), FavoritesState, FavoritesStorage, isSameFavorite() (+7 more)

### Community 235 - "mmaData.ts"
Cohesion: 0.38
Nodes (5): API_CONFIG, useMockMmaData, cache, http, raf

### Community 236 - "frontend.test.mjs"
Cohesion: 0.25
Nodes (5): bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets, ufcPortraitCdn()

### Community 237 - "languages.ts"
Cohesion: 0.47
Nodes (5): DeviceLocale, identifyLocale(), readLanguagePreference(), resolveLocale(), supportedLocales

### Community 238 - "MmaDataProvider"
Cohesion: 0.20
Nodes (5): loadFightersMap(), useFighterProfile(), useFighterSearch(), MmaDataProvider, LiveSnapshot

### Community 239 - "formatHistoryDate"
Cohesion: 0.40
Nodes (4): eventDateFormatter(), formatHistoryDate(), formatMonthYear(), getMonthKey()

## Knowledge Gaps
- **59 isolated node(s):** `RFC-2253`, `RFC-3339`, `RFC-5246`, `RFC-9440`, `alreadyStarted` (+54 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2224 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **176 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Event` connect `Event` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **What connects `RFC-2253`, `RFC-3339`, `RFC-5246` to the rest of the system?**
  _59 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019646365422396855 - nodes in this community are weakly interconnected._
- **Why does `D1Database` connect `D1Database` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.07552447552447553 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `backend/package.json` to `index.spec.ts`, `invalidData`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._