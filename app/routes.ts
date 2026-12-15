import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";
export default [
  layout("routes/shell.tsx", [
    index("routes/home.tsx"), route("check","routes/check.tsx"), route("runs","routes/runs.tsx"), route("runs/:runId","routes/runs.$runId.tsx"), route("policies","routes/policies.tsx"), route("sources","routes/sources.tsx"), route("integrate","routes/integrate.tsx")
  ]),
  route("api/pair-candidates","routes/api.pair-candidates.ts"), route("api/checks","routes/api.checks.ts"), route("api/checks/sample","routes/api.checks.sample.ts"), route("api/checks/live","routes/api.checks.live.ts"), route("api/v1/evaluate","routes/api.v1.evaluate.ts"), route("api/health","routes/api.health.ts"), route("api/centaur-scopes","routes/api.centaur-scopes.ts"), route("api/runs","routes/api.runs.ts"), route("api/runs/:id","routes/api.runs.$id.ts"), route("api/policies","routes/api.policies.ts"), route("api/policies/:id","routes/api.policies.$id.ts"), route("api/agents","routes/api.agents.ts"), route("api/account","routes/api.account.ts"), route("api/evidence/:reference","routes/api.evidence.$reference.ts"), route("api/explain","routes/api.explain.ts"), route("api/runs/:id/save","routes/api.runs.$id.save.ts"), route("privacy","routes/privacy.tsx"), route("terms","routes/terms.tsx"), route("auth/*","routes/auth.$.tsx")
] satisfies RouteConfig;
