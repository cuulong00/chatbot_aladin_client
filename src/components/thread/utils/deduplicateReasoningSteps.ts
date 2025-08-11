export const deduplicateReasoningSteps = (steps: any[]): any[] => {
  const uniqueSteps = [];
  const seenSteps = new Set<string>();

  // Reverse array to prioritize recent steps over old ones
  const sortedSteps = [...steps].reverse();

  for (const step of sortedSteps) {
    if (!step || !step.node) continue;

    const content = step.description || step.summary || "";
    const details = step.details ? JSON.stringify(step.details) : "";

    // Create more specific key to avoid false positives
    const stepKey = `${step.node}:${content.substring(
      0,
      50,
    )}:${details.substring(0, 30)}`;

    if (!seenSteps.has(stepKey)) {
      seenSteps.add(stepKey);
      uniqueSteps.unshift(step); // Add to front to maintain original order
    } else {
      console.log(
        "🧠 Filtering duplicate step:",
        step.node,
        content.substring(0, 30),
      );
    }
  }

  console.log("🧠 Deduplication result:", {
    input: steps.length,
    output: uniqueSteps.length,
    filtered: steps.length - uniqueSteps.length,
  });

  return uniqueSteps;
};
