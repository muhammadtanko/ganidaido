/** Upload rules (PRD §6.7). The backend must enforce the same limits. */
export const ALLOWED_EVIDENCE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4'];
export const ALLOWED_EVIDENCE_LABEL = 'JPG, PNG, WebP, PDF or MP4';
export const MAX_EVIDENCE_MB = 10;

/** Photos attached to public feedback: tighter than staff evidence because anyone can send them. */
export const PUBLIC_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PUBLIC_PHOTOS = 3;
export const MAX_PUBLIC_PHOTO_MB = 5;
