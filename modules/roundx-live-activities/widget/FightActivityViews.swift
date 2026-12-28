import SwiftUI
import UIKit

struct FightPresentation {
    let attributes: FightActivityAttributes
    let state: FightActivityAttributes.ContentState
    let isStale: Bool
    let spanish: Bool

    var left: FightActivityAttributes.Fighter { state.bout?.left ?? attributes.left }
    var right: FightActivityAttributes.Fighter { state.bout?.right ?? attributes.right }
    var totalRounds: Int? { state.bout?.totalRounds ?? attributes.totalRounds }
    var usesFullPortraits: Bool {
        left.fullPortrait && right.fullPortrait && left.portrait?.isStanding == true && right.portrait?.isStanding == true
    }
    var winner: FightActivityAttributes.CompletedBout.Winner? {
        guard state.phase == .finished else { return nil }
        return state.result?.winningCorner(leftName: left.name, rightName: right.name)
    }

    var isLive: Bool { state.phase.hasClock && !isStale }
    var phaseLabel: String {
        if isStale { return spanish ? "Sin actualizar" : "Update pending" }
        switch state.phase {
        case .upcoming: return spanish ? "Próximo" : "Up next"
        case .live, .intermission, .paused: return "Live"
        case .finished: return "Final"
        }
    }

    var clockPlaceholder: String {
        if isStale || state.phase.hasClock { return "—:—" }
        return state.phase == .finished ? "FINAL" : "VS"
    }

    func resultRound(_ round: Int) -> String {
        spanish ? "Asalto \(round)" : "Round \(round)"
    }

    var resultCaption: String? {
        guard state.phase == .finished, let result = state.result else { return nil }
        return Self.resultCaption(method: result.method, round: result.round, outcome: result.outcome, spanish: spanish)
    }

    static func resultCaption(method: String?, round: Int?, outcome: FightActivityAttributes.Result.Outcome?, spanish: Bool) -> String? {
        let label: String?
        switch outcome {
        case .draw: label = spanish ? "Empate" : "Draw"
        case .noContest: label = "NC"
        case nil: label = method.flatMap(Self.shortMethod)
        }
        let detail = [label, round.map { "R\($0)" }].compactMap { $0 }.joined(separator: " · ")
        return detail.isEmpty ? nil : detail
    }

    var roundDescription: String {
        switch (state.round, totalRounds) {
        case let (round?, total?):
            return spanish ? "Asalto \(round) de \(total)" : "Round \(round) of \(total)"
        case let (round?, nil): return resultRound(round)
        case let (nil, total?):
            return spanish ? "\(total) asaltos previstos" : "\(total) scheduled rounds"
        default: return ""
        }
    }

    static func shortMethod(_ method: String) -> String? {
        let label = method.trimmingCharacters(in: .whitespacesAndNewlines)
        switch label.uppercased() {
        case "": return nil
        case "SD", "S-DEC", "SPLIT DECISION", "DECISION SPLIT", "DECISIÓN DIVIDIDA": return "SD"
        case "UD", "U-DEC", "UNANIMOUS DECISION", "DECISION UNANIMOUS", "DECISIÓN UNÁNIME": return "UD"
        case "MD", "M-DEC", "MAJORITY DECISION", "DECISION MAJORITY", "DECISIÓN MAYORITARIA": return "MD"
        case "SUB", "SUBMISSION", "SUMISIÓN": return "SUB"
        case "KO", "KNOCKOUT", "NOCAUT": return "KO"
        case "TKO", "TECHNICAL KNOCKOUT", "NOCAUT TÉCNICO": return "TKO"
        default: return label
        }
    }
}

struct FightClock: View {
    let fight: FightPresentation
    let size: CGFloat
    let width: CGFloat
    var weight: Font.Weight = .semibold

    var body: some View {
        Group {
            if fight.state.phase.hasClock, !fight.isStale || fight.state.bout != nil, let clock = fight.state.clock {
                if let countdown = fight.state.countdown {
                    Text(timerInterval: countdown, countsDown: true, showsHours: false)
                        .multilineTextAlignment(.center)
                } else {
                    let seconds = max(0, clock.remainingSeconds)
                    Text(String(format: "%d:%02d", seconds / 60, seconds % 60))
                }
            } else {
                Text(fight.clockPlaceholder)
            }
        }
        .font(.system(size: size, weight: weight))
        .monospacedDigit()
        .tracking(size >= 28 ? -1.6 : -0.3)
        .lineLimit(1)
        .minimumScaleFactor(0.75)
        .frame(width: width)
    }
}

