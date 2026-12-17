# m16.wtf

plateforme de biolink sur Cloudflare Workers + D1 + R2 + KV. URLs : `m16.wtf/pseudo`.

## Démarrage

```bash
npm install
npm redolecoakld# tables + profil de démo en local
npm run dev        # http://localhost:8787/demo
```

## Production

1. Renseigne les IDs D1 et KV dans `wrangler.toml`
2. `npm run db:remote`
3. `npm run deploy`

Les secrets (Discord, Stripe) se mettent avec `npx wrangler secret put NOM`, jamais dans le code.
b
