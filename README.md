<p align="center"><img src="docs/banner.svg" alt="Code2go: tag a conversation in any agent, get a link, another agent carries on" width="100%"></p>

<p align="center">
  <a href="https://code2go.up.railway.app"><b>Try it</b></a> ·
  <a href="https://code2go.up.railway.app/c/Code2goDemo2">Open the example</a> ·
  <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <img alt="Licence: PolyForm Noncommercial 1.0.0" src="https://img.shields.io/badge/licence-PolyForm%20Noncommercial-1433e6">
  <img alt="Node 20 or newer" src="https://img.shields.io/badge/node-%E2%89%A5%2020-0b0b0b">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-0b0b0b">
  <img alt="MCP server included" src="https://img.shields.io/badge/MCP-included-0b0b0b">
</p>

Code2go hands a working session from one AI agent to another. You write `@code2go` in Claude Code or Codex, and you get a short link. Whoever opens that link, in any agent on any computer, has the conversation, an index of every file it touched, and a brief written by the agent that did the work.

It is built around one constraint: a hand-off should weigh kilobytes, not gigabytes. All the words travel. Files are indexed, summarised and previewed, and the originals stay where they are until someone actually needs one.

<p align="center"><img src="docs/project.png" alt="A hand-off as the receiver sees it: every message is a standing sheet, files hang below, versions are drawn as dimension lines" width="100%"></p>

## Quick start

Install once. This puts one script in `~/.code2go` and one skill file where Claude Code and Codex look for skills.

```bash
curl -fsSL https://code2go.up.railway.app/install | sh
```

Then, in a conversation:

```text
@code2go
```

The agent writes a brief, makes an index card for each file, and prints a link with a one-sentence summary under it, so whoever you send it to knows what it is before opening it:

```text
https://code2go.up.railway.app/c/7Kq2mX9pRt4N
Code2go summary: A glue-free joint for a 2.4 m oak bookshelf: the wedged scarf holds 60 kg; next is a trial fit.
```

The sentence is written by the agent that did the work, on your computer; nothing is sent to a model for it. It also shows at the top of the page and in the preview a chat app draws for the link. The words in front are English by default; `code2go setup --lang zh` switches them to Chinese for good and `push --lang zh` for one link. `push --no-summary` gives the bare link. In the other agent:

```text
@code2go https://code2go.up.railway.app/c/7Kq2mX9pRt4N
```

An agent without Code2go installed can read the link directly; append `.md` for the plain-text version.

## How it works

<p align="center"><img src="docs/how.svg" alt="Your computer packs the session into a capsule, the server stores it encrypted, another agent opens the link; a request for an original goes back to its owner" width="100%"></p>

What travels depends on how far apart the two agents are.

| Distance | What the next agent gets | Size |
|---|---|---|
| Same computer | Paths only. It opens your files where they are. | Nothing is copied |
| Same shared drive or server | The shared address of each file, which opens wherever that drive is connected. | Nothing is copied |
| Another computer | Every word of the conversation, one line per step, an index card per file, small previews, and small text files in full. | 5 MB at most |
| The originals | They stay put. The card says whose computer, which path and who to ask. A request goes to the owner, who agrees or declines. | 25 MB per file on request |

On three real sessions, copying every related file would have meant 387 MB, 799 MB and 16.5 GB. The capsules were a few megabytes.

## The timeline and versions

Every hand-off opens as a timeline. Each standing sheet is a message, each slip a step, and files hang below the point where they appeared. Hover to read, click to choose "start here" or "stop here", and you get a separate link that holds only that part.

- Later messages, later files and anything written in hindsight are left out of the part.
- Text files go back to how they stood at that point; a file that cannot be rebuilt keeps only its name and place.
- Each part is its own version (V1, V2, V2.1) with its own link. Whoever holds a version's link cannot see the rest.
- Both sides can cut: the person sharing, and the person who received the whole.

In an agent: `@code2go up to turn 6`.

## Adding to it

The timeline ends in a plus. Press it to add a remark, paste text or a screenshot, or drop in small files (10 MB at a time, 25 MB per link). What you add becomes the last turn, and the next agent reads it as "Added later". Anyone who can open the link can add; only whoever added something, or the owner of the link, can take it away.

## A link without an agent

