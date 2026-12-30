import assert from 'assert';
import validator from '../src/index';

describe('isIdentityCard EG current-year birth dates', () => {
  const RealDate = Date;

  before(() => {
    // Pin "today" to 2026-06-15 so the current-year branches of the EG
    // validator are exercised deterministically, whatever the run date is.
    class FakeDate extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : ['2026-06-15T12:00:00']));
      }

      static now() {
        return new RealDate('2026-06-15T12:00:00').getTime();
      }
    }
    global.Date = FakeDate;
  });

  after(() => {
    global.Date = RealDate;
  });

  it('accepts birth dates earlier in the current year', () => {
    // All numbers are synthetic, constructed for these tests.
    assert.strictEqual(validator.isIdentityCard('32605150112345', 'EG'), true); // 2026-05-15
    assert.strictEqual(validator.isIdentityCard('32606100112345', 'EG'), true); // 2026-06-10
    assert.strictEqual(validator.isIdentityCard('32606150112345', 'EG'), true); // 2026-06-15, today
  });

  it('rejects birth dates later in the current year', () => {
    assert.strictEqual(validator.isIdentityCard('32606200112345', 'EG'), false); // 2026-06-20
    assert.strictEqual(validator.isIdentityCard('32607150112345', 'EG'), false); // 2026-07-15
  });
});
