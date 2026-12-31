import { describe, expect, it } from 'vitest';
import {
  calculateDateDifference,
  calculateDiscount,
  calculateExactAge,
  calculateGst,
  calculatePercentage,
  calculateTip,
  COMMON_INDIAN_GST_RATES,
  formatYmdToDmy,
  isLeapYear,
  parseFlexibleDateInput,
  parseStrictYmdDate,
  type GstMode,
} from '../../../src/core/calculators';
import type { TipInput } from '../../../src/core/calculators/finance';
describe('Percentage Calculator', () => {
  it('computes all five percentage modes accurately and rejects division by zero', () => {
    const pOf = calculatePercentage({ mode: 'percent-of', a: 15, b: 200 });
    expect(pOf.ok && pOf.data.primaryValue).toBe(30);

    const whatPct = calculatePercentage({ mode: 'what-percent', a: 25, b: 200 });
    expect(whatPct.ok && whatPct.data.primaryFormatted).toBe('12.5%');

    const inc = calculatePercentage({ mode: 'percent-increase', a: 100, b: 25 });
    expect(inc.ok && inc.data.primaryValue).toBe(125);

    const dec = calculatePercentage({ mode: 'percent-decrease', a: 80, b: 25 });
    expect(dec.ok && dec.data.primaryValue).toBe(60);

    const diff = calculatePercentage({ mode: 'percent-difference', a: 40, b: 60 });
    expect(diff.ok && diff.data.primaryFormatted).toBe('40%');

    const zeroDiv = calculatePercentage({ mode: 'what-percent', a: 10, b: 0 });
    expect(zeroDiv.ok).toBe(false);
  });

it('rejects invalid modes and non-finite inputs', () => {
  expect(
    calculatePercentage({
      mode: 'invalid' as never,
      a: 10,
      b: 20,
    }).ok,
  ).toBe(false);

  expect(calculatePercentage({ mode: 'percent-of', a: NaN, b: 20 }).ok).toBe(false);
  expect(calculatePercentage({ mode: 'percent-of', a: 10, b: Infinity }).ok).toBe(false);
});

it('rejects calculations that overflow the supported numeric range', () => {
  expect(
    calculatePercentage({
      mode: 'percent-of',
      a: Number.MAX_VALUE,
      b: Number.MAX_VALUE,
    }).ok,
  ).toBe(false);

  expect(
    calculatePercentage({
      mode: 'percent-increase',
      a: Number.MAX_VALUE,
      b: 100,
    }).ok,
  ).toBe(false);
});

it('calculates percentage difference safely for very large finite values', () => {
  const result = calculatePercentage({
    mode: 'percent-difference',
    a: Number.MAX_VALUE,
    b: Number.MAX_VALUE / 2,
  });

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.primaryValue).toBe(66.6666666667);
    expect(Number.isFinite(result.data.primaryValue)).toBe(true);
  }
});

it('preserves valid negative values and percentage changes', () => {
  const result = calculatePercentage({
    mode: 'percent-decrease',
    a: -100,
    b: 20,
  });

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.primaryValue).toBe(-80);
  }
});

});

