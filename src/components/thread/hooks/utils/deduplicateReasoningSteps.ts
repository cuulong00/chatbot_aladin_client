export function deduplicateReasoningSteps(steps: any[]): any[] {
  if (!Array.isArray(steps)) {
    return [];
  }

  const seen = new Set<string>();
  const deduplicatedSteps: any[] = [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') {
      continue;
    }

    // Create a unique key based on node and summary/description
    const key = `${step.node || ''}-${step.summary || step.description || ''}`;
    
    if (!seen.has(key)) {
      seen.add(key);
      deduplicatedSteps.push({
        node: step.node,
        summary: step.summary || step.description,
        description: step.description || step.summary,
        details: step.details || {},
        status: step.status || 'completed'
      });
    }
  }

  return deduplicatedSteps;
}
