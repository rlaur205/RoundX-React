#if DEBUG
import ActivityKit
import SwiftUI
import WidgetKit

struct FightActivityPreviews: PreviewProvider {
    private static let attributes = FightActivityAttributes(
        fightId: "roundx-demo", event: "UFC 320 · ROUNDX", totalRounds: 5,
        left: .init(name: "Ilia Topuria", shortName: "Topuria", code: "TOP", record: "16–0–0", portrait: .topuria, fullPortrait: true),
        right: .init(name: "Movsar Evloev", shortName: "Evloev", code: "EVL", record: "18–0–0", portrait: .evloev, fullPortrait: true),
        isDemo: true
    )

    private static let state = FightActivityAttributes.ContentState(
        phase: .live, round: 2, clock: .init(remainingSeconds: 167, running: false),
        sampledAtMs: 1, staleAtMs: nil,
        left: .init(significant: 46, total: 71, takedowns: 1, knockdowns: 1),
        right: .init(significant: 33, total: 54, takedowns: 3, knockdowns: 0),
        previous: [.init(name: "Tatiana Suarez", method: "SUB", round: 2), .init(name: "Arnold Allen", method: "DEC", round: 3)],
        result: nil
    )

    static var previews: some View {
        Group {
            layouts(.light)
            layouts(.dark)
        }
    }

    private static func layouts(_ theme: ColorScheme) -> some View {
        Group {
            render(.content, "Lock Screen", theme)
            render(.dynamicIsland(.compact), "Compact", theme)
            render(.dynamicIsland(.minimal), "Minimal", theme)
            render(.dynamicIsland(.expanded), "Expanded", theme)
        }
    }

    private static func render(_ kind: ActivityPreviewViewKind, _ name: String, _ theme: ColorScheme) -> some View {
        attributes.previewContext(state, viewKind: kind)
            .environment(\.locale, Locale(identifier: "es"))
            .environment(\.colorScheme, theme)
            .previewDisplayName("\(name) · \(theme == .dark ? "Dark" : "Light")")
    }
}
#endif
