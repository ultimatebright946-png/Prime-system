# THE ARCHITECT: Solo Leveling hunter bot (WhatsApp)

Phase 1 of the Solo Leveling transformation (27.0.0).

Included: 18 races, 16 classes (64 skills across shadow, fire, ice, lightning, wind, earth, water, holy, blood, time, void, dragon, beast, blade, archery, martial and more), random race/rank/class/mana for every player, rank by level (E3, D17, C30, B50, A70, S145, vessel 170), interactive combat (.fight .survival .pvp and punch/kick/slash/parry/dodge/jump/block/counter/charge/skill/ultimate/retreat/finish), the Architect voice (answers when called, replies in DMs, reacts to chatter and starts conversations on its own, never floods), .edit with progress animation, registration of every group member when the bot joins a group.

Not built yet (next phases): the 18 Monarchs and vessels, Hunter Association by country, dungeon marketplace, W.A.T. event, music rewrite, guild wars, Solo Leveling website theme.

Run: copy .env.example to .env, set OWNER_NUMBER, `npm install`, `npm start`. Deploy notes: DEPLOY.md / ORACLE.md.

## Update: casino, cards, guilds, loans, Queen
- Official gamble group: set `GAMBLE_GC` (or `GMBLE_GC`) to its invite link, or the id shown by `.gcid`. Gambling and duel bets work only there; empty = closed.
- `.menu gambling`, `.menu cards`, `.menu guilds`, `.loan`, `.repay`, `.debt`, `.sellweapon`
- `.setwelcome <text>` with `{user}` `{group}` `{count}`
- `.setqueen @player`, `.throne`, `.hierarchy`, `.monarchskills`, `.rulerskills`
- Set `PUBLIC_URL` so the menu and profile show your website address.

## Update 28: Grand Marshals, army wars, 4-player PvP
- **Grand Marshal** = second in command. Monarchs/Rulers choose their own with `.setmarshal @player`; the Creator can choose for anyone (`.setmarshal <seat> @player`, or `.setmarshal creator @player` for himself). A Monarch's Grand Marshal is their permanent vessel (x2 XP, +50% attack). `.possess` was removed. `.dismissmarshal`, `.marshals`.
- Army maximum is **50** units. `.armywar @player` is Monarchs/Rulers only; `.mrlb` is their own leaderboard (separate from `.lb`).
- Almost every Monarch and Ruler is stronger than the Queen (she outranks only the two weakest seats). See `.hierarchy`.
- `.pvp4` opens a 4-player free-for-all lobby, `.p4 <action> <target#>` takes your turn.
- `.manaf` total mana of the group, `.achievements` (30 achievements, Gold rewards), `.fvck @user`.
- Meters (`.gay`, `.simp`...) roll a new number on every use. Wild cards now appear with a picture (drop your own art in `media/cards/<card-name>.jpg`).
- `.stopannounce` stops a running `.announceall`; `.regannounce off` turns the one-by-one announcements off for a group.
- Official group: https://chat.whatsapp.com/BmCDSQUYvqFHbNia2zOgLg (set `OFFICIAL_GC` / `OFFICIAL_GROUP`; it is also the default gamble group).
- Update 28b: Monarchs and Rulers can also be chosen as Grand Marshals. 109 cards now (the 51 Solo Leveling extras live in `lib/cardsextra.js`), and every card has its own picture in `media/cards/` (see `media/cards/INDEX.txt`).
- Update 28c: playful website skin (`web/kids.css`, bouncy buttons, candy colours, smooth page animations), a **Characters** page and floating mascots on the home page. 36 Solo Leveling characters are drawn as cute chibi stickers (`web/chars/*.png`) and are also the art on their cards (`media/cards/`). These are original illustrations in a cartoon style, not official artwork: replace any file with your own art using the same name.


### Domain Expansion
- `.domain` (aliases: `.domainexpansion`, `.de`) activates a 2-turn combat domain. While active, your attacks are unavoidable and deal 25% more damage, and incoming damage is reduced by 20%. Costs 40 MP and 25 stamina; 6-turn cooldown. Activating against an active enemy domain triggers a Domain Clash and cancels both.
