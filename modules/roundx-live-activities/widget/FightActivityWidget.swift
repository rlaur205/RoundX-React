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
                        IslandCode(fighter: fight.attributes.left, color: palette.left)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        IslandCode(fighter: fight.attributes.right, color: palette.right)
                    }
                }
                DynamicIslandExpandedRegion(.center) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        FightClock(fight: fight, size: 28, width: 92)
                            .foregroundStyle(palette.ink)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    ActivityPresentation(context: context, island: true) { fight, palette in
                        HStack(spacing: 5) {
                            IslandFighter(fighter: fight.attributes.left, color: palette.left, palette: palette)
                            VStack(spacing: 2) {
                                RoundSegments(fight: fight, palette: palette)
                                if fight.attributes.isDemo || fight.isStale || fight.state.phase != .live {
                                    Text(fight.attributes.isDemo ? "\(fight.phaseLabel) · DEMO" : fight.phaseLabel)
                                        .font(.system(size: 8, weight: .bold, design: .monospaced))
                                        .lineLimit(1)
                                        .foregroundStyle(palette.muted)
                                }
                                FightStatGrid(fight: fight, palette: palette, compact: true)
                            }
                            .frame(width: 94)
                            IslandFighter(fighter: fight.attributes.right, color: palette.right, palette: palette)
                        }
                        .environment(\.layoutDirection, .leftToRight)
                    }
                }
            } compactLeading: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    HStack(spacing: 4) {
                        Capsule().fill(palette.left).frame(width: 3, height: 12).accessibilityHidden(true)
                        Text(compactStatus(fight))
                            .font(.system(size: 10, weight: .bold, design: .monospaced))
                            .lineLimit(1)
                            .minimumScaleFactor(0.75)
                            .foregroundStyle(palette.left)
                    }
                }
            } compactTrailing: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    FightClock(fight: fight, size: 16, width: 39)
                        .foregroundStyle(palette.ink)
                }
            } minimal: {
                ActivityPresentation(context: context, island: true) { fight, palette in
                    VStack(spacing: 0) {
                        Text(fight.state.round.map { "R\($0)" } ?? "RX")
                            .font(.system(size: 8, weight: .heavy, design: .monospaced))
                            .foregroundStyle(palette.left)
                        FightClock(fight: fight, size: 13, width: 32)
                            .foregroundStyle(palette.ink)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
            .widgetURL(context.attributes.url)
        }
    }

    private func compactStatus(_ fight: FightPresentation) -> String {
        if fight.isStale { return "…" }
        switch fight.state.phase {
        case .upcoming: return fight.spanish ? "PRÓX." : "NEXT"
        case .live: return fight.shortRound
        case .intermission: return fight.spanish ? "PAUSA" : "BREAK"
        case .finished: return "FINAL"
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
    }
}

private struct IslandCode: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color

    var body: some View {
        Text(fighter.code)
            .font(.system(size: 11, weight: .heavy, design: .monospaced))
            .tracking(1.1)
            .foregroundStyle(color)
            .accessibilityHidden(true)
    }
}

private struct IslandFighter: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 1) {
            FightPortrait(fighter: fighter, color: color, width: 64)
            Text(fighter.shortName)
                .font(.system(size: 12, weight: .black).width(.condensed))
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .foregroundStyle(palette.ink)
        }
        .frame(maxWidth: .infinity)
    }
}
