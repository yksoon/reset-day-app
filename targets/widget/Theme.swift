import SwiftUI

enum WidgetTheme {
    static let mint = Color(red: 0.204, green: 0.827, blue: 0.600)      // #34D399
    static let green = Color(red: 0.133, green: 0.773, blue: 0.369)     // #22C55E
    static let orange = Color(red: 0.984, green: 0.573, blue: 0.235)    // #FB923C
    static let soonOrange = Color(red: 0.992, green: 0.729, blue: 0.455) // #FDBA74
    static let overdueRed = Color(red: 0.988, green: 0.647, blue: 0.647) // #FCA5A5
}

/// 위젯 공통 간격 — 시스템 기본 여백(약 16pt) 대신 `.contentMarginsDisabled()` + 이 값을 쓴다
enum WidgetMetrics {
    /// 위젯 가장자리 ↔ 콘텐츠
    static let margin: CGFloat = 12
    /// 유리 카드(행·다음 교체 박스) 안쪽 여백·모서리
    static let cardHPadding: CGFloat = 8
    static let cardVPadding: CGFloat = 6
    static let cardRadius: CGFloat = 10
    /// 제목 ↔ 첫 행, 행 ↔ 행
    static let stackSpacing: CGFloat = 5
}

/// 다크 그린 그라데이션 — 그 위 카드에 .ultraThinMaterial을 얹어 유리 질감을 낸다
struct WidgetBackground: View {
    var body: some View {
        LinearGradient(
            colors: [Color(red: 0.078, green: 0.251, blue: 0.184), Color(red: 0.039, green: 0.133, blue: 0.098)],
            startPoint: .topLeading, endPoint: .bottomTrailing)
    }
}

func ddayLabel(_ dday: Int) -> String {
    dday == 0 ? "D-Day" : dday > 0 ? "D-\(dday)" : "D+\(-dday)"
}

func ddayColor(_ dday: Int) -> Color {
    dday < 0 ? WidgetTheme.overdueRed : dday <= 3 ? WidgetTheme.soonOrange : .white.opacity(0.75)
}

extension Date {
    /// 다음 자정 (로컬)
    var nextMidnight: Date {
        Calendar.current.nextDate(after: self, matching: DateComponents(hour: 0, minute: 0, second: 0),
                                  matchingPolicy: .nextTime) ?? addingTimeInterval(86_400)
    }
}

struct ProgressRing: View {
    let progress: Double
    let lineWidth: CGFloat

    var body: some View {
        ZStack {
            Circle().stroke(.white.opacity(0.14), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: max(0.02, min(1, progress)))
                .stroke(
                    AngularGradient(colors: [WidgetTheme.mint, WidgetTheme.green, WidgetTheme.mint], center: .center),
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .widgetAccentable()
        }
    }
}
