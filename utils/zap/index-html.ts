import type { GateFailure } from '@utils/zap/gate-checks';

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** The Failures box, listing each scan problem, or nothing when there is none. */
export function renderFailuresSection(failures: GateFailure[]): string {
  if (failures.length === 0) return '';
  const items = failures.map(({ check, detail }) => `<li>${check}: ${escapeHtml(detail)}</li>`).join('');
  return `<div class="callout fail"><h2 class="fail">Failures</h2><ul>${items}</ul></div>`;
}
