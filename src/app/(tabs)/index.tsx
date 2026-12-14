import { ItemListScreen } from '@/components/screens/ItemListScreen';

/** 소모품 탭 (URL `/`). 위젯 딥링크 `resetdayapp://?action=add`와 최초 실행 가이드는 이 탭이 처리한다 */
export default function ConsumablesTab() {
  return <ItemListScreen kind="consumable" isPrimary />;
}
