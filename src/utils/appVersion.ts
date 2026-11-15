import { isRunningInExpoGo } from 'expo';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * 설정 > 앱 정보의 버전 표시 — 스토어(App Store Connect / Play Console)에 올라간 값과 같게.
 *
 * EAS production은 `appVersionSource: "remote"` + `autoIncrement`라 빌드 번호가 app.json에 없고
 * EAS 서버에서 올라간다 → 네이티브 바이너리 값(`CFBundleShortVersionString`·`CFBundleVersion` /
 * `versionName`·`versionCode`)을 읽어 `1.0.0 (2)`처럼 보여준다.
 *
 * Expo Go에서는 expo-application이 Expo Go 앱 자신의 버전을 돌려주므로 쓰지 않고,
 * 웹·값이 없는 환경과 함께 `expoConfig.version`으로 폴백한다.
 */
export function getAppVersionLabel(): string {
  const configVersion = Constants.expoConfig?.version ?? '1.0.0';
  if (Platform.OS === 'web' || isRunningInExpoGo()) return configVersion;

  const version = Application.nativeApplicationVersion;
  const build = Application.nativeBuildVersion;
  if (!version) return configVersion;
  return build ? `${version} (${build})` : version;
}

/**
 * 홈 화면·OS 설정·위젯 목록에 보이는 앱 이름 (app.json `name`).
 * 현지화된 표시 이름이 없어 기기 언어와 관계없이 같은 값이 보인다 → 설정 가이드가 이 이름으로 안내한다.
 */
export function getAppDisplayName(fallback: string): string {
  return Constants.expoConfig?.name ?? fallback;
}
