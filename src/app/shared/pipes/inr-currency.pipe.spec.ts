import { InrCurrencyPipe } from './inr-currency.pipe';

describe('InrCurrencyPipe', () => {
  it('formats paise into INR currency accurately', () => {
    const pipe = new InrCurrencyPipe();
    expect(pipe.transform(295000)).toContain('2,950');
    expect(pipe.transform(15050)).toContain('150.50');
    expect(pipe.transform(null)).toContain('0');
  });
});
