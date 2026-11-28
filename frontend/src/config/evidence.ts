/** Upload rules (PRD §6.7). The backend must enforce the same limits. */
export const ALLOWED_EVIDENCE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4'];
export const ALLOWED_EVIDENCE_LABEL = 'JPG, PNG, WebP, PDF or MP4';
export const MAX_EVIDENCE_MB = 10;
