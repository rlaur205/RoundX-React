import SwiftUI

struct FightPalette {
    let surface: Color
    let strip: Color
    let ink: Color
    let muted: Color
    let line: Color
    let left: Color
    let right: Color

    init(dark: Bool, island: Bool = false) {
        surface = Color(rgb: dark ? 0x211336 : 0xF1FBF3)
        strip = Color(rgb: dark ? 0x2D1C42 : 0xDFEFE3)
        ink = Color(rgb: dark || island ? 0xFFF8FF : 0x11241B)
        muted = Color(rgb: dark || island ? 0xCEBEDD : 0x3D5B4A)
        line = Color(rgb: island ? 0x403B45 : dark ? 0x59466B : 0xAFCCBA)
        left = Color(rgb: dark ? 0xFF9CC5 : island ? 0x90F0B3 : 0x116035)
        right = Color(rgb: dark ? 0xCEB3FF : island ? 0xC8F18D : 0x285F14)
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

    var phaseLabel: String {
        if isStale { return spanish ? "SIN ACTUALIZAR" : "UPDATE PENDING" }
        switch state.phase {
        case .upcoming: return spanish ? "PRÓXIMO" : "UP NEXT"
        case .live: return spanish ? "EN DIRECTO" : "LIVE"
        case .intermission: return spanish ? "DESCANSO" : "BREAK"
        case .finished: return "FINAL"
        }
    }

    var clockPlaceholder: String {
        if isStale || state.phase.hasClock { return "—:—" }
        return state.phase == .finished ? "FINAL" : "VS"
    }

    var shortRound: String {
        switch (state.round, attributes.totalRounds) {
        case let (round?, total?): return "R\(round)/\(total)"
        case let (round?, nil): return "R\(round)"
        case let (nil, total?): return "\(total) RDS"
        default: return phaseLabel
        }
    }

    var resultDetail: String? {
        guard let result = state.result else { return nil }
        return [result.name, result.method, result.round.map { "R\($0)" }].compactMap { $0 }.joined(separator: " · ")
    }
}

struct LockScreenFight: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 5) {
                Text(fight.attributes.event.uppercased())
                    .font(.system(size: 10, weight: .black, design: .monospaced))
                    .tracking(0.9)
                    .foregroundStyle(palette.ink)
                    .lineLimit(1)
                Spacer(minLength: 4)
                if fight.attributes.isDemo {
                    Text("DEMO").tracking(0.7).foregroundStyle(palette.muted)
                }
                Capsule()
                    .fill(fight.state.phase == .live && !fight.isStale ? palette.left : palette.muted)
                    .frame(width: 10, height: 3)
                    .accessibilityHidden(true)
                Text(fight.phaseLabel)
                    .tracking(0.45)
                    .foregroundStyle(palette.left)
            }
            .font(.system(size: 9, weight: .bold, design: .monospaced))
            .padding(.horizontal, 14)
            .frame(height: 24)

            HStack(spacing: 3) {
                FightCorner(fighter: fight.attributes.left, color: palette.left, palette: palette,
                            full: fight.attributes.usesFullPortraits, rightSide: false)
                VStack(spacing: 2) {
                    FightClock(fight: fight, size: fight.state.phase == .finished ? 26 : 36, width: 133)
                        .frame(height: fight.state.phase == .finished ? 27 : 37)
                        .foregroundStyle(palette.ink)
                    RoundSegments(fight: fight, palette: palette)
                    if fight.state.phase == .finished, let result = fight.resultDetail {
                        Text(result)
                            .font(.system(size: 9, weight: .heavy, design: .monospaced))
                            .foregroundStyle(palette.left)
                            .lineLimit(1)
                            .minimumScaleFactor(0.75)
                    }
                    FightStatGrid(fight: fight, palette: palette, compact: false)
                }
                .frame(width: 139)
                .frame(maxHeight: .infinity)
                FightCorner(fighter: fight.attributes.right, color: palette.right, palette: palette,
                            full: fight.attributes.usesFullPortraits, rightSide: true)
            }
            .padding(.horizontal, 8)
            .frame(height: 106)

            PreviousResults(fight: fight, palette: palette)
        }
        .frame(maxWidth: .infinity)
        .frame(height: 158)
        .foregroundStyle(palette.ink)
        .environment(\.layoutDirection, .leftToRight)
        .dynamicTypeSize(...DynamicTypeSize.large)
    }
}

private struct FightCorner: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color
    let palette: FightPalette
    let full: Bool
    let rightSide: Bool

    var body: some View {
        VStack(spacing: 0) {
            FightPortrait(fighter: fighter, color: color, width: full ? 94 : 62)
                .frame(height: 73, alignment: .bottom)
            Text(fighter.name)
                .font(.system(size: 16, weight: .black, design: .default).width(.condensed))
                .lineLimit(1)
                .minimumScaleFactor(0.65)
                .foregroundStyle(palette.ink)
                .frame(height: 18)
            HStack(spacing: 4) {
                if !rightSide { marker }
                Text(fighter.record)
                    .font(.system(size: 10, weight: .semibold, design: .monospaced))
                    .foregroundStyle(palette.muted)
                    .lineLimit(1)
                if rightSide { marker }
            }
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }

    private var marker: some View {
        Capsule().fill(color).frame(width: 10, height: 2).accessibilityHidden(true)
    }
}