struct FightPalette {
    let surface: Color
    let ink: Color
    let muted: Color
    let rule: Color
    let live: Color
    let winner: Color
    let interruptedClock: Color
    let left: Color
    let right: Color
    let leftPanel: Color
    let rightPanel: Color

    init(island: Bool, appearance: FightActivityAttributes.Appearance?) {
        // The foreground and opaque surface always use the same appearance.
        func color(_ light: UInt32, _ dark: UInt32) -> Color {
            if island { return Color(uiColor: UIColor(rgb: dark)) }
            if let appearance {
                return Color(uiColor: UIColor(rgb: appearance == .dark ? dark : light))
            }
            return Color(uiColor: UIColor { traits in
                UIColor(rgb: traits.userInterfaceStyle == .dark ? dark : light)
            })
        }

        surface = color(0xFFFFFF, 0x000000)
        ink = color(0x000000, 0xFFFFFF)
        muted = color(0x535A66, 0xB5BAC3)
        rule = color(0xD8DCE2, 0x353942)
        live = color(0x146238, 0x92F7B7)
        winner = color(0x00712D, 0x50FA86)
        interruptedClock = color(0xA44600, 0xFFAA55)
        left = color(0xB62536, 0xFF737B)
        right = color(0x235DB2, 0x7CAFFF)
        leftPanel = color(0xF6E5E7, 0x51242A)
        rightPanel = color(0xE5ECF6, 0x20395F)
    }
}

private extension UIColor {
    convenience init(rgb: UInt32) {
        self.init(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                  blue: CGFloat(rgb & 255) / 255, alpha: 1)
    }
}

struct LockScreenFight: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 3) {
            HStack(spacing: 8) {
                EventName(fight: fight, palette: palette, size: 11)
                Spacer(minLength: 8)
                PhaseMark(fight: fight, palette: palette)
            }
            CornerMatchup(fight: fight, palette: palette)
            FightMetrics(fight: fight, palette: palette, rowSpacing: 3)
            ScheduleLine(fight: fight, palette: palette)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 8)
        .frame(maxWidth: .infinity)
    }
}

struct EventName: View {
    let fight: FightPresentation
    let palette: FightPalette
    var size: CGFloat = 12

    var body: some View {
        Text(fight.attributes.isDemo ? "\(fight.attributes.event) · Demo" : fight.attributes.event)
            .font(.system(size: size, weight: .semibold))
            .foregroundStyle(palette.ink)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
    }
}

struct PhaseMark: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        HStack(spacing: 5) {
            Circle()
                .fill(fight.isLive ? palette.live : palette.muted)
                .frame(width: 5, height: 5)
                .accessibilityHidden(true)
            Text(fight.phaseLabel)
                .font(.system(size: 11, weight: .semibold))
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .foregroundStyle(fight.isLive ? palette.live : palette.muted)
        .layoutPriority(1)
    }
}

struct ClockDisplay: View {
    let fight: FightPresentation
    let palette: FightPalette
    let size: CGFloat
    let width: CGFloat

    var body: some View {
        FightClock(fight: fight, size: fight.state.phase == .finished ? size * 0.68 : size,
                   width: width, weight: size >= 22 ? .bold : .semibold)
            .foregroundStyle(fight.state.phase == .paused && fight.state.awaitingDecision != true
                             ? palette.interruptedClock : palette.ink)
    }
}

struct RoundProgress: View {
    let fight: FightPresentation
    let palette: FightPalette
    var compact = false

