import assert from 'assert';
import path from 'path';

import parse from 'sequelize-parse-url';

describe('Instantiation with a URL string', () => {
  it('should accept username, password, host, port, and database', () => {
    const config = parse('mysql://user:pass@example.com:9821/dbname');

    assert.equal(config.dialect, 'mysql');

    assert.equal(config.database, 'dbname');
    assert.equal(config.host, 'example.com');
    assert.equal(config.username, 'user');
    assert.equal(config.password, 'pass');
    assert.equal(config.port, '9821');
  });

  it('should decode credentials and the database after separating URL components', () => {
    const config = parse('postgres://us%3Aer%40example:p%40ss%3A%2F@localhost/%2Fdb%3Fname%23x?ssl=true');

    assert.equal(config.username, 'us:er@example');
    assert.equal(config.password, 'p@ss:/');
    assert.equal(config.database, '/db?name#x');
    assert.equal(config.dialectOptions?.ssl, 'true');
  });

  it('should decode UTF-8 and percent escapes once and keep literal plus signs', () => {
    const config = parse('postgres://us+er%2540:p%253A%2B@localhost/caf%C3%A9+%252F');

    assert.equal(config.username, 'us+er%40');
    assert.equal(config.password, 'p%3A+');
    assert.equal(config.database, 'café+%2F');
  });

  it('should preserve database names with malformed escapes', () => {
    assert.equal(parse('postgres://localhost/100%').database, '100%');
    assert.equal(parse('postgres://localhost/db%E0%A4').database, 'db%E0%A4');
  });

  describe('sqllite path initialization', () => {
    // let current = Support.sequelize;
    const current = { dialect: 'sqlite' };
    if (current.dialect === 'sqlite') {
      it('should accept relative paths for sqlite', () => {
        const options = parse('sqlite:subfolder/dbname.db');
        assert.equal(options.dialect, 'sqlite');
        assert.equal(options.storage, path.resolve('subfolder', 'dbname.db'));
      });

      it('should accept absolute paths for sqlite', () => {
        const options = parse('sqlite:/home/abs/dbname.db');
        assert.equal(options.dialect, 'sqlite');
        assert.equal(options.storage, path.resolve('/home/abs/dbname.db'));
      });

      it('should prefer storage in options object', () => {
        const options = parse('sqlite:/home/abs/dbname.db', { storage: '/completely/different/path.db' });
        assert.equal(options.dialect, 'sqlite');
        assert.equal(options.storage, path.resolve('/completely/different/path.db'));
      });

      it('should decode the database name without changing the sqlite storage path', () => {
        const options = parse('sqlite:subfolder/my%20db.db');
        assert.equal(options.database, 'subfolder/my db.db');
        assert.equal(options.storage, path.resolve('subfolder', 'my%20db.db'));
      });

      it('should be able to use :memory:', () => {
        const options = parse('sqlite://:memory:');
        assert.equal(options.dialect, 'sqlite');

        // empty host is treated as :memory:
        assert.equal(options.host, ':memory');
        assert.equal(options.storage, undefined);
      });
    }
  });

  it('should work with no authentication options', () => {
    const options = parse('mysql://example.com:9821/dbname');

    assert.ok(!options.username);
    assert.equal(options.password, null);
  });

  it('should work with no authentication options and passing additional options', () => {
    const options = parse('mysql://example.com:9821/dbname', {});

    assert.ok(!options.username);
    assert.equal(options.password, null);
  });

  it('should pass query string parameters to dialectOptions', () => {
    const options = parse('mysql://example.com:9821/dbname?ssl=true');
    const dialectOptions = options.dialectOptions ?? {};

    assert.equal(dialectOptions.ssl, 'true');
  });
});
