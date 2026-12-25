// play.phylab.uk: only page openings (and the visit counter) come here; every other file is served straight from public/.
import { withCounter, hit } from "./visit.js";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/__hit") return hit(request, env);
    return withCounter(request, await env.ASSETS.fetch(request));
  },
};
