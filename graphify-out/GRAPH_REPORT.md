# Graph Report - RoundX-React  (2026-12-24)

## Corpus Check
- 159 files · ~202,559 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 6, .jsonc 1)

## Summary
- 3166 nodes · 6369 edges · 206 communities (49 shown, 157 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2de4a060`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- useTheme
- useI18n
- RafRankingsScreen.tsx
- package.json
- ServiceWorkerGlobalScope
- Event
- FightCardRow.tsx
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
- I18nContext.tsx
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
- types/mma.ts
- StreamError
- Blob
- Body
- FormData
- URLPattern
- DurableObjectState
- Flagship
- tab-content.android.ts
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
- RafTabs.tsx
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
- useTheme
- rafFixtures.ts
- QueryOptions

## God Nodes (most connected - your core abstractions)
1. `useTheme()` - 108 edges
2. `useI18n()` - 92 edges
3. `Text()` - 90 edges
4. `react-native` - 57 edges
5. `react` - 50 edges
6. `MmaDataStore` - 48 edges
7. `AppIcon()` - 45 edges
8. `Fighter` - 34 edges
9. `QueryOptions` - 34 edges
10. `typography` - 34 edges

## Surprising Connections (you probably didn't know these)
- `harness()` --calls--> `HttpMmaProvider`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpMmaProvider.ts
- `RankingBoard` --references--> `DivisionId`  [EXTRACTED]
  backend/src/mma.ts → src/types/mma.ts
- `OfficialBout` --references--> `CardSegment`  [EXTRACTED]
  backend/src/providers/ufc-card.ts → src/types/mma.ts
- `chart()` --calls--> `StatComparisonBar`  [EXTRACTED]
  src/components/raf/RafDetails.tsx → src/components/fights/StatComparisonBar.tsx
- `harness()` --calls--> `HttpCache`  [EXTRACTED]
  tests/frontend.test.mjs → src/services/httpCache.ts

## Import Cycles
- None detected.

## Communities (206 total, 157 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1013): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1005 more)

### Community 1 - "useTheme"
Cohesion: 0.12
Nodes (41): expo-router, EventDetailScreen(), SEGMENTS, styles, EventsScreen(), styles, UfcEventsScreen(), FightersScreen() (+33 more)

### Community 2 - "useI18n"
Cohesion: 0.08
Nodes (51): comparison(), FightDetailScreen(), styles, SummaryMetric(), FighterProfileScreen(), styles, CareerStatsCard, styles (+43 more)

### Community 3 - "RafRankingsScreen.tsx"
Cohesion: 0.23
Nodes (9): useOrganizationReady(), groups, RafRankingsScreen(), presentation(), rankings(), RafHeading(), EditorialTabs(), rafRankingLabels (+1 more)

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (48): dependencies, expo@~58.1.2, expo-blur@~58.0.7, expo-constants@~58.0.16, expo-device@~58.0.5, expo-glass-effect@~58.0.6, expo-haptics@~58.0.8, expo-image@~58.0.19 (+40 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.04
Nodes (12): CloseEvent, CustomEvent, EmailEvent, ErrorEvent, Event, ExtendableEvent, FetchEvent, MessageEvent (+4 more)

### Community 7 - "FightCardRow.tsx"
Cohesion: 0.13
Nodes (36): EventCard, styles, EventMainBoutCard(), styles, FighterAvatar(), FighterPhoto, Props, styles (+28 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.15
Nodes (28): athletePortrait(), featuredBout(), openRafAthlete(), ComparisonRow(), detail, loadRafRankings(), RafAthleteContent(), RafAthleteScreen() (+20 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.10
Nodes (46): load(), createCitoProvider(), bool(), centimeters(), cornerSummary(), date(), division(), event() (+38 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.10
Nodes (32): foregroundSnapshot(), initial(), Loader, loadFightersMap(), loadHome(), loadLive(), noLiveSnapshot(), pollingDates() (+24 more)

### Community 11 - "app/_layout.tsx"
Cohesion: 0.13
Nodes (18): expo-font@~58.0.12, @expo-google-fonts/barlow-condensed@^0.4.1, @expo-google-fonts/plus-jakarta-sans@^0.4.2, expo-splash-screen@~58.0.15, expo-status-bar@~58.0.6, react-native-gesture-handler@~3.3.0, expo-font, @expo-google-fonts/barlow-condensed (+10 more)

### Community 12 - "MmaEvent"
Cohesion: 0.09
Nodes (21): FighterComparisonProfile, FightHistory, MonthGroup, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, ComparisonSource (+13 more)

### Community 13 - "data-store.ts"
Cohesion: 0.10
Nodes (28): CachedData, CacheEntry, eventWindowStart(), inEventWindow(), RankingsCache, RankingsEnv, ApiError, Failure (+20 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "httpMmaProvider.ts"
Cohesion: 0.18
Nodes (7): useHistoricalEventSearch(), HttpMmaProvider, isSearchable(), normalizeMmaQuery(), optional(), profile(), summary()

### Community 16 - "httpCache.ts"
Cohesion: 0.08
Nodes (18): QueryState, API_CONFIG, useMockMmaData, ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight (+10 more)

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
Cohesion: 0.08
Nodes (34): divisions, EventSummary, Fight, FighterProfile, FighterSummary, FightResult, MmaProvider, NullableFields (+26 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 25 - "fight/[id].tsx"
Cohesion: 0.08
Nodes (55): react-native, react-native-reanimated, EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, FeaturedEventCard(), styles (+47 more)

### Community 26 - "I18nContext.tsx"
Cohesion: 0.31
Nodes (7): arabicDual, Count, few, I18nContext, I18nContextValue, SupportedLocale, Translations

### Community 27 - "invalidData"
Cohesion: 0.15
Nodes (11): athlete(), AthleteText, BoardText, htmlText(), loadRafRankingsPage(), parseRafRankingsPage(), rankingBoard(), RowText (+3 more)

### Community 29 - "index.ts"
Cohesion: 0.29
Nodes (18): ReadResult, failures, badRequest(), division(), events(), fail(), fetch(), home() (+10 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.09
Nodes (11): cacheKey(), display(), inRafWindow(), MmaDataStore, cached(), rafWindowStart(), LiveBoard, MmaEvent (+3 more)

### Community 37 - "types/mma.ts"
Cohesion: 0.06
Nodes (31): Props, SettingsContext, SettingsContextValue, SettingsProvider(), DeviceLocale, identifyLocale(), LanguagePreference, readLanguagePreference() (+23 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 49 - "devDependencies"
Cohesion: 0.22
Nodes (9): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, eslint, eslint-config-expo (+1 more)

### Community 51 - "frontend.test.mjs"
Cohesion: 0.08
Nodes (19): bustAspectRatio(), isHeadshotPortrait(), pairedPortraitHeight(), portraitInsets, preferredStandingPortrait(), standingPortraitUrl(), ufcPortraitCdn(), blue (+11 more)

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

### Community 114 - "RafTabs.tsx"
Cohesion: 0.26
Nodes (13): openRafEvent(), allEvents(), DirectoryRow, local, RafEventList(), RafEventsScreen(), RafEventRow(), styles (+5 more)

### Community 115 - "httpRafProvider.ts"
Cohesion: 0.17
Nodes (19): boutPresentation(), eventPresentation(), openRafBout(), status(), RafDirectory, RafAthlete, RafAthleteRef, RafBout (+11 more)

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 208 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 210 - "useTheme"
Cohesion: 0.07
Nodes (59): react, react-native-safe-area-context, LanguageScreen(), normalize(), styles, UfcHomeScreen(), TabsLayout(), SettingsScreen() (+51 more)

### Community 211 - "rafFixtures.ts"
Cohesion: 0.08
Nodes (20): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+12 more)

### Community 213 - "QueryOptions"
Cohesion: 0.25
Nodes (5): divisions(), RafDirectoryScreen(), localizeRegion(), HttpRafProvider, QueryOptions

## Knowledge Gaps
- **11 isolated node(s):** `RFC-2253`, `RFC-3339`, `RFC-5246`, `RFC-9440`, `__DURABLE_OBJECT_BRAND` (+6 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2099 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **157 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workflow` connect `Workflow` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **What connects `RFC-2253`, `RFC-3339`, `RFC-5246` to the rest of the system?**
  _11 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019665683382497543 - nodes in this community are weakly interconnected._
- **Why does `Console` connect `Console` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `useTheme` be split into smaller, more focused modules?**
  _Cohesion score 0.11530398322851153 - nodes in this community are weakly interconnected._
- **Why does `URLPattern` connect `URLPattern` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `useI18n` be split into smaller, more focused modules?**
  _Cohesion score 0.0798611111111111 - nodes in this community are weakly interconnected._