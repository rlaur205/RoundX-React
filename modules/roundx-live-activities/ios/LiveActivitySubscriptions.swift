import ActivityKit
import Foundation
import Security

@MainActor
final class LiveActivitySubscriptions {
    typealias LiveActivity = Activity<FightActivityAttributes>

    static let shared = LiveActivitySubscriptions()
    private let endpointsKey = "roundx.liveActivities.subscriptionEndpoints"
    private let versionKey = "roundx.liveActivities.subscriptionVersion"
    private var observers: [String: Task<Void, Never>] = [:]
    private var stateObservers: [String: Task<Void, Never>] = [:]
    private var uploads: [String: Task<Void, Never>] = [:]
    private var confirmed: [String: Data] = [:]
    private var blocked: [String: Data] = [:]
    private var endpoints: [String: String] = [:]
    private let session = URLSession(configuration: .ephemeral, delegate: NoRedirects(), delegateQueue: nil)

    private init() {
        endpoints = UserDefaults.standard.dictionary(forKey: endpointsKey) as? [String: String] ?? [:]
    }

    static func endpoint(_ raw: String, eventID: String) -> URL? {
        guard eventID.range(of: #"^[a-z0-9][a-z0-9-]{0,119}$"#, options: .regularExpression) != nil,
              let parts = URLComponents(string: raw), parts.scheme == "https", parts.host != nil,
              parts.user == nil, parts.password == nil, parts.query == nil, parts.fragment == nil,
              parts.path == "/v1/live-activities/\(eventID)/subscription"
        else { return nil }
        return parts.url
    }

    func observe(_ activity: LiveActivity, endpoint: URL) {
        let id = activity.id
        for (oldID, oldURL) in Array(endpoints) where oldID != id && oldURL == endpoint.absoluteString {
            forget(oldID)
        }
        endpoints[id] = endpoint.absoluteString
        persist()
        attach(activity)
    }

    func resume() {
        let active = LiveActivity.activities.filter { $0.activityState == .active || $0.activityState == .stale }
        let ids = Set(active.map(\.id))
        for activity in active where isRemote(activity) {
            confirmed.removeValue(forKey: activity.id)
            blocked.removeValue(forKey: activity.id)
            attach(activity)
        }
        for id in endpoints.keys.filter({ !ids.contains($0) }) { stop(id) }
    }

    func isRemote(_ activity: LiveActivity) -> Bool { endpoints[activity.id] != nil }

    func status(_ activity: LiveActivity) -> String {
        if confirmed[activity.id] != nil { return "registered" }
        if blocked[activity.id] != nil { return "unavailable" }
        return "pending"
    }

    private func attach(_ activity: LiveActivity) {
        let id = activity.id
        if observers[id] == nil {
            observers[id] = Task {
                for await token in activity.pushTokenUpdates {
                    guard !Task.isCancelled else { return }
                    submit(id, token: token)
                }
            }
            stateObservers[id] = Task {
                for await state in activity.activityStateUpdates {
                    guard !Task.isCancelled else { return }
                    if state == .ended || state == .dismissed {
                        stop(id)
                        return
                    }
                }
            }
        }
        if let token = activity.pushToken, uploads[id] == nil { submit(id, token: token) }
    }

    func stop(_ id: String) {
        guard endpoints[id] != nil else { return }
        if observers.removeValue(forKey: id) == nil, uploads[id] != nil { return }
        stateObservers.removeValue(forKey: id)?.cancel()
        confirmed.removeValue(forKey: id)
        blocked.removeValue(forKey: id)
        submit(id, token: nil)
    }

    private func submit(_ id: String, token: Data?) {
        guard let raw = endpoints[id], let url = URL(string: raw) else { return }
        if let token {
            guard observers[id] != nil, confirmed[id] != token, blocked[id] != token else { return }
            confirmed.removeValue(forKey: id)
            blocked.removeValue(forKey: id)
        }
        uploads[id]?.cancel()
        let now = Int64(Date().timeIntervalSince1970 * 1000)
        let defaults = UserDefaults.standard
        let version = max(now, Int64(defaults.integer(forKey: versionKey)) + 1)
        defaults.set(version, forKey: versionKey)
        let body = Registration(token: token?.map { String(format: "%02x", $0) }.joined(), version: version)

        uploads[id] = Task {
            var delay: UInt64 = 2
            while !Task.isCancelled {
                let status = await send(body, to: url)
                guard !Task.isCancelled else { return }
                if status == 200 || status == 410 || status == 400 || status == 401 || status == 404 {
                    uploads.removeValue(forKey: id)
                    if let token {
                        if status == 200 { confirmed[id] = token } else { blocked[id] = token }
                    } else {
                        forget(id)
                    }
                    return
                }
                try? await Task.sleep(nanoseconds: delay * 1_000_000_000)
                delay = min(delay * 2, 120)
            }
        }
    }

    private func send(_ body: Registration, to url: URL) async -> Int {
        guard let credential = Self.credential() else { return 0 }
        do {
            var request = URLRequest(url: url, timeoutInterval: 15)
            request.httpMethod = "PUT"
            request.setValue("Bearer \(credential)", forHTTPHeaderField: "Authorization")
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
            let (responseBody, response) = try await session.data(for: request)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 200, body.token != nil {
                struct Confirmation: Decodable { let registered: Bool }
                if try JSONDecoder().decode(Confirmation.self, from: responseBody).registered == false { return 409 }
            }
            return status
        } catch { return 0 }
    }

    private func forget(_ id: String) {
        observers.removeValue(forKey: id)?.cancel()
        stateObservers.removeValue(forKey: id)?.cancel()
        uploads.removeValue(forKey: id)?.cancel()
        confirmed.removeValue(forKey: id)
        blocked.removeValue(forKey: id)
        endpoints.removeValue(forKey: id)
        persist()
    }

    private func persist() { UserDefaults.standard.set(endpoints, forKey: endpointsKey) }

    private static func credential() -> String? {
        let account: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "com.roundx.liveActivities",
            kSecAttrAccount as String: "installation"
        ]
        var item: CFTypeRef?
        let read = account.merging([kSecReturnData as String: true]) { _, new in new }
        let status = SecItemCopyMatching(read as CFDictionary, &item)
        if status == errSecSuccess, let data = item as? Data {
            return data.map { String(format: "%02x", $0) }.joined()
        }
        guard status == errSecItemNotFound else { return nil }
        var bytes = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { return nil }
        let attrs = account.merging([
            kSecValueData as String: Data(bytes),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]) { _, new in new }
        guard SecItemAdd(attrs as CFDictionary, nil) == errSecSuccess else { return nil }
        return bytes.map { String(format: "%02x", $0) }.joined()
    }

    private struct Registration: Encodable {
        let token: String?
        let version: Int64
        private enum Key: CodingKey { case token, version }

        func encode(to encoder: Encoder) throws {
            var container = encoder.container(keyedBy: Key.self)
            try container.encode(token, forKey: .token)
            try container.encode(version, forKey: .version)
        }
    }
}

private final class NoRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(
        _ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void
    ) { completionHandler(nil) }
}
