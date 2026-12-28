import ActivityKit
import ExpoModulesCore
import Foundation
import UIKit

public final class RoundXLiveActivitiesModule: Module {
    public func definition() -> ModuleDefinition {
        Name("RoundXLiveActivities")

        Function("isEnabled") {
            ActivityAuthorizationInfo().areActivitiesEnabled
        }

        Function("activeFightIds") {
            Activity<FightActivityAttributes>.activities
                .filter { $0.activityState == .active || $0.activityState == .stale }
                .map { $0.attributes.activityKey }
        }

        AsyncFunction("start") { (attributes: String, state: String) in
            try await FightActivities.shared.start(attributes, state)
        }

        AsyncFunction("startRemote") { (attributes: String, state: String, endpoint: String) in
            try await FightActivities.shared.start(attributes, state, remoteEndpoint: endpoint)
        }

        AsyncFunction("remoteStatus") { (eventId: String) in
            await FightActivities.shared.remoteStatus(eventId)
        }

        AsyncFunction("update") { (fightId: String, state: String) in
            try await FightActivities.shared.update(fightId, state)
        }

        AsyncFunction("snapshot") { (eventId: String) in
            try await FightActivities.shared.snapshot(eventId)
        }

        AsyncFunction("finishEvent") { (eventId: String, confirmedAtMs: Int64) in
            try await FightActivities.shared.finishEvent(eventId, confirmedAtMs: confirmedAtMs)
        }

        AsyncFunction("dismiss") { (eventId: String) in
            try await FightActivities.shared.dismiss(eventId)
        }

        AsyncFunction("end") { (fightId: String, state: String, removeNow: Bool) in
            try await FightActivities.shared.end(fightId, state, removeNow)
        }
    }
}

public final class RoundXLiveActivitiesAppDelegateSubscriber: ExpoAppDelegateSubscriber {
    public func customizeRootView(_ rootView: UIView) {
        rootView.addSubview(LiveActivityAppearanceObserver())
    }
}

private final class LiveActivityAppearanceObserver: UIView {
    init() {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        isAccessibilityElement = false
        if #available(iOS 17.0, *) {
            registerForTraitChanges([UITraitUserInterfaceStyle.self]) {
                (view: LiveActivityAppearanceObserver, _: UITraitCollection) in
                view.publishAppearance()
            }
        }
        NotificationCenter.default.addObserver(
            self, selector: #selector(sceneDidActivate(_:)), name: UIScene.didActivateNotification, object: nil
        )
    }

    required init?(coder: NSCoder) { nil }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        publishAppearance()
        if window != nil { LiveActivitySubscriptions.shared.resume() }
    }

    override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
        super.traitCollectionDidChange(previousTraitCollection)
        if #unavailable(iOS 17.0), previousTraitCollection?.userInterfaceStyle != traitCollection.userInterfaceStyle {
            publishAppearance()
        }
    }

    @objc private func sceneDidActivate(_ notification: Notification) {
        if let scene = window?.windowScene, notification.object as? UIScene === scene {
            publishAppearance()
            LiveActivitySubscriptions.shared.resume()
        }
    }

    private func publishAppearance() {
        guard window != nil else { return }
        FightActivities.shared.setAppearance(traitCollection.userInterfaceStyle)
    }
}

@MainActor
private final class FightActivities {
    typealias Bout = Activity<FightActivityAttributes>
    typealias State = FightActivityAttributes.ContentState

    static let shared = FightActivities()
    private static let completedEventsKey = "roundx.liveActivities.completedEvents"
    private var editing = Set<String>()
    private var submittedStates: [String: State] = [:]
    private var appearance: FightActivityAttributes.Appearance?
    private var appearanceRefresh: Task<Void, Never>?
    private var needsAppearanceRefresh = false

    private var ongoingActivities: [Bout] {
        Bout.activities.filter { $0.activityState == .active || $0.activityState == .stale }
    }

    private func activity(for key: String) -> Bout? {
        ongoingActivities.first { $0.attributes.activityKey == key }
            ?? ongoingActivities.first { $0.attributes.fightId == key }
    }

