import path from 'path';
import parse from 'url-parse';

export interface Parsed {
  dialect: string;
  host: string;
  storage?: string;
  database?: string;
  port?: string;
  username?: string;
  password?: string;
  dialectOptions?: NodeJS.Dict<string | string[]>;
}

export interface ParseOptions {
  storage?: string;
}

export default function parseUrl(sourceUrl: string, options: ParseOptions = {}): Parsed {
  const urlParts = parse(sourceUrl, true);
  const parsed = {
    dialect: (urlParts.protocol ?? '').replace(/:$/, ''),
    host: urlParts.hostname,
  } as Parsed;

  if (parsed.dialect === 'sqlite' && urlParts.pathname && urlParts.pathname.indexOf('/:memory') !== 0) {
    parsed.storage = path.resolve(options.storage || path.join(parsed.host, urlParts.pathname));
  }

  if (urlParts.pathname) {
    const database = urlParts.pathname.replace(/^\//, '');
    try {
      parsed.database = decodeURIComponent(database);
    } catch {
      // Paths with literal percent signs or invalid UTF-8 were accepted as-is.
      parsed.database = database;
    }
  }

  if (urlParts.port) {
    parsed.port = urlParts.port;
  }

  if (urlParts.auth) {
    parsed.username = decodeURIComponent(urlParts.username);
    if (urlParts.password) parsed.password = decodeURIComponent(urlParts.password);
  }

  if (urlParts.query) {
    if (parsed.dialectOptions) parsed.dialectOptions = { ...parsed.dialectOptions, ...urlParts.query };
    else parsed.dialectOptions = urlParts.query;
  }

  return parsed;
}
