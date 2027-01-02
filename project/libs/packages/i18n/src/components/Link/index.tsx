import NextLink from 'next/link';
import type { ComponentProps, FC } from 'react';
import { useLocalePath } from '@hooks/useLocalePath';
import type { Locale } from '@typings/i18n.type';

interface Props extends Omit<ComponentProps<typeof NextLink>, 'href'> {
  href: string;
  locale?: Locale;
}

const EXTERNAL = /^[a-z][a-z\d+.-]*:/i;
const SAME_PAGE = /^[?#]/;

/**
 * `Link` de Next que antepone el idioma activo a la ruta (`/about` se vuelve `/es/about`) para el idioma en la URL.
 *
 * Las direcciones con esquema (`https:`, `mailto:`) y las que empiezan con `#` o `?` (`#faq`, `?tab=1`, relativas a la página actual) no se tocan. Una ruta que empieza con `//` se trata como ruta interna (`/es/evil.com`), nunca como otro sitio.
 *
 * @param props - `Props`. Las de `next/link` con `href` solo texto, y `locale` opcional para enlazar a otro idioma (uno de `locales`; si no existe, se usa el activo).
 *
 * @example
 * <Link href="/about">{t('nav.about')}</Link>
 * <Link href="/about" locale="en">English</Link>
 */
const Link: FC<Props> = ({ href, locale, ...rest }) => {
  const path = useLocalePath();
  if (EXTERNAL.test(href) || SAME_PAGE.test(href)) return <NextLink href={href} {...rest} />;
  return <NextLink href={path(href, locale)} {...rest} />;
};

export default Link;
