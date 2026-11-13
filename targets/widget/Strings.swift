import Foundation

/// 위젯 표시 언어 (앱 src/i18n과 같은 4개 언어).
/// 스냅샷의 `language`(앱이 해석한 현재 언어)를 따르고, 스냅샷이 없으면 기기 언어(ko·en·ja·zh 외에는 en).
enum WidgetLanguage: String {
    case ko, en, ja, zh

    static func resolve(_ raw: String?) -> WidgetLanguage {
        if let raw, let language = WidgetLanguage(rawValue: raw) { return language }
        return device
    }

    /// 기기 첫 번째 선호 언어 — 앱 resolveLanguage('system')과 같은 규칙
    static var device: WidgetLanguage {
        let code = Locale.preferredLanguages.first.map { Locale(identifier: $0).language.languageCode?.identifier ?? "" } ?? ""
        return WidgetLanguage(rawValue: code) ?? .en
    }

    /// 위젯 선택 화면 이름·설명용 (현재 저장된 스냅샷 기준)
    static var current: WidgetLanguage { resolve(SharedStore.loadSnapshot()?.language) }

    var strings: WidgetStrings { WidgetStrings.all[self] ?? WidgetStrings.all[.en]! }

    /// 최근 7일 요일 라벨 (영어·중국어는 한 글자 형식이 짧다)
    var weekdayFormatter: DateFormatter {
        let formatter = DateFormatter()
        switch self {
        case .ko: formatter.locale = Locale(identifier: "ko_KR"); formatter.dateFormat = "E"
        case .en: formatter.locale = Locale(identifier: "en_US"); formatter.dateFormat = "EEEEE"
        case .ja: formatter.locale = Locale(identifier: "ja_JP"); formatter.dateFormat = "E"
        case .zh: formatter.locale = Locale(identifier: "zh_Hans_CN"); formatter.dateFormat = "EEEEE"
        }
        return formatter
    }
}

/// 위젯 고정 문구
struct WidgetStrings: Sendable {
    let routineName: String
    let routineDescription: String
    let routineOpenAppOnce: String
    let routineNoneToday: String
    let done: String
    let dashboardName: String
    let dashboardDescription: String
    let dashboardOpenAppOnce: String
    let healthy: String
    let streak: @Sendable (Int) -> String
    let streakNoOverdue: @Sendable (Int) -> String
    let overdueCount: @Sendable (Int) -> String
    let noUpcoming: String
    /// 위젯 갤러리 미리보기용 샘플 품목명 3개
    let sampleNames: [String]

    static let all: [WidgetLanguage: WidgetStrings] = [
        .ko: WidgetStrings(
            routineName: "오늘의 리셋",
            routineDescription: "오늘 교체할 소모품을 앱을 열지 않고 체크해요.",
            routineOpenAppOnce: "앱을 한 번 열면\n교체할 품목이 보여요",
            routineNoneToday: "오늘 교체할 품목이 없어요",
            done: "완료",
            dashboardName: "관리 대시보드",
            dashboardDescription: "관리 양호율과 연속 '지연 0' 기록을 보여줘요.",
            dashboardOpenAppOnce: "앱을 한 번 열면\n관리 현황이 보여요",
            healthy: "관리 양호",
            streak: { "\($0)일 연속" },
            streakNoOverdue: { "\($0)일 연속 지연 0" },
            overdueCount: { "교체일이 지난 품목 \($0)개" },
            noUpcoming: "다가오는 교체가 없어요",
            sampleNames: ["칫솔", "샤워기 필터", "정수기 필터"]),
        .en: WidgetStrings(
            routineName: "Today’s Reset",
            routineDescription: "Check off today’s items without opening the app.",
            routineOpenAppOnce: "Open the app once\nto see what’s due",
            routineNoneToday: "Nothing to replace today",
            done: "Done",
            dashboardName: "Care Dashboard",
            dashboardDescription: "Shows your on-track rate and no-overdue streak.",
            dashboardOpenAppOnce: "Open the app once\nto see your status",
            healthy: "On track",
            streak: { "\($0)-day streak" },
            streakNoOverdue: { "\($0) days, none overdue" },
            overdueCount: { $0 == 1 ? "1 item overdue" : "\($0) items overdue" },
            noUpcoming: "Nothing coming up",
            sampleNames: ["Toothbrush", "Shower Filter", "Water Filter"]),
        .ja: WidgetStrings(
            routineName: "今日のリセット",
            routineDescription: "アプリを開かずに、今日交換する消耗品をチェックできます。",
            routineOpenAppOnce: "アプリを一度開くと\n交換するアイテムが表示されます",
            routineNoneToday: "今日交換するものはありません",
            done: "完了",
            dashboardName: "管理ダッシュボード",
            dashboardDescription: "管理良好率と「遅れなし」の連続記録を表示します。",
            dashboardOpenAppOnce: "アプリを一度開くと\n管理状況が表示されます",
            healthy: "良好",
            streak: { "\($0)日連続" },
            streakNoOverdue: { "\($0)日連続 遅れなし" },
            overdueCount: { "交換日超過 \($0)件" },
            noUpcoming: "近い交換はありません",
            sampleNames: ["歯ブラシ", "シャワーフィルター", "浄水器フィルター"]),
        .zh: WidgetStrings(
            routineName: "今日重置",
            routineDescription: "无需打开应用，即可勾选今天要更换的消耗品。",
            routineOpenAppOnce: "打开一次应用\n即可查看需更换的物品",
            routineNoneToday: "今天没有需要更换的物品",
            done: "完成",
            dashboardName: "管理面板",
            dashboardDescription: "显示管理良好率和连续“无逾期”记录。",
            dashboardOpenAppOnce: "打开一次应用\n即可查看管理状况",
            healthy: "良好",
            streak: { "连续\($0)天" },
            streakNoOverdue: { "连续\($0)天无逾期" },
            overdueCount: { "\($0)件已过更换日" },
            noUpcoming: "近期没有要更换的",
            sampleNames: ["牙刷", "花洒过滤器", "净水器滤芯"]),
    ]
}
