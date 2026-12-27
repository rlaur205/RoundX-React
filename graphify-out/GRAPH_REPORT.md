# Graph Report - RoundX-React  (2026-12-27)

## Corpus Check
- 165 files · ~204,997 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 6, .jsonc 1)

## Summary
- 3207 nodes · 6530 edges · 226 communities (59 shown, 167 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1b61f7e2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- useTheme
- types/mma.ts
- favoritesStore.ts
- dependencies
- ServiceWorkerGlobalScope
- Event
- FightCardRow.tsx
- RafDetails.tsx
- cito-decode.ts
- useMmaData.ts
- package.json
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
- ThemeContext.tsx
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
- fight/[id].tsx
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
- favorites.tsx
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
- createCitoProvider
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
- RafDirectoryScreen
- Message
- AgentMemoryNamespace
- BasicImageTransformations
- CacheContext
- NodeStyleServer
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
- I18nContext.tsx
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
- HomeProgramme.tsx
- useTheme
- rafFixtures.ts
- HttpMmaProvider
- QueryOptions
- RafRankingsScreen.tsx
- createFavoritesStore
- mmaData.ts
- FavoritesStorage
- expo-device@~58.0.5
- expo-font
- expo-image
- expo-linking@~58.0.17
- expo-status-bar
- expo-system-ui
- react-dom@19.3.0
- react-native-web@~0.21.4

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 110 edges
2. `useI18n()` - 97 edges
3. `Text()` - 90 edges
4. `react-native` - 59 edges
5. `react` - 51 edges
6. `MmaDataStore` - 48 edges
7. `AppIcon()` - 47 edges
8. `QueryOptions` - 34 edges
9. `typography` - 34 edges
10. `Fighter` - 33 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpCache`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpCache.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `EventSummary` --references--> `FightStatus`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `Fight` --references--> `CardSegment`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts

## Import Cycles
- None detected.

## Communities (226 total, 167 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1013): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1005 more)

### Community 1 - "useTheme"
Cohesion: 0.13
Nodes (40): EventDetailScreen(), FighterProfileScreen(), EventsScreen(), styles, UfcEventsScreen(), FightersScreen(), MEN_DIVISIONS, styles (+32 more)

### Community 2 - "types/mma.ts"
Cohesion: 0.08
Nodes (41): comparison(), styles, CareerStatsCard, styles, styles, WinDistributionCard, anatomy, FighterSilhouette (+33 more)

### Community 3 - "favoritesStore.ts"
Cohesion: 0.26
Nodes (10): favoriteKey(), FavoritesState, isSameFavorite(), sameRafAthlete(), FighterListData, fighterListData(), RafRankingTarget, SavedFavorite (+2 more)

### Community 4 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, expo-blur@~58.0.7, expo-constants@~58.0.16, @expo-google-fonts/barlow-condensed@^0.4.1, expo-haptics@~58.0.8, expo-router@~58.0.35, expo-splash-screen@~58.0.15, @expo/ui@~58.1.1 (+16 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.04
Nodes (12): CloseEvent, CustomEvent, EmailEvent, ErrorEvent, Event, ExtendableEvent, FetchEvent, MessageEvent (+4 more)

### Community 7 - "FightCardRow.tsx"
Cohesion: 0.18
Nodes (20): FighterAvatar(), FighterPhoto, FighterProfileHero, styles, FightCardRow, styles, ChampionHeroCard, styles (+12 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.11
Nodes (53): FeaturedEventCard(), ToggleFavoriteButton(), athletePortrait(), boutPresentation(), eventPresentation(), featuredBout(), openRafAthlete(), openRafBout() (+45 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.14
Nodes (38): load(), bool(), centimeters(), cornerSummary(), date(), division(), eventSummary(), fight() (+30 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.14
Nodes (29): foregroundSnapshot(), initial(), Loader, loadHome(), loadLive(), noLiveSnapshot(), pollingDates(), serverForeground() (+21 more)

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (20): expo@~58.1.2, expo-glass-effect@~58.0.6, @expo-google-fonts/plus-jakarta-sans@^0.4.2, expo-localization@~58.0.5, expo-symbols@~58.0.5, react-native-gesture-handler@~3.3.0, react-native-svg@15.16.0, react-native-worklets@0.13.0 (+12 more)

### Community 12 - "MmaEvent"
Cohesion: 0.08
Nodes (17): MonthGroup, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, loadFightersMap(), useFighterSearch(), useHistoricalEventSearch() (+9 more)

### Community 13 - "data-store.ts"
Cohesion: 0.10
Nodes (29): CachedData, CacheEntry, eventWindowStart(), inEventWindow(), RankingsCache, RankingsEnv, ReadResult, ApiError (+21 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "httpMmaProvider.ts"
Cohesion: 0.11
Nodes (22): divisions, Fight, FighterComparisonProfile, FighterProfile, FighterSummary, FightHistory, FightResult, NullableFields (+14 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.12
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
Cohesion: 0.16
Nodes (15): devDependencies, @cloudflare/vitest-plugin@^1.4.3, @types/node@^26.6.12, typescript@^5.5.2, vitest@~5.0.3, wrangler@^4.176.1, name, private (+7 more)

### Community 22 - "src/mma.ts"
Cohesion: 0.14
Nodes (18): EventSummary, applyBout(), applyCard(), applyFight(), applySchedule(), collect(), getPage(), loadOfficialCard() (+10 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 25 - "ThemeContext.tsx"
Cohesion: 0.11
Nodes (35): react, react-native, SEGMENTS, styles, styles, styles, themes, styles (+27 more)

### Community 27 - "invalidData"
Cohesion: 0.15
Nodes (17): invalidData(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete(), AthleteText, BoardText (+9 more)

### Community 29 - "index.ts"
Cohesion: 0.32
Nodes (17): failures, badRequest(), division(), events(), fail(), fetch(), home(), id() (+9 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.10
Nodes (10): cacheKey(), display(), inRafWindow(), MmaDataStore, cached(), rafWindowStart(), LiveBoard, MmaEvent (+2 more)

### Community 37 - "useSettings.tsx"
Cohesion: 0.25
Nodes (13): SettingsContext, SettingsContextValue, LanguagePreference, DEFAULT_SETTINGS, loadSettings(), pendingWrite, saveSettings(), AppSettings (+5 more)

### Community 38 - "FighterPhoto.tsx"
Cohesion: 0.15
Nodes (15): PortraitFighter, Props, styles, bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets, preferredStandingPortrait() (+7 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "fight/[id].tsx"
Cohesion: 0.12
Nodes (21): react-native-reanimated, styles, BroadcastSkeleton(), styles, Props, styles, ChangingValue(), Props (+13 more)

### Community 49 - "devDependencies"
Cohesion: 0.22
Nodes (9): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, eslint, eslint-config-expo (+1 more)

### Community 50 - "useI18n"
Cohesion: 0.24
Nodes (24): FightDetailScreen(), SummaryMetric(), EventMainBoutCard(), BroadcastMatchup(), styles, CornerComparison, LiveMark(), styles (+16 more)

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

### Community 90 - "favorites.tsx"
Cohesion: 0.27
Nodes (11): expo-router, FavoritesScreen(), openProfile(), styles, styles, FighterRow, favoritesStore, useFavorites() (+3 more)

### Community 91 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 92 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 93 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 114 - "createCitoProvider"
Cohesion: 0.22
Nodes (3): createCitoProvider(), event(), list()

### Community 115 - "httpRafProvider.ts"
Cohesion: 0.26
Nodes (11): RafChampion, RafDirectory, RafBout, RafCard, RafDivision, RafDivisionDetail, RafEvent, RafLive (+3 more)

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 139 - "RafDirectoryScreen"
Cohesion: 0.40
Nodes (5): OpenFavoritesButton(), divisions(), RafDirectoryScreen(), localizeRegion(), normalize()

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 158 - "I18nContext.tsx"
Cohesion: 0.11
Nodes (20): activate, Props, styles, ApiLabel, apiLabels, Method, methods, arabicDual (+12 more)

### Community 208 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 209 - "HomeProgramme.tsx"
Cohesion: 0.19
Nodes (18): EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, EventCard, styles, styles, FightPortraitPreview (+10 more)

### Community 210 - "useTheme"
Cohesion: 0.08
Nodes (44): react-native-safe-area-context, LanguageScreen(), normalize(), fonts, ReadyNavigator(), RootLayout(), RootNavigator(), TabsLayout() (+36 more)

### Community 211 - "rafFixtures.ts"
Cohesion: 0.08
Nodes (20): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+12 more)

### Community 212 - "HttpMmaProvider"
Cohesion: 0.19
Nodes (6): HttpMmaProvider, isSearchable(), optional(), profile(), summary(), harness()

### Community 213 - "QueryOptions"
Cohesion: 0.25
Nodes (4): loadLive(), HttpRafProvider, getRafProvider(), QueryOptions

### Community 214 - "RafRankingsScreen.tsx"
Cohesion: 0.22
Nodes (8): groups, RafRankingsScreen(), presentation(), rankings(), RafHeading(), rafCatalogs, rafRankingLabels, rankedAthleteKey()

### Community 215 - "createFavoritesStore"
Cohesion: 0.31
Nodes (5): createFavoritesStore(), load(), publish(), save(), readEntries()

### Community 216 - "mmaData.ts"
Cohesion: 0.38
Nodes (5): API_CONFIG, useMockMmaData, cache, http, raf

## Knowledge Gaps
- **11 isolated node(s):** `RFC-2253`, `RFC-3339`, `RFC-5246`, `RFC-9440`, `__DURABLE_OBJECT_BRAND` (+6 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2108 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **167 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WorkerEntrypoint` connect `WorkerEntrypoint` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `RFC-2253`, `RFC-3339`, `RFC-5246` to the rest of the system?**
  _11 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019665683382497543 - nodes in this community are weakly interconnected._
- **Why does `ServiceWorkerGlobalScope` connect `ServiceWorkerGlobalScope` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `useTheme` be split into smaller, more focused modules?**
  _Cohesion score 0.12816326530612246 - nodes in this community are weakly interconnected._
- **Why does `Element` connect `Element` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `types/mma.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._