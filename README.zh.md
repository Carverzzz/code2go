# Code2go

[English](README.md)

在任何 agent 里 @ 一下，得到一个链接。另一个 agent 打开它，接着做。

链接下面默认带一句话总结，开头标着 “Code2go summary:”（默认英文；`code2go setup --lang zh` 以后都用“Code2go 总结：”，`push --lang zh` 只改这一次），由做这件事的 agent 在你的电脑上写，没有内容为此发给任何模型。发给别人时两行一起发，对方不点开就知道是什么事；页面顶部和聊天软件里的链接预览也显示这一句。只要链接：`push --no-summary`。

线上：https://code2go.up.railway.app

## 文件在哪，就怎么接

| | 过去的 | 上限 |
|---|---|---|
| 同一台电脑 | 只有路径，文件和对话记录原地打开 | 0 |
| 同一个服务器或网盘 | 只有共用地址，对方连着同一个盘就直接打开 | 0 |
| 另一台电脑 | 对话全文、代码和文字文件全文、每个重要文件一张索引卡、小预览 | 5 MB |
| 原件 | 留在原处。真的缺了做不下去才去要，主人在请求页拖进来或放进共用文件夹 | 25 MB |

超过 5 MB 时，先缩短步骤输出的摘录，再减少预览，对话文字永远不删。

## 版本：只交到某一步

项目页的时间线上，每一张立着的纸是一条消息，下面挂着文件。鼠标移上去翻看，点一下选“从这里开始”或“到这里为止”，也可以拖两端的把手。蓝色是要交出去的，黑色是留下的。

- 每一版是一个单独的链接，有自己的钥匙。拿到它的人看不到其余部分，也看不出后面有多少内容。
- 交出去的人和接手的人都能选。撤回原来的链接，从它切出来的版本会一起失效。
- 截断之后：后面的消息、后来才有的文件都不带；改过的文字文件退回到当时的内容；退不回去的只留名字和位置，不拿后来的内容充数；交接说明不带，因为它写了后面的事。
- 文件当时的内容来自三处：编辑记录、终端命令里写入的原文、Claude Code 在每次用户发话时留的备份。
- 在 agent 里直接说 `@code2go 只到第 6 轮`，多余的部分根本不会上传，交接说明也只写这一段。
- 命令：`code2go timeline`、`code2go prepare --to 6`、`code2go version <链接> --to 6`、`code2go open <链接> --to 6`。给 agent 读的地址加 `?to=6`。
- 同一段对话再交一次，就是下一版。新页面会列出以前的版本，但不带它们的链接，因为那些是给别人的。

## 在后面接着加

时间线最右端有一个加号。点开可以写几句话、粘贴文字或截图、放小文件（一次最多 10 MB，一个链接合计 25 MB）。加进去的内容成为最后一轮，下一个 agent 读到时标着“后来补充”。能打开链接的人都能加；只有加的人自己和链接的主人能删。

## 不经过 agent，直接传

只想把一段话或一个小文件交给另一个人、另一台电脑：打开 https://code2go.up.railway.app/new ，粘贴或拖进去，得到一个链接。不用登录，默认 7 天后自动删除。

## 提取码

默认没有，拿到链接就能打开。需要时在 agent 里说 `@code2go 加提取码`，或用 `push --code`，或在粘贴页勾选。随机 4 位数字加字母，也可以自己定（至少 4 位）。主人以后可以在项目页上加、换、去掉。

- 加了以后，内容用链接和提取码一起推出来的密钥加密。服务器不存提取码，忘了就找不回来。
- 一个链接一天内输错 30 个不同的码，当天就不再接受新的尝试。
- 只拿到链接的人打不开。4 位码靠限制次数来防猜；如果担心有人同时拿到链接和服务器硬盘，请用长一点的码。
- 接手时：`code2go open <链接> --code 7K4M`；没装工具的 agent 在地址后面加 `?code=7K4M`。
- 从加了码的链接切出来的版本，用同一个提取码。

## 只给一部分内容

隐去都在主人的电脑上做，隐去的内容不上传。每一种都是一个版本，有自己的链接；对方能看到“隐去了部分内容”，看不到隐去了什么。

