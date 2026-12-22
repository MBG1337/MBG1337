import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');
const ENDPOINT = 'https://api.github.com/graphql';

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function graphql(token, query, variables = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-fetcher',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

const OVERVIEW_QUERY = `
  query ProfileOverview($login: String!, $after: String) {
    user(login: $login) {
      login
      name
      createdAt
      followers {
        totalCount
      }
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
        after: $after
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          forkCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        contributionYears
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
              weekday
            }
          }
        }
      }
    }
  }
`;

const REPOS_PAGE_QUERY = `
  query ReposPage($login: String!, $after: String) {
    user(login: $login) {
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
        after: $after
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          forkCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

const RECENT_COMMITS_QUERY = `
  query RecentCommits($login: String!) {
    user(login: $login) {
      repositories(
        first: 10
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        nodes {
          name
          defaultBranchRef {
            target {
              ... on Commit {
                history(first: 8) {
                  nodes {
                    oid
                    abbreviatedOid
                    messageHeadline
                    committedDate
                    author {
                      user {
                        login
                      }
                      name
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

function isBotCommit(authorLogin, authorName, message) {
  const loginLower = String(authorLogin || '').toLowerCase();
  const nameLower = String(authorName || '').toLowerCase();
  const msgLower = String(message || '').toLowerCase();
  return (
    loginLower.includes('[bot]') ||
    nameLower.includes('[bot]') ||
    nameLower === 'github-actions' ||
    msgLower.startsWith('chore(profile): refresh animated svg cards')
  );
}

async function fetchRecentCommits(token, login, limit = 4) {
  const loginLower = String(login).toLowerCase();
  const bySha = new Map();

  const addCommit = ({ sha, repo, message, date, authorLogin, authorName }) => {
    if (!sha || !message || !date) return;
    if (isBotCommit(authorLogin, authorName, message)) return;
    if (authorLogin && authorLogin.toLowerCase() !== loginLower) return;
    const key = sha.slice(0, 7);
    if (bySha.has(key)) return;
    bySha.set(key, {
      sha: key,
      repo: String(repo || '').includes('/') ? String(repo).split('/').pop() : String(repo || ''),
      message: String(message).split('\n')[0].trim(),
      date: String(date).slice(0, 10),
      ts: new Date(date).getTime() || 0,
    });
  };

  // 1. GraphQL history from the 10 most recently pushed owned public repos
  try {
    const data = await graphql(token, RECENT_COMMITS_QUERY, { login });
    for (const repo of data?.user?.repositories?.nodes || []) {
      const nodes = repo?.defaultBranchRef?.target?.history?.nodes || [];
      for (const c of nodes) {
        addCommit({
          sha: c.abbreviatedOid || c.oid,
          repo: repo.name,
          message: c.messageHeadline,
          date: c.committedDate,
          authorLogin: c.author?.user?.login,
          authorName: c.author?.name,
        });
      }
    }
  } catch (err) {
    console.warn(`Warning: GraphQL recent commits failed (${err.message})`);
  }

  // 2. REST public PushEvents (catches collaborator / org repos too!)
  try {
    const headers = {
      Authorization: `Bearer ${token}`,
      'User-Agent': 'profile-cards-fetcher',
      Accept: 'application/vnd.github+json',
    };
    const evRes = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}/events/public?per_page=100`, { headers });
    if (evRes.ok) {
      const events = await evRes.json();
      const pushHeads = [];
      for (const ev of events || []) {
        if (ev.type !== 'PushEvent') continue;
        const repoName = ev.repo?.name || '';
        const payloadCommits = ev.payload?.commits || [];
        if (payloadCommits.length > 0) {
          for (const pc of payloadCommits) {
            addCommit({
              sha: pc.sha,
              repo: repoName,
              message: pc.message,
              date: ev.created_at,
              authorLogin: ev.actor?.login || login,
              authorName: pc.author?.name,
            });
          }
        } else if (ev.payload?.head) {
          const short = ev.payload.head.slice(0, 7);
          if (!bySha.has(short) && pushHeads.length < 10) {
            pushHeads.push({ repoName, sha: ev.payload.head });
          }
        }
      }

      for (const { repoName, sha } of pushHeads) {
        if (!repoName || !sha) continue;
        const cRes = await fetch(`https://api.github.com/repos/${repoName}/commits/${sha}`, { headers });
        if (!cRes.ok) continue;
        const c = await cRes.json();
        addCommit({
          sha: c.sha,
          repo: repoName,
          message: c.commit?.message,
          date: c.commit?.author?.date || c.commit?.committer?.date,
          authorLogin: c.author?.login,
          authorName: c.commit?.author?.name,
        });
      }
    }
  } catch (err) {
    console.warn(`Warning: REST PushEvents fetch failed (${err.message})`);
  }

  return [...bySha.values()]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, limit)
    .map(({ ts, ...rest }) => rest);
}

async function fetchLifetimeCommits(token, login, years) {
  if (!Array.isArray(years) || years.length === 0) return null;
  const selections = years.map((year) => {
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    return `y${year}: contributionsCollection(from: "${from}", to: "${to}") { totalCommitContributions restrictedContributionsCount }`;
  });
  const query = `query LifetimeCommits($login: String!) { user(login: $login) { ${selections.join('\n')} } }`;
  const data = await graphql(token, query, { login });
  const user = data?.user;
  if (!user) return null;
  let total = 0;
  for (const year of years) {
    const bucket = user[`y${year}`];
    if (bucket) {
      total += (bucket.totalCommitContributions || 0) + (bucket.restrictedContributionsCount || 0);
    }
  }
  return total;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('No GITHUB_TOKEN found; skipping GitHub API fetch (render.mjs will keep existing data or use sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  if (!login) {
    throw new Error('Missing "username" in profile/config.json');
  }

  console.log(`Fetching public GitHub data for @${login}...`);
  const overview = await graphql(token, OVERVIEW_QUERY, { login, after: null });
  const user = overview?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found`);
  }

  const allRepos = [...(user.repositories.nodes || [])];
  let pageInfo = user.repositories.pageInfo;
  while (pageInfo?.hasNextPage && pageInfo.endCursor) {
    const page = await graphql(token, REPOS_PAGE_QUERY, { login, after: pageInfo.endCursor });
    const repoConn = page?.user?.repositories;
    if (!repoConn) break;
    allRepos.push(...(repoConn.nodes || []));
    pageInfo = repoConn.pageInfo;
  }

  let stars = 0;
  let forks = 0;
  const languageTotals = new Map();

  for (const repo of allRepos) {
    if (!repo) continue;
    stars += repo.stargazerCount || 0;
    forks += repo.forkCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const size = edge?.size || 0;
      if (!name || size <= 0) continue;
      const prev = languageTotals.get(name) || { name, size: 0, color: edge.node.color || null };
      prev.size += size;
      languageTotals.set(name, prev);
    }
  }

  const languages = [...languageTotals.values()]
    .sort((a, b) => b.size - a.size);

  const cc = user.contributionsCollection;
  const calendar = cc.contributionCalendar;
  const weeks = (calendar.weeks || []).map((week) =>
    (week.contributionDays || []).map((day) => ({
      date: day.date,
      count: day.contributionCount || 0,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
      weekday: day.weekday,
    })),
  );

  let commits = (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0);
  try {
    const lifetime = await fetchLifetimeCommits(token, login, cc.contributionYears);
    if (typeof lifetime === 'number' && lifetime >= commits) {
      commits = lifetime;
    }
  } catch (err) {
    console.warn(`Warning: could not fetch lifetime commit breakdown (${err.message}); using trailing-year commits.`);
  }

  const recentLimit = Math.min(6, Math.max(1, Number(config.recentCommitsCount) || 4));
  const recentCommits = await fetchRecentCommits(token, login, recentLimit);

  const payload = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    user: {
      login: user.login,
      name: user.name || user.login,
      createdAt: user.createdAt,
      followers: user.followers?.totalCount ?? 0,
    },
    stats: {
      commits,
      prs: user.pullRequests?.totalCount ?? cc.totalPullRequestContributions ?? 0,
      issues: user.issues?.totalCount ?? cc.totalIssueContributions ?? 0,
      stars,
      repos: user.repositories.totalCount ?? allRepos.length,
      forks,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    recentCommits,
    calendar: {
      totalContributions: calendar.totalContributions ?? 0,
      weeks,
    },
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved ${path.relative(ROOT, OUT_PATH)} (${payload.stats.repos} repos, ${payload.stats.stars} stars, ${payload.calendar.totalContributions} contributions/yr).`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
