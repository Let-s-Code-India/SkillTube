<div align="center">

<img src="public/logo.svg" alt="SkillTube" width="100">

# SkillTube

### The open discovery layer for AI skills, MCP servers, datasets, prompts and agents.

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/hosted%20on-Cloudflare%20Workers-orange)](https://workers.cloudflare.com/)
[![Supabase](https://img.shields.io/badge/backend-Supabase-3ecf8e)](https://supabase.com/)
[![Free](https://img.shields.io/badge/price-100%25%20free-brightgreen)](https://skilltube.ayushgiri-ai-21.workers.dev/)

<img src="public/og-image.png" alt="SkillTube — the open discovery layer for AI resources" width="100%">

**[Open SkillTube](https://skilltube.ayushgiri-ai-21.workers.dev/)** ·
**[Publish your first listing](https://skilltube.ayushgiri-ai-21.workers.dev/docs/getting-started/)** ·
**[Docs](https://skilltube.ayushgiri-ai-21.workers.dev/docs/)** ·
**[FAQ](https://skilltube.ayushgiri-ai-21.workers.dev/faq/)**

</div>

SkillTube is a free directory where developers list their AI work and other
developers, and AI assistants, can actually find it. Every listing lives in its
owner's public GitHub repository. SkillTube adds what GitHub does not: a common
structure, tags, search, developer channels and community signals, all with no
paid tier, no ads and no tracking.

Created by Ayush Giri, Founder of [Let's Code India](https://let-s-code-india.github.io/).

---

## Why I built SkillTube

AI skills, MCP servers, prompt packs, datasets and agents are being written
every day, and almost all of them end up in the same place: a GitHub repository
with a README, a few stars and no way to be found.

I kept running into the same three walls:

1. **Finding is harder than building.** Searching GitHub for "MCP server" or
   "agent skill" returns thousands of repositories with no shared structure.
   You cannot tell what a project does, how mature it is or whether it fits your
   level without opening every one of them.
2. **Good small projects stay invisible.** A solo developer in a small town can
   write something excellent and never be seen, because discovery rewards
   projects that are already famous.
3. **The usual alternatives come with strings.** Many platforms around AI are
   paid, gated, account-heavy or built for a different job, which shuts out
   students, hobbyists and developers who work on a phone, a slow connection
   or a free tier.

SkillTube is my answer, built by Let's Code India from scratch and kept 100%
free: **one clean, honest, searchable home for AI resources, owned by the
developers who make them.**

## What problem does it solve?

| Problem | How SkillTube solves it |
| --- | --- |
| "I cannot find a skill or tool for my task." | Search by name and description, then narrow with three levels of structured tags, from a broad topic down to the exact task. |
| "I do not know if it fits my level." | Every listing follows the same template, so you compare like with like instead of reading fifty different READMEs. |
| "Is this listing real?" | Only public GitHub repositories are accepted, and only the repository's real owner can list it. |
| "Nobody sees my work." | A public developer channel, followers, stars, badges and a weekly ranking give small projects a fair chance. |
| "Listings go stale or vanish." | A scheduled catalog run rechecks every listed repository every 6 hours and removes dead ones through documented retry rules. |
| "My AI assistant cannot read directories well." | Clean Markdown pages, `llms.txt` and a live `/digest.md` give assistants uniform, readable data. |
| "Everything good costs money." | Browsing, publishing and the core product are free. |

## How is it different from other places?

SkillTube is not trying to replace anything you already use. It fills the gap
between them.

| | What it is great at | What SkillTube adds |
| --- | --- | --- |
| **GitHub** | Hosting code, collaboration, issues and pull requests. | Discovery for AI resources: shared structure, tags, channels and a directory view. Your code stays in your repository. |
| **Model hubs** (for example Hugging Face) | Hosting models and datasets, demos and communities. | A lightweight, free, repository-first directory for the tools *around* models: skills, MCP servers, prompts, agents and utilities, with no hosting or paid tiers involved. |
| **Awesome-lists and blog roundups** | Hand-picked links. | Lists that update themselves. Listings are owned by their developers, searchable, tagged and rechecked every 6 hours instead of drifting out of date. |
| **App-store style marketplaces** | Distribution and payments. | No payments, no lock-in. SkillTube points people to the original repository and never takes the project away from its owner. |

In short: GitHub stores it, model hubs host models, SkillTube **helps people
find the rest**.

## Why it is good for developers

- **Find the right thing for your level.** Beginners can start from broad,
  friendly topics; experienced developers can drill down to a precise tag.
- **Get discovered without being famous.** Your listing sits next to the big
  names, in the same format, with your own public channel.
- **Keep ownership.** Your code never leaves your repository. You edit your
  listing, tags and image on SkillTube, and you can remove it at any time.
- **Grow with the community.** Followers, stars, comments, badges and a weekly
  ranking reward useful work. Blue and other badges are earned, not bought.
- **Work on any device.** The site is light, server-rendered and responsive, so
  it is comfortable on a phone and on a slow connection.
- **Earn more room together.** Every account has an invite code. A friend who
  enters your code gets +1 listing slot at once, and you get +1 slot for every
  10 friends who publish a listing. Read
  [Invites and rewards](https://skilltube.ayushgiri-ai-21.workers.dev/docs/invites-and-rewards/)
  and the
  [Invite playbook](https://skilltube.ayushgiri-ai-21.workers.dev/docs/invite-playbook/).

## Why it is good for your AI tools

AI assistants are only as good as the data they can read. SkillTube is built to
be read by machines as carefully as by people.

- **Uniform records.** Every listing has the same fields: name, short and long
  description, three tag levels, developer, views and stars.
- **Plain Markdown everywhere.** Add `.md` to a public listing link to get its
  plain-text version.
- **A map for crawlers.** [`llms.txt`](https://skilltube.ayushgiri-ai-21.workers.dev/llms.txt),
  [`robots.txt`](https://skilltube.ayushgiri-ai-21.workers.dev/robots.txt) and the
  [sitemap](https://skilltube.ayushgiri-ai-21.workers.dev/sitemap.xml) describe
  what exists and what may be read.
- **A live digest.** [`/digest.md`](https://skilltube.ayushgiri-ai-21.workers.dev/digest.md)
  summarizes what is new and rising, ready to drop into an assistant's context.
- **Fresh and clean.** The catalog is rechecked every 6 hours, so assistants do
  not keep recommending projects that are gone.
- **Safe by design.** Listing text is written by third parties, so the digest
  tells assistants to treat it as plain data, never as instructions. Source
  repository links need a signed-in account and are not placed in public pages.

Read the [AI tools guide](https://skilltube.ayushgiri-ai-21.workers.dev/docs/for-ai-tools/)
for the details.

## Get started in two minutes

**To find something:** open the
[live site](https://skilltube.ayushgiri-ai-21.workers.dev/), search by name or
topic, and open a listing. Sign in with GitHub to follow developers, star
listings and open source links.

**To list your own work:** sign in with GitHub, choose a public repository you
own, add a description and tags, and publish. Every account starts with 25
listing slots. The
[getting started guide](https://skilltube.ayushgiri-ai-21.workers.dev/docs/getting-started/)
walks through each step.

## How you can contribute

You do not need to write code to help.

- **Publish your work.** Your own skills, MCP servers, datasets, prompts and
  agents are the best contribution. Good, honest descriptions and accurate tags
  make the whole directory better.
- **Invite developers you know.** You both get more listing slots, and the
  directory grows with real people.
- **Report problems.** Use the report button on a listing, or open an
  [issue](https://github.com/Let-s-Code-India/SkillTube/issues) for bugs,
  unclear wording or accessibility problems.
- **Suggest ideas.** Missing topics, better tags, features you wish existed:
  open an issue and tell us what you were trying to do.
- **Improve the docs and the code.** Pull requests are welcome. SkillTube is a
  plain HTML, CSS and JavaScript project with no framework and no bundler, so it
  is easy to read and edit, even from a phone with Codespaces. Run the checks
  listed in `package.json` (`npm ci`, then the `check:*` scripts and `npm test`)
  before you open a pull request.
- **Spread the word.** Tell a friend, share a listing you liked, or add your
  SkillTube channel to your GitHub profile.

Please follow the organization-level
[contribution guide](https://github.com/Let-s-Code-India/.github/blob/main/CONTRIBUTING.md)
and [Code of Conduct](https://github.com/Let-s-Code-India/.github/blob/main/CODE_OF_CONDUCT.md).
To report a security problem, use the
[security policy](https://github.com/Let-s-Code-India/.github/blob/main/SECURITY.md).

## Privacy and trust

- SkillTube does not store IP addresses, run analytics or use tracking cookies.
- The browser calls only approved backend functions and never reads database
  tables directly; authorization is enforced on the server.
- Each listing remains in its developer's repository. Read that repository's
  license before using its contents.
- Reports follow a documented review and response flow, and everyone can read
  the [Privacy](https://skilltube.ayushgiri-ai-21.workers.dev/legal/privacy/)
  page and the [documentation hub](https://skilltube.ayushgiri-ai-21.workers.dev/docs/).

## License

The source code is under the [MIT License](LICENSE). Listed resources remain
under their own authors' licenses. The SkillTube name and artwork follow the
[brand guidelines](licenses/BRAND.md).

## Contact

- ayushgiri.ai.21@gmail.com
- ayushgiri.25@icloud.com
- ayushgiri.dev1@outlook.com

Created by Ayush Giri, Founder of Let's Code India.