    private func currentState(of activity: Bout) -> State {
        let published = activity.content.state
        // ActivityKit publishes updates to the app asynchronously.
        if let submitted = submittedStates[activity.id], submitted.sampledAtMs >= published.sampledAtMs {
            return submitted
        }
        return published
    }

    func snapshot(_ key: String) throws -> String? {
        guard let activity = activity(for: key) else { return nil }
        return String(decoding: try JSONEncoder().encode(currentState(of: activity)), as: UTF8.self)
    }

    func setAppearance(_ style: UIUserInterfaceStyle) {
        guard style != .unspecified else { return }
        appearance = style == .dark ? .dark : .light
        refreshAppearance()
    }

    private func refreshAppearance() {
        guard appearance != nil else { return }
        needsAppearanceRefresh = true
        guard appearanceRefresh == nil else { return }
        appearanceRefresh = Task {
            defer { appearanceRefresh = nil }
            while needsAppearanceRefresh {
                needsAppearanceRefresh = false
                for activity in ongoingActivities {
                    guard !editing.contains(activity.id), !LiveActivitySubscriptions.shared.isRemote(activity) else { continue }
                    var state = currentState(of: activity)
                    guard state.appearance != appearance else { continue }
                    state.appearance = appearance
                    // Keep the provider's timestamp, countdown interval and stale deadline.
                    await apply(state, to: activity)
                }
            }
        }
    }

    func remoteStatus(_ key: String) -> String? {
        guard let activity = activity(for: key), LiveActivitySubscriptions.shared.isRemote(activity) else { return nil }
        return LiveActivitySubscriptions.shared.status(activity)
    }

    func start(_ rawAttributes: String, _ rawState: String, remoteEndpoint: String? = nil) throws {
        let attributes = try JSONDecoder().decode(FightActivityAttributes.self, from: Data(rawAttributes.utf8))
        var endpoint: URL?
        if let remoteEndpoint {
            endpoint = LiveActivitySubscriptions.endpoint(remoteEndpoint, eventID: attributes.activityKey)
            guard endpoint != nil else { throw ActivityError.invalidSnapshot }
        }
        var state = try decodeState(rawState, for: attributes, remote: endpoint != nil)
        if endpoint != nil { state.appearance = nil }
        if state.bout != nil, !attributes.allowsParallelLabActivity,
           UserDefaults.standard.stringArray(forKey: Self.completedEventsKey)?.contains(attributes.activityKey) == true {
            throw ActivityError.eventFinished
        }
        let ongoing = ongoingActivities
        let ongoingIDs = Set(ongoing.map(\.id))
        submittedStates = submittedStates.filter { ongoingIDs.contains($0.key) }
        guard !ongoing.contains(where: {
            $0.attributes.activityKey == attributes.activityKey || $0.attributes.fightId == attributes.fightId
        }) else { throw ActivityError.alreadyStarted }
        if ongoing.contains(where: {
            let legacyLabPair = state.bout == nil && $0.content.state.bout == nil
                && attributes.allowsParallelLabActivity && $0.attributes.allowsParallelLabActivity
            return !legacyLabPair && attributes.matchesEvent($0.attributes)
        }) {
            throw ActivityError.eventAlreadyStarted
        }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { throw ActivityError.disabled }
        guard state.bout != nil || state.phase != .finished else { throw ActivityError.invalidSnapshot }
        let activity = try Bout.request(attributes: attributes, content: state.content, pushType: endpoint == nil ? nil : .token)
        if let endpoint { LiveActivitySubscriptions.shared.observe(activity, endpoint: endpoint) }
    }

    func update(_ key: String, _ rawState: String) async throws {
        try await edit(key) { activity in
            guard !LiveActivitySubscriptions.shared.isRemote(activity) else { throw ActivityError.invalidTransition }
            let previous = currentState(of: activity)
            var state = try decodeState(rawState, for: activity.attributes)
            guard state.sampledAtMs > previous.sampledAtMs else { throw ActivityError.oldSnapshot }
            try transition(&state, from: previous, attributes: activity.attributes)
            try checkBudget(state, for: activity.attributes)
            await apply(state, to: activity)
        }
    }

