#if DEBUG
import ActivityKit
import SwiftUI
import UIKit
import WidgetKit

struct FightActivityPreviews: PreviewProvider {
    private struct Demo: Decodable {
        let full: FightActivityAttributes
        let compact: FightActivityAttributes
        let snapshot: FightActivityAttributes.ContentState
    }

    private static let demo: Demo = {
        guard let asset = NSDataAsset(name: "Demo"),
              let fixture = try? JSONDecoder().decode(Demo.self, from: asset.data)
        else { preconditionFailure("The Live Activity preview fixture is missing.") }
        return fixture
    }()

    static var previews: some View {
        Group {
            presentations(.light)
            presentations(.dark)
        }
    }

    private static func presentations(_ theme: ColorScheme) -> some View {
        Group {
            render(.content, "Lock Screen", theme)
            render(.content, "Lock Screen · Compact portraits", theme, compactPortraits: true)
            render(.dynamicIsland(.expanded), "Expanded", theme)
            render(.dynamicIsland(.compact), "Compact", theme)
            render(.dynamicIsland(.minimal), "Minimal", theme)
        }
    }

    private static func render(
        _ kind: ActivityPreviewViewKind, _ name: String, _ theme: ColorScheme, compactPortraits: Bool = false
    ) -> some View {
        let attributes = compactPortraits ? demo.compact : demo.full
        return attributes.previewContext(demo.snapshot, viewKind: kind)
            .environment(\.locale, Locale(identifier: "es"))
            .environment(\.colorScheme, theme)
            .previewDisplayName("Duelo · \(name) · \(theme == .dark ? "Dark" : "Light")")
    }
}
#endif