    var body: some View {
        if let count = fight.totalRounds ?? fight.state.round, (1...5).contains(count) {
            HStack(spacing: compact ? 2 : 3) {
                ForEach(1...count, id: \.self) { round in
                    Capsule().fill(color(round))
                        .frame(width: segmentWidth(round), height: compact ? 4 : 3)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(fight.roundDescription)
        }
    }

    private func segmentWidth(_ round: Int) -> CGFloat {
        let active = round == fight.state.round && fight.state.phase != .finished
        return compact ? (active ? 8 : 4) : (active ? 11 : 6)
    }

    private func color(_ round: Int) -> Color {
        guard let current = fight.state.round, round <= current else { return palette.rule }
        if round == current, fight.state.phase != .finished {
            return fight.isStale ? palette.muted : palette.live
        }
        return palette.live.opacity(0.52)
    }
}

private struct FighterPortrait: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color
    let width: CGFloat
    let height: CGFloat

    var body: some View {
        Group {
            if let asset = fighter.portrait?.assetName {
                Image(asset)
                    .resizable()
                    .scaledToFit()
                    .frame(width: max(width, height * 1.47), height: height)
            } else {
                Text(fighter.code)
                    .font(.system(size: min(20, height * 0.32), weight: .bold))
                    .foregroundStyle(color)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .padding(.horizontal, 3)
                    .frame(width: width, height: height)
            }
        }
        .frame(width: width, height: height)
        .clipped()
        .accessibilityHidden(true)
    }
}

struct CornerMatchup: View {
    let fight: FightPresentation
    let palette: FightPalette
    var island = false

    var body: some View {
        HStack(spacing: 8) {
            tile(fight.left, color: palette.left, panel: palette.leftPanel, won: fight.winner == .left)
            VStack(spacing: fight.state.phase == .finished ? 2 : 3) {
                if fight.resultCaption != nil || fight.winner != nil { resultIndicator }
                ClockDisplay(fight: fight, palette: palette, size: 23, width: 58)
                RoundProgress(fight: fight, palette: palette)
            }
            tile(fight.right, color: palette.right, panel: palette.rightPanel, won: fight.winner == .right, mirrored: true)
        }
    }

    private var resultIndicator: some View {
        HStack(spacing: 2) {
            if fight.winner == .left { Image(systemName: "arrow.left") }
            if let caption = fight.resultCaption { Text(caption).lineLimit(1).minimumScaleFactor(0.82) }
            if fight.winner == .right { Image(systemName: "arrow.right") }
        }
        .font(.system(size: 9, weight: .bold))
        .foregroundStyle(fight.winner == nil ? palette.muted : palette.winner)
        .frame(width: 58)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(resultAccessibilityLabel)
    }

    private var resultAccessibilityLabel: String {
        let outcome: String?
        switch fight.winner {
        case .left: outcome = fight.spanish ? "Ganó \(fight.left.name)" : "\(fight.left.name) won"
        case .right: outcome = fight.spanish ? "Ganó \(fight.right.name)" : "\(fight.right.name) won"
        case nil: outcome = fight.state.result?.outcome == .noContest ? (fight.spanish ? "Sin resultado" : "No contest") : nil
        }
        return [outcome, fight.resultCaption].compactMap { $0 }.joined(separator: ", ")
    }