    private func transition(_ state: inout State, from previous: State, attributes: FightActivityAttributes) throws {
        guard let next = state.bout else {
            guard previous.bout == nil, state.phase != .finished else { throw ActivityError.invalidTransition }
            return
        }
        guard let current = previous.bout else {
            guard attributes.fightId == next.id || previous.phase == .finished else { throw ActivityError.invalidTransition }
            return
        }
        if next.id != current.id {
            guard next.order > current.order, previous.phase == .finished, state.phase == .live else {
                throw ActivityError.invalidTransition
            }
            let winner = previous.result?.winningCorner(leftName: current.left.name, rightName: current.right.name)
            state.lastBout = .init(leftName: current.left.name, rightName: current.right.name, winner: winner,
                                   method: previous.result?.method, round: previous.result?.round, outcome: previous.result?.outcome)
            return
        }

        guard next.order == current.order,
              state.phase != .upcoming || previous.phase == .upcoming,
              previous.phase != .finished || state.phase == .finished,
              state.phase == .finished || (state.round ?? 0) >= (previous.round ?? 0),
              state.phase != .intermission || previous.phase == .intermission
                  || (state.round ?? 0) > (previous.round ?? 0)
        else { throw ActivityError.invalidTransition }

        if previous.phase == .finished {
            // Corrections can enrich a result without changing the bout on display.
            state.bout = current
        }
        state.left = merge(state.left, with: previous.left)
        state.right = merge(state.right, with: previous.right)
        state.lastBout = state.lastBout ?? previous.lastBout
    }

    private func merge(_ incoming: FightActivityAttributes.FightStats?, with previous: FightActivityAttributes.FightStats?)
        -> FightActivityAttributes.FightStats? {
        guard let incoming else { return previous }
        return .init(significant: incoming.significant ?? previous?.significant, total: incoming.total ?? previous?.total,
                     takedowns: incoming.takedowns ?? previous?.takedowns, knockdowns: incoming.knockdowns ?? previous?.knockdowns)
    }

    private func edit(_ key: String, perform: (Bout) async throws -> Void) async throws {
        while let refresh = appearanceRefresh { await refresh.value }
        guard let activity = activity(for: key) else { throw ActivityError.notFound }
        guard editing.insert(activity.id).inserted else { throw ActivityError.busy }
        defer {
            editing.remove(activity.id)
            refreshAppearance()
        }
        try await perform(activity)
    }

    private func apply(_ state: State, to activity: Bout) async {
        // The provider's clock sample can predate the creation of the activity.
        await activity.update(state.content)
        submittedStates[activity.id] = state
    }

    func end(_ key: String, _ rawState: String, _ removeNow: Bool) async throws {
        try await edit(key) { activity in
            guard !LiveActivitySubscriptions.shared.isRemote(activity) else { throw ActivityError.invalidTransition }
            let state = try decodeState(rawState, for: activity.attributes)
            let previous = currentState(of: activity)
            guard previous.bout == nil, state.bout == nil, state.phase == .finished else {
                throw ActivityError.invalidSnapshot
            }
            guard state.sampledAtMs > previous.sampledAtMs else { throw ActivityError.oldSnapshot }
            await finish(activity, with: state, removeNow: removeNow)
        }
    }

    func finishEvent(_ key: String, confirmedAtMs: Int64) async throws {
        try await edit(key) { activity in
            guard !LiveActivitySubscriptions.shared.isRemote(activity) else { throw ActivityError.invalidTransition }
            var state = currentState(of: activity)
            guard state.bout != nil, state.phase == .finished else { throw ActivityError.invalidTransition }
            guard confirmedAtMs >= state.sampledAtMs else { throw ActivityError.oldSnapshot }
            state.nextBout = nil
            if !activity.attributes.allowsParallelLabActivity {
                var completed = Set(UserDefaults.standard.stringArray(forKey: Self.completedEventsKey) ?? [])
                completed.insert(activity.attributes.activityKey)
                UserDefaults.standard.set(Array(completed), forKey: Self.completedEventsKey)
            }
            await finish(activity, with: state, removeNow: false)
        }
    }

