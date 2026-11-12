import AppIntents
import UserNotifications
import WidgetKit

/// '오늘의 리셋' 위젯 체크박스 — 앱을 열지 않고 품목을 오늘 교체 완료로 표시한다.
/// 1) 스냅샷을 낙관적으로 갱신  2) 앱에 넘길 액션을 큐에 쌓음  3) 이 품목의 대기 중인 로컬 알림 제거  4) 위젯 리로드
/// 앱은 다음 실행·복귀 때 큐를 비우며 store에 반영하고 알림을 전체 재예약한다 (src/utils/widgetSync.ts).
struct ToggleRoutineIntent: AppIntent {
    static let title: LocalizedStringResource = "교체 완료 표시"
    static let description = IntentDescription("소모품을 오늘 교체한 것으로 표시합니다.")
    static let isDiscoverable: Bool = false

    @Parameter(title: "품목 ID") var itemId: String

    init() {}
    init(itemId: String) { self.itemId = itemId }

    func perform() async throws -> some IntentResult {
        guard var snapshot = SharedStore.loadSnapshot(),
              let index = snapshot.items.firstIndex(where: { $0.id == itemId }) else { return .result() }

        let today = LocalDay.string(.now)
        let item = snapshot.items[index]
        // 이미 오늘 교체한 품목이면 다시 처리하지 않는다 (연타·중복 탭)
        guard LocalDay.days(from: item.lastReplacedDate, to: today) > 0 else { return .result() }

        snapshot.items[index].lastReplacedDate = today
        snapshot.items[index].nextReplaceDate = LocalDay.adding(item.cycleDays, to: today)
        SharedStore.saveSnapshot(snapshot)

        SharedStore.enqueue(PendingAction(
            actionId: UUID().uuidString, type: "markReplaced", itemId: itemId, date: today,
            createdAt: ISO8601DateFormatter().string(from: .now)))

        // expo-notifications는 content.data를 userInfo["body"]에 담는다 → 이 품목의 예정 알림만 제거
        let center = UNUserNotificationCenter.current()
        let pending = await center.pendingNotificationRequests()
        let ids = pending
            .filter { ($0.content.userInfo["body"] as? [String: Any])?["itemId"] as? String == itemId }
            .map(\.identifier)
        if !ids.isEmpty { center.removePendingNotificationRequests(withIdentifiers: ids) }

        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}