| 在 agent 里说 | 命令 | 对方拿到 |
|---|---|---|
| `@code2go 隐去我说的话` | `prepare --hide mine` | 用户的每条消息换成一句概括 |
| `@code2go 隐去敏感信息` | `prepare --hide sensitive` | 邮箱、电话、证件号、卡号、IP、用户目录、密钥自动认；人名、公司、金额由 agent 列出，都换成 `[人名 1]` 这样的占位符 |
| `@code2go 隐去客户名字和金额` | `prepare --rule "…"` | 按这句话隐去 |
| `@code2go 黑盒交接：把登录页做完` | `prepare --box task --task "…"` | 一份任务说明和必需的文件，没有对话 |
| `@code2go 黑盒` | `prepare --box sealed` | 只有标题和提问框 |

- 上传前一定先 `review`：它不上传，只列出会隐去什么、对方会拿到什么。清单变了要重新 review 才能 push。
- 占位符和原文的对照表只留在主人电脑上（`~/.code2go/capsules/<编号>/hidden.json`），主人自己的那份也是完整的。
- 黑盒里只有主人批准可以说的资料（pack）。服务器上的模型只凭它回答；答不了的转给主人，`code2go requests` 能看到，`code2go reply <链接> <编号> "回答" --add` 回答并让黑盒记住。打开链接的人拿不到这份资料本身。
- 模型用 OpenAI：在 Railway 设 `OPENAI_API_KEY`，会自动选当前最便宜的一档（也可以用 `OPENAI_MODEL` 指定）。不设的话，所有问题都等主人回答。

## 接入 MCP

- 本机（Claude Code、Codex 等）：`claude mcp add code2go -- ~/.code2go/bin/code2go mcp`。工具有交出、隐去、确认清单、接手、提问、回答、索取原件。
- 网页聊天（没有本机工具的 agent）：远程 MCP 地址 `https://code2go.up.railway.app/mcp`，能打开链接、向黑盒提问、切出版本。

## 文件夹

- `cli/code2go.mjs`：装在用户电脑上的工具，单文件，无依赖。读 Claude Code 和 Codex 的对话记录，建索引，收发链接；`code2go mcp` 把同样的动作作为 MCP 工具提供。
- `server/`：`index.mjs` 路由，`store.mjs` 存储和加密，`accounts.mjs` 登录、公司和团队，`text.mjs` 给 agent 读的版本，`pages.mjs` 和 `words.mjs` 是网页和中英文案，`skill.mjs` 是安装脚本和 skill。
- `public/drawer.js`：时间线。画在画布上，几千步也流畅；把手、文件和版本线是真正的按钮，键盘能用。
- `public/type.js`：大字。英文是可伸缩的笔画，中文是粗体轮廓，都由服务器排成图形，访客不用下载中文字体。
- `type/`：从两套开源字体生成 `server/glyphs.json.gz` 和 `public/mono-*.ttf`，许可见 `type/OFL.txt`。
- `example/`：公开示例。对话是虚构的，`node example/make.mjs` 重新生成（需要 macOS 和 ffmpeg）。
- `archive/v1/`、`archive/v2/`：前两版设计，线上地址 `/v1`、`/v2`。
- `test/`：`npm test`。

## 登录

登录全在这台服务器上，不依赖别的服务。账号、公司、团队和项目清单都存在 Railway 的卷上，用服务器自己的密钥加密。

- 用户名加密码：一直开着。密码只存加盐的 scrypt 结果。忘了密码目前没法找回。
- GitHub：在 GitHub 的 Settings → Developer settings → OAuth Apps 新建一个，回调地址填 `https://code2go.up.railway.app/login/github`，然后在 Railway 的 web 服务里加 `GITHUB_CLIENT_ID` 和 `GITHUB_CLIENT_SECRET`。
- Google：在 Google Cloud Console 建一个 OAuth 客户端（Web 应用），回调地址填 `https://code2go.up.railway.app/login/google`，然后加 `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET`。

两个变量都设了，登录页就会出现对应的按钮。

## 本地运行

```bash
npm start
```

打开 http://localhost:4173 。数据放在 `DATA_DIR`（默认 `./data`）。

## 部署

Railway 项目 `code2go`，服务 `web`，持久卷挂在 `/data`。在这个文件夹里运行 `railway up --service web`。

环境变量：`PUBLIC_URL`、`DATA_DIR`、`MAX_TOTAL_BYTES`（默认 4 GB）、`GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`OPENAI_API_KEY`、`OPENAI_MODEL`。只能开一个实例，因为数据在本地卷上。

## 存储

项目内容：服务器不保存链接编号，文件夹名和密钥都从编号推出来，所以只拿到硬盘读不出内容。账号数据：用服务器自己生成的密钥加密，运行服务器的人能读到，包括登录用户的项目清单。应用自己不记录访问地址，但托管平台的访问日志里可能有。
