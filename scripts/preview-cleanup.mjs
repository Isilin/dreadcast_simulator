/**
 * Deletes the Vercel previews that are no longer useful: those of a deleted
 * branch, and all but the latest of a live one. Never touches a production
 * deployment.
 *
 * Run by .github/workflows/preview-cleanup.yml. `DRY_RUN=1` only lists.
 */
/* oxlint-disable no-console -- workflow log */
const {
  VERCEL_TOKEN,
  VERCEL_PROJECT_ID,
  VERCEL_TEAM_ID,
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  DRY_RUN,
} = process.env;

if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID || !VERCEL_TEAM_ID) {
  console.log(
    '::warning::VERCEL_TOKEN secret, VERCEL_PROJECT_ID or VERCEL_TEAM_ID variable missing: nothing cleaned.',
  );
  process.exit(0);
}

async function call(url, token, method = 'GET') {
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok)
    throw new Error(
      `${method} ${new URL(url).pathname}: ${res.status} ${await res.text()}`,
    );
  return res.json();
}

async function liveBranches() {
  const names = new Set();
  for (let page = 1; ; page++) {
    const batch = await call(
      `https://api.github.com/repos/${GITHUB_REPOSITORY}/branches?per_page=100&page=${page}`,
      GITHUB_TOKEN,
    );
    for (const { name } of batch) names.add(name);
    if (batch.length < 100) return names;
  }
}

async function deployments() {
  const all = [];
  let until;
  do {
    const query = new URLSearchParams({
      projectId: VERCEL_PROJECT_ID,
      teamId: VERCEL_TEAM_ID,
      limit: '100',
      ...(until ? { until: String(until) } : {}),
    });
    const page = await call(
      `https://api.vercel.com/v6/deployments?${query}`,
      VERCEL_TOKEN,
    );
    all.push(...page.deployments);
    until = page.pagination?.next;
  } while (until);
  return all;
}

const branches = await liveBranches();
// A repository always has a branch: an empty list is an error, and would
// otherwise delete every preview.
if (branches.size === 0) throw new Error('GitHub listed no branch');

const kept = new Set();
const obsolete = [];
for (const deployment of (await deployments()).sort(
  (a, b) => b.created - a.created,
)) {
  const branch = deployment.meta?.githubCommitRef;
  // `target` is null on a preview. Without a branch, it was sent by hand: kept.
  if (deployment.target || !branch) continue;
  if (branches.has(branch) && !kept.has(branch)) kept.add(branch);
  else obsolete.push({ id: deployment.uid, branch });
}

console.log(`${kept.size} preview(s) kept, ${obsolete.length} to delete`);
for (const { id, branch } of obsolete) {
  if (DRY_RUN !== '1')
    await call(
      `https://api.vercel.com/v13/deployments/${id}?teamId=${VERCEL_TEAM_ID}`,
      VERCEL_TOKEN,
      'DELETE',
    );
  console.log(
    `${DRY_RUN === '1' ? 'would delete' : 'deleted'} ${id} (${branch})`,
  );
}
