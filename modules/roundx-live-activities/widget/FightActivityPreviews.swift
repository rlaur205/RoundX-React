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
            presentations(scheme: .light)
            presentations(scheme: .dark)
        }
    }

    private static func presentations(scheme: ColorScheme) -> some View {
        Group {
            render(.content, "Bloqueo", scheme: scheme)
            render(.content, "Bloqueo · Retratos compactos", compactPortraits: true, scheme: scheme)
            render(.dynamicIsland(.expanded), "Isla expandida", scheme: scheme)
            render(.dynamicIsland(.expanded), "Isla expandida · Retratos compactos", compactPortraits: true, scheme: scheme)
            render(.dynamicIsland(.compact), "Isla compacta", scheme: scheme)
            render(.dynamicIsland(.minimal), "Isla mínima", scheme: scheme)
        }
    }

    private static func render(
        _ kind: ActivityPreviewViewKind, _ name: String,
        compactPortraits: Bool = false, scheme: ColorScheme = .light
    ) -> some View {
        let fixture = compactPortraits ? demo.compact : demo.full
        let label = scheme == .dark ? "Oscuro" : "Claro"
        return fixture.previewContext(demo.snapshot, viewKind: kind)
            .environment(\.locale, Locale(identifier: "es"))
            .environment(\.colorScheme, scheme)
            .previewDisplayName("Esquinas · \(label) · \(name)")
    }
}
#endif