describe('Age & Date Difference Calculators', () => {
  it('calculates exact age across leap years and rejects future or invalid calendar dates', () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);

    const leapBirth = calculateExactAge('2000-02-29', '2026-02-28');
    expect(leapBirth.ok).toBe(true);
    if (leapBirth.ok) {
      expect(leapBirth.data.years).toBe(26);
      expect(leapBirth.data.months).toBe(0);
      expect(leapBirth.data.days).toBe(0);
      expect(leapBirth.data.isLeapYearBirth).toBe(true);
      expect(leapBirth.data.totalDays).toBeGreaterThan(9490);
    }

    const onBirthday = calculateExactAge('2000-02-29', '2024-02-29');
    expect(onBirthday.ok).toBe(true);
    if (onBirthday.ok) {
      expect(onBirthday.data.years).toBe(24);
      expect(onBirthday.data.months).toBe(0);
      expect(onBirthday.data.days).toBe(0);
    }

    expect(calculateExactAge('2030-01-01', '2026-12-09').ok).toBe(false);
    expect(calculateExactAge('2025-02-29', '2026-12-09').ok).toBe(false);
    expect(calculateExactAge('', '2026-12-09').ok).toBe(false);
  });
});
describe('Age Calculator — additional boundary and validation tests', () => {
  it('uses February 28 as the birthday for February 29 births in non-leap years', () => {
    const age = calculateExactAge('29/02/2000', '28/02/2025');

    expect(age.ok).toBe(true);

    if (age.ok) {
      expect(age.data.years).toBe(25);
      expect(age.data.months).toBe(0);
      expect(age.data.days).toBe(0);
      expect(age.data.daysUntilNextBirthday).toBe(365);
    }
  });

  it('handles the day before a mapped leap-day birthday', () => {
    const age = calculateExactAge('29/02/2000', '27/02/2025');

    expect(age.ok).toBe(true);

    if (age.ok) {
      expect(age.data.years).toBe(24);
      expect(age.data.months).toBe(11);
      expect(age.data.days).toBe(29);
      expect(age.data.daysUntilNextBirthday).toBe(1);
    }
  });

  it('handles a leap-day birthday in a leap year', () => {
    const age = calculateExactAge('29/02/2000', '29/02/2024');

    expect(age.ok).toBe(true);

    if (age.ok) {
      expect(age.data.years).toBe(24);
      expect(age.data.months).toBe(0);
      expect(age.data.days).toBe(0);
      expect(age.data.daysUntilNextBirthday).toBe(365);
    }
  });

  it('does not accept impossible dates or unsupported years', () => {
    expect(parseFlexibleDateInput('31/04/2024').ok).toBe(false);
    expect(parseFlexibleDateInput('29/02/1900').ok).toBe(false);
    expect(parseFlexibleDateInput('29/02/2000').ok).toBe(true);
    expect(parseFlexibleDateInput('01/01/0000').ok).toBe(false);
    expect(parseFlexibleDateInput('01/01/10000').ok).toBe(false);
  });

  it('rejects non-string date inputs without throwing', () => {
    expect(() =>
      parseFlexibleDateInput(null as unknown as string),
    ).not.toThrow();

    expect(
      parseFlexibleDateInput(null as unknown as string).ok,
    ).toBe(false);

    expect(
      parseStrictYmdDate(undefined as unknown as string).ok,
    ).toBe(false);
  });

  it('handles same-day age and consecutive-day age correctly', () => {
    const sameDay = calculateExactAge('15/06/2000', '15/06/2000');

    expect(sameDay.ok).toBe(true);

    if (sameDay.ok) {
      expect(sameDay.data.years).toBe(0);
      expect(sameDay.data.months).toBe(0);
      expect(sameDay.data.days).toBe(0);
      expect(sameDay.data.totalDays).toBe(0);
      expect(sameDay.data.daysUntilNextBirthday).toBe(365);
    }

    const nextDay = calculateExactAge('15/06/2000', '16/06/2000');

    expect(nextDay.ok).toBe(true);

    if (nextDay.ok) {
      expect(nextDay.data.totalDays).toBe(1);
      expect(nextDay.data.days).toBe(1);
    }
  });
  it('keeps date differences correct across month-end boundaries', () => {
    const result = calculateDateDifference(
      '31/01/2025',
      '28/02/2025',
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.years).toBe(0);
      expect(result.data.months).toBe(1);
      expect(result.data.days).toBe(0);
      expect(result.data.totalDays).toBe(28);
    }
  });


  it('computes calendar differences in either order including leap-year spans', () => {
    const fwd = calculateDateDifference('2024-01-31', '2024-03-02');
    expect(fwd.ok).toBe(true);
    if (fwd.ok) {
      expect(fwd.data.order).toBe('chronological');
      expect(fwd.data.years).toBe(0);
      expect(fwd.data.months).toBe(1);
      expect(fwd.data.days).toBe(2);
      // 2024 has Feb 29 (29 days in Feb + 2 days in March = 31 days total)
      expect(fwd.data.totalDays).toBe(31);
      expect(fwd.data.weeks).toBe(4);
      expect(fwd.data.remainingDaysAfterWeeks).toBe(3);
    }

    const rev = calculateDateDifference('2024-03-02', '2024-01-31');
    expect(rev.ok).toBe(true);
    if (rev.ok) {
      expect(rev.data.order).toBe('reversed');
      expect(rev.data.totalDays).toBe(31);
    }

    const same = calculateDateDifference('2026-05-10', '2026-05-10');
    expect(same.ok).toBe(true);
    if (same.ok) {
      expect(same.data.order).toBe('same-day');
      expect(same.data.totalDays).toBe(0);
    }
  });
});
describe('Discount, Tip, and GST Calculators', () => {
  it('supports single and sequential discounts with effective rate breakdown', () => {
    const single = calculateDiscount({ originalPrice: 1000, discountPercents: [25] });
    expect(single.ok).toBe(true);
    if (single.ok) {
      expect(single.data.finalPrice).toBe(750);
      expect(single.data.totalSavings).toBe(250);
    }

    const stacked = calculateDiscount({
      originalPrice: 1000,
      discountPercents: [20, 10],
    });
    expect(stacked.ok).toBe(true);
    if (stacked.ok) {
      expect(stacked.data.finalPrice).toBe(720);
      expect(stacked.data.totalSavings).toBe(280);
      expect(stacked.data.effectiveDiscountPercent).toBe(28);
      expect(stacked.data.steps).toHaveLength(2);
    }

    expect(calculateDiscount({ originalPrice: -10, discountPercents: [10] }).ok).toBe(
      false,
    );
    expect(calculateDiscount({ originalPrice: 100, discountPercents: [120] }).ok).toBe(
      false,
    );
  });

  it('handles zero prices, complete discounts, and fractional rates', () => {
    const zeroPrice = calculateDiscount({
      originalPrice: 0,
      discountPercents: [20],
    });

    expect(zeroPrice.ok).toBe(true);
    if (zeroPrice.ok) {
      expect(zeroPrice.data.finalPrice).toBe(0);
      expect(zeroPrice.data.totalSavings).toBe(0);
      expect(zeroPrice.data.effectiveDiscountPercent).toBe(0);
    }

    const fullDiscount = calculateDiscount({
      originalPrice: 500,
      discountPercents: [100],
    });

    expect(fullDiscount.ok).toBe(true);
    if (fullDiscount.ok) {
      expect(fullDiscount.data.finalPrice).toBe(0);
      expect(fullDiscount.data.totalSavings).toBe(500);
      expect(fullDiscount.data.effectiveDiscountPercent).toBe(100);
    }

    const fractional = calculateDiscount({
      originalPrice: 1000,
      discountPercents: [12.5, 7.5],
    });

    expect(fractional.ok).toBe(true);
    if (fractional.ok) {
      expect(fractional.data.finalPrice).toBe(809.38);
      expect(fractional.data.totalSavings).toBe(190.62);
    }
  });

  it('rejects invalid discount prices and percentages', () => {
    expect(
      calculateDiscount({ originalPrice: NaN, discountPercents: [10] }).ok,
    ).toBe(false);

    expect(
      calculateDiscount({ originalPrice: Infinity, discountPercents: [10] }).ok,
    ).toBe(false);

    expect(
      calculateDiscount({ originalPrice: 100, discountPercents: [-1] }).ok,
    ).toBe(false);

    expect(
      calculateDiscount({ originalPrice: 100, discountPercents: [101] }).ok,
    ).toBe(false);

    expect(
      calculateDiscount({ originalPrice: 100, discountPercents: [NaN] }).ok,
    ).toBe(false);

    expect(
      calculateDiscount({ originalPrice: 100, discountPercents: [] }).ok,
    ).toBe(false);
  });

  it('calculates tip, total bill, and per-person split accurately', () => {
    const res = calculateTip({ billAmount: 200, tipPercent: 15, splitCount: 4 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.tipAmount).toBe(30);
      expect(res.data.totalBill).toBe(230);
      expect(res.data.tipPerPerson).toBe(7.5);
      expect(res.data.totalPerPerson).toBe(57.5);
    }

    expect(calculateTip({ billAmount: 100, tipPercent: 10, splitCount: 0 }).ok).toBe(false);
  });

  it('handles exclusive and inclusive GST across common Indian slabs', () => {
    expect([...COMMON_INDIAN_GST_RATES]).toEqual([5, 12, 18, 28]);

    const exclusive = calculateGst({ amount: 1000, gstRatePercent: 18, mode: 'exclusive' });
    expect(exclusive.ok).toBe(true);
    if (exclusive.ok) {
      expect(exclusive.data.baseAmount).toBe(1000);
      expect(exclusive.data.gstAmount).toBe(180);
      expect(exclusive.data.cgstAmount).toBe(90);
      expect(exclusive.data.sgstAmount).toBe(90);
      expect(exclusive.data.finalAmount).toBe(1180);
    }

    const inclusive = calculateGst({ amount: 1180, gstRatePercent: 18, mode: 'inclusive' });
    expect(inclusive.ok).toBe(true);
    if (inclusive.ok) {
      expect(inclusive.data.baseAmount).toBe(1000);
      expect(inclusive.data.gstAmount).toBe(180);
      expect(inclusive.data.finalAmount).toBe(1180);
    }
  });

  it('handles zero amounts, zero tax, and fractional tax rates', () => {
    const zeroAmount = calculateGst({
      amount: 0,
      gstRatePercent: 18,
      mode: 'exclusive',
    });

    expect(zeroAmount.ok).toBe(true);
    if (zeroAmount.ok) {
      expect(zeroAmount.data.gstAmount).toBe(0);
      expect(zeroAmount.data.finalAmount).toBe(0);
    }

    const zeroRate = calculateGst({
      amount: 1000,
      gstRatePercent: 0,
      mode: 'exclusive',
    });

    expect(zeroRate.ok).toBe(true);
    if (zeroRate.ok) {
      expect(zeroRate.data.gstAmount).toBe(0);
      expect(zeroRate.data.finalAmount).toBe(1000);
    }

    const fractional = calculateGst({
      amount: 100,
      gstRatePercent: 7.5,
      mode: 'exclusive',
    });

    expect(fractional.ok).toBe(true);
    if (fractional.ok) {
      expect(fractional.data.gstAmount).toBe(7.5);
      expect(fractional.data.finalAmount).toBe(107.5);
    }
  });

  it('rejects invalid amounts, tax rates, and calculation modes', () => {
    expect(
      calculateGst({
        amount: -100,
        gstRatePercent: 18,
        mode: 'exclusive',
      }).ok,
    ).toBe(false);

    expect(
      calculateGst({
        amount: NaN,
        gstRatePercent: 18,
        mode: 'exclusive',
      }).ok,
    ).toBe(false);

    expect(
      calculateGst({
        amount: 100,
        gstRatePercent: -1,
        mode: 'exclusive',
      }).ok,
    ).toBe(false);

    expect(
      calculateGst({
        amount: 100,
        gstRatePercent: 501,
        mode: 'exclusive',
      }).ok,
    ).toBe(false);

    expect(
      calculateGst({
        amount: 100,
        gstRatePercent: Infinity,
        mode: 'inclusive',
      }).ok,
    ).toBe(false);

    expect(
      calculateGst({
        amount: 100,
        gstRatePercent: 18,
        mode: 'invalid' as GstMode,
      }).ok,
    ).toBe(false);
  });

  it('rejects calculations that overflow the supported numeric range', () => {
    const result = calculateGst({
      amount: Number.MAX_VALUE,
      gstRatePercent: 500,
      mode: 'exclusive',
    });

    expect(result.ok).toBe(false);
  });

it('handles zero values, one person, and fractional amounts', () => {
  const zero = calculateTip({
    billAmount: 0,
    tipPercent: 15,
    splitCount: 2,
  });

  expect(zero.ok).toBe(true);

  if (zero.ok) {
    expect(zero.data.tipAmount).toBe(0);
    expect(zero.data.totalBill).toBe(0);
    expect(zero.data.totalPerPerson).toBe(0);
  }

  const onePerson = calculateTip({
    billAmount: 100,
    tipPercent: 20,
    splitCount: 1,
  });

  expect(onePerson.ok).toBe(true);

  if (onePerson.ok) {
    expect(onePerson.data.totalPerPerson).toBe(120);
  }

  const fractional = calculateTip({
    billAmount: 99.99,
    tipPercent: 15,
    splitCount: 3,
  });

  expect(fractional.ok).toBe(true);

  if (fractional.ok) {
    expect(fractional.data.tipAmount).toBe(15);
    expect(fractional.data.totalBill).toBe(114.99);
    expect(fractional.data.tipPerPerson).toBe(5);
    expect(fractional.data.totalPerPerson).toBe(38.33);
  }
});

it('rejects invalid tip inputs and split counts', () => {
  const invalidInputs: TipInput[] = [
    { billAmount: -1, tipPercent: 10, splitCount: 2 },
    { billAmount: NaN, tipPercent: 10, splitCount: 2 },
    { billAmount: Infinity, tipPercent: 10, splitCount: 2 },
    { billAmount: 100, tipPercent: -1, splitCount: 2 },
    { billAmount: 100, tipPercent: NaN, splitCount: 2 },
    { billAmount: 100, tipPercent: Infinity, splitCount: 2 },
    { billAmount: 100, tipPercent: 10, splitCount: 0 },
    { billAmount: 100, tipPercent: 10, splitCount: -1 },
    { billAmount: 100, tipPercent: 10, splitCount: 1.5 },
    { billAmount: 100, tipPercent: 10, splitCount: 1001 },
  ];

  for (const input of invalidInputs) {
    expect(calculateTip(input).ok).toBe(false);
  }
});

it('rejects calculations that overflow the supported numeric range', () => {
  const result = calculateTip({
    billAmount: Number.MAX_VALUE,
    tipPercent: 200,
    splitCount: 2,
  });

  expect(result.ok).toBe(false);
});

});

