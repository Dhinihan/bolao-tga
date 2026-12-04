import type { BolaoStateResponse } from '@/lib/types';
import type { AdminApi } from './api';

export interface AdminTabProps {
  state: BolaoStateResponse;
  api: AdminApi;
  applyState: (next: BolaoStateResponse) => void;
  notify: (message: string, kind?: 'ok' | 'error') => void;
}
