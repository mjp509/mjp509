# Twitch VOD site

<p>
<a href="https://github.com/mjp509/mjp509/actions/workflows/sync-vods.yml"><img src="https://img.shields.io/github/actions/workflow/status/mjp509/mjp509/sync-vods.yml?branch=main&style=for-the-badge&label=sync&logo=twitch&logoColor=white&labelColor=1d181d" alt="sync"></a>
<a href="https://github.com/mjp509/mjp509/actions/workflows/deploy-vods.yml"><img src="https://img.shields.io/github/actions/workflow/status/mjp509/mjp509/deploy-vods.yml?branch=main&style=for-the-badge&label=deploy&logo=githubpages&logoColor=white&labelColor=1d181d" alt="deploy"></a>
<a href="https://vods.itsmotch.com"><img src="https://img.shields.io/badge/live-vods.itsmotch.com-f47ee4?style=for-the-badge&labelColor=1d181d" alt="live site"></a>
<img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmjp509%2Fmjp509%2Fmain%2Fprofile%2Fbadges%2Fmjp509-views.json&style=for-the-badge&cacheSeconds=3600" alt="views">
<img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmjp509%2Fmjp509%2Fmain%2Fprofile%2Fbadges%2Fmjp509-clones.json&style=for-the-badge&cacheSeconds=3600" alt="clones">
</p>
<p>
<img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
<img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
<img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS">
<img src="https://img.shields.io/badge/GitHub%20Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions">
<img src="https://img.shields.io/badge/GitHub%20Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white" alt="GitHub Pages">
<img src="https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=for-the-badge&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers">
<img src="https://img.shields.io/badge/Twitch-9146FF?style=for-the-badge&logo=twitch&logoColor=white" alt="Twitch">
<img src="https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube">
<img src="https://img.shields.io/badge/7TV-29B6F6?style=for-the-badge" alt="7TV">
</p>

A free website for your Twitch VODs: a YouTube player with the Twitch chat replayed next to it, in sync, with Twitch and 7TV emotes.
It runs on GitHub Pages and GitHub Actions, so there's no server to pay for or look after.

![The homepage of vods.itsmotch.com](screenshot.png)