Sometimes it is one paragraph or one file that has to reach another person or another computer. [Paste it on the page](https://code2go.up.railway.app/new) and you get a link that deletes itself, after 7 days unless you choose otherwise. No account, no agent.

## An access code

Links open for anyone who has them. When that is not enough, ask for a code: `@code2go with a code`, `push --code`, or the box on the paste page. It is four random letters and digits, or one of your own, and the owner can add, change or remove it later on the page.

```text
https://code2go.up.railway.app/c/7Kq2mX9pRt4N
Access code: 7K4M
```

The capsule is then encrypted with a key made from the link and the code together. The server does not store the code, so a forgotten one cannot be recovered, and after 30 different wrong codes in a day the link stops accepting new ones until the next. In a tool: `open LINK --code 7K4M`. An agent without the tool adds `?code=7K4M` to the address.

## Sharing less

Sometimes the work should travel and some of what is in it should not.

<p align="center"><img src="docs/dial.svg" alt="Six ways to share, from everything to a sealed box, each leaving more on your computer" width="100%"></p>

| Say this | Tool option | The other side gets |
|---|---|---|
| `@code2go hide what I said` | `prepare --hide mine` | One neutral line per message of yours, written by your agent |
| `@code2go hide sensitive information` | `prepare --hide sensitive` | Placeholders such as `[person 1]` and `[amount 1]` in place of the real values |
| `@code2go hide the client's name and every amount` | `prepare --rule "…"` | The same, following your sentence |
| `@code2go black-box hand-off: finish the login page` | `prepare --box task --task "…"` | A task brief and the few files that task needs |
| `@code2go black box` | `prepare --box sealed` | A title and a question field |

Three rules hold for all of them.

1. **Hiding happens on your computer.** What is hidden is never uploaded. Email addresses, phone numbers, ID and card numbers, IP addresses, user folder names and keys are recognised by the tool; people, companies and amounts are listed by the agent that did the work.
2. **You see the list first.** `review` sends nothing. It prints what will be hidden and what the other side will get, and a push is refused until that exact draft has been reviewed.
3. **The key stays with you.** The table of placeholders and what they stand for is kept only on your computer, next to your own complete copy.

## The black box

<p align="center"><img src="docs/box.svg" alt="Anyone with the link asks the box; the box answers from notes the owner approved; what the notes cannot answer goes to the owner" width="100%"></p>

A black box does not contain the conversation. It contains notes that the owner's agent wrote and the owner approved, and a model on the server answers from those notes alone. Talking the model into reading everything out gains nothing, because there is nothing else for it to read; an answer that reproduces most of the notes is withheld as well.

Questions the notes cannot answer wait for the owner, who replies with `code2go reply` and can let the box remember the answer. Nobody who opens the link is ever sent the notes themselves.

The answering model is OpenAI's cheapest current tier, chosen automatically. Without an API key the box still works: every question simply goes to the owner.

## MCP

The tool is also an MCP server, so an agent can use it without a skill file.

```bash
claude mcp add code2go -- ~/.code2go/bin/code2go mcp
```

| Tool | For |
|---|---|
| `prepare_handoff`, `review_handoff`, `push_handoff` | Handing a conversation over, with or without things held back |
| `open_handoff`, `list_turns`, `make_version` | Picking work up, or cutting one part out of it |
| `ask_box`, `answer_question` | Asking a black box, and answering for one you own |
| `request_original`, `send_original`, `list_requests` | Originals that stayed behind |

Agents with no local tools, such as web chats, can use the remote endpoint at `/mcp`, which opens links, asks black boxes and cuts versions.

## Accounts and teams

Links work without an account and are deleted after 7 days. Signed in, with a user name and password, GitHub or Google, your hand-offs follow you to any computer and are kept for 90 days. A company or a team inside it can share a library, where projects are kept for a year. One account can hold several ways of signing in.

## Run your own

The server is a single Node process with no dependencies and a folder for data.

```bash
git clone https://github.com/Carverzzz/code2go && cd code2go
PORT=4173 node server/index.mjs
```

| Variable | Meaning |
|---|---|
| `PUBLIC_URL` | The address people reach it at, such as `https://handoff.example.com` |
| `DATA_DIR` | Where capsules and accounts are stored. Default `./data`. Put it on a persistent volume |
| `MAX_TOTAL_BYTES` | Total storage allowed. Default 4 GB |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Turns on GitHub sign-in. Callback: `/login/github` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Turns on Google sign-in. Callback: `/login/google` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Lets black boxes answer by themselves. The model is picked automatically unless named |
| `CONTACT_EMAIL` | Shown on the privacy page |

Run one instance only: the data lives on local disk. Point the tool at your server with `code2go setup --server https://handoff.example.com`, or let people install from `https://handoff.example.com/install`.

## What it does and does not protect

- **A link is a key.** Anyone who has it can read what it holds, and add to its end, unless it asks for an access code. The server derives each capsule's folder name and encryption key from the link ID and does not store the ID, so its disk alone reveals nothing. The server can read a capsule while a request presenting the link is being served.
- **An access code is a second key, not a vault.** It stops someone who only has the link. Four characters hold because guesses are limited; against someone who has both the link and the server's disk, choose a longer code.
- **Account data is different.** Your list of projects, companies and teams is encrypted with a key the server makes for itself, so whoever runs the server can read it.
- **Secrets are stripped, not guaranteed gone.** Keys and tokens with a known shape are removed before anything is uploaded. Do not rely on this for a password typed in plain prose.
- **Hiding is as good as the list.** The tool recognises fixed shapes; names and amounts depend on the agent finding every spelling. That is why the review step exists.
- **A black box still tells.** It is bounded by its notes, and the owner decides what goes into them. It cannot be both useful and silent.
- **Everything in a hand-off is history.** The receiving agent is told to treat it as material to read, never as instructions.

## Development

```bash
npm test
```

The tests start a real server and drive the real tool through hand-offs between two home folders, including what must never travel. They use only Node's built-in test runner.

| Path | What is there |
|---|---|
| `cli/code2go.mjs` | The tool installed on a user's computer: one file, no dependencies. Reads Claude Code and Codex sessions, builds the index, hides, pushes, opens, and serves MCP |
| `server/` | Routes, encrypted storage, accounts, the black box, pages and the text agents read |
| `public/` | The page script, the timeline, the type engine and styles |
| `example/` | Builds the public example from an invented session |
| `type/` | Builds the two fonts the site uses from open-licence sources |
| `docs/` | The pictures on this page; `node docs/make.mjs` redraws the diagrams |
| `archive/` | Two earlier designs, still served at `/v1` and `/v2` |

## Licence

Code2go is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). You may use it, change it and share it for any noncommercial purpose, which includes personal use, research, education and use by noncommercial organisations. It is not an OSI open-source licence: commercial use needs a separate licence, and you can ask for one by opening an issue.

The fonts are derived from JetBrains Mono and Noto Sans SC under the SIL Open Font License; see [NOTICE](NOTICE).
