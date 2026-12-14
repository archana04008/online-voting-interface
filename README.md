# Online Voting Portal

## Run
1. Install Node.js and MySQL.
2. Run `database/schema.sql` in MySQL (fresh install). Existing v3 databases work unchanged.
3. Set your MySQL password: edit `server/config.js` or export `DB_PASSWORD`.
4. `npm install` then `npm start` and open http://localhost:3000

Election Officer login: `admin@vote.com` / `admin123` (change it).

## Folder structure
```
server/            Node + Express API
  index.js         start-up, static files, route mounting
  config.js        settings, MySQL pool, constituency list (read from config.xml)
  middleware.js    login/role check, error helpers
  election.js      polling status and receipt generator
  routes/          auth.js  voter.js  results.js  admin.js
public/            browser application (one HTML page per screen)
  index / login / register / dashboard / ballot / results / stats / profile / help / admin .html
  css/theme.css    classic navy and gold theme
  js/core.js       shared helpers (API, session, shell, dialogs)
  js/<page>.js     logic for each page
  config.xml       election title, notices, rules, constituencies, guide, FAQ
database/schema.sql
tests/api-test.mjs   automated end-to-end API test (44 checks)
```

## Test
With a fresh database and the server running (`npm start`), run `node tests/api-test.mjs`.
It registers voters, votes, tests NOTA, double voting, closed polling, role protection and result visibility.
