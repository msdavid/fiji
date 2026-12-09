export interface Training {
  name: string;
  completionDate: string; // YYYY-MM-DD
}

export const normalizeTrainings = (raw: unknown): Training[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): Training | null => {
      if (entry && typeof entry === 'object' && typeof (entry as any).name === 'string' && typeof (entry as any).completionDate === 'string') {
        return { name: (entry as any).name, completionDate: (entry as any).completionDate };
      }
      return null;
    })
    .filter((t): t is Training => t !== null);
};