describe('Flexible Date Parsing, Date Boundaries, and Discount Rounding', () => {
  it('parses DD/MM/YYYY, DD-MM-YYYY, and YYYY-MM-DD without timezone shifts and catches invalid dates', () => {
    const dmy = parseFlexibleDateInput('29/02/2024');
    expect(dmy.ok).toBe(true);
    if (dmy.ok) {
      expect(dmy.data.iso).toBe('2024-02-29');
      expect(formatYmdToDmy(dmy.data.iso)).toBe('29/02/2024');
    }

    const dash = parseFlexibleDateInput('05-08-1998');
    expect(dash.ok && dash.data.iso).toBe('1998-08-05');

    const iso = parseFlexibleDateInput('2026-12-01');
    expect(iso.ok && iso.data.iso).toBe('2026-12-01');

    // Non-leap year Feb 29, invalid month, incomplete input
    expect(parseFlexibleDateInput('29/02/2025').ok).toBe(false);
    expect(parseFlexibleDateInput('31/13/2025').ok).toBe(false);
    expect(parseFlexibleDateInput('12/05/20').ok).toBe(false);
    expect(parseFlexibleDateInput('').ok).toBe(false);
  });

  it('computes age and date differences accurately for typed DD/MM/YYYY boundary cases', () => {
    const age = calculateExactAge('29/02/2000', '28/02/2025');
    expect(age.ok).toBe(true);
    if (age.ok) {
  expect(age.data.years).toBe(25);
  expect(age.data.months).toBe(0);
  expect(age.data.days).toBe(0);
  // The next mapped birthday is February 28, 2026.
  expect(age.data.daysUntilNextBirthday).toBe(365);
}

    const dayBeforeMappedBday = calculateExactAge('29/02/2000', '27/02/2025');
    expect(dayBeforeMappedBday.ok && dayBeforeMappedBday.data.daysUntilNextBirthday).toBe(1);

    const sameDay = calculateDateDifference('15/06/2025', '15/06/2025');
    expect(sameDay.ok && sameDay.data.totalDays).toBe(0);
    expect(sameDay.ok && sameDay.data.order).toBe('same-day');

    const consecutive = calculateDateDifference('31/12/2024', '01/01/2025');
    expect(consecutive.ok && consecutive.data.totalDays).toBe(1);

    const diffMonthsYears = calculateDateDifference('15/01/2023', '20/03/2025');
    expect(diffMonthsYears.ok).toBe(true);
    if (diffMonthsYears.ok) {
      expect(diffMonthsYears.data.years).toBe(2);
      expect(diffMonthsYears.data.months).toBe(2);
      expect(diffMonthsYears.data.days).toBe(5);
    }

    const reversed = calculateDateDifference('20/03/2025', '15/01/2023');
    expect(reversed.ok).toBe(true);
    if (reversed.ok) {
      expect(reversed.data.order).toBe('reversed');
      expect(reversed.data.years).toBe(2);
      expect(reversed.data.months).toBe(2);
      expect(reversed.data.days).toBe(5);
    }
  });

  it('keeps originalPrice - totalSavings === finalPrice on half-cent discount rounding', () => {
    const res = calculateDiscount({ originalPrice: 10.01, discountPercents: [50] });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(Number((res.data.originalPrice - res.data.totalSavings).toFixed(2))).toBe(
        res.data.finalPrice,
      );
      const firstStep = res.data.steps[0];
      expect(firstStep).toBeDefined();
      if (firstStep) {
        expect(firstStep.savingsAmount + firstStep.priceAfter).toBeCloseTo(
          firstStep.priceBefore,
          2,
        );
      }
    }
    expect(calculateDiscount({ originalPrice: 100, discountPercents: [] }).ok).toBe(false);
  });
 });