    func dismiss(_ key: String) async throws {
        try await edit(key) { activity in
            LiveActivitySubscriptions.shared.stop(activity.id)
            await activity.end(nil, dismissalPolicy: .immediate)
            submittedStates.removeValue(forKey: activity.id)
        }
    }

    private func finish(_ activity: Bout, with state: State, removeNow: Bool) async {
        let policy: ActivityUIDismissalPolicy = removeNow ? .immediate : .after(.now.addingTimeInterval(15 * 60))
        await activity.end(state.content, dismissalPolicy: policy)
        submittedStates.removeValue(forKey: activity.id)
    }

    private func decodeState(_ rawState: String, for attributes: FightActivityAttributes, remote: Bool = false) throws -> State {
        var state = try JSONDecoder().decode(State.self, from: Data(rawState.utf8))
        state.appearance = appearance
        let totalRounds = state.bout?.totalRounds ?? attributes.totalRounds
        if let totalRounds, !(1...5).contains(totalRounds) { throw ActivityError.invalidSnapshot }
        let duration = state.bout?.roundDurationSeconds ?? 300
        guard (1...600).contains(duration), state.sampledAtMs > 0,
              state.staleAtMs.map({ $0 > (state.clock?.sampledAtMs ?? state.sampledAtMs) }) ?? true,
              state.round.map({ (1...(totalRounds ?? 5)).contains($0) }) ?? true,
              state.clock.map({ (0...duration).contains($0.remainingSeconds) }) ?? true,
              state.phase.hasClock || state.clock == nil
        else { throw ActivityError.invalidSnapshot }

        if let bout = state.bout {
            guard let eventId = attributes.eventId, !eventId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  !bout.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, bout.order > 0,
                  (remote ? (state.phase != .upcoming || state.round == nil) : (state.phase == .upcoming) == (state.round == nil)),
                  (state.phase == .finished) == (state.result != nil)
            else { throw ActivityError.invalidSnapshot }

            if remote { try checkBudget(state, for: attributes); return state }

            switch state.phase {
            case .intermission:
                guard let round = state.round, round > 1 else { throw ActivityError.invalidSnapshot }
                state.clock = .init(remainingSeconds: duration, running: false)
            case .paused:
                guard let clock = state.clock, !clock.running else { throw ActivityError.invalidSnapshot }
            case .live:
                guard state.clock?.running != false else { throw ActivityError.invalidSnapshot }
            case .upcoming, .finished:
                break
            }
        }

        try checkBudget(state, for: attributes)
        return state
    }

    private func checkBudget(_ state: State, for attributes: FightActivityAttributes) throws {
        let encoder = JSONEncoder()
        let payloadSize = try encoder.encode(attributes).count + encoder.encode(state).count
        guard payloadSize <= 3_584 else { throw ActivityError.oversized }
    }
}

private enum ActivityError: LocalizedError {
    case disabled, alreadyStarted, eventAlreadyStarted, eventFinished, notFound, busy, invalidSnapshot, oldSnapshot, invalidTransition, oversized

    var errorDescription: String? {
        switch self {
        case .disabled: return "iOS has disabled Live Activities for RoundX."
        case .alreadyStarted: return "This fight already has a Live Activity."
        case .eventAlreadyStarted: return "This event already has an active Live Activity."
        case .eventFinished: return "This event has already finished."
        case .notFound: return "The Live Activity is no longer active."
        case .busy: return "Another update for this fight is in progress."
        case .invalidSnapshot: return "The fight snapshot is invalid for this activity."
        case .oldSnapshot: return "A more recent snapshot is already visible."
        case .invalidTransition: return "This update conflicts with the confirmed event, bout or round."
        case .oversized: return "The fight snapshot exceeds the Live Activity payload budget."
        }
    }
}
