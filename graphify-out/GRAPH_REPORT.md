# Graph Report - RoundX-React  (2026-12-27)

## Corpus Check
- 184 files · ~213,039 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .jsonc 1, .podspec 1)

## Summary
- 3425 nodes · 6960 edges · 231 communities (62 shown, 169 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `19deb560`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker-configuration.d.ts
- useTheme
- createCitoProvider
- View
- dependencies
- ServiceWorkerGlobalScope
- Event
- FightActivityAttributes
- RafDetails.tsx
- cito-decode.ts
- useMmaData.ts
- I18nContext.tsx
- raf-ranking-profiles.ts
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
- react-native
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
- ActivityError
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
- sumKnown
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
- RoundXLiveActivitiesModule.swift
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
- AppIcon
- mmaData.ts
- rafFixtures.ts
- HttpMmaProvider
- QueryOptions
- FightActivityPreviews
- useI18n
- fight/[id].tsx
- tab-content.android.ts
- package.json
- httpMmaProvider.ts
- httpRafProvider.ts
- .metric
- RoundMarks
- createFavoritesStore
- favoritesStore.ts
- expo-device@~58.0.5
- expo-font
- expo-image
- expo-linking@~58.0.17
- expo-status-bar
- expo-system-ui
- react-dom@19.3.0
- react-native-web@~0.21.4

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
- `.body` --calls--> `RoundMarks`  [INFERRED]
  modules/roundx-live-activities/widget/FightActivityWidget.swift → modules/roundx-live-activities/widget/FightActivityViews.swift
- `.body` --calls--> `RoundMarks`  [INFERRED]
  modules/roundx-live-activities/widget/FightActivityWidget.swift → modules/roundx-live-activities/widget/FightActivityViews.swift

## Import Cycles
- None detected.

## Communities (231 total, 169 thin omitted)

### Community 0 - "worker-configuration.d.ts"
Cohesion: 0.00
Nodes (1013): AgentMemoryGetSummaryOptions, AgentMemoryGetSummaryResponse, AgentMemoryIncomingMemory, AgentMemoryIngestOptions, AgentMemoryListMemoriesOptions, AgentMemoryListMemoriesResult, AgentMemoryMemory, AgentMemoryMemoryListEntry (+1005 more)

### Community 1 - "useTheme"
Cohesion: 0.13
Nodes (45): expo-router, FighterProfileScreen(), styles, EventsScreen(), styles, UfcEventsScreen(), FightersScreen(), MEN_DIVISIONS (+37 more)

### Community 3 - "View"
Cohesion: 0.12
Nodes (30): ClockFace, .body, Color, FightClock, .body, FighterIdentity, .body, FightEvent (+22 more)

### Community 4 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, expo-blur@~58.0.7, expo-constants@~58.0.16, @expo-google-fonts/barlow-condensed@^0.4.1, expo-haptics@~58.0.8, expo-router@~58.0.35, expo-splash-screen@~58.0.15, @expo/ui@~58.1.1 (+16 more)

### Community 5 - "ServiceWorkerGlobalScope"
Cohesion: 0.04
Nodes (7): AbortSignal, EventSource, EventTarget, MessagePort, ServiceWorkerGlobalScope, WebSocket, WorkerGlobalScope

### Community 6 - "Event"
Cohesion: 0.04
Nodes (12): CloseEvent, CustomEvent, EmailEvent, ErrorEvent, Event, ExtendableEvent, FetchEvent, MessageEvent (+4 more)

### Community 7 - "FightActivityAttributes"
Cohesion: 0.10
Nodes (30): FightActivityAttributes, Clock, CompletedBout, Winner, left, right, ContentState, .countdown (+22 more)

### Community 8 - "RafDetails.tsx"
Cohesion: 0.10
Nodes (60): OrganizationSelector(), athletePortrait(), boutPresentation(), eventPresentation(), featuredBout(), openRafAthlete(), openRafBout(), openRafEvent() (+52 more)

### Community 9 - "cito-decode.ts"
Cohesion: 0.14
Nodes (40): load(), bool(), centimeters(), cornerSummary(), date(), division(), event(), eventSummary() (+32 more)

### Community 10 - "useMmaData.ts"
Cohesion: 0.14
Nodes (29): foregroundSnapshot(), initial(), Loader, loadHome(), loadLive(), noLiveSnapshot(), pollingDates(), serverForeground() (+21 more)

### Community 11 - "I18nContext.tsx"
Cohesion: 0.07
Nodes (47): react-native-safe-area-context, FavoritesScreen(), openProfile(), styles, fonts, ReadyNavigator(), RootLayout(), RootNavigator() (+39 more)

### Community 12 - "raf-ranking-profiles.ts"
Cohesion: 0.53
Nodes (4): RafRankedAthlete, RafRankingBoard, matchRafProfile(), normalizeRafAthleteName()

### Community 13 - "data-store.ts"
Cohesion: 0.10
Nodes (28): CachedData, CacheEntry, eventWindowStart(), inEventWindow(), RankingsCache, RankingsEnv, ReadResult, ApiError (+20 more)

### Community 14 - "ArtifactsRepo"
Cohesion: 0.07
Nodes (6): ArtifactsRepo, Disposable, HyperdriveDynamic, RealtimeKitMeeting, SqlStorageCursor, WorkflowInstanceSubscription

### Community 15 - "httpMmaProvider.ts"
Cohesion: 0.17
Nodes (15): divisions, FighterProfile, FighterSummary, FightHistory, FightResult, MmaProvider, NullableFields, RankingBoard (+7 more)

### Community 16 - "httpCache.ts"
Cohesion: 0.11
Nodes (13): QueryState, ApiResponse, CachedResponse, CacheStorage, checkCancelled(), Flight, HttpCache, isLocalHttpUrl() (+5 more)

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
Nodes (20): EventSummary, Fight, applyBout(), applyCard(), applyFight(), applySchedule(), collect(), getPage() (+12 more)

### Community 23 - "TransformStream"
Cohesion: 0.10
Nodes (7): CompressionStream, DecompressionStream, FixedLengthStream, IdentityTransformStream, TextDecoderStream, TextEncoderStream, TransformStream

### Community 25 - "react-native"
Cohesion: 0.09
Nodes (31): react, react-native, LanguageScreen(), normalize(), styles, SettingsSwitch(), SettingToggleRow, styles (+23 more)

### Community 27 - "invalidData"
Cohesion: 0.18
Nodes (14): invalidData(), athlete(), decodeRafRankings(), loadRafRankings(), nonnegativeInteger(), athlete(), AthleteText, BoardText (+6 more)

### Community 29 - "index.ts"
Cohesion: 0.35
Nodes (16): badRequest(), division(), events(), fail(), fetch(), home(), id(), jsonHeaders (+8 more)

### Community 32 - "MmaDataStore"
Cohesion: 0.09
Nodes (12): cacheKey(), display(), inRafWindow(), MmaDataStore, cached(), rafWindowStart(), LiveBoard, MmaEvent (+4 more)

### Community 37 - "useSettings.tsx"
Cohesion: 0.16
Nodes (21): Props, SettingsContext, SettingsContextValue, SettingsProvider(), LanguagePreference, readLanguagePreference(), DEFAULT_SETTINGS, loadSettings() (+13 more)

### Community 38 - "ActivityError"
Cohesion: 0.20
Nodes (9): ActivityError, alreadyStarted, busy, disabled, .errorDescription, invalidSnapshot, notFound, oldSnapshot (+1 more)

### Community 39 - "StreamError"
Cohesion: 0.15
Nodes (13): AlreadyUploadedError, BadRequestError, ForbiddenError, InternalError, InvalidURLError, MaxFileSizeError, NotFoundError, QuotaReachedError (+5 more)

### Community 41 - "Body"
Cohesion: 0.15
Nodes (3): Body, Request, Response

### Community 46 - "live-activity-lab.tsx"
Cohesion: 0.10
Nodes (16): LiveActivityLab(), LiveActivityLabRoute(), styles, Fighter, FightSnapshot, liveFightActivity, LiveFightAttributes, Matchup (+8 more)

### Community 49 - "devDependencies"
Cohesion: 0.22
Nodes (9): { defineConfig }, expoConfig, devDependencies, eslint@^9.39.5, eslint-config-expo@~58.0.4, @types/react@~19.3.0, eslint, eslint-config-expo (+1 more)

### Community 50 - "sumKnown"
Cohesion: 0.67
Nodes (4): sumKnown(), sum(), add(), addTarget()

### Community 51 - "mma-fixtures.mjs"
Cohesion: 0.10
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

### Community 116 - "allowBuilds"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, workerd

### Community 139 - "RoundXLiveActivitiesModule.swift"
Cohesion: 0.12
Nodes (11): ActivityKit, ExpoModulesCore, Foundation, .content, RoundXLiveActivitiesModule, ActivityPresentation, .body, FightActivityWidget (+3 more)

### Community 142 - "BasicImageTransformations"
Cohesion: 0.67
Nodes (3): BasicImageTransformations, RequestInitCfPropertiesImage, RequestInitCfPropertiesImageDraw

### Community 145 - "render-proposals.mjs"
Cohesion: 0.08
Nodes (27): catalog, clock(), clockFace(), corner(), css, demo, destination, header() (+19 more)

### Community 155 - "RequestInitCfPropertiesVaryHeader"
Cohesion: 0.67
Nodes (3): RequestInitCfPropertiesVaryAcceptHeader, RequestInitCfPropertiesVaryAcceptLanguageHeader, RequestInitCfPropertiesVaryHeader

### Community 208 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, cf-typegen, deploy, dev, start, test

### Community 209 - "AppIcon"
Cohesion: 0.11
Nodes (37): EventDetailScreen(), SEGMENTS, styles, EventCardData, eventHeadline(), eventSeriesTitle(), EventTitle, EventCard (+29 more)

### Community 210 - "mmaData.ts"
Cohesion: 0.32
Nodes (6): API_CONFIG, useMockMmaData, cache, getRafProvider(), http, raf

### Community 211 - "rafFixtures.ts"
Cohesion: 0.08
Nodes (20): arman, athletes, belal, bout(), colby, divisions, events, fetchRafFixture() (+12 more)

### Community 212 - "HttpMmaProvider"
Cohesion: 0.16
Nodes (8): useFighterSearch(), useHistoricalEventSearch(), HttpMmaProvider, isSearchable(), normalizeMmaQuery(), optional(), profile(), summary()

### Community 214 - "FightActivityPreviews"
Cohesion: 0.24
Nodes (3): FightActivityPreviews, Demo, .previews

### Community 216 - "useI18n"
Cohesion: 0.09
Nodes (61): react-native-reanimated, comparison(), FightDetailScreen(), styles, SummaryMetric(), CareerStatsCard, styles, styles (+53 more)

### Community 217 - "fight/[id].tsx"
Cohesion: 0.08
Nodes (49): EventMainBoutCard(), styles, FighterAvatar(), FighterPhoto, PortraitFighter, Props, styles, FighterProfileHero (+41 more)

### Community 218 - "tab-content.android.ts"
Cohesion: 0.40
Nodes (3): androidDock, tabContentInsetAdjustment, tabContentTopSpacing

### Community 220 - "package.json"
Cohesion: 0.10
Nodes (20): expo@~58.1.2, expo-glass-effect@~58.0.6, @expo-google-fonts/plus-jakarta-sans@^0.4.2, expo-localization@~58.0.5, expo-symbols@~58.0.5, react-native-gesture-handler@~3.3.0, react-native-svg@15.16.0, react-native-worklets@0.13.0 (+12 more)

### Community 222 - "httpMmaProvider.ts"
Cohesion: 0.08
Nodes (25): FighterComparisonProfile, MonthGroup, FightPortraitPreview, MOCK_EVENTS, MOCK_FIGHTERS, MOCK_RANKINGS, NOW, loadFightersMap() (+17 more)

### Community 223 - "httpRafProvider.ts"
Cohesion: 0.33
Nodes (8): RafDirectory, RafCard, RafDivision, RafDivisionDetail, RafLive, RafLiveEvent, RafSearch, RafTitle

### Community 224 - ".metric"
Cohesion: 0.27
Nodes (4): ComparisonBars, .body, FightStats, .body

### Community 225 - "RoundMarks"
Cohesion: 0.31
Nodes (7): RoundMarks, .body, .dimensions, Style, compact, minimal, regular

### Community 227 - "createFavoritesStore"
Cohesion: 0.36
Nodes (4): createFavoritesStore(), load(), publish(), save()

### Community 229 - "favoritesStore.ts"
Cohesion: 0.20
Nodes (11): favoriteKey(), FavoritesState, FavoritesStorage, isSameFavorite(), readEntries(), sameRafAthlete(), FavoriteAthlete, FighterListData (+3 more)

## Knowledge Gaps
- **54 isolated node(s):** `.isLive`, `.phaseLabel`, `.clockPlaceholder`, `.resultDetail`, `.body` (+49 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2208 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **169 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Element` connect `Element` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `.isLive`, `.phaseLabel`, `.clockPlaceholder` to the rest of the system?**
  _54 weakly-connected nodes found - possible missing edges._
- **Should `worker-configuration.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0019665683382497543 - nodes in this community are weakly interconnected._
- **Why does `react-native` connect `react-native` to `useTheme`, `dependencies`, `RafDetails.tsx`, `useMmaData.ts`, `I18nContext.tsx`, `live-activity-lab.tsx`, `AppIcon`, `useI18n`, `fight/[id].tsx`, `package.json`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `useTheme` be split into smaller, more focused modules?**
  _Cohesion score 0.1305194805194805 - nodes in this community are weakly interconnected._
- **Why does `URL` connect `URL` to `worker-configuration.d.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.11614401858304298 - nodes in this community are weakly interconnected._