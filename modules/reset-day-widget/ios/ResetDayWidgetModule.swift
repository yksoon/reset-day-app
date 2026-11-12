import ExpoModulesCore
import WidgetKit

/// 앱 → 위젯 브리지 (iOS). 위젯 확장과 같은 App Group의 UserDefaults로 데이터를 주고받는다.
/// 키·형식은 targets/widget/SharedStore.swift와 같아야 한다.
public class ResetDayWidgetModule: Module {
  private static let appGroup = "group.com.yksoon.resetday"
  private static let snapshotKey = "rd.widget.snapshot.v1"
  private static let queueKey = "rd.widget.pendingActions.v1"

  private var defaults: UserDefaults? { UserDefaults(suiteName: Self.appGroup) }

  public func definition() -> ModuleDefinition {
    Name("ResetDayWidget")

    AsyncFunction("setSnapshot") { (json: String) in
      self.defaults?.set(json, forKey: Self.snapshotKey)
    }

    AsyncFunction("reloadAll") {
      WidgetCenter.shared.reloadAllTimelines()
    }

    /// 위젯이 쌓은 액션을 읽고 비운다. 비우는 쪽은 앱 하나뿐이다.
    AsyncFunction("takePendingActions") { () -> String in
      let json = self.defaults?.string(forKey: Self.queueKey) ?? "[]"
      self.defaults?.set("[]", forKey: Self.queueKey)
      return json
    }
  }
}
