/**
 * JSON report export
 */

import type { ReportData } from '../types.js';

export function renderJsonReport(data: ReportData): string {
  return JSON.stringify(data, null, 2);
}
