# How Zuno Docs could make money

**Status:** the AGPL-3.0 license and contributor agreement were adopted on 2026-12-24. The paid Enterprise edition is still a recommendation, not approved. Researched 2026-12-23. Prices change, so recheck them before relying on any.

This is research, not legal or financial advice. Sections 2 to 4 are facts, with sources linked, unless a line starts with **My view**. License statements there without a link are general understanding for a lawyer to confirm. Sections 1 and 5 to 9 are my judgment.

## 1. Recommendation in short

**Sell an Enterprise edition to organizations. Keep everything in the PRD free for everyone.**

- **Free, open source:** the whole product in [prd.md](prd.md), for people and teams of any size, including on their own server.
- **Paid, yearly, per user:** tools an IT department needs to run Zuno across a company, plus guaranteed support.
- **License:** AGPL-3.0 for the free product, a contributor agreement for outside code, and a separate commercial license for the Enterprise parts.
- **Timing:** build none of it until 1.0 is out and real organizations are asking. Only the license, the contributor agreement and a few design choices matter now.

This model is called *open core*: an open-source product with paid extras around it.

**Strongest argument against it:** because Zuno hosts no files, a company's storage service already handles much of what companies pay for, such as access control, retention and file logs. The paid bundle may turn out too thin to sell. Section 8 describes how to test that cheaply before building.

## 2. How comparable products make money

### Terms

| Term | Plain meaning |
|---|---|
| Open core | The main product is open source; some extras are paid and not open source |
| Source-available | You can read the code, but the license restricts use. Not open source |
| Copyleft | A license that makes people who share or host changed versions share their changes too. AGPL is one |
| Permissive | A license with almost no conditions. MIT and Apache-2.0 are examples |
| SSO | Single sign-on: staff use their company login. SAML is an older standard for it that large companies often require |
| SCIM | Accounts are created and removed automatically when staff join or leave |
| Audit log | A company-wide record of who did what |

### Prices and licenses

Prices come from each vendor's own page on 2026-12-23.

