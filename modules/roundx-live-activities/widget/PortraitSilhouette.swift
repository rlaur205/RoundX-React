import SwiftUI

/// Outlines are registered to the 376×296 reference crops from assets/fixtures.
struct PortraitSilhouette: Shape {
    let portrait: FightActivityAttributes.Portrait

    func path(in rect: CGRect) -> Path {
        let points = switch portrait {
        case .topuria: Self.topuria
        case .evloev: Self.evloev
        }
        let fitted = CGSize(width: rect.width / 376, height: rect.height / 296)
        let scaled = points.map { CGPoint(x: rect.minX + $0.x * fitted.width, y: rect.minY + $0.y * fitted.height) }

        var path = Path()
        path.move(to: midpoint(scaled[scaled.count - 1], scaled[0]))
        for (index, point) in scaled.enumerated() {
            let next = scaled[(index + 1) % scaled.count]
            path.addQuadCurve(to: midpoint(point, next), control: point)
        }
        path.closeSubpath()
        return path
    }

    private func midpoint(_ first: CGPoint, _ second: CGPoint) -> CGPoint {
        CGPoint(x: (first.x + second.x) / 2, y: (first.y + second.y) / 2)
    }

    private static let topuria: [CGPoint] = [
        .init(x: 40, y: 300), .init(x: 48, y: 278), .init(x: 40, y: 262),
        .init(x: 41, y: 237), .init(x: 50, y: 219), .init(x: 65, y: 205),
        .init(x: 93, y: 190), .init(x: 125, y: 177), .init(x: 129, y: 167),
        .init(x: 121, y: 156), .init(x: 114, y: 136), .init(x: 111, y: 112),
        .init(x: 102, y: 111), .init(x: 99, y: 88), .init(x: 106, y: 80),
        .init(x: 104, y: 71), .init(x: 101, y: 49), .init(x: 109, y: 34),
        .init(x: 125, y: 22), .init(x: 151, y: 14), .init(x: 174, y: 16),
        .init(x: 193, y: 25), .init(x: 201, y: 42), .init(x: 199, y: 83),
        .init(x: 208, y: 79), .init(x: 214, y: 91), .init(x: 211, y: 112),
        .init(x: 200, y: 120), .init(x: 201, y: 143), .init(x: 239, y: 155),
        .init(x: 269, y: 166), .init(x: 289, y: 168), .init(x: 310, y: 180),
        .init(x: 326, y: 201), .init(x: 343, y: 228), .init(x: 349, y: 251),
        .init(x: 371, y: 259), .init(x: 381, y: 272), .init(x: 381, y: 310),
        .init(x: 40, y: 310),
    ]

    private static let evloev: [CGPoint] = [
        .init(x: 20, y: 306), .init(x: 29, y: 283), .init(x: 42, y: 270),
        .init(x: 45, y: 261), .init(x: 62, y: 255), .init(x: 71, y: 246),
        .init(x: 94, y: 242), .init(x: 109, y: 249), .init(x: 120, y: 264),
        .init(x: 122, y: 286), .init(x: 139, y: 295), .init(x: 162, y: 280),
        .init(x: 162, y: 235), .init(x: 151, y: 229), .init(x: 131, y: 224),
        .init(x: 122, y: 218), .init(x: 121, y: 212), .init(x: 126, y: 203),
        .init(x: 122, y: 191), .init(x: 124, y: 182), .init(x: 120, y: 173),
        .init(x: 112, y: 171), .init(x: 114, y: 165), .init(x: 121, y: 153),
        .init(x: 126, y: 143), .init(x: 116, y: 140), .init(x: 115, y: 134),
        .init(x: 122, y: 124), .init(x: 120, y: 108), .init(x: 134, y: 89),
        .init(x: 157, y: 74), .init(x: 182, y: 65), .init(x: 216, y: 65),
        .init(x: 239, y: 75), .init(x: 254, y: 91), .init(x: 261, y: 114),
        .init(x: 260, y: 144), .init(x: 246, y: 174), .init(x: 244, y: 215),
        .init(x: 253, y: 243), .init(x: 312, y: 258), .init(x: 331, y: 275),
        .init(x: 341, y: 307),
    ]
}
