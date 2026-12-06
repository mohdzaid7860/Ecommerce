import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'inrCurrency'
})
export class InrCurrencyPipe implements PipeTransform {
  transform(paise: number | null | undefined, showDecimals = false): string {
    const value = typeof paise === 'number' && Number.isFinite(paise) ? paise : 0;
    const rupees = value / 100;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: showDecimals ? 2 : value % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    }).format(rupees);
  }
}
