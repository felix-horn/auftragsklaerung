// Validates the golden set and reports labelling progress: which cases have no
// labels yet, and which are labelled but have no situations listed yet.
// Run: npm run golden:check
try {
  const { goldenCases } = await import("../golden/cases.js");
  const unlabelled = goldenCases.filter(({ labels }) => labels === null);
  const withoutSituations = goldenCases.filter(
    ({ labels, exercises }) => labels !== null && exercises === null,
  );
  const labelled = goldenCases.length - unlabelled.length;
  console.log(`Golden set valid. Labelled: ${labelled}/${goldenCases.length}`);
  const list = (cases: typeof goldenCases) =>
    cases.map(({ id }) => id).join(", ");
  if (unlabelled.length > 0) {
    console.log(`Not labelled yet: ${list(unlabelled)}`);
  }
  if (withoutSituations.length > 0) {
    console.log(`Labelled, situations not listed: ${list(withoutSituations)}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
