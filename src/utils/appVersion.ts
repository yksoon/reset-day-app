import { isRunningInExpoGo } from 'expo';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { deviceLanguage } from '@/i18n/resolve';
import type { AppLanguage } from '@/i18n/types';

import en from '../../languages/en.json';
import ja from '../../languages/ja.json';
import ko from '../../languages/ko.json';
import zhHans from '../../languages/zh-Hans.json';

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

/** 기기 언어별 홈 화면 이름 — app.json `locales`(languages/*.json)와 같은 파일을 읽는다 */
const DEVICE_APP_NAMES: Record<AppLanguage, string> = {
  ko: ko.ios.CFBundleDisplayName,
  en: en.ios.CFBundleDisplayName,
  ja: ja.ios.CFBundleDisplayName,
  zh: zhHans.ios.CFBundleDisplayName,
};

/**
 * 홈 화면·OS 설정·위젯 목록에 보이는 앱 이름.
 * 앱 언어 설정이 아니라 **기기 언어**를 따른다 (OS가 InfoPlist.strings / values-b+xx로 고른다)
 * → 설정 가이드가 이 이름으로 안내한다. ko·en·ja·zh 외 기기는 iOS 기준 영어 이름.
 */
export function getAppDisplayName(fallback: string): string {
  return DEVICE_APP_NAMES[deviceLanguage()] ?? Constants.expoConfig?.name ?? fallback;
}
