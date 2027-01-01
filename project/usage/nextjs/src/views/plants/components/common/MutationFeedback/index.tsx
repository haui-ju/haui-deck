'use client';

import { isApiError } from '@haui-ju/api';
import { useT } from '@haui-ju/i18n/react';
import type { FC } from 'react';

interface Props {
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
  error: unknown;
}

const statusOf = (error: unknown) => {
  if (isApiError(error)) return error.status;
  return 0;
};

/**
 * Estado de una mutación en texto: enviando, hecho o el código con el que falló.
 *
 * @param isPending - `boolean`. La petición está en curso.
 * @param isSuccess - `boolean`. Terminó bien.
 * @param isError - `boolean`. Terminó con error.
 * @param error - `unknown`. El error; si es un `ApiError` se muestra su código HTTP.
 *
 * @example
 * <MutationFeedback {...mutation} />
 */
const MutationFeedback: FC<Props> = ({ isPending, isSuccess, isError, error }) => {
  const t = useT('plants');

  return (
    <>
      {isPending && <span> {t('mutation.pending')}</span>}
      {isSuccess && <span> {t('mutation.success')}</span>}
      {isError && <span> {t('mutation.error', { status: statusOf(error) })}</span>}
    </>
  );
};

export default MutationFeedback;
