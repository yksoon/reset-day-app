import type { LucideProps } from 'lucide-react-native';
import { createElement } from 'react';

import { getIconComponent } from '@/constants/icons';

interface AppIconProps extends LucideProps {
  /** `src/constants/icons.ts`의 ICON_MAP 키 */
  name: string;
}

/** 저장된 아이콘 키(문자열)로 lucide 아이콘을 렌더링 */
export function AppIcon({ name, ...props }: AppIconProps) {
  return createElement(getIconComponent(name), props);
}
