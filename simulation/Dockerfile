# The simulation runner as an image, with Chromium for paying through Stripe Checkout (docs/simulation.md, "With
# Stripe in containers"). Built from the repository root by simulation/compose.stripe.yml: the runner imports the
# website's API client from frontend/src, so it needs that folder as well as its own.
FROM mcr.microsoft.com/playwright:v1.63.0-noble

WORKDIR /repo/simulation
COPY simulation/package.json simulation/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/src /repo/frontend/src
COPY simulation/ ./

# Logs and reports go to a volume that the compose file mounts here.
ENV SIM_LOG=/out/sim.jsonl SIM_REPORT=/out/report.md
ENTRYPOINT ["npm", "run", "sim", "--"]
