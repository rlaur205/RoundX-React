import SwiftUI

struct FightPalette {
    let surface: Color
    let ink: Color
    let muted: Color
    let rule: Color
    let pending: Color
    let live: Color
    let complete: Color
    let left: Color
    let right: Color

    init(dark: Bool, island: Bool = false) {
        let onBlack = dark || island
        surface = Color(rgb: onBlack ? 0x000000 : 0xF3FAF5)
        ink = Color(rgb: onBlack ? 0xF5F7F5 : 0x122019)
        muted = Color(rgb: onBlack ? 0xAAB5AF : 0x4B6255)
        rule = Color(rgb: onBlack ? 0x28322D : 0xCFDED3)
        pending = Color(rgb: onBlack ? 0x424D46 : 0xB1C6B8)
        live = Color(rgb: dark ? 0x62EF99 : island ? 0xA0E9B6 : 0x126937)
        complete = Color(rgb: onBlack ? 0x3E9460 : 0x699879)
        left = Color(rgb: dark ? 0xFF6863 : island ? 0xFF8881 : 0xB52826)
        right = Color(rgb: dark ? 0x83AEFF : island ? 0xA2C1FF : 0x234DA5)
    }
}

private extension Color {
    init(rgb: UInt32) {
        self.init(red: Double(rgb >> 16) / 255, green: Double((rgb >> 8) & 255) / 255, blue: Double(rgb & 255) / 255)
    }
}

struct FightPresentation {
    let attributes: FightActivityAttributes
    let state: FightActivityAttributes.ContentState
    let isStale: Bool
    let spanish: Bool

    var isLive: Bool { state.phase == .live && !isStale }
    var phaseLabel: String {
        if isStale { return spanish ? "Sin actualizar" : "Update pending" }
        switch state.phase {
        case .upcoming: return spanish ? "Próximo" : "Up next"
        case .live: return spanish ? "En directo" : "Live"
        case .intermission: return spanish ? "Descanso" : "Break"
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

    var resultDetail: String? {
        guard state.phase == .finished, let result = state.result else { return nil }
        let winner = [attributes.left, attributes.right].first { $0.name == result.name }
        return [winner?.shortName ?? result.name, result.method, result.round.map(resultRound)]
            .compactMap { $0 }.joined(separator: " · ")
    }

    var roundDescription: String {
        switch (state.round, attributes.totalRounds) {
        case let (round?, total?):
            return spanish ? "Asalto \(round) de \(total)" : "Round \(round) of \(total)"
        case let (round?, nil): return resultRound(round)
        case let (nil, total?):
            return spanish ? "\(total) asaltos previstos" : "\(total) scheduled rounds"
        default: return ""
        }
    }
}

struct LockScreenFight: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                FightEvent(fight: fight, palette: palette)
                Spacer(minLength: 6)
                FightStatus(fight: fight, palette: palette)
            }
            .padding(.horizontal, 14)
            .frame(height: 18)
            FightStage(fight: fight, palette: palette)
            FightSchedule(fight: fight, palette: palette)
        }
        .frame(maxWidth: .infinity)
        .foregroundStyle(palette.ink)
        .background(palette.surface)
        .environment(\.layoutDirection, .leftToRight)
        .dynamicTypeSize(...DynamicTypeSize.large)
    }
}

struct FightEvent: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        HStack(spacing: 5) {
            Text(fight.attributes.event).foregroundStyle(palette.ink)
            if fight.attributes.isDemo {
                Text("·  Demo").foregroundStyle(palette.muted)
            }
        }
        .font(.system(size: 10, weight: .semibold))
        .lineLimit(1)
        .minimumScaleFactor(0.85)
        .accessibilityElement(children: .combine)
    }
}

struct FightStatus: View {
    let fight: FightPresentation
    let palette: FightPalette
    var compact = false

    var body: some View {
        HStack(spacing: 4) {
            Circle().fill(fight.isLive ? palette.live : palette.muted)
                .frame(width: 4, height: 4)
                .accessibilityHidden(true)
            Text(fight.isLive && !compact ? "Live" : fight.phaseLabel)
        }
        .font(.system(size: 10, weight: .semibold))
        .foregroundStyle(fight.isLive ? palette.live : palette.muted)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }
}

struct FightStage: View {
    let fight: FightPresentation
    let palette: FightPalette
    var island = false

    var body: some View {
        HStack(alignment: .bottom, spacing: 3) {
            column(fight.attributes.left, palette.left)
            VStack(spacing: 0) {
                ClockFace(fight: fight, palette: palette, width: 132)
                    .frame(height: 35)
                RoundMarks(fight: fight, palette: palette)
                    .frame(height: 9)
                FightStats(fight: fight, palette: palette)
            }
            .frame(width: 132)
            .padding(.bottom, 2)
            column(fight.attributes.right, palette.right)
        }
        .frame(height: 111)
        .padding(.horizontal, island ? 10 : 14)
    }