| Product | License | Free | Paid |
|---|---|---|---|
| [Docmost](https://docmost.com/pricing) (wiki) | [AGPL core, commercial license for enterprise folders](https://github.com/docmost/docmost) | Core editing, collaboration, spaces | Business $6 per user a month, billed yearly, 10-user minimum. Enterprise: custom price |
| [Outline](https://www.getoutline.com/pricing) (wiki) | [Business Source License](https://github.com/outline/outline/blob/main/LICENSE), source-available | Self-hosted Community Edition | Self-hosted Business $4 (10-user minimum) or Enterprise $5 (100-user minimum) per user a month, billed yearly. Hosted from $3 |
| [AFFiNE](https://affine.pro/pricing) (docs and whiteboard) | [MIT, except a separately licensed backend](https://github.com/toeverything/AFFiNE/blob/canary/LICENSE) | Local use; self-hosting up to 10 members per workspace | Team $10 per user a month. AI add-on $8.90 a month, billed yearly. Enterprise and code licenses: custom |
| [AppFlowy](https://appflowy.com/pricing) (workspace) | [Closed-source server; its older open-source server is archived](https://github.com/AppFlowy-IO/AppFlowy-Cloud) | [Self-hosted free tier with one user](https://github.com/AppFlowy-IO/AppFlowy-SelfHost-Commercial) | Hosted Pro $12 per user a month, billed yearly. I couldn't confirm self-hosted prices |
| [Nextcloud](https://nextcloud.com/pricing/) (files and office) | AGPL | The software | Support subscriptions of about €71, €105 or €205 per user a year, from 100 users |
| [ONLYOFFICE Docs](https://www.onlyoffice.com/pricing) (office editors) | [AGPL Community edition, commercial license for the rest](https://www.onlyoffice.com/compare-editions) | Community edition, forum help | Enterprise from $33 per connection a year, starting at 50 connections. A Developer edition for building it into other products |
| [Collabora](https://www.collaboraoffice.com/subscriptions/) (office editors) | Not checked | Development edition for home use and testing | $3.58 per user a month for up to 99 users. Custom above that |
| [CryptPad](https://cryptpad.org/pricing/) (encrypted office) | [AGPL](https://cryptpad.org/about) | Hosted free accounts; self-hosting | Hosted plans €5 to €100 a month. Managed or supported servers €3,000 to €25,000 a year for 50 to 1,000 users |
| [Obsidian](https://obsidian.md/pricing) (notes) | Not open source | The full app, including at work | Sync from $4 a month, Publish from $8 a month, optional work license $50 per user a year |

Obsidian isn't open source, but it is the closest match on storage: notes stay on the user's device. Its paid Sync service does pass encrypted notes through Obsidian's servers, which Zuno's rule against hosting files excludes.

### What the money looks like in practice

CryptPad publishes its accounts, which is rare. [For 2025](https://blog.cryptpad.org/2026/02/18/CryptPad-Funding-Status-2026/):

- Total income was €608,000 against €619,500 in costs, with 8 full-time staff.
- Individual subscriptions brought in €121,000 from 1,540 paying accounts. Donations brought €29,000. Enterprise and cloud customers brought €41,500.
- Research grants brought €388,000, by far the largest share.

**My view:** this is a respected product, years old, and customers cover about a third of its costs. Expect slow growth, and don't plan on donations.

### Who changed license or pricing, and why

- **Element (chat), 2023:** moved from the permissive Apache license to AGPL. Element [said](https://element.io/blog/synapse-now-lives-at-github-com-element-hq-synapse/) it wrote most of the code, wasn't profitable, and wanted companies building on it to contribute code or pay for an exception.
- **Redis (database), 2024 and 2025:** dropped open source to stop cloud companies profiting without contributing, then [added AGPL](https://redis.io/blog/agplv3/), saying the first change hurt its relationship with the community.
- **Elastic (search), 2024:** also [returned to open source](https://techcrunch.com/2024/09/29/elastic-founder-on-why-they-returned-to-open-source-four-years-after-going-proprietary) by adding AGPL, after moving away in 2021.
- **Zitadel (login software), 2025:** [moved from Apache to AGPL](https://zitadel.com/blog/open-source-in-the-ai-era). It says companies really pay it to take on risk: uptime, compliance and guarantees.
- **Cal.com (scheduling), April 2026:** [went closed source](https://cal.com/blog/cal-com-goes-closed-source-why), saying AI makes open code easier to attack. It left a reduced MIT version for hobbyists. [Some observers](https://fossforce.com/2026/04/ai-pushes-cal-com-to-shutter-open-and-go-nonfree/) were critical.
- **AppFlowy:** its maintained self-hosted server is now [a closed-source fork](https://github.com/AppFlowy-IO/AppFlowy-Cloud) of its archived open one.
- **ownCloud (files), May 2026:** [retired its contributor agreement](https://owncloud.com/blogs/we-killed-our-own-cla-heres-why-thats-a-good-thing/) because contributors disliked the unequal rights. Its newer product uses the Apache license.

**My view:** two lessons. Taking openness away later costs trust, so choose a license you can live with. And AGPL is where several companies ended up when they wanted to be both open source and paid.

## 3. What companies pay for

These sit behind a paid plan in at least one product above:

| Feature | Seen in |
|---|---|
| SAML or company-wide sign-on | Docmost Business, Outline Business |
| Automatic account management (SCIM) | Docmost Enterprise |
| Audit logs | Docmost Enterprise, Outline Business |
| Extra admin and security controls | Docmost Enterprise, Outline Business |
| Import from a competitor (Confluence) | Docmost Business, Outline Business |
| Guaranteed support | Docmost, Outline, Nextcloud, ONLYOFFICE, Collabora, CryptPad |
| Removing the vendor's branding | Outline Enterprise |
| The right to build it into another product | AFFiNE, ONLYOFFICE, Element |

GitLab, one of the best-known open-core companies, decides by asking [who cares most about a feature](https://handbook.gitlab.com/handbook/company/pricing/) (I could read this page only through search results). Paid plans hold features aimed at managers and executives. It also [promises](https://handbook.gitlab.com/handbook/company/stewardship/) never to move an open-source feature into a paid plan, and never to put artificial limits, such as user counts, in the open-source version.

One warning: charging for sign-on is unpopular. [sso.tax](https://sso.tax/) publicly lists vendors that treat it as a luxury. Outline avoids most of that by giving basic SSO away and charging for SAML.

## 4. How the license affects selling

| | AGPL-3.0 | MIT | AGPL plus commercial license (*dual licensing*) |
|---|---|---|---|
| Is the free version open source? | Yes | Yes | Yes |
| Can a competitor sell a closed version? | No. Changes offered over a network [must be shared](https://spdx.org/licenses/AGPL-3.0-only.html) (section 13) | Yes | No, unless they pay you |
| Can a competitor host it for money? | Yes, if they share their changes | Yes | Same as AGPL |
| Can you sell paid extras? | Only if you hold enough rights to all the code | Yes | Yes; that is its purpose |
| Can you sell exceptions to the license? | Same condition | Nothing to sell, since everything is already allowed | Yes |
| Will companies hesitate? | Some. [Google bans AGPL](https://opensource.google/documentation/reference/using/agpl-policy) | Rarely | Less, because they can buy the commercial license |

- **Using AGPL software at work is allowed.** A company can run an unmodified copy for its staff without publishing anything. The fear is mostly about mixing AGPL code into its own products.
- **How serious is the fear?** Licensing lawyer Heather Meeker [writes](https://heathermeeker.com/2023/10/13/agpl-in-the-light-of-day/) that many companies list AGPL as "stop", but that usually means someone must approve it, not a ban. She also calls it the license of choice for commercial open-source companies.
- **The Business Source License** (used by Outline) would block competing hosts, but it isn't open source, so it conflicts with the PRD.

### Do contributors need to sign something?

**With AGPL and a paid edition: yes.** Whoever writes code owns it. Without extra permission, outside contributions reach you under AGPL only, and you couldn't include them in a commercially licensed product.

- A **contributor license agreement (CLA)** gives you that permission; the contributor still owns their code. Element [says plainly](https://element.io/blog/synapse-now-lives-at-github-com-element-hq-synapse/) that it needs one to sell exceptions. AFFiNE [uses one too](https://github.com/toeverything/AFFiNE/blob/canary/.github/CLA.md).
- The lighter alternative, a **developer certificate of origin (DCO)**, isn't enough. It confirms a contributor may submit the code, but [contains no license grant](https://bestpractices.linuxfoundation.org/ip/contribution-mechanisms-dco.html).
- CLAs put some contributors off, as ownCloud found. Element softened this by promising in the agreement to keep releasing contributions as open source. Zuno should copy that promise.

**With MIT: generally no,** because MIT already lets you use contributions commercially. That is MIT's real advantage here.

## 5. What fits a product that hosts no files

| Way to charge | Fit | Why |
|---|---|---|
| Company sign-on (SAML, SCIM) | Good | Zuno runs the accounts, wherever the files are |
| Company-wide rules | Good | For example: which storage services staff may connect, whether links can be shared outside, whether AI is allowed. "Your files never leave your storage, and you can enforce it" is a real selling point |
| Support contracts | Good | Needs no hosting. It does need someone to answer |
| Commercial license for embedding Zuno | Good | Comes almost free with AGPL and a CLA |
| Company-wide audit log | Partial | Zuno can record what happens in Zuno. It can't see someone opening the file directly in storage |
| Hosted live-editing service | Partial | Convenient for teams without a server, but it costs money to run and passes content through. Depends on an open decision in PRD §25 B |
| AI usage | Partial | Could be sold at a markup. Users should also be able to connect their own AI service |
| Compliance certificates | Later | Holding no files narrows what must be certified, but certificates are costly |
| Legal hold and retention | Poor | The storage service controls the files |
| Storage space, file size limits, hosted backups | None | Zuno has no storage to sell |

## 6. What stays free and what is paid

**One rule: if it's in the PRD, it's free.** Paid features are only ones an organization needs to manage many people.

| Free forever, for everyone | Paid Enterprise |
|---|---|
| Both editor modes, all content types, import and export | SAML sign-on, and requiring staff to use it |
| Every storage choice, offline editing, sync, version history | Automatic account management (SCIM) |
| Sharing, live editing, comments, suggestions | Company-wide rules for storage, sharing and AI |
| Locks, passwords and each document's access history | Company-wide audit log with export to security tools |
| Self-hosting, with no user limit | Guaranteed support response times |
| Basic sign-on through a company's existing provider (OpenID Connect) | Help with installation and upgrades |
| Accessibility, languages, security fixes | Commercial license for embedding or closed changes |

**Promises worth publishing,** modeled on GitLab's:

1. A free feature never becomes paid.
2. The free version has no artificial limits on users, documents or size.
3. Security fixes reach everyone at the same time.
4. If an Enterprise license ends, nobody loses access to a document.

**Price:** don't set one yet. Comparable self-hosted products charge about $4 to $10 per user a month, so $5 is a fair figure for planning.

- 20 companies with 50 users each at $5 is $60,000 a year.
- 10,000 paid users at $5 is $600,000 a year, roughly the size of CryptPad's budget.

## 7. Alternatives I'd turn down

- **Support only (Nextcloud's approach).** The most open choice, with no paid features at all. It needs large customers and a support team from the start; Nextcloud's subscriptions begin at 100 users. It is a good fallback if the Enterprise features don't sell.
- **Paid sync or hosting (Obsidian's and CryptPad's approach).** The most proven way to earn from individuals. It means holding users' files in some form, which you've ruled out.
- **MIT with paid extras.** Easier adoption and no contributor agreement. A larger company could sell a closed version of Zuno and owe you nothing.
- **Donations.** Welcome, but not a plan.

## 8. What to do now and what can wait

### Now: hard to change later

1. **Choose the license before publishing any code.** Done: AGPL-3.0. Code already released under a license stays available under it.
2. **Have the contributor agreement ready before accepting outside code.** Afterwards you'd have to track down every contributor.
3. **Check the license of every library before adding it.** A GPL or AGPL library written by someone else could prevent you from selling a commercial edition. This matters most when choosing the editor.
4. **Decide how one workspace holds many people.** The PRD says each workspace has its own account, but not how a company's workspace has members. Per-user pricing, company sign-on and admin rules all depend on this.
5. **Keep sign-in replaceable.** Don't tie a user's identity to one provider, so company sign-on can be added later.
6. **Check that the name "Zuno" is free to use.** Anyone may copy open-source code, but a trademark protects the name. I haven't checked it.

### After 1.0

- Building any Enterprise feature, setting prices, taking payments, hiring support, getting certificates.

### Test before building

Once organizations are using Zuno, talk to at least ten of them. Start building only if about five say what they'd pay for and agree to try it. If they want support but not features, switch to the support-only model. These numbers are my rule of thumb.

## 9. What a lawyer should check

1. **The contributor agreement,** including the promise to keep contributions open source.
2. **The boundary between AGPL and paid code:** how the two may connect. (Decided 2026-12-29: "AGPL version 3 only", see §25 G of the [PRD](prd.md).)
3. **Library licenses** in the finished product.
4. **The Enterprise contract:** liability, support terms, refunds and what happens when it ends.
5. **The name:** a trademark search, and rules for how others may use it.
6. **EU Cyber Resilience Act.** Open-source software supplied [as part of a commercial activity](https://digital-strategy.ec.europa.eu/en/policies/cra-open-source) falls under it. Since 11 September 2026, manufacturers must [report actively exploited vulnerabilities within 24 hours](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting). Selling an Enterprise edition in the EU could make you a manufacturer.
7. **Privacy law** for the account details Zuno keeps, even without hosting files.
8. **Your own position:** whether to form a company, who owns the code, whether an employer or university has a claim on it, and tax on foreign sales.

## 10. What I couldn't confirm

- AppFlowy's self-hosted prices, and Docmost's Enterprise price (sold by quote).
- Revenue for any product here except CryptPad.
- Whether Outline, Docmost or AFFiNE are profitable.
- Two pages blocked my reader, so I relied on search results for them: GitLab's pricing handbook and TechCrunch's Elastic article.
- Whether companies would pay for Zuno. No research can show that; only the test in section 8 can.
