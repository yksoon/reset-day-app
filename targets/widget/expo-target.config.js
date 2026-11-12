/**
 * iOS 홈 화면 위젯 확장 (@bacons/apple-targets). `npx expo prebuild` 때 Xcode 타깃이 생성된다.
 * App Group은 app.json의 ios.entitlements와 같은 값을 쓴다 (앱 ↔ 위젯 데이터 공유).
 * 설계: docs/widgets/ARCHITECTURE.md §2
 */
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'ResetDayWidgetExtension',
  displayName: '리셋데이',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit', 'AppIntents'],
  colors: {
    $accent: '#34D399',
    $widgetBackground: { color: '#0F3527', darkColor: '#0A2219' },
  },
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
});
