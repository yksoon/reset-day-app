import SwiftUI
import WidgetKit

// MARK: - Entry / Provider

struct DashboardEntry: TimelineEntry {
    let date: Date
    let today: String
    let stats: WidgetStats?
    let upcoming: [WidgetItem]
}

struct DashboardProvider: TimelineProvider {
    func placeholder(in context: Context) -> DashboardEntry {
        makeEntry(at: .now, snapshot: .sample(today: LocalDay.string(.now)))
    }

    func getSnapshot(in context: Context, completion: @escaping (DashboardEntry) -> Void) {
        let snapshot = SharedStore.loadSnapshot() ?? (context.isPreview ? .sample(today: LocalDay.string(.now)) : nil)
        completion(makeEntry(at: .now, snapshot: snapshot))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DashboardEntry>) -> Void) {
        let now = Date.now
        let midnight = now.nextMidnight
        let snapshot = SharedStore.loadSnapshot()
        completion(Timeline(
            entries: [makeEntry(at: now, snapshot: snapshot), makeEntry(at: midnight, snapshot: snapshot)],
            policy: .after(midnight.addingTimeInterval(60))))
    }

    private func makeEntry(at date: Date, snapshot: WidgetSnapshot?) -> DashboardEntry {
        let today = LocalDay.string(date)
        let upcoming = (snapshot?.items ?? [])
            .filter { $0.dDay(on: today) >= 0 && $0.lastReplacedDate != today }
            .prefix(2)
        return DashboardEntry(
            date: date, today: today,
            stats: snapshot.map { WidgetStats(snapshot: $0, today: today) },
            upcoming: Array(upcoming))
    }
}

// MARK: - View (2x2 / 2x4 대시보드)

struct DashboardWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DashboardEntry

    var body: some View {
        Group {
            if let stats = entry.stats {
                if family == .systemSmall { small(stats) } else { medium(stats) }
            } else {
                Text("앱을 한 번 열면\n관리 현황이 보여요")
                    .font(.system(size: 12, weight: .medium)).foregroundStyle(.white.opacity(0.7))
                    .multilineTextAlignment(.center)
            }
        }
        .foregroundStyle(.white)
        .containerBackground(for: .widget) { WidgetBackground() }
        .widgetURL(URL(string: "resetdayapp://"))
    }

    private func percent(_ stats: WidgetStats) -> String { "\(Int((stats.healthyRatio * 100).rounded()))%" }

    // 2x2: 링 + 연속 일수
    private func small(_ stats: WidgetStats) -> some View {
        VStack(spacing: 8) {
            ProgressRing(progress: stats.healthyRatio, lineWidth: 11)
                .overlay {
                    VStack(spacing: 0) {
                        Text(percent(stats)).font(.system(size: 22, weight: .heavy).monospacedDigit())
                        Text("관리 양호").font(.system(size: 10, weight: .medium)).foregroundStyle(.white.opacity(0.6))
                    }
                }
                .frame(width: 96, height: 96)
            Label("\(stats.streakDays)일 연속", systemImage: "flame.fill")
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(WidgetTheme.orange)
        }
    }

    // 2x4: 왼쪽 링 / 오른쪽 7일 스트릭 + 다음 교체 품목
    private func medium(_ stats: WidgetStats) -> some View {
        HStack(spacing: 14) {
            ProgressRing(progress: stats.healthyRatio, lineWidth: 13)
                .overlay {
                    VStack(spacing: 0) {
                        Text(percent(stats)).font(.system(size: 24, weight: .heavy).monospacedDigit())
                        Text("관리 양호").font(.system(size: 10, weight: .medium)).foregroundStyle(.white.opacity(0.6))
                    }
                }
                .frame(width: 108, height: 108)

            VStack(alignment: .leading, spacing: 7) {
                Label("\(stats.streakDays)일 연속 지연 0", systemImage: "flame.fill")
                    .font(.system(size: 13, weight: .heavy))
                    .foregroundStyle(WidgetTheme.soonOrange)
                    .lineLimit(1)
                StreakDots(days: stats.last7)
                VStack(alignment: .leading, spacing: 4) {
                    if entry.upcoming.isEmpty {
                        Text(stats.overdue > 0 ? "교체일이 지난 품목 \(stats.overdue)개" : "다가오는 교체가 없어요")
                            .font(.system(size: 12, weight: .medium))
                    }
                    ForEach(entry.upcoming) { item in
                        HStack {
                            Text(item.name).font(.system(size: 12, weight: .semibold)).lineLimit(1)
                            Spacer(minLength: 4)
                            Text(ddayLabel(item.dDay(on: entry.today)))
                                .font(.system(size: 11, weight: .heavy).monospacedDigit())
                                .foregroundStyle(ddayColor(item.dDay(on: entry.today)))
                        }
                    }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
        }
    }
}

private struct StreakDots: View {
    let days: [DayMark]
    private static let weekday: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ko_KR")
        formatter.dateFormat = "E"
        return formatter
    }()

    var body: some View {
        HStack(spacing: 6) {
            ForEach(days, id: \.self) { entry in
                VStack(spacing: 2) {
                    ZStack {
                        Circle()
                            .fill(entry.clean ? AnyShapeStyle(WidgetTheme.orange) : AnyShapeStyle(Color.white.opacity(0.16)))
                            .frame(width: 15, height: 15)
                        if entry.clean {
                            Image(systemName: "checkmark").font(.system(size: 7, weight: .black))
                                .foregroundStyle(Color(red: 0.23, green: 0.09, blue: 0))
                        }
                    }
                    Text(LocalDay.parse(entry.day).map { Self.weekday.string(from: $0) } ?? "")
                        .font(.system(size: 8, weight: .medium)).foregroundStyle(.white.opacity(0.55))
                }
            }
        }
    }
}

struct DashboardWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DashboardWidget", provider: DashboardProvider()) { entry in
            DashboardWidgetView(entry: entry)
        }
        .configurationDisplayName("관리 대시보드")
        .description("관리 양호율과 연속 '지연 0' 기록을 보여줘요.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
