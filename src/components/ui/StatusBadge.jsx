import { statusLabel, statusKleur } from '../../lib/status'

/** Label voor de beheer-only concept-status; geen aanvraagstatus, dus niet in lib/status.js. */
const AI_CONCEPT_LABEL = 'AI-concept'

/**
 * Statusbadge: pil met kleurstip en label. Kleuren komen exact uit de
 * design-tokens (zie lib/status.js, functie statusKleur).
 *
 * @param {{ status: 'pending'|'translated'|'rejected'|'approved'|'ai-concept', className?: string }} props
 *   `ai-concept` is alleen voor beheer-UI (AI-conceptvoorstel), geen aanvraagstatus.
 */
export default function StatusBadge({ status, className = '' }) {
  const { bg, tekst, dot } = statusKleur(status)
  const label = status === 'ai-concept' ? AI_CONCEPT_LABEL : statusLabel(status)

  return (
    <span
      className={`inline-flex items-center gap-[7px] rounded-full px-3 py-1.5 text-[13px] font-semibold ${bg} ${tekst} ${className}`}
    >
      <span className={`h-[7px] w-[7px] rounded-full ${dot}`} />
      {label}
    </span>
  )
}
