import SwiftUI
import WidgetKit

// MARK: - Entry / Provider

struct SimpleWidgetEntry: TimelineEntry {
    let date: Date
    /// 렌더 기준일 'yyyy-MM-dd'
    let today: String
    /// 오늘 교체할 품목 (D-Day ≤ 0) + 오늘 위젯에서 완료한 품목 — 최대 3개
    let rows: [WidgetItem]
    let hasSnapshot: Bool
    let strings: WidgetStrings
}

struct RoutineProvider: TimelineProvider {
    func placeholder(in context: Context) -> SimpleWidgetEntry {
        makeEntry(at: .now, snapshot: .sample(today: LocalDay.string(.now)))
    }

    func getSnapshot(in context: Context, completion: @escaping (SimpleWidgetEntry) -> Void) {
        let snapshot = SharedStore.loadSnapshot() ?? (context.isPreview ? .sample(today: LocalDay.string(.now)) : nil)
        completion(makeEntry(at: .now, snapshot: snapshot))
    }

    /// 엔트리 = [지금, 다음 자정] — 자정에 오늘 목록을 다시 계산한다.
    func getTimeline(in context: Context, completion: @escaping (Timeline<SimpleWidgetEntry>) -> Void) {
        let now = Date.now
        let midnight = now.nextMidnight
        let snapshot = SharedStore.loadSnapshot()
        completion(Timeline(
            entries: [makeEntry(at: now, snapshot: snapshot), makeEntry(at: midnight, snapshot: snapshot)],
            policy: .after(midnight.addingTimeInterval(60))))
    }

    private func makeEntry(at date: Date, snapshot: WidgetSnapshot?) -> SimpleWidgetEntry {
        let today = LocalDay.string(date)
        let items = snapshot?.items ?? []
        let due = items.filter { $0.dDay(on: today) <= 0 }
        let doneToday = items.filter { $0.lastReplacedDate == today }
        return SimpleWidgetEntry(
            date: date, today: today, rows: Array((doneToday + due).prefix(3)),
            hasSnapshot: snapshot != nil,
            strings: WidgetLanguage.resolve(snapshot?.language).strings)
    }
}

// MARK: - View (2x2 오늘의 리셋)

struct RoutineWidgetView: View {
    let entry: SimpleWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: WidgetMetrics.stackSpacing) {
            Text(entry.strings.routineName)
                .font(.system(size: 14, weight: .heavy))
                .lineLimit(1)
                .padding(.leading, 2)
                .padding(.bottom, 1)

            if !entry.hasSnapshot {
                Spacer(minLength: 0)
                Text(entry.strings.routineOpenAppOnce)
                    .font(.system(size: 12, weight: .medium)).foregroundStyle(.white.opacity(0.7))
                Spacer(minLength: 0)
            } else if entry.rows.isEmpty {
                Spacer(minLength: 0)
                Label(entry.strings.routineNoneToday, systemImage: "checkmark.seal.fill")
                    .font(.system(size: 12, weight: .semibold)).foregroundStyle(WidgetTheme.mint)
                Spacer(minLength: 0)
            } else {
                ForEach(entry.rows) { item in
                    RoutineRow(item: item, today: entry.today, doneLabel: entry.strings.done)
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .padding(WidgetMetrics.margin)
        .foregroundStyle(.white)
        .containerBackground(for: .widget) { WidgetBackground() }
        .widgetURL(URL(string: "resetdayapp://"))
    }
}

private struct RoutineRow: View {
    let item: WidgetItem
    let today: String
    let doneLabel: String

    var body: some View {
        let done = item.lastReplacedDate == today
        let dday = item.dDay(on: today)
        Button(intent: ToggleRoutineIntent(itemId: item.id)) {
            // 완료 행은 '완료' 글자 대신 민트 체크 + 흐린 이름으로 표시 → 이름에 폭을 더 준다
            HStack(spacing: 5) {
                Image(systemName: done ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(done ? WidgetTheme.mint : .white.opacity(0.6))
                    .contentTransition(.symbolEffect(.replace))
                Text(item.name)
                    .font(.system(size: 13, weight: .semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.85)
                    .opacity(done ? 0.55 : 1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if !done {
                    Text(ddayLabel(dday))
                        .font(.system(size: 11, weight: .heavy).monospacedDigit())
                        .foregroundStyle(ddayColor(dday))
                        .fixedSize()
                }
            }
            .padding(.vertical, WidgetMetrics.cardVPadding)
            .padding(.horizontal, WidgetMetrics.cardHPadding)
            .background(.ultraThinMaterial,
                        in: RoundedRectangle(cornerRadius: WidgetMetrics.cardRadius, style: .continuous))
        }
        .buttonStyle(.plain)
        .disabled(done)
        .accessibilityLabel(done ? "\(item.name), \(doneLabel)" : "\(item.name), \(ddayLabel(dday))")
    }
}

struct RoutineWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "RoutineWidget", provider: RoutineProvider()) { entry in
            RoutineWidgetView(entry: entry)
        }
        // 갤러리 이름·설명: 앱이 저장한 현재 언어 (스냅샷이 없으면 기기 언어)
        .configurationDisplayName(WidgetLanguage.current.strings.routineName)
        .description(WidgetLanguage.current.strings.routineDescription)
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}
