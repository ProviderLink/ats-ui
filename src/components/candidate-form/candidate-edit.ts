import type { Candidate, UpdateCandidateDto } from '@/store/types';
import { z } from 'zod';
import { applicantFieldsSchema } from './applicant-schema';

/**
 * Editing an existing candidate. The email is not part of it (it identifies
 * the candidate). Older records can lack details a new applicant must give,
 * so those may stay empty, but one that is filled in cannot be emptied.
 */
export function candidateEditSchema(c: Candidate) {
  const { shape } = applicantFieldsSchema;
  return z.object({
    firstName: z.string().trim().min(1, 'Required').max(50),
    lastName: z.string().trim().min(1, 'Required').max(50),
    phone: c.phone ? z.string().trim().min(1, 'Required') : z.string().trim(),
    yearsOfExperience: shape.yearsOfExperience,
    englishProficiency: shape.englishProficiency.optional(),
    cityOfResidence: c.cityOfResidence
      ? z.string().trim().min(1, 'Required').max(100)
      : z.string().trim().max(100),
    currentSalaryPHP: shape.currentSalaryPHP,
    currentSalaryUSD: shape.currentSalaryUSD,
    reasonForLeaving: z.string().trim().max(500),
  });
}

export type CandidateEditValues = z.infer<
  ReturnType<typeof candidateEditSchema>
>;

export function candidateEditDefaults(c: Candidate): CandidateEditValues {
  return {
    firstName: c.firstName,
    lastName: c.lastName,
    phone: c.phone ?? '',
    yearsOfExperience: c.yearsOfExperience ?? 0,
    englishProficiency: c.englishProficiency ?? undefined,
    cityOfResidence: c.cityOfResidence ?? '',
    currentSalaryPHP: c.currentSalaryPHP ?? undefined,
    currentSalaryUSD: c.currentSalaryUSD ?? undefined,
    reasonForLeaving: c.reasonForLeaving ?? '',
  };
}

/** Only what changed, so nothing else on the record is written again. */
export function candidateEditPayload(
  c: Candidate,
  values: CandidateEditValues
): UpdateCandidateDto {
  const before = candidateEditDefaults(c);
  const changed = (Object.keys(before) as (keyof CandidateEditValues)[]).filter(
    key => values[key] !== before[key]
  );
  return Object.fromEntries(
    // An emptied optional field is cleared, which the server takes as null.
    changed.map(key => [key, values[key] === '' ? null : (values[key] ?? null)])
  );
}
