// Cloudflare Worker (cron trigger every 10 minutes): starts the "Live monitor" GitHub workflow.
// GitHub's own schedule runs that workflow hours late, so it misses streams; this ping doesn't.
// Needs a Worker secret GITHUB_TOKEN (fine-grained token for your repo with "Actions: Read and write")
// and a Worker variable GITHUB_REPO set to your "owner/repo".
export default {
  async scheduled(event, env, ctx) {
    const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/monitor.yml/dispatches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "vod-site-monitor-ping",
      },
      body: JSON.stringify({ ref: "main" }),
    });
    if (!res.ok) console.log(`Dispatch failed: HTTP ${res.status} ${await res.text()}`);
  },
};
