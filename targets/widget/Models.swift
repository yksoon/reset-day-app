import Foundation

/// 앱의 src/types/widget.ts 계약과 같은 구조.
struct WidgetSnapshot: Codable {
    static let supportedVersion = 1

    var version: Int
    var baseDate: String
    var generatedAt: String
    var items: [WidgetItem]
    var history: [String: Bool]
    var streakBefore: Int
    /// 앱이 해석한 표시 언어 ('ko'·'en'·'ja'·'zh'). 예전 스냅샷에는 없다 → WidgetLanguage.resolve가 기기 언어로 대체
    var language: String? = nil
}

struct WidgetItem: Codable, Identifiable, Hashable {
    var id: String
    var name: String
    var iconName: String
    var category: String
    var cycleDays: Int
    var lastReplacedDate: String
    var nextReplaceDate: String
}

struct PendingAction: Codable {
    var actionId: String
    var type: String
    var itemId: String
    var date: String
    var createdAt: String
}

/// 'yyyy-MM-dd' 로컬 날짜 (앱의 date-fns 계산과 같은 의미: 기기 시간대의 달력 날짜).
enum LocalDay {
    private static let formatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }()

    static func parse(_ value: String) -> Date? { formatter.date(from: value) }
    static func string(_ date: Date) -> String { formatter.string(from: date) }
    static func adding(_ days: Int, to value: String) -> String {
        guard let date = parse(value),
              let shifted = Calendar.current.date(byAdding: .day, value: days, to: date) else { return value }
        return string(shifted)
    }

    /// differenceInCalendarDays(to, from)
    static func days(from: String, to: String) -> Int {
        guard let start = parse(from), let end = parse(to) else { return 0 }
        let calendar = Calendar.current
        return calendar.dateComponents([.day], from: calendar.startOfDay(for: start), to: calendar.startOfDay(for: end)).day ?? 0
    }
}

extension WidgetItem {
    func dDay(on day: String) -> Int { LocalDay.days(from: day, to: nextReplaceDate) }

    /// day에 교체일이 지나 있었는가 (앱 isCleanOn과 같은 규칙)
    func isOverdue(on day: String) -> Bool {
        LocalDay.days(from: lastReplacedDate, to: day) >= 0 && LocalDay.days(from: day, to: nextReplaceDate) < 0
    }
}

/// 최근 7일 표시용 하루 기록
struct DayMark: Hashable {
    let day: String
    let clean: Bool
}

/// 위젯이 렌더 시점 기준으로 다시 계산하는 통계 (자정이 지나도 앱 없이 맞는 값을 보여준다).
struct WidgetStats {
    let total: Int
    let overdue: Int
    let healthyRatio: Double
    let streakDays: Int
    /// 최근 7일 (마지막이 오늘)
    let last7: [DayMark]

    init(snapshot: WidgetSnapshot, today: String) {
        let items = snapshot.items
        total = items.count
        overdue = items.filter { $0.dDay(on: today) < 0 }.count
        healthyRatio = total == 0 ? 1 : Double(total - overdue) / Double(total)

        func isClean(_ day: String) -> Bool {
            // 스냅샷 기준일 이전은 앱이 계산한 기록, 이후는 품목 데이터로 직접 계산
            if LocalDay.days(from: day, to: snapshot.baseDate) > 0, let recorded = snapshot.history[day] {
                return recorded
            }
            return !items.contains { $0.isOverdue(on: day) }
        }

        // baseDate부터 오늘까지 이어 세기 (앱이 며칠 열리지 않아도 맞게)
        var streak = snapshot.streakBefore
        var day = snapshot.baseDate
        while LocalDay.days(from: day, to: today) >= 0 {
            streak = isClean(day) ? streak + 1 : 0
            day = LocalDay.adding(1, to: day)
        }
        // 오늘이 아직 지연 상태면 0, 스냅샷이 미래 날짜(시간대 변경)면 기록값만
        streakDays = streak

        last7 = (0..<7).reversed().map { offset in
            let day = LocalDay.adding(-offset, to: today)
            return DayMark(day: day, clean: isClean(day))
        }
    }
}

extension WidgetItem {
    /// 위젯 갤러리 미리보기 샘플 (현재 언어 이름)
    static func samples(_ language: WidgetLanguage) -> [WidgetItem] {
        let names = language.strings.sampleNames
        return [
            WidgetItem(id: "1", name: names[0], iconName: "brush", category: "욕실", cycleDays: 30,
                       lastReplacedDate: "2026-10-12", nextReplaceDate: "2026-11-11"),
            WidgetItem(id: "2", name: names[1], iconName: "shower", category: "욕실", cycleDays: 60,
                       lastReplacedDate: "2026-09-13", nextReplaceDate: "2026-11-12"),
            WidgetItem(id: "3", name: names[2], iconName: "water", category: "주방", cycleDays: 90,
                       lastReplacedDate: "2026-08-17", nextReplaceDate: "2026-11-15"),
        ]
    }
}

extension WidgetSnapshot {
    static func sample(today: String) -> WidgetSnapshot {
        let language = WidgetLanguage.device
        return WidgetSnapshot(version: supportedVersion, baseDate: today, generatedAt: "", items: WidgetItem.samples(language),
                              history: [:], streakBefore: 11, language: language.rawValue)
    }
}
