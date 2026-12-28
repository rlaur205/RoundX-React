import ActivityKit
import Foundation

struct FightActivityAttributes: ActivityAttributes {
    enum Portrait: String, Codable, Hashable {
        case topuria, evloev

        var assetName: String { rawValue.capitalized }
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
        let name: String
        let method: String?
        let round: Int?
    }

    enum Phase: String, Codable, Hashable {
        case upcoming, live, intermission, finished

        var hasClock: Bool { self == .live || self == .intermission }
    }

    struct Clock: Codable, Hashable {
        let remainingSeconds: Int
        let running: Bool
    }

    struct ContentState: Codable, Hashable {
        let phase: Phase
        let round: Int?
        let clock: Clock?
        let sampledAtMs: Int64
        let staleAtMs: Int64?
        let left: FightStats?
        let right: FightStats?
        let previous: [Result]
        let result: Result?

        var sampleDate: Date { Date(timeIntervalSince1970: Double(sampledAtMs) / 1_000) }
        var staleDate: Date? {
            staleAtMs.map { Date(timeIntervalSince1970: Double($0) / 1_000) }
        }

        var countdown: ClosedRange<Date>? {
            guard phase.hasClock, let clock, clock.running, clock.remainingSeconds > 0 else { return nil }
            return sampleDate...sampleDate.addingTimeInterval(Double(clock.remainingSeconds))
        }

        var content: ActivityContent<Self> {
            ActivityContent(state: self, staleDate: staleDate, relevanceScore: phase.hasClock ? 100 : 10)
        }
    }

    let fightId: String
    let event: String
    let totalRounds: Int?
    let left: Fighter
    let right: Fighter
    let isDemo: Bool

    var usesFullPortraits: Bool {
        left.fullPortrait && right.fullPortrait && left.portrait != nil && right.portrait != nil
    }

    var url: URL? {
        var components = URLComponents()
        components.scheme = "mmalive"
        components.host = ""
        components.path = isDemo ? "/live-activity-lab" : "/fight/\(fightId)"
        return components.url
    }
}
