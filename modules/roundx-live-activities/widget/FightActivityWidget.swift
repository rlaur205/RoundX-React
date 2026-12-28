import ActivityKit
import SwiftUI
import WidgetKit

@main
struct FightActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FightActivityAttributes.self) { context in
            ActivityPresentation(context: context) { fight, palette in
                LockScreenFight(fight: fight, palette: palette)
                    .background(palette.surface)
                    .activityBackgroundTint(palette.surface)
                    .activitySystemActionForegroundColor(palette.ink)
                    .widgetURL(fight.attributes.url(for: fight.state))
            }
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        EventName(fight: fight, palette: palette)
                            .padding(.leading, 6)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        PhaseMark(fight: fight, palette: palette)
                            .padding(.trailing, 6)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        VStack(spacing: 6) {
                            CornerMatchup(fight: fight, palette: palette, island: true)
                            FightMetrics(fight: fight, palette: palette)
                        }
                        .padding(.horizontal, 9)
                        .padding(.top, 4)
                        .padding(.bottom, 6)
                    }
                }
            } compactLeading: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    RoundProgress(fight: fight, palette: palette, compact: true)
                }
            } compactTrailing: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    ClockDisplay(fight: fight, palette: palette, size: 14, width: 34)
                }
            } minimal: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    VStack(spacing: 3) {
                        ClockDisplay(fight: fight, palette: palette, size: 12, width: 30)
                        RoundProgress(fight: fight, palette: palette, compact: true)
                    }
                    .accessibilityElement(children: .combine)
                    .accessibilityHint(fight.phaseLabel)
                }
            }
            .widgetURL(context.attributes.url(for: context.state))
        }
    }
}

private struct ActivityPresentation<Content: View>: View {
    @Environment(\.locale) private var locale
    @Environment(\.isLuminanceReduced) private var isLuminanceReduced
    let context: ActivityViewContext<FightActivityAttributes>
    var island = false
    @ViewBuilder let content: (FightPresentation, FightPalette) -> Content

    var body: some View {
        let fight = FightPresentation(
            attributes: context.attributes, state: context.state, isStale: context.isStale,
            spanish: locale.language.languageCode?.identifier == "es"
        )
        let appearance = isLuminanceReduced ? .dark : context.state.appearance
        let palette = FightPalette(island: island, appearance: appearance)
        content(fight, palette)
            .foregroundStyle(palette.ink)
            .environment(\.layoutDirection, .leftToRight)
            .dynamicTypeSize(...DynamicTypeSize.large)
    }
}
