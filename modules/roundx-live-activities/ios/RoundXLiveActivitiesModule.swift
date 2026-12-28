import ActivityKit
import ExpoModulesCore
import Foundation

public final class RoundXLiveActivitiesModule: Module {
    public func definition() -> ModuleDefinition {
        Name("RoundXLiveActivities")

        Function("isEnabled") {
            ActivityAuthorizationInfo().areActivitiesEnabled
        }

        Function("activeFightIds") {
            Activity<FightActivityAttributes>.activities
                .filter { $0.activityState == .active || $0.activityState == .stale }
                .map { $0.attributes.fightId }
        }

        AsyncFunction("start") { (attributes: String, state: String) in
            try await FightActivities.shared.start(attributes, state)
        }

        AsyncFunction("update") { (fightId: String, state: String) in
            try await FightActivities.shared.update(fightId, state)
        }

        AsyncFunction("end") { (fightId: String, state: String, removeNow: Bool) in
            try await FightActivities.shared.end(fightId, state, removeNow)
        }
    }
}

@MainActor
private final class FightActivities {
    typealias Bout = Activity<FightActivityAttributes>
    typealias State = FightActivityAttributes.ContentState

    static let shared = FightActivities()
    private var editing = Set<String>()

    private func activity(for fightId: String) -> Bout? {
        Bout.activities.first {
            $0.attributes.fightId == fightId && ($0.activityState == .active || $0.activityState == .stale)
        }
    }

    func start(_ rawAttributes: String, _ rawState: String) throws {
        let attributes = try JSONDecoder().decode(FightActivityAttributes.self, from: Data(rawAttributes.utf8))
        guard !editing.contains(attributes.fightId) else { throw ActivityError.busy }
        guard activity(for: attributes.fightId) == nil else { throw ActivityError.alreadyStarted }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { throw ActivityError.disabled }

        let state = try decodeState(rawState, for: attributes)
        guard state.phase != .finished else { throw ActivityError.invalidSnapshot }
        _ = try Bout.request(attributes: attributes, content: state.content, pushType: nil)
    }

    func update(_ fightId: String, _ rawState: String) async throws {
        guard editing.insert(fightId).inserted else { throw ActivityError.busy }
        defer { editing.remove(fightId) }
        guard let activity = activity(for: fightId) else { throw ActivityError.notFound }
        let state = try decodeState(rawState, for: activity.attributes)
        guard state.phase != .finished else { throw ActivityError.invalidSnapshot }
        guard state.sampledAtMs > activity.content.state.sampledAtMs else { throw ActivityError.oldSnapshot }

        if #available(iOS 17.2, *) {
            await activity.update(state.content, timestamp: state.sampleDate)
        } else {
            await activity.update(state.content)
        }
    }

    func end(_ fightId: String, _ rawState: String, _ removeNow: Bool) async throws {
        guard editing.insert(fightId).inserted else { throw ActivityError.busy }
        defer { editing.remove(fightId) }
        guard let activity = activity(for: fightId) else { throw ActivityError.notFound }
        let state = try decodeState(rawState, for: activity.attributes)
        guard state.phase == .finished else { throw ActivityError.invalidSnapshot }
        guard state.sampledAtMs > activity.content.state.sampledAtMs else { throw ActivityError.oldSnapshot }

        let policy: ActivityUIDismissalPolicy = removeNow ? .immediate : .after(.now.addingTimeInterval(15 * 60))
        if #available(iOS 17.2, *) {
            await activity.end(state.content, dismissalPolicy: policy, timestamp: state.sampleDate)
        } else {
            await activity.end(state.content, dismissalPolicy: policy)
        }
    }

    private func decodeState(_ rawState: String, for attributes: FightActivityAttributes) throws -> State {
        let state = try JSONDecoder().decode(State.self, from: Data(rawState.utf8))
        guard state.sampledAtMs > 0,
              state.staleAtMs.map({ $0 > state.sampledAtMs }) ?? true,
              attributes.totalRounds.map({ (1...5).contains($0) }) ?? true,
              state.round.map({ (1...(attributes.totalRounds ?? 5)).contains($0) }) ?? true,
              state.clock.map({ (0...300).contains($0.remainingSeconds) }) ?? true,
              state.phase.hasClock || state.clock == nil,
              state.previous.count <= 2
        else { throw ActivityError.invalidSnapshot }

        // Keep room for ActivityKit and APNs metadata. Portraits are extension resources.
        let encoder = JSONEncoder()
        let payloadSize = try encoder.encode(attributes).count + encoder.encode(state).count
        guard payloadSize <= 3_584 else { throw ActivityError.oversized }
        return state
    }
}

private enum ActivityError: LocalizedError {
    case disabled, alreadyStarted, notFound, busy, invalidSnapshot, oldSnapshot, oversized

    var errorDescription: String? {
        switch self {
        case .disabled: return "iOS has disabled Live Activities for RoundX."
        case .alreadyStarted: return "This fight already has a Live Activity."
        case .notFound: return "The Live Activity is no longer active."
        case .busy: return "Another update for this fight is in progress."
        case .invalidSnapshot: return "The fight snapshot is invalid for this activity."
        case .oldSnapshot: return "A more recent snapshot is already visible."
        case .oversized: return "The fight snapshot exceeds the Live Activity payload budget."
        }
    }
}
