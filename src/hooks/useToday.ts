import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { todayString } from '@/utils/date';

/** 오늘 날짜('YYYY-MM-DD'). 앱이 다시 활성화될 때 날짜가 바뀌었으면 갱신한다. */
export function useToday(): string {
  const [today, setToday] = useState(todayString);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') setToday(todayString());
    });
    return () => subscription.remove();
  }, []);

  return today;
}
