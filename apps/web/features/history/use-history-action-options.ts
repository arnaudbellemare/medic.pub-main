import { useI18n } from '@/locales/client';

export const useHistoryActionOptions = () => {
  const t = useI18n();
  return [
    { value: 'CREATE', label: t('history.actions.CREATE') },
    { value: 'READ', label: t('history.actions.READ') },
    { value: 'UPDATE', label: t('history.actions.UPDATE') },
    { value: 'DELETE', label: t('history.actions.DELETE') },
    { value: 'EXPORT', label: t('history.actions.EXPORT') },
    { value: 'PRINT', label: t('history.actions.PRINT') },
    { value: 'SHARE', label: t('history.actions.SHARE') },
    { value: 'LOGIN', label: t('history.actions.LOGIN') },
    { value: 'LOGOUT', label: t('history.actions.LOGOUT') },
    { value: 'GRANT_ACCESS', label: t('history.actions.GRANT_ACCESS') },
    { value: 'REVOKE_ACCESS', label: t('history.actions.REVOKE_ACCESS') },
    { value: 'OTHER', label: t('history.actions.OTHER') }
  ];
};
