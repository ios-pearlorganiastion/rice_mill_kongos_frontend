'use client';

import { Suspense } from 'react';
import DispatchScreen from '../../components/dispatch/DispatchScreen';

export default function SalesDispatchPage() {
  return (
    <Suspense>
      <DispatchScreen />
    </Suspense>
  );
}