What you get:
- A homepage of every stream, with clips, chat highscores, your schedule and a recap of the last stream
- A page for every VOD, with chat replay, chat search and key moments
- A page for every game you've streamed
- Chatter profiles with badges (`/profile.html?u=name`)
- A private stats page (`/stats.html`) with chat activity, a clip finder, viewer trends and your best time to stream
- Optional extras: a PokeMMO shiny log ([shinyboard.net](https://shinyboard.net)), an Old School RuneScape stats page ([TempleOSRS](https://templeosrs.com)), automatic YouTube uploads, and live viewer tracking

## Make your own

### 1. Copy the repo
Fork this repo. Only `vods/`, `.github/workflows/` and `.gitignore` are needed, so you can delete everything else.
Then open your copy's **Actions** tab and turn workflows on.

### 2. Edit `vods/config.json`
Everything specific to a channel lives in this one file.

| Setting | What it is |
|---|---|
| `channel` | Your Twitch username |
| `site_url` | Where the site will live, e.g. `https://yourname.github.io/your-repo` or your own domain |
| `time_zone` | Your [time zone](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones), e.g. `America/New_York` |
| `tagline` | The text under the link when the site is shared on Discord |
| `seo_description` | The text under your site in Google results |
| `schedule` | Your usual stream days and start time, shown when your Twitch schedule is empty. Delete it to hide this. |
| `shinyboard_user` | Your shinyboard.net name, for the shiny log. Leave it empty to turn off the shiny log. |
| `osrs_rsn` | Your OSRS name, for the OSRS page. Leave it empty to turn off the OSRS page. Sync your collection log with the TempleOSRS RuneLite plugin. |
| `chess_user` | Your chess.com username, for the chess stats page. Leave it empty to turn it off. |
| `spotify_url` | Link for the Spotify button in the header. Leave it empty to hide the button. |
| `auto_upload` | `true` to upload each stream to YouTube by itself (see Automatic YouTube uploads). |

The first sync sees that the channel is different, clears the old channel's VODs, chat and stats, and starts fresh with yours.

### 3. Your avatar
Replace `vods/site/img/avatar.webp` with your own picture, or add an `avatar.gif` (a GIF wins over the webp).
Delete the file to use your Twitch profile picture instead.

### 4. Add your keys
Go to **Settings → Secrets and variables → Actions → New repository secret** and add:
- `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`: register an app at [dev.twitch.tv/console](https://dev.twitch.tv/console). Use redirect URL `http://localhost` and category Website Integration.
- `YOUTUBE_API_KEY`: in [Google Cloud](https://console.cloud.google.com), create a project, enable "YouTube Data API v3", then go to Credentials and make an API key.
- `YOUTUBE_CHANNEL_ID`: starts with `UC`; it's shown at [youtube.com/account_advanced](https://www.youtube.com/account_advanced).
- `SHINYBOARD_TOKEN` (optional): a personal API key from your shinyboard.net account with permission to read shinies. Without it the shiny log reads your public profile page.

Keys only ever go in secrets, never in the code.

### 5. Turn on GitHub Pages
Go to **Settings → Pages** and set **Source** to **GitHub Actions**.

If you want your own domain, enter it under **Custom domain**, then add a DNS record at your domain provider:
- Subdomain (e.g. `vods.example.com`): `CNAME vods → <your-github-name>.github.io`
- Root domain (e.g. `example.com`): `A` records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, plus `CNAME www → <your-github-name>.github.io`

Once the check passes, tick **Enforce HTTPS**.

### 6. First sync
Go to **Actions → Sync VODs → Run workflow**. When it finishes, the site deploys by itself.

## After each stream
Upload the VOD to YouTube as **Public**, with the **same title** it had on Twitch. That's all you do.

Every 2 hours, **Sync VODs** saves the chat of new Twitch VODs and publishes each one as soon as its YouTube upload shows up.
Twitch deletes VODs after a while (7 to 60 days, depending on your account), and the chat has to be saved before that, so leave the sync running.

## Optional extras

### Unlisted uploads
To upload as Unlisted instead of Public, add secrets `YT_CLIENT_ID`, `YT_CLIENT_SECRET` and `YT_REFRESH_TOKEN`.
These come from a Google OAuth sign-in with scope `youtube.readonly`, signed in as the channel owner.
The sync can then see unlisted uploads and matches them by title or length.

### Automatic YouTube uploads
After each stream, **Upload to YouTube** downloads the Twitch VOD and uploads it to your channel as unlisted with the Twitch title.
Use OBS's Twitch VOD Track if you don't want your music in the VOD.
1. Set up unlisted uploads (above).
2. Google Cloud → OAuth consent screen → **Publish app** (while it's in testing, sign-ins expire after 7 days).
3. Sign in again with scopes `youtube.upload youtube.readonly` and replace the `YT_REFRESH_TOKEN` secret.
4. Set `"auto_upload": true` in `vods/config.json`.
5. Until Google audits your project (the YouTube API Services audit form), uploads are stuck on Private.
   Set each one to Unlisted in YouTube Studio and the next sync publishes it.

### Live viewer tracking
**Live monitor** runs every 10 minutes. While you're live it records viewers, your rank in your category and channels around your size.
While you're offline, it samples your usual categories every hour, to find your best time to stream. It all shows up on the stats page.
Twitch keeps no viewer history, so this starts with your next stream.

GitHub often runs scheduled workflows hours late, which can miss whole streams.
For reliable tracking, run `vods/cloudflare/monitor-ping.js` as a free Cloudflare Worker with a cron trigger every 10 minutes. It needs:
- a Worker secret `GITHUB_TOKEN`: a fine-grained GitHub token for your repo with **Actions: Read and write**
- a Worker variable `GITHUB_REPO`: your `owner/repo`

To track followers and subs too, add the secret `TWITCH_USER_REFRESH_TOKEN`: a Twitch refresh token for the channel owner, with scopes `moderator:read:followers channel:read:subscriptions`.

For streams the monitor missed, use **Actions → Add past stream stats**. Type in the numbers from Twitch's Stream Summary.

### Google Analytics and Search Console
Add these repository **variables** (not secrets):
- `GA_ID`: your Google Tag Manager (`GTM-…`) or Analytics (`G-…`) ID
- `GSC_VERIFY`: the code from Search Console's "HTML tag" verification method

If you don't use Google Analytics, edit `vods/site/privacy.html` to match.

## Manual workflows
- **Actions → Sync VODs**: sync now instead of waiting.
- **Actions → Add VOD**: paste a YouTube link (unlisted is fine). Leave the Twitch link blank to attach it to your newest saved stream, or paste one to choose the VOD.
- **Actions → Add past stream stats**: fill in stats for a stream the live monitor didn't record.

## Good to know
- `/stats.html` isn't linked anywhere, and a noindex tag keeps it out of search results. Anyone with the link can still open it.
- The chat leaderboard counts at most one message per 10 seconds per chatter.
- The pages say "itsmotch" in the code. When the site is built, that's swapped for the `channel` in your config.
- The footer is yours to keep or change. Take it, use it, just make it your own.
