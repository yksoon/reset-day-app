import { requireOptionalNativeModule } from 'expo';

import type { ResetDayWidgetNativeModule } from './ResetDayWidget.types';

/**
 * Expo Go·웹·네이티브 모듈 미포함 빌드에서는 null → 호출부가 아무것도 하지 않는다.
 * (requireNativeModule은 모듈이 없으면 throw하므로 쓰지 않는다)
 */
export default requireOptionalNativeModule<ResetDayWidgetNativeModule>('ResetDayWidget');