    private func tile(
        _ fighter: FightActivityAttributes.Fighter, color: Color, panel: Color, won: Bool, mirrored: Bool = false
    ) -> some View {
        let large = fight.usesFullPortraits
        let height: CGFloat = large ? (island ? 55 : 49) : 39
        let portraitWidth: CGFloat = large ? 56 : 38
        let portrait = FighterPortrait(fighter: fighter, color: color, width: portraitWidth, height: height)
        let textInset: CGFloat = island ? 6 : 9

        return HStack(spacing: 3) {
            if mirrored { portrait }
            VStack(alignment: mirrored ? .trailing : .leading, spacing: 2) {
                ViewThatFits(in: .horizontal) {
                    Text(fighter.name).fixedSize(horizontal: true, vertical: false)
                    Text(fighter.shortName).minimumScaleFactor(0.74)
                }
                .font(.system(size: island ? 11.5 : 12.5, weight: .bold))
                .foregroundStyle(won ? palette.winner : palette.ink)
                .lineLimit(1)
                .accessibilityLabel(fighter.name)

                Text(fighter.record)
                    .font(.system(size: 10, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(palette.muted)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
            }
            .frame(maxWidth: .infinity, alignment: mirrored ? .trailing : .leading)
            if !mirrored { portrait }
        }
        .padding(.leading, mirrored ? 2 : textInset)
        .padding(.trailing, mirrored ? textInset : 2)
        .frame(height: height)
        .background(panel, in: .rect(cornerRadius: 9))
        .clipShape(.rect(cornerRadius: 9))
        .accessibilityElement(children: .combine)
    }
}

struct FightMetrics: View {
    let fight: FightPresentation
    let palette: FightPalette
    var rowSpacing: CGFloat = 1

    var body: some View {
        VStack(spacing: rowSpacing) {
            metric(fight.spanish ? "Golpes significativos" : "Sig. strikes", \.significant)
            metric(fight.spanish ? "Derribos" : "Takedowns", \.takedowns)
            metric("Knockdowns", \.knockdowns)
        }
    }

    private func metric(
        _ name: String, _ stat: KeyPath<FightActivityAttributes.FightStats, Int?>
    ) -> some View {
        let left = fight.state.left?[keyPath: stat]
        let right = fight.state.right?[keyPath: stat]
        let scale = Double(max(1, left ?? 0, right ?? 0))

        return HStack(spacing: 5) {
            value(left, color: palette.left, alignment: .leading)
            bar(left, color: palette.left, scale: scale, alignment: .trailing)
            Text(name)
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(palette.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .frame(width: 103)
            bar(right, color: palette.right, scale: scale, alignment: .leading)
            value(right, color: palette.right, alignment: .trailing)
        }
        .frame(height: 13)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(name)
        .accessibilityValue("\(fight.left.shortName) \(left?.formatted() ?? "—"), \(fight.right.shortName) \(right?.formatted() ?? "—")")
    }

    private func value(_ value: Int?, color: Color, alignment: Alignment) -> some View {
        Text(value?.formatted() ?? "—")
            .font(.system(size: 11, weight: .bold))
            .monospacedDigit()
            .foregroundStyle(value == nil ? palette.muted : color)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .frame(width: 25, alignment: alignment)
    }

    private func bar(_ value: Int?, color: Color, scale: Double, alignment: Alignment) -> some View {
        GeometryReader { geometry in
            Capsule().fill(color.opacity(0.18))
                .overlay(alignment: alignment) {
                    Capsule().fill(color)
                        .frame(width: geometry.size.width * Double(max(0, value ?? 0)) / scale)
                }
        }
        .frame(height: 3)
        .accessibilityHidden(true)
    }
}

private struct ScheduleLine: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        if fight.state.lastBout != nil || fight.state.nextBout != nil {
            VStack(spacing: 2) {
                Rectangle().fill(palette.rule).frame(height: 1).accessibilityHidden(true)
                HStack(alignment: .top, spacing: 12) {
                    if let last = fight.state.lastBout {
                        lastResult(last)
                    } else if fight.state.nextBout != nil {
                        Spacer(minLength: 0).frame(maxWidth: .infinity)
                    }
                    if let next = fight.state.nextBout {
                        entry(fight.spanish ? "Próximo combate" : "Up next",
                              Text("\(next.leftName) / \(next.rightName)"), upcoming: true)
                    }
                }
            }
        }
    }

    private func lastResult(_ last: FightActivityAttributes.CompletedBout) -> some View {
        let title = fight.spanish ? "Último resultado" : "Last result"
        let caption = FightPresentation.resultCaption(method: last.method, round: last.round, outcome: last.outcome, spanish: fight.spanish)
        let heading = [title, caption].compactMap { $0 }.joined(separator: " · ")
        let winner = last.outcome == nil ? last.winner : nil
        let left = Text(last.leftName).foregroundColor(resultColor(.left, winner: winner))
        let right = Text(last.rightName).foregroundColor(resultColor(.right, winner: winner))
        let names = Text("\(left) / \(right)")

        return entry(heading, names)
            .accessibilityValue(winner.map { winner in
                let name = winner == .left ? last.leftName : last.rightName
                return fight.spanish ? "Ganó \(name)" : "\(name) won"
            } ?? "")
    }

    private func resultColor(
        _ corner: FightActivityAttributes.CompletedBout.Winner,
        winner: FightActivityAttributes.CompletedBout.Winner?
    ) -> Color {
        guard let winner else { return palette.ink }
        return winner == corner ? palette.winner : palette.ink.opacity(0.68)
    }

    private func entry(_ title: String, _ value: Text, upcoming: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(title)
                .font(.system(size: 9, weight: .medium))
                .foregroundStyle(upcoming ? palette.live : palette.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
            value
                .font(.system(size: 11, weight: .semibold))
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}
