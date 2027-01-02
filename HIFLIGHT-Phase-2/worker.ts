// Point d’entrée du Worker : l’application Next.js (OpenNext) + une tâche planifiée.
//
// Les pages sont préfabriquées au build (prix compris) ; cette tâche nocturne demande à Cloudflare
// de reconstruire et redéployer le site pour rafraîchir les prix. Elle appelle un « Deploy Hook »
// Cloudflare dont l’adresse est stockée dans le secret REDEPLOY_HOOK_URL (Settings > Variables and
// secrets du Worker). Sans ce secret, la tâche ne fait rien.

// @ts-ignore : fichier généré par « opennextjs-cloudflare build », absent lors du typage Next.
import openNextWorker from "./.open-next/worker.js";

// @ts-ignore : idem (exports éventuels de l’adaptateur).
export * from "./.open-next/worker.js";

const ALERTS_CRON = "11 7 * * *"; // alertes de prix (07:11 UTC) ; toute autre tâche planifiée = redéploiement nocturne

type Env = { REDEPLOY_HOOK_URL?: string; CRON_SECRET?: string; ALERTS_ORIGIN?: string };
type Context = { waitUntil(promise: Promise<unknown>): void };

export default {
  fetch: (openNextWorker as { fetch: (...args: unknown[]) => Promise<Response> }).fetch,

  async scheduled(controller: { cron?: string }, env: Env, ctx: Context) {
    // Alertes de prix : tâche de 07:11 UTC. Le Worker appelle lui-même la route de vérification (le secret ne sort jamais).
    // Sans CRON_SECRET, cette étape ne fait rien. L'autre tâche planifiée (04:17 UTC) reste le redéploiement des prix.
    if (controller?.cron === ALERTS_CRON) {
      const alertsSecret = env.CRON_SECRET?.trim();
      if (!alertsSecret) {
        console.log("Alertes de prix ignorées : secret CRON_SECRET absent.");
        return;
      }
      const origin = (env.ALERTS_ORIGIN || "https://www.hiflight.fr").replace(/\/$/, "");
      const request = new Request(`${origin}/api/alerts/run/`, { method: "POST", headers: { authorization: `Bearer ${alertsSecret}` } });
      ctx.waitUntil(
        (openNextWorker as { fetch: (...args: unknown[]) => Promise<Response> }).fetch(request, env, ctx)
          .then(async (response) => console.log(`Alertes de prix : HTTP ${response.status} ${(await response.text()).slice(0, 300)}`))
          .catch((error) => console.log(`Alertes de prix impossibles : ${String(error)}`))
      );
      return;
    }
    const hook = env.REDEPLOY_HOOK_URL?.trim();
    if (!hook) {
      console.log("Redéploiement quotidien ignoré : secret REDEPLOY_HOOK_URL absent.");
      return;
    }
    ctx.waitUntil(
      fetch(hook, { method: "POST" })
        .then((response) => console.log(`Redéploiement demandé : HTTP ${response.status}`))
        .catch((error) => console.log(`Redéploiement impossible : ${String(error)}`))
    );
  }
};
