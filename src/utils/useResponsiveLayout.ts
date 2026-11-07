import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

import { layout, spacing } from '@/constants/theme';

/**
 * 폴더블(iPhone Duo / 갤럭시 Z 폴드)·대화면 반응형 레이아웃.
 * 참고: https://expo.dev/blog/supporting-iphone-duo
 *
 * 원칙
 * - 크기는 렌더 시점에 `useWindowDimensions()`로만 읽는다. (`Dimensions` 캐싱·`Platform.isPad` 금지)
 * - 접고 펼 때 디자인을 바꾸지 않고 "넓히기만" 한다. 컴포넌트 트리는 그대로 유지한다.
 * - 4방향 Safe Area를 모두 반영한다. iPhone Duo는 접힘/가로 펼침/Split View에서
 *   시스템 바를 좌·우 세로 레일로 옮기며, 이때 top은 0이 되고 left/right에 ~84pt가 들어온다.
 *
 * 브레이크포인트
 * - Compact  (< 600): 일반 폰, 접은 화면, Split View 좁은 창 → 1열
 * - Expanded (≥ 600): 펼친 화면, 태블릿, 넓은 Split View → 50:50 2열
 *   2열의 가운데 간격(거터)을 "창의 정중앙"에 맞추고 힌지 폭(24~40pt)보다 넓게 잡아,
 *   부분 접힘(Book pose)에서도 카드·글자·버튼이 접히는 선에 걸치지 않게 한다.
 */
export interface DialogPlacement {
  width: number;
  /** 창 왼쪽 끝 기준 다이얼로그 x 위치 */
  left: number;
  maxHeight: number;
  /** true면 힌지를 피해 한쪽 절반(오른쪽) 안에 배치됨 */
  avoidsFold: boolean;
}

export interface ResponsiveLayout {
  width: number;
  height: number;
  insets: EdgeInsets;
  isExpanded: boolean;
  columns: number;
  columnGap: number;
  /** 카드 1개(1열 폭) */
  itemWidth: number;
  /** 기본 좌우 여백 (안전 영역 제외) */
  horizontalPadding: number;
  /** 콘텐츠 컨테이너의 실제 좌·우 패딩 (안전 영역 + 여백 포함) */
  paddingLeft: number;
  paddingRight: number;
  /** 플로팅 버튼 등 우측 고정 요소의 right 값 (insets.right 포함) */
  floatingRight: number;
  /** 커스텀 다이얼로그(Android 시트, 전면 광고) 배치 */
  dialog: DialogPlacement;
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isExpanded = width >= layout.expandedBreakpoint;

  const horizontalPadding = isExpanded ? spacing.xxxl : spacing.xl;

  let columns: number;
  let columnGap: number;
  let itemWidth: number;
  let paddingLeft: number;
  let paddingRight: number;

  if (isExpanded) {
    columns = 2;
    columnGap = layout.foldSafeGap;
    const halfMinusGap = width / 2 - columnGap / 2;
    // 좌우 중 더 큰 안전 영역(레일)을 기준으로 두 열을 같은 폭으로 → 거터가 창 정중앙(힌지)에 위치
    itemWidth = Math.floor(
      Math.min(
        halfMinusGap - insets.left - horizontalPadding,
        halfMinusGap - insets.right - horizontalPadding,
        (layout.expandedMaxWidth - columnGap) / 2,
      ),
    );
    paddingLeft = halfMinusGap - itemWidth;
    paddingRight = halfMinusGap - itemWidth;
  } else {
    columns = 1;
    columnGap = 0;
    paddingLeft = insets.left + horizontalPadding;
    paddingRight = insets.right + horizontalPadding;
    itemWidth = Math.floor(width - paddingLeft - paddingRight);
  }

  return {
    width,
    height,
    insets,
    isExpanded,
    columns,
    columnGap,
    itemWidth,
    horizontalPadding,
    paddingLeft,
    paddingRight,
    floatingRight: paddingRight,
    dialog: getDialogPlacement(width, height, insets, isExpanded),
  };
}

/**
 * 커스텀 다이얼로그 위치.
 * Expanded에서 창의 한쪽 절반에 다이얼로그가 들어갈 공간이 있으면 오른쪽 절반 가운데에 두어
 * 힌지(창 정중앙)를 가로지르지 않게 한다. 공간이 부족하면 화면 가운데에 둔다.
 * (iOS의 ItemFormModal/SettingsModal은 시스템 pageSheet를 쓰므로 OS가 힌지를 피해 배치한다)
 */
function getDialogPlacement(
  width: number,
  height: number,
  insets: EdgeInsets,
  isExpanded: boolean,
): DialogPlacement {
  const margin = spacing.xl;
  const maxHeight = Math.round((height - insets.top - insets.bottom) * 0.88);

  if (isExpanded) {
    const halfStart = width / 2 + layout.foldSafeGap / 2;
    const halfAvailable = width - insets.right - margin - (halfStart + margin);
    if (halfAvailable >= layout.dialogMinWidth) {
      const dialogWidth = Math.min(layout.dialogWidth, halfAvailable);
      return {
        width: dialogWidth,
        left: halfStart + margin + (halfAvailable - dialogWidth) / 2,
        maxHeight,
        avoidsFold: true,
      };
    }
  }

  const available = width - insets.left - insets.right - margin * 2;
  const dialogWidth = Math.min(layout.dialogWidth, available);
  return {
    width: dialogWidth,
    left: insets.left + margin + (available - dialogWidth) / 2,
    maxHeight,
    avoidsFold: false,
  };
}
