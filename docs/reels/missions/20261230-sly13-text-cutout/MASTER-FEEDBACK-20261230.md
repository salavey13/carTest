# MASTER PLAYBACK FEEDBACK — LAB 002 iteration 1 (2026-12-30)

Archived verbatim from the master's review (supplied as `req4sly13.txt` with
the iteration-2 go signal), per the master's request: «Try to add this feedback
to repo». Fix mapping below each block — everything is implemented in
iteration 2 (`tools/scenes_sly13_v2.py`, `recipe-v2.json`).

## The feedback (condensed verbatim)

> agent finished! indeed nintendo music sucks, but our super design with
> picture cutout text slight overlapping tricks look awesome!! and
> aftercredits scene about "this reels generated itself" surprised even me :))
> you can see the issue in attached self made qa screenshot — same picture used
> in almost all slides — need more variety, several pictures, but it works!

> the subtitle at the bottom is kind of on top of the picture, very thin and
> hard to read. It should be placed at the very bottom, below the picture…
> placing it below or on y-axis will not work everywhere. Some should be placed
> intelligently, but try to avoid overlapping with titles.

> like all these numerations of slide lab 002, that is all garbage. Try to
> work on subtitles. They look like AI generated.

> we try to demonstrate that same platform can be used for different businesses
> … one screenshot for renting, one for catalog, one for request — but all
> pictures are kind of wrong. For catalog it just screenshotted the
> architecture section of the Salavey13 site instead of catalog. And for
> request it screenshotted the CTA form.

> on the 16th second for CRM it made a screenshot of the hard stop on our
> landing with several CTA questions, and invented some git command
> `git clone sly13/business … agent deploy prod`. It's too smart for target
> audience. But the catchphrase «бизнес в твоём репозитории» is cool.

> on the end screen with QR code, the link again is to Vercel deployment, not
> to Telegram bot. Instead of v0-car-test.vercel.app/salavey13 it should be
> t.me/OneBikePlsBot/sly13. Title «проверить задачу» is misleading —
> «Проверь сам» is better.

> the noise pattern that is new in this experiment is cool. The picture cutout
> — executive bot made background transparent itself, but there are artifacts.
> We can work on making better cutouts ourselves in preparation stage.

> I will provide new music. Give more proper cutout pictures or on green/blue
> screen bg to avoid issues while adding transparency. We can create a reel per
> vertical — different version including different vertical example with proper
> catalogue screenshots and active subpages/features.

## Fix mapping (iteration 2)

| # | Master point | Implementation |
|---|---|---|
| 1 | same picture everywhere | 7 acts now use 6 DIFFERENT master cutouts; 17-laptop-hero repeats only as intro→reveal callback (ASSETS.md rule 3) |
| 2 | thin unreadable subs over picture | all captions are ExtraBold chips (33–44px) on dark plates, below the cutout zone; a2/a1 captions never intersect the subject |
| 3 | «Lab 002» numerations garbage | removed everywhere (no act tags, no numbered chips) |
| 4 | wrong vertical screenshots | a3 verticals = three distinct master cutouts; a4 ВИТРИНА/КАТАЛОГ = live `/franchize/vip-bike` storefront + real catalog grid, CRM = real «Клиенты и заявки» header (auth gate cropped out, provenance JSON committed) |
| 5 | invented git lines too smart | removed; honest «БИЗНЕС ЖИВЁТ В ТВОЁМ РЕПОЗИТОРИИ.» + attempt cycle «СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.» |
| 6 | QR must be t.me/OneBikePlsBot/sly13, label «ПРОВЕРЬ САМ.» | done; decode-verified in final frames |
| 7 | keep noise pattern + aftercredits | both kept (grain plates, tape-stop tail, «А ЭТОТ РИЛС?» → «СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.») |
| 8 | better cutouts on chroma bg | master pre-cooked 17 verified RGBA cutouts from blue-screen sources (committed at b94cf41); executive consumes them, no own matting needed |
| 9 | new music | master supplied Big Dawgs for this recook (supersedes the old «Big Dawgs stays banned» note for this private-test iteration; see HANDOFF addendum) |
| 10 | reel per vertical (future) | noted as a follow-up mission idea, not in scope here |

## Future idea parked by master

Per-vertical reel versions with proper catalog screenshots and active
subpages/features — candidate LAB 003.
