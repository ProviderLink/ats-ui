import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useUsdPhpRate } from '@/hooks/use-usd-php-rate';
import { CalculatorIcon, ExternalLinkIcon, InfoIcon } from 'lucide-react';

/** Monthly working hours used for the hourly figure (40 h x 4 weeks). */
export const HOURS_PER_MONTH = 160;

const ECB_RATES_URL =
  'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html';

const usd = (n: number, digits: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const longDate = (isoDay: string) =>
  new Date(`${isoDay}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * A separate, clearly labelled panel with figures the ATS calculates (as
 * opposed to what the candidate typed): the PHP salary in USD at today's rate,
 * and the monthly USD salary as an hourly figure (/160 h).
 *
 * The hourly figure uses the converted amount when a PHP salary exists (the
 * candidate's own USD figure is often mistyped), otherwise the USD figure they
 * entered. Renders nothing when there is nothing to calculate.
 */
export function SalaryConversionPanel({
  php,
  usdStated,
}: {
  php: number | null | undefined;
  usdStated: number | null | undefined;
}) {
  const fx = useUsdPhpRate();

  const converted = php && php > 0 && fx ? php / fx.rate : null;
  const statedUsd = usdStated && usdStated > 0 ? usdStated : null;
  const monthlyUsd = converted ?? statedUsd;
  if (monthlyUsd == null) return null;

  return (
    <div className="rounded-lg border bg-muted/30 text-sm">
      <div className="flex items-center gap-2 border-b px-4 py-2.5">
        <CalculatorIcon className="size-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Salary conversion
        </span>
        <span className="ml-auto text-[11px] text-muted-foreground">
          Calculated by the ATS
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 py-3 sm:grid-cols-2">
        {converted != null && fx && php ? (
          <Figure
            label="Monthly (USD)"
            value={`≈ ${usd(converted, 0)} /mo`}
            formula={`₱${php.toLocaleString()} ÷ ${fx.rate.toFixed(2)}`}
          />
        ) : (
          <Figure
            label="Monthly (USD)"
            value={`${usd(monthlyUsd, 0)} /mo`}
            formula="USD salary as entered"
          />
        )}
        <Figure
          label="Hourly (USD)"
          value={`≈ ${usd(monthlyUsd / HOURS_PER_MONTH, 2)} /hr`}
          formula={`${usd(monthlyUsd, 0)} ÷ ${HOURS_PER_MONTH} h/month`}
        />
      </div>

      {converted != null && fx && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t px-4 py-2 text-[11px] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            Rate <span className="font-medium text-foreground">₱{fx.rate.toFixed(2)} = $1</span>{' '}
            on {longDate(fx.rateDate)}
          </span>
          <span aria-hidden>·</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 cursor-help border-b border-dotted border-muted-foreground/50"
              >
                Source: European Central Bank
                <InfoIcon className="size-3" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-72 text-xs leading-relaxed">
              The official reference exchange rates published by the European
              Central Bank (ECB) every working day. The USD→PHP rate is worked
              out from the ECB&apos;s euro rates by Frankfurter, a free public
              exchange-rate service. The ATS refreshes it twice a day; there are
              no new rates on weekends and holidays.
            </TooltipContent>
          </Tooltip>
          </div>
          <ExternalLink href={ECB_RATES_URL}>ECB rates</ExternalLink>
        </div>
      )}
    </div>
  );
}

function Figure({
  label,
  value,
  formula,
}: {
  label: string;
  value: string;
  formula: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-base font-semibold">{value}</span>
      <span className="text-[11px] text-muted-foreground">{formula}</span>
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-primary hover:underline"
    >
      {children}
      <ExternalLinkIcon className="size-3" />
    </a>
  );
}
