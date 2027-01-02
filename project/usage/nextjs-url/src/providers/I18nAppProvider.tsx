import type { ComponentProps, FC } from 'react';
import { I18nProvider } from '@haui-ju/i18n/next/client';

type Props = ComponentProps<typeof I18nProvider>;

/**
 * Provider de i18n de la app: el layout le pasa lo que devuelve loadI18n.
 *
 * @param props - `Props`. Lo que devuelve `loadI18n`, tal cual.
 */
const I18nAppProvider: FC<Props> = props => <I18nProvider {...props} />;

export default I18nAppProvider;