struct FightPortrait: View {
    let fighter: FightActivityAttributes.Fighter
    let color: Color
    let width: CGFloat

    var body: some View {
        Group {
            if let portrait = fighter.portrait {
                Image(portrait.assetName)
                    .resizable()
                    .scaledToFit()
                    .mask(PortraitSilhouette(portrait: portrait))
            } else {
                Text(fighter.code)
                    .font(.system(size: width * 0.24, weight: .black, design: .monospaced))
                    .foregroundStyle(color)
            }
        }
        .frame(width: width, height: width * 74 / 94, alignment: .bottom)
        .accessibilityHidden(true)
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
        .font(.system(size: size, weight: .black, design: .default).width(.condensed))
        .monospacedDigit()
        .lineLimit(1)
        .minimumScaleFactor(0.65)
        .frame(width: width)
    }
}

struct RoundSegments: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        HStack(spacing: 6) {
            Text(fight.shortRound)
                .font(.system(size: 10, weight: .bold, design: .monospaced))
                .lineLimit(1)
                .foregroundStyle(palette.muted)
            if let total = fight.attributes.totalRounds, total > 0 {
                HStack(spacing: 3) {
                    ForEach(1...total, id: \.self) { round in
                        Capsule()
                            .fill(segmentColor(round))
                            .frame(width: 9, height: 2.5)
                    }
                }
                .accessibilityHidden(true)
            }
        }
        .frame(height: 12)
        .accessibilityLabel(roundDescription)
    }

    private var roundDescription: String {
        switch (fight.state.round, fight.attributes.totalRounds) {
        case let (round?, total?): return fight.spanish ? "Round \(round) de \(total)" : "Round \(round) of \(total)"
        case let (round?, nil): return "Round \(round)"
        case let (nil, total?): return fight.spanish ? "\(total) rounds previstos" : "\(total) scheduled rounds"
        default: return fight.phaseLabel
        }
    }

    private func segmentColor(_ round: Int) -> Color {
        guard let current = fight.state.round else { return palette.line }
        if round < current { return palette.right }
        if round == current { return palette.left }
        return palette.line
    }
}

struct FightStatGrid: View {
    let fight: FightPresentation
    let palette: FightPalette
    let compact: Bool

    var body: some View {
        VStack(spacing: 0) {
            row(fight.spanish ? "SIGNIFICATIVOS" : "SIG. STRIKES", "SIG", \.significant)
            row(fight.spanish ? "GOLPES TOTALES" : "TOTAL STRIKES", "TOT", \.total)
            row(fight.spanish ? "DERRIBOS" : "TAKEDOWNS", "TD", \.takedowns)
            row("KNOCKDOWNS", "KD", \.knockdowns)
        }
    }

    private func row(_ title: String, _ shortTitle: String, _ stat: KeyPath<FightActivityAttributes.FightStats, Int?>) -> some View {
        HStack(spacing: 3) {
            value(fight.state.left?[keyPath: stat], color: palette.left, alignment: .trailing)
            Text(compact ? shortTitle : title)
                .font(.system(size: compact ? 9 : 8.5, weight: .semibold, design: .monospaced))
                .foregroundStyle(palette.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .frame(maxWidth: .infinity)
                .accessibilityLabel(title)
            value(fight.state.right?[keyPath: stat], color: palette.right, alignment: .leading)
        }
        .frame(height: compact ? 12 : 11)
        .accessibilityElement(children: .combine)
    }

    private func value(_ value: Int?, color: Color, alignment: Alignment) -> some View {
        Text(value.map(String.init) ?? "—")
            .font(.system(size: 10, weight: .bold, design: .monospaced))
            .foregroundStyle(color)
            .minimumScaleFactor(0.75)
            .lineLimit(1)
            .frame(width: 21, alignment: alignment)
    }
}

private struct PreviousResults: View {
    let fight: FightPresentation
    let palette: FightPalette

    var body: some View {
        HStack(spacing: 9) {
            Text(fight.spanish ? "PREVIOS" : "EARLIER")
                .font(.system(size: 8, weight: .heavy, design: .monospaced))
                .tracking(0.45)
                .foregroundStyle(palette.muted)
            if fight.state.previous.isEmpty {
                Text("—").foregroundStyle(palette.muted)
                Spacer(minLength: 0)
            } else {
                ForEach(Array(fight.state.previous.prefix(2).enumerated()), id: \.offset) { index, result in
                    if index == 1 {
                        Rectangle().fill(palette.line).frame(width: 1, height: 13).accessibilityHidden(true)
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        Text(result.name)
                            .font(.system(size: 10, weight: .heavy))
                            .foregroundStyle(palette.ink)
                        Text([result.method, result.round.map { "R\($0)" }].compactMap { $0 }.joined(separator: " · "))
                            .font(.system(size: 8, weight: .semibold, design: .monospaced))
                            .foregroundStyle(palette.muted)
                    }
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityElement(children: .combine)
                }
            }
        }
        .padding(.horizontal, 14)
        .frame(height: 28)
        .background(alignment: .top) {
            palette.strip.overlay(alignment: .top) {
                Rectangle().fill(palette.line).frame(height: 0.5)
            }
        }
    }
}