    private func column(_ fighter: FightActivityAttributes.Fighter, _ color: Color) -> some View {
        VStack(spacing: 1) {
            FightPortrait(fighter: fighter, color: color, full: fight.attributes.usesFullPortraits)
            FighterIdentity(fighter: fighter, palette: palette)
        }
        .frame(minWidth: 0, maxWidth: .infinity)
    }
}

private struct FighterIdentity: View {
    let fighter: FightActivityAttributes.Fighter
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 0) {
            Text(fighter.name)
                .font(.system(size: 12, weight: .semibold))
                .lineLimit(1)
                .minimumScaleFactor(0.83)
                .foregroundStyle(palette.ink)
                .frame(height: 15)
            Text(fighter.record)
                .font(.system(size: 10, weight: .medium))
                .monospacedDigit()
                .foregroundStyle(palette.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.85)
                .frame(height: 12)
        }
        .accessibilityElement(children: .combine)
    }
}

private struct FightPortrait: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color
    let full: Bool

    private let slotHeight: CGFloat = 83

    var body: some View {
        GeometryReader { slot in
            let artHeight = full ? slotHeight : 63
            // The clear edges of the portraits can extend into the horizontal gutters.
            let artWidth = min(artHeight * (108 / 74), slot.size.width + 18)
            Group {
                if let assetName = fighter.portrait?.assetName {
                    Image(assetName).resizable().scaledToFit()
                } else {
                    Text(fighter.code)
                        .font(.system(size: 19, weight: .medium))
                        .foregroundStyle(color)
                }
            }
            .frame(width: artWidth, height: artHeight, alignment: .bottom)
            .frame(width: slot.size.width, height: slotHeight, alignment: .bottom)
        }
        .frame(height: slotHeight)
        .accessibilityHidden(true)
    }
}

private struct ClockFace: View {
    let fight: FightPresentation
    let palette: FightPalette
    let width: CGFloat

    var body: some View {
        VStack(spacing: 0) {
            FightClock(fight: fight, size: fight.state.phase == .finished ? 19.8 : 30.6, width: width)
            if let result = fight.resultDetail {
                Text(result)
                    .font(.system(size: 9, weight: .semibold))
                    .lineLimit(1)
                    .multilineTextAlignment(.center)
                    .minimumScaleFactor(0.85)
                    .foregroundStyle(palette.live)
            }
        }
        .frame(width: width)
        .foregroundStyle(palette.ink)
    }
}

struct FightClock: View {
    let fight: FightPresentation
    let size: CGFloat
    let width: CGFloat

    var body: some View {
        Group {
            if fight.state.phase.hasClock, !fight.isStale, let clock = fight.state.clock {
                if let countdown = fight.state.countdown {
                    Text(timerInterval: countdown, pauseTime: fight.state.staleDate.map { min($0, countdown.upperBound) },
                         countsDown: true, showsHours: false)
                        .multilineTextAlignment(.center)
                } else {
                    Text(String(format: "%d:%02d", clock.remainingSeconds / 60, clock.remainingSeconds % 60))
                }
            } else {
                Text(fight.clockPlaceholder)
            }
        }
        .font(.system(size: size, weight: .medium))
        .monospacedDigit()
        .tracking(size >= 28 ? -0.9 : -0.2)
        .lineLimit(1)
        .minimumScaleFactor(0.75)
        .frame(width: width)
    }
}

struct RoundMarks: View {
    enum Style { case regular, compact, minimal }

    let fight: FightPresentation
    let palette: FightPalette
    var style: Style = .regular

