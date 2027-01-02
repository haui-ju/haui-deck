/**
 * Expresión (sin anclar) de las rutas de metadatos de Next que el proxy de idioma deja pasar sin prefijar: `/opengraph-image`, `/twitter-image`, `/icon`, `/apple-icon` (con número o hash: `/icon1`, `/icon-3f2a`, o un id: `/icon/0`). Los archivos con extensión (`/favicon.ico`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`) ya los cubre `STATIC_EXTENSIONS`.
 */
export const METADATA_ROUTES =
  '(?:opengraph-image|twitter-image|icon|apple-icon)(?:\\d+|-[\\w-]+)?(?:/|$)';
