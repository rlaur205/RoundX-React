import ActivityKit
import Foundation

struct FightActivityAttributes: ActivityAttributes {
    enum Portrait: String, Codable, Hashable {
        case moreno, johnson, topuria, makhachev, evloev

        // Activities started by an earlier build can still decode the retired fixture.
        var assetName: String? { self == .evloev ? nil : rawValue.capitalized }
        var isStanding: Bool { self == .moreno || self == .johnson }
    }

    struct Fighter: Codable, Hashable {
        let name: String
        let shortName: String
        let code: String
        let record: String
        let portrait: Portrait?
        let fullPortrait: Bool
    }

    struct FightStats: Codable, Hashable {
        let significant: Int?
        let total: Int?
        let takedowns: Int?
        let knockdowns: Int?
    }

    struct Result: Codable, Hashable {
        enum Outcome: String, Codable, Hashable { case draw, noContest }

        let name: String?
        var winner: CompletedBout.Winner? = nil
        var outcome: Outcome? = nil
        let method: String?
        let round: Int?

        func winningCorner(leftName: String, rightName: String) -> CompletedBout.Winner? {
            guard outcome == nil else { return nil }
            if let winner { return winner }
            if name == leftName { return .left }
            if name == rightName { return .right }
            return nil
        }
    }

    struct Matchup: Codable, Hashable {
        let leftName: String
        let rightName: String
    }

    struct CompletedBout: Codable, Hashable {
        enum Winner: String, Codable, Hashable { case left, right }

        let leftName: String
        let rightName: String
        let winner: Winner?
        let method: String?
        let round: Int?
        var outcome: Result.Outcome? = nil
    }

    enum Phase: String, Codable, Hashable {
        case upcoming, live, intermission, paused, finished

        var hasClock: Bool { self == .live || self == .intermission || self == .paused }
    }

    struct Clock: Codable, Hashable {
        let remainingSeconds: Int
        let running: Bool
        var sampledAtMs: Int64? = nil
    }

    struct EventBout: Codable, Hashable {
        let id: String
        // Confirmed order of appearance in the event, independent of changes to the printed card.
        let order: Int
        let totalRounds: Int
        let roundDurationSeconds: Int
        let left: Fighter
        let right: Fighter
    }

    enum Appearance: String, Codable, Hashable { case light, dark }

    struct ContentState: Codable, Hashable {
        let phase: Phase
        let round: Int?
        var clock: Clock?
        let sampledAtMs: Int64
        let staleAtMs: Int64?
        var left: FightStats?
        var right: FightStats?
        var lastBout: CompletedBout?
        var nextBout: Matchup?
        var result: Result?
        var appearance: Appearance? = nil
        var bout: EventBout? = nil
        var awaitingDecision: Bool? = nil

        var sampleDate: Date { Date(timeIntervalSince1970: Double(sampledAtMs) / 1_000) }
        var staleDate: Date? {
            staleAtMs.map { Date(timeIntervalSince1970: Double($0) / 1_000) }
        }

        var countdown: ClosedRange<Date>? {
            guard (phase == .live || (bout == nil && phase == .intermission)),
                  let clock, clock.running, clock.remainingSeconds > 0 else { return nil }
            let start = clock.sampledAtMs.map { Date(timeIntervalSince1970: Double($0) / 1_000) } ?? sampleDate
            return start...start.addingTimeInterval(Double(clock.remainingSeconds))
        }

        var content: ActivityContent<Self> {
            ActivityContent(state: self, staleDate: staleDate, relevanceScore: phase.hasClock ? 100 : 10)
        }
    }

    let fightId: String
    let event: String
    var eventId: String? = nil
    let totalRounds: Int?
    let left: Fighter
    let right: Fighter
    let isDemo: Bool

    var allowsParallelLabActivity: Bool {
        #if DEBUG
        return isDemo
        #else
        return false
        #endif
    }

    func matchesEvent(_ other: Self) -> Bool {
        let id = eventId?.trimmingCharacters(in: .whitespacesAndNewlines)
        let otherId = other.eventId?.trimmingCharacters(in: .whitespacesAndNewlines)
        if let id, let otherId, !id.isEmpty, !otherId.isEmpty {
            return id == otherId
        }
        // Older activities only carry the displayed event name.
        let name = event.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        let otherName = other.event.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        return !name.isEmpty && name.compare(otherName, options: [.caseInsensitive, .diacriticInsensitive]) == .orderedSame
    }

    var activityKey: String {
        let id = eventId?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return id.isEmpty ? fightId : id
    }

    func url(for state: ContentState) -> URL? {
        var components = URLComponents()
        components.scheme = "mmalive"
        components.host = ""
        if isDemo {
            components.path = "/live-activity-lab"
        } else if state.bout != nil {
            components.path = "/event/\(activityKey)"
        } else {
            components.path = "/fight/\(fightId)"
        }
        return components.url
    }
}