    var body: some View {
        if let total = fight.attributes.totalRounds ?? fight.state.round, total > 0 {
            let sizes = dimensions
            HStack(spacing: sizes.gap) {
                ForEach(1...total, id: \.self) { round in
                    Capsule()
                        .fill(color(round))
                        .frame(width: isCurrent(round) ? sizes.current : sizes.standard, height: sizes.height)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(fight.roundDescription)
        }
    }

    private var dimensions: (current: CGFloat, standard: CGFloat, height: CGFloat, gap: CGFloat) {
        switch style {
        case .regular: return (13, 7, 3, 3)
        case .compact: return (10, 6, 3, 2.5)
        case .minimal: return (6, 3, 2, 2)
        }
    }

    private func isCurrent(_ round: Int) -> Bool {
        round == fight.state.round && fight.state.phase != .finished
    }

    private func color(_ round: Int) -> Color {
        guard let current = fight.state.round else { return palette.pending }
        if isCurrent(round) { return fight.isStale ? palette.muted : palette.live }
        return round <= current ? palette.complete : palette.pending
    }
}

private struct FightStats: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 3) {
            metric(fight.spanish ? "Significativos" : "Sig. strikes", \.significant)
            metric(fight.spanish ? "Golpes totales" : "Total strikes", \.total)
            metric(fight.spanish ? "Derribos" : "Takedowns", \.takedowns)
            metric("Knockdowns", \.knockdowns)
        }
    }

    private func metric(_ title: String, _ stat: KeyPath<FightActivityAttributes.FightStats, Int?>) -> some View {
        let left = fight.state.left?[keyPath: stat]
        let right = fight.state.right?[keyPath: stat]
        return VStack(spacing: 0) {
            HStack(spacing: 2) {
                number(left, palette.left).frame(width: 23)
                Text(title)
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(palette.muted)
                    .lineLimit(1)
                    .minimumScaleFactor(0.85)
                    .frame(maxWidth: .infinity)
                number(right, palette.right).frame(width: 23)
            }
            .frame(height: 12)
            ComparisonBars(left: left, right: right, palette: palette)
                .padding(.horizontal, 23)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(title)
        .accessibilityValue("\(fight.attributes.left.shortName) \(left.map(String.init) ?? "—"), \(fight.attributes.right.shortName) \(right.map(String.init) ?? "—")")
    }

    private func number(_ value: Int?, _ color: Color) -> some View {
        Text(value.map(String.init) ?? "—")
            .font(.system(size: 11, weight: .semibold))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.75)
            .foregroundStyle(value == nil ? palette.muted : color)
    }
}

private struct ComparisonBars: View {
    let left: Int?
    let right: Int?
    let palette: FightPalette

    var body: some View {
        let peak = Double(max(1, max(left ?? 0, right ?? 0)))
        HStack(spacing: 2) {
            bar(Double(max(0, left ?? 0)) / peak, palette.left, .trailing)
            bar(Double(max(0, right ?? 0)) / peak, palette.right, .leading)
        }
        .frame(height: 2)
        .accessibilityHidden(true)
    }

    private func bar(_ fraction: Double, _ color: Color, _ alignment: Alignment) -> some View {
        GeometryReader { bounds in
            Capsule().fill(palette.rule)
                .overlay(alignment: alignment) {
                    Capsule().fill(color).frame(width: bounds.size.width * CGFloat(fraction))
                }
        }
    }
}

private struct FightSchedule: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        if fight.state.lastBout != nil || fight.state.nextBout != nil {
            VStack(spacing: 0) {
                Rectangle().fill(palette.rule).frame(height: 1).accessibilityHidden(true)
                HStack(spacing: 9) {
                    if let last = fight.state.lastBout {
                        scheduleBlock(fight.spanish ? "Último combate" : "Last bout",
                                      last.leftName, last.rightName, winner: last.winner,
                                      detail: [last.method.flatMap(shortMethod), last.round.map { "R\($0)" }]
                                          .compactMap { $0 }.joined(separator: " · "))
                    }
                    if let next = fight.state.nextBout {
                        if fight.state.lastBout != nil {
                            Rectangle().fill(palette.rule).frame(width: 1, height: 20).accessibilityHidden(true)
                        }
                        scheduleBlock(fight.spanish ? "Próximo combate" : "Up next", next.leftName, next.rightName,
                                      upcoming: true)
                    }
                }
                .padding(.horizontal, 14)
                .frame(height: 30)
            }
        }
    }

    private func scheduleBlock(
        _ title: String, _ left: String, _ right: String,
        winner: FightActivityAttributes.CompletedBout.Winner? = nil, detail: String = "", upcoming: Bool = false
    ) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            HStack(spacing: 5) {
                Text(title)
                    .font(.system(size: 9, weight: .semibold))
                    .foregroundStyle(upcoming ? palette.live : palette.muted)
                if !detail.isEmpty {
                    Text("· \(detail)")
                        .font(.system(size: 9, weight: .medium))
                        .foregroundStyle(palette.muted)
                }
            }
            .lineLimit(1)
            .minimumScaleFactor(0.85)
            .frame(height: 11)
            HStack(spacing: 3) {
                boutName(left, won: winner.map { $0 == .left })
                Text("vs")
                    .font(.system(size: 9, weight: .medium))
                    .foregroundStyle(palette.muted)
                    .fixedSize()
                boutName(right, won: winner.map { $0 == .right })
            }
            .frame(height: 13)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityValue(winner.map {
            let name = $0 == .left ? left : right
            return fight.spanish ? "Ganó \(name)" : "\(name) won"
        } ?? "")
    }

    private func boutName(_ name: String, won: Bool?) -> some View {
        Text(name)
            .font(.system(size: 10.5, weight: won == true ? .semibold : .medium))
            .foregroundStyle(won == true ? palette.live : palette.ink.opacity(won == false ? 0.7 : 1))
            .lineLimit(1)
            .minimumScaleFactor(0.83)
    }

    private func shortMethod(_ method: String) -> String? {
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
