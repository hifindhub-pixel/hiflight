// Worker du site de test : l'application Next.js, interdite aux moteurs de recherche.
// @ts-ignore : fichier généré au build par OpenNext.
import openNextWorker from "./.open-next/worker.js";

// @ts-ignore : idem.
export * from "./.open-next/worker.js";

const app = openNextWorker as { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const response = await app.fetch(request, env, ctx);
    const copy = new Response(response.body, response);
    copy.headers.set("X-Robots-Tag", "noindex, nofollow");
    return copy;
  },
};
