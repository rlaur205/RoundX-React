import ActivityKit
import SwiftUI
import WidgetKit

@main
struct FightActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FightActivityAttributes.self) { context in
            ActivityPresentation(context: context) { fight, palette in
                LockScreenFight(fight: fight, palette: palette)
                    .activityBackgroundTint(palette.surface)
                    .activitySystemActionForegroundColor(palette.ink)
                    .widgetURL(fight.attributes.url)
            }
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        FightEvent(fight: fight, palette: palette)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        FightStatus(fight: fight, palette: palette)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        FightStage(fight: fight, palette: palette, island: true)
                            .padding(.bottom, 6)
                    }
                }
            } compactLeading: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    CompactFightLead(fight: fight, palette: palette)
                }
            } compactTrailing: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    ViewThatFits(in: .horizontal) {
                        FightClock(fight: fight, size: 16, width: 38)
                        FightClock(fight: fight, size: 12, width: 27)
                    }
                    .foregroundStyle(palette.ink)
                }
            } minimal: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    VStack(spacing: 2) {
                        FightClock(fight: fight, size: 13, width: 32)
                            .foregroundStyle(palette.ink)
                        RoundMarks(fight: fight, palette: palette, style: .minimal)
                    }
                    .accessibilityElement(children: .combine)
                    .accessibilityHint(fight.phaseLabel)
                }
            }
            .widgetURL(context.attributes.url)
        }
    }
}

private struct ActivityPresentation<Content: View>: View {
    @Environment(\.colorScheme) private var scheme
    @Environment(\.locale) private var locale
    let context: ActivityViewContext<FightActivityAttributes>
    var island = false
    @ViewBuilder let content: (FightPresentation, FightPalette) -> Content

    var body: some View {
        let fight = FightPresentation(
            attributes: context.attributes, state: context.state, isStale: context.isStale,
            spanish: locale.language.languageCode?.identifier == "es"
        )
        content(fight, FightPalette(dark: scheme == .dark, island: island))
            .environment(\.layoutDirection, .leftToRight)
            .dynamicTypeSize(...DynamicTypeSize.large)
    }
}

private struct CompactFightLead: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        if fight.isLive {
            if fight.attributes.totalRounds != nil || fight.state.round != nil {
                ViewThatFits(in: .horizontal) {
                    RoundMarks(fight: fight, palette: palette, style: .compact)
                    RoundMarks(fight: fight, palette: palette, style: .minimal)
                }
            } else {
                FightStatus(fight: fight, palette: palette, compact: true)
            }
        } else {
            Text(status)
                .font(.system(size: 9, weight: .semibold))
                .foregroundStyle(palette.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .accessibilityLabel(fight.phaseLabel)
        }
    }

    private var status: String {
        if fight.isStale { return "…" }
        switch fight.state.phase {
        case .intermission: return fight.spanish ? "Pausa" : "Break"
        case .upcoming: return fight.spanish ? "Próx." : "Next"
        case .finished, .live: return fight.phaseLabel
        }
    }
}
