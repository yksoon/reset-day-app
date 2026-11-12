import Foundation

/// 앱(modules/reset-day-widget/ios/ResetDayWidgetModule.swift)과 공유하는 App Group 저장소.
/// 키·형식은 앱 모듈과 같아야 한다.
enum SharedStore {
    static let appGroup = "group.com.yksoon.resetday"
    private static let snapshotKey = "rd.widget.snapshot.v1"
    private static let queueKey = "rd.widget.pendingActions.v1"

    private static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }

    static func loadSnapshot() -> WidgetSnapshot? {
        guard let json = defaults?.string(forKey: snapshotKey), let data = json.data(using: .utf8),
              let snapshot = try? JSONDecoder().decode(WidgetSnapshot.self, from: data),
              snapshot.version == WidgetSnapshot.supportedVersion
        else { return nil }
        return snapshot
    }

    static func saveSnapshot(_ snapshot: WidgetSnapshot) {
        guard let data = try? JSONEncoder().encode(snapshot) else { return }
        defaults?.set(String(decoding: data, as: UTF8.self), forKey: snapshotKey)
    }

    /// 위젯 → 앱 액션 큐에 추가. 같은 품목·같은 날짜 액션은 한 번만 쌓는다.
    static func enqueue(_ action: PendingAction) {
        let raw = defaults?.string(forKey: queueKey) ?? "[]"
        var queue = (try? JSONDecoder().decode([PendingAction].self, from: Data(raw.utf8))) ?? []
        guard !queue.contains(where: { $0.itemId == action.itemId && $0.date == action.date }) else { return }
        queue.append(action)
        guard let data = try? JSONEncoder().encode(queue) else { return }
        defaults?.set(String(decoding: data, as: UTF8.self), forKey: queueKey)
    }
}
