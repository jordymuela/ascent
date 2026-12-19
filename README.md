# Ascent

**A live, open-source map of what stands between humanity and a Type I civilization, and small missions anyone can do about it.**

A Type I civilization uses all the energy available on its planet, about 520 times what humanity uses today. On Carl Sagan's version of the Kardashev scale we sit at about **0.73**. The physics allows the rest; what holds us back is mostly cooperation, scattered knowledge and attention. Ascent maps each barrier, tracks the research on it every day, and turns the work into missions a curious person can finish in an evening, with or without an AI assistant.

## What's in it

| Page | What it is |
|---|---|
| `/` | The map: 9 barriers placed along the Kardashev scale, 33 sub-problems, what would unblock each, the latest arXiv papers, and missions |
| `/globe/` | Earth at Type I: an interactive 3D globe and two-minute guided tour |
| `/essay/` | *What stands between us and Type I*, a five-minute plain-language essay |
| `/missions/` | Every mission result people sent, plus the public leaderboard |
| `/weekly/`, `/feed.xml` | Weekly digest of research that moved the picture, and its RSS feed |
| `/embed/` | A live Kardashev counter anyone can embed on their own site |

## How it works

No servers, no database, no build step.

- **Static site** (plain HTML, CSS and JavaScript; three.js for the globe), hosted on Vercel's free plan. Every push to `main` deploys.
- **Data** lives in `data/graph.json`: barriers (`nodes` without `parent`), sub-problems (`nodes` with `parent`, an arXiv `query`, `terms` and `papers`), `moves` (what shifted) and `missions`.
- **Daily research agent**: an AI agent queries the arXiv API for each sub-problem, keeps genuinely relevant new papers, writes at most three plain-language "moves", and commits `data/graph.json`.
- **Mission results** are GitHub issues created from a form (`.github/ISSUE_TEMPLATE/mission.yml`). A GitHub Action (`.github/workflows/build-data.yml`) turns them into `data/completed.json`, which feeds the completed page and leaderboard. Spam is removed by labeling an issue `spam` or closing it as "not planned".

## Contribute

1. **Do a mission.** Open the site, pick one, use "Copy AI prompt" if you want help from ChatGPT, Gemini, Claude or any other assistant, then press "Send your result".
2. **Fix the map.** Spotted a wrong summary, a missing paper or a better arXiv query? Open an issue or a pull request against `data/graph.json`.
3. **Improve the site.** Pull requests welcome. Keep it dependency-free and readable by a smart non-specialist.

Run it locally with any static server, for example `npx serve .` or `python3 -m http.server`.

## Sources

Energy figures: Energy Institute Statistical Review of World Energy 2026; Ember Global Electricity Review 2026. Research: arXiv (thank you to arXiv for use of its open access interoperability). Summaries are written by AI from the sources and checked by people; open an issue when one is wrong.

## License

Code: MIT. Text and data, including mission results: CC BY 4.0. See [LICENSE](LICENSE).

## Built-in AI guide (optional)

`api/chat.js` is a small Vercel function that answers visitors' questions with Claude Haiku. It switches on when the Vercel project has an `ANTHROPIC_API_KEY` environment variable; without it, the "Ask AI" button only offers to open the question in the visitor's own ChatGPT, Claude or Gemini. Limits: 15 questions per visitor per hour and 1,500 per day for the whole site, on top of the monthly spend limit set on the Anthropic account. If an Upstash Redis store is connected (Vercel Marketplace, free tier), the limits become global and questions are kept anonymously (text, language and page only; no names or IPs) in the list `ascent:questions`.
