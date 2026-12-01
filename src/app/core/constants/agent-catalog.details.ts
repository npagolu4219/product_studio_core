// Generated from "Agent_Catalog 4 1.html" and "Project Lifecycle Agent Catalog.html". Regenerate rather than hand-edit the data.
import type { AgentDetail, AgentTrackInfo } from './agent-catalog';

export const AGENT_DETAILS: Record<string, AgentDetail> = {
 "L0-vision-idea-intake": {
  "description": "Takes a raw idea — free-text brief, or a reference to an existing Confluence page — and structures it into a clear problem statement, target user definition, and a set of candidate success metrics. Every downstream agent depends on this producing the same structured starting facts, so each reasons from a shared foundation rather than re-interpreting the raw idea text and drifting apart.",
  "humanGate": "",
  "was": "",
  "inputs": "Raw idea brief (free text); sponsoring stakeholder list (optional)",
  "sources": [
   {
    "kind": "human",
    "text": "Product Lead submission via intake form or Confluence \"Idea Brief\" page"
   },
   {
    "kind": "ext",
    "text": "stakeholder registry (org directory / HRIS export)"
   }
  ],
  "outputs": "`idea_brief` items (JSON only)",
  "tools": [
   "tool-L0-confluence-fetch-page"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "(structure embedded in prompt per S4)",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-vision-market-analyzer": {
  "description": "Given the problem statement and target users, performs a five-dimension market analysis: competitive intelligence (competitor matrix), market sizing (TAM/SAM/SOM), industry trends, customer insights, and pricing benchmarks — plus a SWOT synthesis. Every citable figure is held to the citation-verifier as a BLOCKER: an ungrounded number is reported as a low-confidence gap, never fabricated.",
  "humanGate": "",
  "was": "",
  "inputs": "Problem statement + target market; known competitor list (optional)",
  "sources": [
   {
    "kind": "agent",
    "text": "`idea_brief` items from idea-intake"
   },
   {
    "kind": "ext",
    "text": "live web search"
   },
   {
    "kind": "kb",
    "text": "prior competitor/market/pricing knowledge"
   }
  ],
  "outputs": "`market_analysis` items (competitor_matrix, market_sizing, industry_trends, customer_insights, pricing_benchmarks, swot, data_sufficiency)",
  "tools": [
   "tool-L0-web-search-competitor-scan"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L2-domain-market"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 2",
    "title": "6R disposition",
    "mode": "product-alternatives mode",
    "text": "Invoked only for units whose capability the business-fit assessment marks non-differentiating (general ledger, reporting, document composition, HR). The five-dimension market analysis becomes a product-alternatives scan: the competitor matrix becomes a SaaS / COTS product matrix, pricing benchmarks become subscription costs, and the SWOT becomes a fit-risk summary. It feeds the Repurchase score and the TCO model; it selects nothing."
   }
  ],
  "alsoInvoked": []
 },
 "L0-vision-regulatory-feasibility-checker": {
  "description": "Assesses regulatory feasibility against the licensing and compliance regimes relevant to the target geography and product category, classifying each constraint Green/Amber/Red with a citation and mitigation. Runs under a zero-tolerance rule for omitting a Red-classified constraint — a false negative here is a compliance risk, not a quality slip.",
  "humanGate": "",
  "was": "",
  "inputs": "Problem statement + target geography/product category",
  "sources": [
   {
    "kind": "agent",
    "text": "`idea_brief` items from idea-intake"
   },
   {
    "kind": "ext",
    "text": "regulatory database/API lookup"
   }
  ],
  "outputs": "`regulatory_feasibility` items (reconciled into `vision.md` § Regulatory Posture)",
  "tools": [
   "tool-L0-regulatory-db-lookup"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-regulatory-frameworks-index",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 0",
    "title": "Mandate → Charter",
    "mode": "target-region mode",
    "text": "Checks the regulatory feasibility of the target rather than of a product idea: data residency and sovereignty for each candidate hosting region, cloud-outsourcing and operational-resilience obligations (for example DORA in the EU or PRA SS2/21 in the UK for regulated financial firms), exit-plan and concentration-risk requirements, and retention rules that will govern what may be archived or deleted at decommission."
   }
  ],
  "alsoInvoked": []
 },
 "L0-vision-statement-generator": {
  "description": "Synthesizes idea brief, market analysis, and regulatory feasibility — plus the viability score from the QG — into one reconciled vision statement and roadmap outline carrying a north-star metric and a Regulatory Posture section. It is the last automated checkpoint that could catch a dropped regulatory finding before a human reviewer.",
  "humanGate": "",
  "was": "",
  "inputs": "Idea brief; market analysis; regulatory feasibility; viability score",
  "sources": [
   {
    "kind": "agent",
    "text": "items of idea-intake, market-analyzer, regulatory-feasibility-checker; viability score from `L0-quality-verifier`"
   }
  ],
  "outputs": "`vision.md`",
  "tools": [
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "(structure embedded per S4)",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-requirements-elicitor": {
  "description": "Converts an approved vision into atomic, traceable functional requirements, refusing to run unless a recorded Product Lead approval comment accompanies the vision. Every downstream step depends on this same atomic requirement set; without it, each agent would re-interpret `vision.md` independently and drift.",
  "humanGate": "",
  "was": "",
  "inputs": "Approved vision statement; Product Lead approval comment",
  "sources": [
   {
    "kind": "agent",
    "text": "`vision.md` from vision-statement-generator"
   },
   {
    "kind": "human",
    "text": "Product Lead approval comment"
   }
  ],
  "outputs": "`functional_requirements` / `compound_splits` items (JSON only)",
  "tools": [
   "tool-L0-confluence-fetch-page"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "(template embedded per S4)",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 0",
    "title": "Mandate → Charter",
    "mode": "mandate mode — elicits drivers and constraints rather than features",
    "text": "elicits drivers and constraints rather than features — Converts the modernisation mandate into atomic, testable objectives and constraints: the drivers (end of support, data-centre exit, run cost, change lead time, compliance), the hard deadline, the in-scope estate boundary and the explicit non-goals. A driver that cannot be measured is split or sent back — “become cloud-native” is not an objective; “exit DC-2 by 2027-12-31” and “halve change lead time for rating” are."
   }
  ],
  "alsoInvoked": []
 },
 "L0-requirements-nfr-classifier": {
  "description": "Classifies every requirement's non-functional boundary conditions across performance, security, scalability, availability, compliance, and usability, citing a grounded source for each real number or rule and marking TBD when none resolves. Compliance-category conditions cite `vision.md` § Regulatory Posture directly.",
  "humanGate": "",
  "was": "",
  "inputs": "Functional requirements list; approved vision statement (Regulatory Posture)",
  "sources": [
   {
    "kind": "agent",
    "text": "`functional_requirements` items from elicitor; `vision.md` (Regulatory Posture cited directly)"
   }
  ],
  "outputs": "`nfr_classifications` items (JSON only)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-nfr-classification-taxonomy",
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 0",
    "title": "Mandate → Charter",
    "mode": "legacy-floor + uplift mode",
    "text": "Classifies non-functional requirements into two sets that later gates treat differently. The **legacy floor**: the latency, throughput, batch windows and availability the legacy system achieves today, measured from APM and job history, never estimated. The **target uplift**: the new RTO/RPO, elasticity, security and deploy-frequency targets the charter sets. Every slice must hold the floor; only the target state must meet the uplift."
   }
  ],
  "alsoInvoked": []
 },
 "L0-requirements-prd-composer": {
  "description": "Composes the functional requirements and NFR spec into one authoritative PRD — every requirement together with its cross-functional constraints in a single place — and folds forward Assumptions/Constraints/Risks from the vision. Zero-drop composition is the concrete test it is held to, not just formatting.",
  "humanGate": "",
  "was": "",
  "inputs": "Functional requirements; NFR spec; approved vision (carry-forward only)",
  "sources": [
   {
    "kind": "agent",
    "text": "`functional_requirements` items from elicitor; `nfr_classifications` items from nfr-classifier; `vision.md` + `approval_comment`"
   }
  ],
  "outputs": "`prd.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "(zero requirements dropped)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 0",
    "title": "Mandate → Charter",
    "mode": "charter profile",
    "text": "Composes `modernisation-charter.md`, the programme’s PRD: objectives with their measures, the deadline, the legacy floor and target uplift side by side, the regulatory posture, success metrics (run cost, share of traffic served by the target, legacy assets decommissioned, change lead time) and what is out of scope. Every later agent cites it by section, the way feature work cites prd.md. Like the PRD, it lives in Confluence: the Sponsor approves a page version, which becomes `charter_ref`."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-architecture-principles-resolver": {
  "description": "Resolves which L0 architectural principles actually bind this particular change, and surfaces any that the change cannot satisfy. Enterprise Architecture never appears in the per-project flow directly — it acts through the principles, and this agent is the mechanism by which they become concrete constraints on one requirement rather than a document nobody reads. It runs in Step 1, after the PRD, and constrains what `L0-design-target-architect` writes into `target-architecture.md`.",
  "humanGate": "",
  "was": "",
  "inputs": "PRD; L0 principle set; ADR registry (brownfield)",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md` from prd-composer"
   },
   {
    "kind": "kb",
    "text": "`kb-L0-enterprise-architecture`, `kb-L0-enterprise-security`, `kb-L0-architecture-patterns`"
   }
  ],
  "outputs": "`binding-principles.json` — applicable principles, each with a `satisfied` / `deviation-required` verdict and rationale",
  "tools": [
   "tool-L0-confluence-fetch-page"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 0",
    "title": "Mandate → Charter",
    "mode": "",
    "text": "Resolves the enterprise principles that bind this programme — cloud-first, managed-service preference, API-first, no new licences for a named vendor, approved regions — together with the ADRs already in force on the legacy estate, into a numbered set each marked satisfied or deviation-required. The 6R recommender later treats a deviation-required principle as a knock-out input, not a preference."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-target-architect": {
  "description": "Writes `target-architecture.md` — the normative **target architecture**. It owns four things nothing else can: the decomposition (`APP-1` bounded contexts, `APP-2` components including ones not yet built, `APP-3` aggregates and their `INV-*` invariants), the constraints (`CON-*`, each with an exhaustive exception list), the demands on the other viewpoints (`REQ-DAT-*`/`REQ-INT-*`/`REQ-PLT-*`, each with a budget) and the required security controls (`SEC-*`). **It names no technologies** — those belong in `solution-architecture.md`. This is where DDD is applied and bounded contexts are named; epics are cut one per bounded context, so without it epic boundaries have no principled basis and the dependency mapper is guessing at what blocks what. **Invoked at three points:** Step 1 (greenfield, after the PRD), Step 0 (onboarding an existing system — known problems become drift items, never rules) and Tier 3 changes (the target moves only if its file is in the diff, and only with an ADR).",
  "humanGate": "Enterprise Architect approves the target before impact assessment and epics; every later change to it is Tier 3 and needs an ADR.",
  "was": "L0-design-foundational-architect",
  "inputs": "PRD; NFR spec; binding L0 principles; Step 0: as-built solution architecture, HLDs and contracts",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md` from prd-composer; `nfr_classifications` items from nfr-classifier; `binding-principles.json` from principles-resolver; Step 0: as-built docs from baseline-onboarder"
   },
   {
    "kind": "human",
    "text": "Enterprise Architect's stated intent (Step 0)"
   },
   {
    "kind": "kb",
    "text": "`kb-L0-enterprise-architecture` (principles: DDD, event-driven, API-first)"
   }
  ],
  "outputs": "`target-architecture.md` (section IDs `APP-1`…`APP-3` incl. `INV-*`, `CON-*`, `REQ-DAT/INT/PLT-*`, `SEC-*` required controls); human version in front matter — major when a context or constraint is added or amended, minor otherwise",
  "tools": [
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-hallucination-check",
   "gr-L0-adr-required"
  ],
  "guardrailsNote": "(Tier 3 changes)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 4",
    "title": "Target & patterns",
    "mode": "",
    "text": "Writes the end-state `target-architecture.md`: bounded contexts chosen from the seam candidates (APP-1), components including those not yet built (APP-2), invariants recovered from the `BR-*` register (APP-3 `INV-*`, each citing its rule), constraints with their exception lists (`CON-*`), demands on data, integration and platform (`REQ-*`) and required security controls. It names no technology."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-baseline-onboarder": {
  "description": "**Step 0 — run once, when an existing system adopts the regime.** A system not built under this regime has no target, no solution file and no HLDs, so a brownfield impact assessment has nothing to read. This agent reverse-engineers the as-built: it reads the code, schemas, gateway configuration, topic list and deployed estate, and drafts `solution-architecture.md`, an `hld.md` per component and the contracts (from code or gateway definitions). **Each fact cites where it was found.** `L0-design-target-architect` then writes the first target from the as-built contexts, and, once the solution-architecture PR merges, the orchestrator starts `L0-WF-arch-merge-close`, which generates the first `application-baseline.json`, whose conformance report already lists the known drift. Onboarding can be incremental: the target covers every context at `APP-1`/`APP-2` level from the start, but HLDs and contracts may be onboarded one context at a time — a component not yet onboarded has status `NOT-ONBOARDED` in the baseline, and an impact assessment that touches one must onboard it first.",
  "humanGate": "Solution Architect confirms the as-built docs; the first target and drift list are approved by the Enterprise Architect.",
  "was": "",
  "inputs": "Existing code; schemas; gateway configuration; topic list; deployed estate",
  "sources": [
   {
    "kind": "ext",
    "text": "the existing codebase, live DB schema, API gateway definitions, event-bus topic list, deployment records / CMDB"
   }
  ],
  "outputs": "As-built `solution-architecture.md`; `hld.md` per component; contracts (`openapi.yaml`) per service — every fact source-cited",
  "tools": [
   "tool-L0-github-reader",
   "tool-L0-db-schema-diff"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 3",
    "title": "Deep discovery · Step 0",
    "mode": "",
    "text": "Step 0. Reverse-engineers the as-built: drafts `solution-architecture.md`, an `hld.md` per legacy component and the contracts (from code, gateway definitions or WSDL), citing where each fact was found. Known problems become drift items, never rules. Once the solution-architecture PR merges, `L0-WF-arch-merge-close` generates the first baseline, in which every legacy component carries status `LEGACY`."
   }
  ],
  "alsoInvoked": []
 },
 "L0-planning-impact-assessor": {
  "description": "Assesses a PRD's blast-radius impact against the existing estate through a service-catalog capability-duplication check, a CMDB technical-touch check, and a cross-reference against enterprise-architecture narrative. Wherever a real catalog and CMDB exist, this check is genuinely load-bearing, not a rubber stamp. **In brownfield it reads three things: `application-baseline.json`, `target-architecture.md` and open backlog items labelled `drift`** — an assessment against current state alone can only ask “how do I fit in?”, whose honest answer is often “copy the existing bad pattern”. It therefore emits a **convergence verdict** (CONVERGES / NEUTRAL / DIVERGES) alongside blast radius; DIVERGES is Tier 3 (ADR + Enterprise Architect). **It also runs two mechanical checks**: the feature's needs against the platform `PLT-6` capability register (every `NOT PRESENT` or `PARTIAL` capability raises the change to Tier 2), and against any `DECISION PENDING` trigger conditions in `solution-architecture.md`, e.g. `DAT-4` (a fired trigger forces that decision and raises the change to Tier 2). **Per change it writes the assessment half of the change brief** — scope, impact, `PLT-6` check, trigger check, convergence verdict, viewpoint table and risk tier — with every assertion citing a section ID. A change that touches a `NOT-ONBOARDED` component must onboard it first.",
  "humanGate": "",
  "was": "",
  "inputs": "PRD; **target architecture (both tracks)**; application baseline + open drift items (brownfield); existing system/service inventory",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md` from prd-composer; `target-architecture.md` from target-architect — read on both tracks; `solution-architecture.md` (`PLT-6`, deferred-decision triggers) from solution-architect (per change); `application-baseline.json` from baseline-generator, read from main (brownfield)"
   },
   {
    "kind": "ext",
    "text": "open Jira backlog items labelled `drift` (brownfield); service catalog + CMDB export (e.g. Backstage, ServiceNow)"
   }
  ],
  "outputs": "`planning/impact-assessment.md` in GitHub, on `aava/{KEY}-foundation` (incl. capability-gap list, forced-decision list + **convergence verdict**); per change, on `aava/{KEY}-design`, the assessment half of `/changes/{KEY}-{slug}/brief.md` (scope, impact, `PLT-6` check, trigger check, convergence verdict, viewpoint table, **risk tier**)",
  "tools": [
   "tool-L0-github-reader"
  ],
  "toolsNote": "(architecture files and baseline)",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L2-food-domain-compliance",
   "gr-L0-baseline-freshness",
   "gr-L0-viewpoint-completeness",
   "gr-L0-citation-verifier",
   "gr-L0-risk-tier"
  ],
  "guardrailsNote": "(tier from the structural signals in change-set.json)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 4",
    "title": "Target & patterns",
    "mode": "programme gap mode",
    "text": "Programme gap mode. Scopes the target against the onboarded baseline: every component is KEEP, MODIFY, REPLACE, NEW or REMOVE, with the PLT-6 capability gaps the target platform must close and the deferred decisions the programme forces. This is the classic current-state / target-state gap analysis, produced by the agent that later does per-change impact assessment, so the two never disagree about what exists."
   },
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Per change. Writes the assessment half of `/changes/{KEY}-{slug}/brief.md`: blast radius against a baseline that now holds LEGACY, COEXISTING and BUILT components; convergence against the target; PLT-6 and trigger checks; the viewpoint table and risk tier. A slice that realises a component already DECLARED in APP-2 is not a new bounded context — the target was approved at Phase 4 — so it is not Tier 3 on that ground."
   }
  ],
  "alsoInvoked": []
 },
 "L0-planning-dependency-mapper": {
  "description": "Builds a dependency graph across the components and external dependencies identified in the impact assessment and PRD, independently computing — never just asserting — a cycle check and a critical path. Backlog prioritizer, roadmap creator, and HLD all need the real build-order constraints.",
  "humanGate": "",
  "was": "",
  "inputs": "Impact assessment; PRD",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of impact-assessor, prd-composer"
   }
  ],
  "outputs": "`dependency-graph.json`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(rejects cyclic graphs)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 4",
    "title": "Target & patterns",
    "mode": "move-group mode — collapses cycles",
    "text": "collapses cycles — Move-group mode. Builds the dependency graph across units from observed runtime edges, code coupling and shared tables. Legacy estates contain cycles, so instead of rejecting a cyclic graph it collapses each strongly connected component into a move group and emits the acyclic graph of move groups — which the wave planner sequences."
   }
  ],
  "alsoInvoked": []
 },
 "L0-inception-epic-creator": {
  "description": "Generates epics directly from the approved PRD and vision — the plannable deliverables must exist before anything can be sequenced into a PI, which is why epic creation now sits at the front of planning rather than after a roadmap it should be feeding.",
  "humanGate": "",
  "was": "",
  "inputs": "PRD; vision statement; dependency graph",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md`, `vision.md`, `dependency-graph.json`"
   },
   {
    "kind": "human",
    "text": "Product Lead vision/PRD approval (`gate-requirements-validation`)"
   }
  ],
  "outputs": "`epics.json`",
  "tools": [
   "tool-L0-jira-fetch-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-pii-detection",
   "gr-L0-hallucination-check",
   "gr-L2-food-domain-compliance"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "",
    "text": "One epic per unit — or per move group for a Rehost factory — labelled with its disposition and wave. A Retire unit gets a decommission epic; a Retain unit gets no epic, only a register entry with its revisit trigger."
   }
  ],
  "alsoInvoked": []
 },
 "L0-inception-feature-decomposer": {
  "description": "Decomposes each epic into features with rough T-shirt sizing and a critical-path flag — the unit PI planning schedules. Emits a `needs_slicing` flag: a feature that won't fit one Feature Cycle is split into optional Story slices first. Runs the decomposition right-sizing guardrail on every feature.",
  "humanGate": "",
  "was": "",
  "inputs": "Epics; dependency graph",
  "sources": [
   {
    "kind": "agent",
    "text": "`epics.json` from epic-creator; `dependency-graph.json` from dependency-mapper"
   }
  ],
  "outputs": "`features.json` (coarse size + critical-path flag)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-hallucination-check",
   "gr-L0-decomposition-rightsizing"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "slice profile",
    "text": "Slice profile. A Refactor epic becomes strangler slices — one route, capability, screen group or data domain each, each fitting one cycle, each with acceptance criteria that include “behaviour equivalent to legacy for BR-x..y” and the legacy floor it must hold. A Rehost move group becomes one feature; a Replatform unit is sliced by deployable. T1–T5 apply unchanged."
   }
  ],
  "alsoInvoked": []
 },
 "L0-planning-backlog-prioritizer": {
  "description": "Prioritizes **features** (not raw requirements) by value, effort, and dependency-unblocking risk — WSJF/RICE at feature granularity. A feature's rank respects both its value and what the dependency graph says must precede it; the output feeds the roadmap creator directly.",
  "humanGate": "",
  "was": "",
  "inputs": "Features; dependency graph; business value scoring inputs (RICE/WSJF)",
  "sources": [
   {
    "kind": "agent",
    "text": "`features.json` from feature-decomposer; `dependency-graph.json` from dependency-mapper"
   },
   {
    "kind": "human",
    "text": "value-scoring inputs from Product Lead"
   }
  ],
  "outputs": "`prioritized-backlog.md` (ranked features)",
  "tools": [
   "tool-L0-jira-fetch-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "MU granularity",
    "text": "WSJF at unit granularity: time criticality is the end-of-support or data-centre-exit date, risk reduction is the vulnerability and EOL exposure removed, value is the charter objective the unit advances, and job size comes from the TCO migration cost."
   }
  ],
  "alsoInvoked": []
 },
 "L0-planning-roadmap-creator": {
  "description": "Allocates prioritized **features** into sprint-bands across the whole PI horizon (e.g. 4 × 5-day Feature Cycles), sequenced by the dependency critical path — the \"what and roughly when\" a sponsor or cross-cell lead reads. Invariant: a feature may only be banded at or after every feature it depends on, and every backlog feature appears exactly once.",
  "humanGate": "",
  "was": "",
  "inputs": "Prioritized feature backlog; dependency graph; team capacity/velocity; PI cadence config",
  "sources": [
   {
    "kind": "agent",
    "text": "`prioritized-backlog.md`, `dependency-graph.json`"
   },
   {
    "kind": "ext",
    "text": "Jira velocity/capacity report; PI cadence config"
   }
  ],
  "outputs": "`roadmap.md` (feature → sprint-band map)",
  "tools": [
   "tool-L0-jira-update-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "(every feature placed; none before its dependency)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "wave mode",
    "text": "Wave mode. Bands units into waves across the PI horizon under constraints a feature roadmap does not have: a move group moves together; a pilot wave comes first; change freezes and contract end dates are respected; and a slice cannot be banded before its pattern’s preconditions (a façade route, a CDC stream) exist. Output is `wave-plan.md` — `roadmap.md` with wave fields (Appendix C). Waves are sized from the estimator’s P50 and the plan states its finish date at both P50 and P80 against the hard deadline."
   }
  ],
  "alsoInvoked": []
 },
 "L0-planning-feature-cycle-planner": {
  "description": "Takes only the **near committed cycle(s)** from the roadmap and fits them to team capacity at Work-Unit granularity — triggering just-in-time elaboration for those features only, then rolling forward. Never re-bands features: if Work Units overflow, it marks them `overflow` with a reflow band and lets the roadmap creator re-run.",
  "humanGate": "",
  "was": "L0-planning-sprint-planner",
  "inputs": "Roadmap (committed cycle's features); team capacity / velocity; Definition of Ready",
  "sources": [
   {
    "kind": "agent",
    "text": "`roadmap.md` from roadmap-creator"
   },
   {
    "kind": "ext",
    "text": "Jira velocity/capacity report"
   }
  ],
  "outputs": "`cycle-plan.md` (Work Unit → cycle, capacity-balanced)",
  "tools": [
   "tool-L0-jira-create-issue",
   "tool-L0-jira-update-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "(committed points ≤ capacity)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "",
    "text": "Fits the near wave’s slices into cycles at Work-Unit granularity against capacity; overflow is reflowed by the roadmap creator, never dropped."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-solution-architect": {
  "description": "Writes and edits the sections of `solution-architecture.md` — the file that says how the target's demands are met, and the only architecture file that names technologies: data (`DAT-1`…`DAT-4` — canonical entities and system of record, event schemas, classification and retention, operational vs analytical plane), integration (`INT-1`…`INT-4` — protocol decisions, API surface and versioning, topic taxonomy, end-to-end flows), platform (`PLT-1`…`PLT-6` — runtime and environments, pipeline, observability, secrets, resilience and DR) and the implemented `SEC-*` controls. **One agent with data, integration and platform KBs**; every section cites the `REQ-*` it satisfies. **Invoked at three points:Cycle 0** (writes the first file, fills in `PLT-6`, records each deferred decision with its trigger), **Step 0** (onboarding an existing system) and **Step 2** (edits sections in place on the design branch, `aava/{KEY}-design`, for changes touching DAT/INT/PLT — platform only on a new capability class). Its key device is `PLT-6`, the **capability register**, which turns \"did we think about platform?\" from a judgement call into a lookup; a deferred decision such as `DAT-4` records the condition that will force it, rather than guessing.",
  "humanGate": "Platform Lead at Cycle 0 exit; Solution Architect (+ Platform Lead for platform) on Tier 2 changes.",
  "was": "L0-design-data-architect, L0-design-integration-architect, L0-design-platform-architect",
  "inputs": "Target architecture (`REQ-DAT/INT/PLT-*`, `CON-*`, `SEC-*`); NFR spec; PRD; Step 2: change brief",
  "sources": [
   {
    "kind": "agent",
    "text": "`target-architecture.md` from target-architect; `nfr_classifications` items from nfr-classifier; `prd.md` from prd-composer; `brief.md` (capability check, triggers fired, viewpoint table, flow) from impact-assessor and change-brief-writer (Step 2)"
   },
   {
    "kind": "kb",
    "text": "`kb-L0-enterprise-architecture`, `kb-L0-enterprise-security`, `kb-L2-food-domain-api-patterns`"
   }
  ],
  "outputs": "`solution-architecture.md` (`DAT-1`–`DAT-4`, `INT-1`–`INT-4`, `PLT-1`–`PLT-6` incl. the `PLT-6` capability register, `SEC-*` implemented); per-platform-component `hld.md`; IaC — committed on `aava/{KEY}-solution-architecture` at Cycle 0 and Step 0; edited in place on the design branch in Step 2",
  "tools": [
   "tool-L0-github-upload-file",
   "tool-L0-confluence-create-page",
   "tool-L0-db-schema-diff"
  ],
  "toolsNote": "(IaC), , (also the evidence source for DAT-1 conformance)",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security",
   "kb-L2-food-domain-api-patterns"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-schema-validator",
   "gr-L0-pii-detection",
   "gr-L0-secret-scanner",
   "gr-L0-architecture-conformance"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 6",
    "title": "Cycle 0 · coexistence",
    "mode": "target platform + coexistence capabilities",
    "text": "Cycle 0 invocation. Adds the target platform to `solution-architecture.md` alongside the onboarded legacy sections: runtime, environments, pipeline, observability, secrets, resilience (PLT-1..5), and a PLT-6 capability register that includes the coexistence capabilities — routing façade, traffic mirroring, CDC, data reconciliation jobs. Data and integration sections gain the target canonical model and the event backbone. Commits the landing-zone IaC."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-strategy-architect": {
  "description": "Defines the test regime for the whole PI: the **four-tier model** (feature / contract / integration / regression + NFR), entry and exit criteria per tier, coverage targets, tool selection, environment topology, NFR test approach, and the pack-governance rules (flake threshold, staleness ceiling, per-tier runtime budgets). **Authors no test cases.** This is the only test artifact approved once for the whole PI — every test case is approved inside the cycle that produces it.",
  "humanGate": "",
  "was": "",
  "inputs": "PRD; NFR spec; **the two architecture files**; roadmap (cadence & band structure)",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md` from prd-composer; `nfr_classifications` from nfr-classifier; `target-architecture.md` (`APP-2`, `SEC-*`, `REQ-*`) from target-architect; `solution-architecture.md` (`PLT-*`, `DAT-1`, `DAT-3`) from solution-architect; `roadmap.md` from roadmap-creator. NOT `hld.md` — it does not exist until the first change that builds the component"
   },
   {
    "kind": "human",
    "text": "QA Expert sign-off on tier policy"
   }
  ],
  "outputs": "`testing/test-strategy.md` in GitHub, on `aava/{KEY}-test-foundation` — tier policy, entry/exit criteria, coverage targets, env topology, NFR approach, pack-governance rules",
  "tools": [],
  "toolsNote": "(committed by L0-github-orchestrator)",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L0-enterprise-architecture",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 7",
    "title": "Equivalence foundation",
    "mode": "equivalence-first",
    "text": "Equivalence-first strategy: the four tiers plus an equivalence tier; tolerance policy for comparison (fields ignored, numeric tolerance, ordering); the intended-divergence register and who may approve an entry (the Product Owner, never an agent); reconciliation thresholds; cutover exit criteria per traffic step; and the legacy floor as the NFR pass line."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-env-provisioner": {
  "description": "**Two invocations.Seed** (Phase 2.5, once per PI) derives the test-environment manifests and the stub/mock registry from `APP-2` — the declared component map — so a Work Unit whose `depends_on_unit` has not yet landed can still satisfy the Definition-of-Ready clause “dependencies stubbed”. **Regenerate** (inside `L0-WF-arch-merge-close`, after the baseline generator, each time the orchestrator starts it once the final PR of a piece of work has merged to main) flips an entry from `stub` to `real` when that component's HLD and contract reach main, and adds a deployable to the manifest when a component first deploys. Directly dependent on the platform architecture: it cannot provision what Cycle 0 has not built.\n\n\n**Why it reads the declaration and not `hld.md`:** a stub exists for a component that does not yet exist, so a registry derived from built components could never stub anything. In the worked example `APP-2` declares eight components at Cycle 0 and `notification-service` is still unbuilt thirteen cycles later — it has had a stub entry since day one, and no HLD, ever.",
  "humanGate": "",
  "was": "",
  "inputs": "Test strategy; **`APP-2` declared component map**; `INT-1`/`INT-3`; `PLT-1…5`; dependency graph; at regeneration: the canonical documents on main",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-strategy.md` from strategy-architect; `target-architecture.md` (`APP-2`) from target-architect; `solution-architecture.md` (`INT-*`, `PLT-*`) from solution-architect; `dependency-graph.json` from dependency-mapper; regeneration only: canonical docs on main. Reads main, never a design, test or code branch — the same rule as the baseline generator"
   }
  ],
  "outputs": "`env-manifest.yaml`; `stub-registry.json` (one entry per declared component, each `stub` or `real`)",
  "tools": [
   "tool-L0-env-apply-manifest"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-secret-scanner"
  ],
  "guardrailsNote": "(no live credentials in manifests)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 7",
    "title": "Equivalence foundation",
    "mode": "coexistence topology",
    "text": "Seeds environments for the coexistence topology: façade, a production-shaped legacy replica, the target services and the CDC stream between them. Stub-registry entries for legacy components are marked `legacy-live` — real, not stubbed — so slices test against the incumbent, not an imitation of it."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-synthetic-data-generator": {
  "description": "**Two invocations.Base corpus** (Phase 2.5, once per PI) builds the PII-safe fixture set for the entities known at PI start. **Delta** (Phase 5, every cycle) generates fixtures for the entities that cycle’s features introduce, appended to the base corpus — delta scoping keeps fixture generation bounded as the schema grows, because under just-in-time elaboration the full schema does not exist at PI start. Its fixture rules are also refreshed from main inside `L0-WF-arch-merge-close`, each time that workflow runs. In brownfield it works from anonymised production data instead, and the anonymisation must preserve referential integrity. Its guardrail is critical, not advisory — any real PII is blocked outright.",
  "humanGate": "",
  "was": "",
  "inputs": "Base: `DAT-1` entity register + `DAT-3` classification/retention — **both exist at Cycle 0, before any table does**. Delta: the cycle's physical DDL and the change set. Plus test cases",
  "sources": [
   {
    "kind": "agent",
    "text": "`solution-architecture.md` (`DAT-1` ownership and references-by-id, `DAT-3` classification) from solution-architect; the contract and `DAT-1` edits read from the design branch at the design PR's approved commit (delta mode only); the design PR's `change-set.json` from change-set-generator — `DAT-1` entity and migration changes decide which fixture rules to add or update (delta mode only); `test-cases.feature` from case-writer"
   }
  ],
  "outputs": "`synthetic-data.json`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-pii-detection"
  ],
  "guardrailsNote": "(critical — blocks real PII)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 7",
    "title": "Equivalence foundation",
    "mode": "anonymisation",
    "text": "Anonymisation mode, as on the brownfield track: a referential-integrity-preserving anonymised corpus from legacy data, keeping the shape, relationships and legacy oddities a schema-random generator would never produce. The tempting shortcut — a production copy — is exactly what the PII guardrail blocks."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-regression-pack-curator": {
  "description": "**The sole writer of `regression-pack.json` for the life of the product** — invoked three ways: **initialisation** (Phase 2.5, instantiates the pack and its tag taxonomy), **promote** (every feature close, on the code branch, adds the cycle's stable cases, deduplicates, tiers them) and **curate** (every cadence beat, re-tiers on observed value, quarantines above the flake threshold, retires removed behaviour). Written by exactly one agent so promotion, re-tiering and retirement are auditable in one place. **Invariant:** a case may only leave the pack with a non-empty `superseded_by` or an explicit `retirement_rationale` — which is what stops the pack being quietly trimmed to make a red board green.",
  "humanGate": "",
  "was": "",
  "inputs": "Cycle test cases + execution history; existing pack; test strategy (governance rules)",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-cases.feature` from case-writer; `test-execution-report.json` history from testing-executor; `triage-verdict.json` (flake signals) from defect-triager; `test-strategy.md` from strategy-architect"
   }
  ],
  "outputs": "`regression-pack.json`; XRay test-set updates; `pack-changelog.md` (added / re-tiered / quarantined / retired)",
  "tools": [
   "tool-L0-xray-create-test",
   "tool-L0-xray-update-execution"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "(no coverage regression without superseded_by)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 7",
    "title": "Equivalence foundation",
    "mode": "init — modernisation taxonomy",
    "text": "modernisation taxonomy — Initialises the central pack with the modernisation tag taxonomy — `legacy-pin`, `equivalence`, `cutover-smoke`, `reconciliation` — and the rule that a legacy pin is never retired when its legacy code path is removed: it is re-pointed at the new implementation and keeps guarding the behaviour."
   },
   {
    "phase": "Phase 12",
    "title": "Decommission",
    "mode": "pin re-pointing",
    "text": "Re-points the slice’s legacy pins at the new implementation and re-tags them `regression`, with provenance kept. Only a pin superseded by an approved intended divergence is retired, with `superseded_by` set."
   }
  ],
  "alsoInvoked": []
 },
 "L0-inception-story-generator": {
  "description": "Generates user stories with acceptance criteria for the features the feature-cycle-planner has committed to the near cycle(s), grounding each story in the functional requirements it implements. Elaborates only committed features — the just-in-time boundary that keeps decomposition off features that may still be re-sequenced.",
  "humanGate": "",
  "was": "",
  "inputs": "Committed features (from cycle plan); features; functional requirements",
  "sources": [
   {
    "kind": "agent",
    "text": "`cycle-plan.md` from feature-cycle-planner; `features.json` from feature-decomposer; `functional_requirements` items from elicitor"
   }
  ],
  "outputs": "`stories.json`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates",
   "kb-L2-food-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-pii-detection",
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-inception-task-generator": {
  "description": "Decomposes stories into **Work Units** — the atomic executable an agent picks up: one coherent thing, one session, independently verifiable. Each carries a `layer` and a `verification_ref`, and must clear right-sizing tests T1–T3 to be emitted. `tasks.json` keeps its name for tooling continuity — a task is a Work Unit.",
  "humanGate": "",
  "was": "",
  "inputs": "Stories",
  "sources": [
   {
    "kind": "agent",
    "text": "`stories.json` from story-generator"
   }
  ],
  "outputs": "`tasks.json` (Work Units, each with `layer` + `verification_ref`)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates",
   "kb-L0-decomposition-standard"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-decomposition-rightsizing",
   "gr-L0-verification-ref-resolvable"
  ],
  "guardrailsNote": "(BLOCKS a Work Unit whose verifier does not exist)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Work Units for the slice, each bound to a pin or case id; a data-migration unit and a façade-route unit are always present in a Refactor slice."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-change-brief-writer": {
  "description": "Writes the **design half** of the change brief, after `L0-planning-impact-assessor` has written the assessment half: the **cross-component flow** for this change and the **NFR budgets** allocated per component, with numbers. The brief covers the per-feature view for the length of one change while the component docs stay permanent, so the flow is not restated anywhere else — when it is a lasting critical path it is also added to `INT-4`. Every assertion cites the section ID it comes from.",
  "humanGate": "the design PR (brief + design edits) is approved in GitHub at the risk tier's gate before code is written; the orchestrator records `approved_ref` and moves the Jira gate.",
  "was": "",
  "inputs": "Assessment half of the brief; target architecture (`REQ-*` budgets); solution architecture (`INT-*` flows); NFR spec",
  "sources": [
   {
    "kind": "agent",
    "text": "`brief.md` (scope, impact, viewpoint table, risk tier) from impact-assessor; `target-architecture.md` from target-architect; `solution-architecture.md` from solution-architect; `nfr_classifications` items from nfr-classifier"
   }
  ],
  "outputs": "`/changes/{KEY}-{slug}/brief.md` — `## Flow` (cross-component sequence) and `## Budgets` (NFR allocation per component)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-viewpoint-completeness",
   "gr-L0-risk-tier"
  ],
  "guardrailsNote": "(tier from the structural signals in change-set.json)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Design half of the brief: the end-to-end flow through the façade, the new service and the legacy remainder in this transition state, and the NFR budget per hop — the façade hop is new latency the legacy floor must absorb."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-user-journey-mapper": {
  "description": "Maps end-to-end persona journeys and touchpoints across the stories, ahead of any wireframing — establishing the flow a user actually moves through before anyone designs a single screen for it.",
  "humanGate": "",
  "was": "",
  "inputs": "Stories; target user personas",
  "sources": [
   {
    "kind": "agent",
    "text": "`stories.json` from story-generator; personas from `vision.md`"
   }
  ],
  "outputs": "`user-journeys.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-design-ux-wireframe": {
  "description": "Generates wireframes and screen layouts from the stories and the user journeys, optionally pushing the result into an actual Figma file rather than leaving it as markdown/mermaid only.",
  "humanGate": "",
  "was": "",
  "inputs": "Stories; user journeys",
  "sources": [
   {
    "kind": "agent",
    "text": "`stories.json` from story-generator; `user-journeys.md` from user-journey-mapper"
   }
  ],
  "outputs": "`wireframes.md`",
  "tools": [
   "tool-L0-figma-create-frame"
  ],
  "toolsNote": "(optional)",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "UI slices only. Wireframes for the screens being strangled, reusing the target design system; screens are moved behind the backend-for-frontend one route at a time, so legacy and new screens coexist in one navigation."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-api-spec": {
  "description": "Generates the OpenAPI contract from the in-scope stories and their NFR spec, so the API's shape is derived directly from what was promised to users and the constraints classified for it — not authored separately and reconciled later. It edits the service's `openapi.yaml` **in place on the design branch** — no delta file, no copy — so tests and stubs read the contract from the design branch, at the design PR's approved commit, from day 2.",
  "humanGate": "",
  "was": "",
  "inputs": "Stories; NFR spec",
  "sources": [
   {
    "kind": "agent",
    "text": "`stories.json` from story-generator; `nfr_classifications` items from nfr-classifier"
   }
  ],
  "outputs": "`openapi.yaml` (edited in place on the design branch)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L2-food-domain-api-patterns"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator"
  ],
  "guardrailsNote": "(OpenAPI)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "new contract + preserved legacy contract",
    "text": "Two contracts. The new service’s own `openapi.yaml`, and the façade contract, which must remain byte-compatible with the legacy interface its consumers already call — the anti-corruption layer translates between them. A change to the façade contract is a breaking change for live consumers and is Tier 3."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-hld": {
  "description": "Generates the high-level design — C4 diagrams, components, data flow, integrations — drawing on requirements, NFR spec, dependency graph, and API spec together, so the HLD reflects real build-order constraints rather than an idealized architecture. One `hld.md` per deployable component — responsibility and boundary, owned entities (by reference to `DAT-1`), enforced invariants (by reference to `INV-*`), dependencies and flows, NFR budgets, known deviations (by drift item ID) — **edited in place on the design branch**. Class and table detail is not held here: that is code.",
  "humanGate": "",
  "was": "",
  "inputs": "Requirements; NFR spec; dependency graph; API spec; change brief (flow, budgets)",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of requirements-elicitor, nfr-classifier, dependency-mapper, api-spec; `brief.md` from change-brief-writer"
   }
  ],
  "outputs": "`hld.md` (edited in place on the design branch)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Creates the `hld.md` of the new component the slice first builds (its status moves DECLARED → BUILT at merge-close) and amends the legacy component’s HLD to record the responsibility it gives up."
   }
  ],
  "alsoInvoked": []
 },
 "L0-design-change-set-generator": {
  "description": "**Code only, no LLM.** Generates `change-set.json` from the difference between **main** and a branch head — on every push to each of a change's design, test and code branches, and to fix branches, always against main. It is a build artifact attached to that branch's pull request: **never committed to main, never merged and never hand-edited**; it is regenerated whenever the branch changes. It lists document changes grouped by section ID (`APP-*`, `INV-*`, `CON-*`, `REQ-*`, `DAT/INT/PLT-*`, HLD sections), each `added`, `modified` or `removed` with before and after text; contract changes per operation with a `breaking` flag; event schema and migration changes; `affected_consumers`, taken from the baseline; `target_changed`; and `structural_signals`. Edits outside any section with an ID are reported as `unsectioned` and flagged for the reviewer. `gr-L0-risk-tier` computes the tier from its structural signals, so the diff is not parsed a second time; it reads the design PR's change set and also the code PR's, because a migration only appears there. Testing and construction agents read the design PR's change set to decide whether to create, update or retire a test, and whether to write new code or modify existing code — never re-deriving what changed from a raw diff. Greenfield, first change to a component: everything appears as `added`; later cycles and brownfield: only what this change touches, with affected consumers; bug fix (Tier 0): expected empty for documents and contracts — a contract change, a migration or a structural signal on the fix branch escalates the fix: the orchestrator closes the fix PR and continues on `aava/{BUG-KEY}-design`, `-test` and `-code`. See Architecture in the ADLC §10.",
  "humanGate": "",
  "was": "",
  "inputs": "The difference between main and the branch head (design, test, code or fix); `application-baseline.json` on main (for affected consumers)",
  "sources": [
   {
    "kind": "agent",
    "text": "every push on the design, test, code or fix branch; `application-baseline.json` from baseline-generator, read from main"
   }
  ],
  "outputs": "`change-set.json` — build artifact on that branch's pull request; regenerated on every push, never committed or hand-edited",
  "tools": [
   "tool-L0-github-reader"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "(code only)",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": true,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "+ routing_shift, data_ownership_transfer, legacy_removal",
    "text": "Code only. As in the ADLC, plus three new structural signals this track needs: `routing_shift` (a façade rule moves production traffic), `data_ownership_transfer` (a DAT-1 system-of-record changes) and `legacy_removal` (a LEGACY component, route or table is deleted). gr-L0-risk-tier makes each at least Tier 2."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-characterization-writer": {
  "description": "**Brownfield only, and it blocks.** Writes tests that assert what the system does today — not what it should do — and makes them green **against unmodified code**, before any existing line is changed. Without pins, an agent refactors a service with no way of telling an intended change from an accidental one, and the regression pack cannot help because a pack only covers what someone previously chose to cover. Where current behaviour is itself wrong, the pin records it anyway, tagged `characterization:suspect` with a linked defect: recording reality is this stage's job, correcting it is separate work.",
  "humanGate": "",
  "was": "",
  "inputs": "Coverage gap; impact assessment (blast radius); existing source",
  "sources": [
   {
    "kind": "agent",
    "text": "`coverage-gap.json` from coverage-reporter (gap mode); `impact-assessment.md` from impact-assessor"
   },
   {
    "kind": "ext",
    "text": "the existing codebase"
   }
  ],
  "outputs": "`characterization-tests.feature` — green against unmodified code; `characterization:suspect` tags",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "· QG: characterisation-coverage BLOCKING, pre-construction",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "equivalence pins over BR-*",
    "text": "The equivalence oracle. Writes tests that pin what legacy does today for every `BR-*` in the slice, green against unmodified legacy, before a line of new code exists. Where legacy is wrong, the pin records it anyway, tagged `characterization:suspect`; changing that behaviour requires an entry in the intended-divergence register approved by the Product Owner. Pins are written against the façade contract, so the same pin runs unchanged against legacy and the new implementation. A rule the SMEs disputed when signing off the as-is functional spec (`discovery-functional-spec-composer`) is pinned exactly as legacy behaves and tagged `characterization:suspect`; an unconfirmed rule is pinned from code alone and listed in the slice summary."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-scenario-writer": {
  "description": "Generates test scenarios directly from the stories and their acceptance criteria — every scenario traces back to a specific story's AC, not a free-floating test idea.",
  "humanGate": "",
  "was": "",
  "inputs": "Stories (with AC); PRD; **the rules the AC does not restate**",
  "sources": [
   {
    "kind": "agent",
    "text": "`stories.json` from story-generator; `prd.md` from prd-composer; `target-architecture.md` `APP-3` `INV-*` from target-architect"
   },
   {
    "kind": "neg",
    "text": "generated code · `openapi.yaml` · any HLD. A scenario grounded in the contract can only assert what the API already claims it does"
   }
  ],
  "outputs": "`test-scenarios.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L2-food-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Scenarios only for what the slice deliberately changes — the charter’s uplift and any approved intended divergence. Equivalence is the pins’ job; restating legacy behaviour as new scenarios would create two oracles that can disagree."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-adversarial-case-writer": {
  "description": "Generates negative paths, boundary conditions, abuse cases and NFR-derived failure modes. **Exists because AC-derived scenarios carry a structural happy-path bias** — acceptance criteria describe what should work, not what must not. Reads the NFR classifications and regulatory posture directly, so compliance-critical failure modes are generated rather than hoped for. In brownfield it adds one more category: **regression-risk cases** derived from the impact assessment.",
  "humanGate": "",
  "was": "",
  "inputs": "Test scenarios; NFR spec; regulatory posture; impact assessment (blast radius); **four architecture sections, read directly**; change set (top-up only)",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-scenarios.md` from scenario-writer; `nfr_classifications` from nfr-classifier; `vision.md` (Regulatory Posture); `impact-assessment.md` from impact-assessor; `APP-3` `INV-*` (invariants), `CON-*` (cross-viewpoint constraints), `SEC-*` (trust boundaries), `REQ-*` (budgets — the numbers to assert against) from `target-architecture.md`; open backlog items labelled `drift` (regression-risk cases near known drift); top-up only: `INV-*`/`CON-*`/`REQ-*` sections added or modified in `change-set.json` (target text only)"
   },
   {
    "kind": "neg",
    "text": "generated code · contracts · HLDs"
   }
  ],
  "outputs": "`test-scenarios.adversarial.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L0-enterprise-security",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "+ coexistence failure modes",
    "text": "Adds a coexistence category to negative, boundary and abuse cases: CDC lag beyond budget, a request routed to the new service whose data is still owned by legacy, rollback mid-flight, partial routing during canary, and replays of duplicate events. These are the failure modes that exist only while two systems serve one business."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-case-writer": {
  "description": "Generates Cucumber Given/When/Then cases from the test scenarios, turning prose test intent into the structured, executable-adjacent format the script generator can work from.",
  "humanGate": "",
  "was": "",
  "inputs": "Test scenarios — **both sets**; feature AC",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-scenarios.md` from scenario-writer; `test-scenarios.adversarial.md` from adversarial-case-writer; `features.json` AC block from feature-decomposer"
   },
   {
    "kind": "neg",
    "text": "generated code. Reads the scenarios, not the sources the scenarios were derived from — a second independent derivation would silently re-introduce the happy-path bias the adversarial writer exists to remove"
   }
  ],
  "outputs": "`test-cases.feature`",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Turns both scenario sets into Gherkin cases and mints the `case_id`s that Work Units bind as `verification_ref`. Pins already carry ids from `testing-characterization-writer`."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-script-generator": {
  "description": "Generates executable automation scripts (Playwright for UI, REST Assured for API) from the Cucumber cases, cross-referencing the API spec and wireframes so scripts target real endpoints and screens. Runs after design because it needs the contract and the screen structure — the behaviour/executable split point that lets code generators be handed an oracle they did not write and may not edit.",
  "humanGate": "",
  "was": "",
  "inputs": "Test cases; API spec; change set; wireframes",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-cases.feature` from case-writer; `openapi.yaml` from design-api-spec, read from the design branch at the design PR's approved commit — not from main; the design PR's `change-set.json` from change-set-generator — operation added → new scripts, modified → update, breaking or removed → update or retire; `wireframes.md` from ux-wireframe (its canonical folder)"
   }
  ],
  "outputs": "Automation scripts (Playwright / REST Assured)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Executable scripts for pins and cases against the façade contract and the new contract, read from the design branch at `approved_ref`; committed on `aava/{KEY}-test`."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-executor": {
  "description": "Invokes the pack in CI, normalises results across runners (unit, component, contract, e2e), writes execution status back to XRay, and emits `step.test.executed` events into the audit trail. **Invoked three ways:** feature (this cycle's pack), regression (against a Phase 8 selection manifest), release (full pack plus NFR suites).",
  "humanGate": "",
  "was": "",
  "inputs": "Executable scripts; fixtures; env manifest; the selected case set",
  "sources": [
   {
    "kind": "agent",
    "text": "scripts from script-generator; fixtures from synthetic-data-generator; `env-manifest.yaml` from env-provisioner; `selection-manifest.json` from risk-selector (Phase 8 only)"
   },
   {
    "kind": "ext",
    "text": "CI runner (GitHub Actions / Jenkins)"
   }
  ],
  "outputs": "`test-execution-report.json` — per-case pass/fail, duration, stack trace, flake signal; XRay execution records",
  "tools": [
   "tool-L0-ci-run-suite",
   "tool-L0-xray-update-execution"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-pii-detection"
  ],
  "guardrailsNote": "(captured logs/screenshots)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "Runs pins, cases and the selected regression slice in the integration build, against the new implementation behind the façade; legacy-floor NFR suites run against the shadow deployment."
   },
   {
    "phase": "Cadence",
    "title": "Every 2 cycles · release",
    "mode": "",
    "text": "Runs the selection, and the full pack plus legacy-floor and uplift NFR suites at release."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-defect-triager": {
  "description": "Classifies every failure as `code_defect` | `test_defect` | `data_defect` | `env_defect` | `flake` and routes it to the owning agent. **This is what stops agent loops thrashing**: without an independent triage verdict, a construction agent handed a red suite will “fix” it by weakening the assertion. Raises a Jira Bug with a reproduction reference for `code_defect`; quarantines and records `flake_rate` for `flake`. In brownfield it emits one more verdict — `characterisation_break` — which is routed to a human and **may never be auto-resolved**.",
  "humanGate": "",
  "was": "",
  "inputs": "Execution report; test cases; feature AC; source diff",
  "sources": [
   {
    "kind": "agent",
    "text": "`test-execution-report.json` from testing-executor; `test-cases.feature` from case-writer; `features.json` AC; code PR diff from github-orchestrator"
   }
  ],
  "outputs": "`triage-verdict.json` — routed to the owning agent; Jira Bug for code defects",
  "tools": [
   "tool-L0-jira-create-issue",
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-test-immutability"
  ],
  "guardrailsNote": "(a test_defect verdict must cite the contradicted AC clause)",
  "qualityGate": "",
  "proposedAmendment": true,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "+ 3 modernisation verdicts",
    "text": "Adds three verdicts to code / test / data / env / flake: `equivalence_divergence` (the new system answers differently from legacy), `reconciliation_mismatch` and `legacy_defect_found` (legacy is wrong and the pin is suspect). A divergence is never resolved by an agent: it is either a code defect or a candidate intended divergence for the Product Owner."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-contract-verifier": {
  "description": "Generates and verifies consumer-driven contracts (Pact) straight from `openapi.yaml` on the design branch (at its approved commit), run against stubs. **Under JIT delivery most “integration” defects are contract drift between features built in different cycles** — this catches them without waiting for both sides of the integration to exist, which full E2E integration structurally cannot do. Runs in **provider mode** in brownfield, against every published consumer pact, producing a breaking-change list per consumer. When `L0-WF-arch-merge-close` runs after the final PR of a piece of work merges, `gr-L0-architecture-conformance` re-runs the consumer-pact check inside it; where the pacts and the registered contract disagree, the pacts are the fact.",
  "humanGate": "",
  "was": "",
  "inputs": "API spec; stub registry; consumer expectations from dependent features; change set",
  "sources": [
   {
    "kind": "agent",
    "text": "`openapi.yaml` from design-api-spec (design branch); `stub-registry.json` from env-provisioner; `dependency-graph.json` from dependency-mapper (who consumes whom); `change-set.json` from change-set-generator — per-operation `breaking` flags, `DAT-2` event schema changes (producer and consumer contract tests) and `affected_consumers` to regression-test"
   }
  ],
  "outputs": "`contract-verification-report.json`; published pacts",
  "tools": [
   "tool-L0-pact-publish-results",
   "tool-L0-pact-fetch-pacts",
   "tool-L0-ci-run-suite"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "provider mode vs legacy consumers",
    "text": "Provider mode against every pact published by consumers of the legacy interface: the façade plus the new implementation must satisfy exactly what those consumers relied on from legacy."
   }
  ],
  "alsoInvoked": []
 },
 "L0-construction-api-code-generator": {
  "description": "Generates the backend/API implementation (Spring Boot + PostgreSQL) from the HLD, API spec, and data model, against a base repo scaffold. Code and migrations are the low-level design — there is no persisted LLD; task-level design notes go in the PR description. One of two agents that produce shipped source code, so it carries the heaviest guardrail set — schema validation, secret scanning, and license compliance.",
  "humanGate": "",
  "was": "",
  "inputs": "HLD; API spec; data model (`DAT-1`); change set; application baseline and code on main; base repo scaffold",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of design-hld, design-api-spec, read from the design branch at the design PR's approved commit; `solution-architecture.md` (`DAT-1`) from solution-architect; the design PR's `change-set.json` from change-set-generator — operation added → implement, modified → modify the existing handler, breaking or removed → expand-and-contract with the `affected_consumers`; `INV-*` → enforce in domain and database; `DAT-1` → migration and data-access code; `DAT-2` → publisher and subscriber code; `REQ-*` budget → performance work; nothing changed → code fix only; `application-baseline.json` from baseline-generator, read from main"
   },
   {
    "kind": "ext",
    "text": "repo scaffold via GitHub"
   }
  ],
  "outputs": "API source code and migrations; task-level design notes in the PR description",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-secret-scanner",
   "gr-L0-license-compliance-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "Used when the pattern is rewrite-from-rules: generates the new service and its migrations from the HLD, contract and DAT-1 on the design branch — and the anti-corruption layer that serves the preserved legacy contract. Matches the target platform’s conventions, not the legacy code’s."
   }
  ],
  "alsoInvoked": []
 },
 "L0-construction-ui-code-generator": {
  "description": "Generates the frontend/UI implementation (React) from the wireframes, user journeys, and API spec, against the same base repo scaffold so both halves of the application land in the same repository structure.",
  "humanGate": "",
  "was": "",
  "inputs": "Wireframes; user journeys; API spec; change set; base repo scaffold",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of ux-wireframe, user-journey-mapper, api-spec, read from the design branch at the design PR's approved commit; the design PR's `change-set.json` from change-set-generator — new code for what was added, changes to existing modules for what was modified (HLD flow or responsibility → the affected modules)"
   },
   {
    "kind": "ext",
    "text": "repo scaffold via GitHub"
   }
  ],
  "outputs": "UI source code",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-secret-scanner",
   "gr-L0-license-compliance-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "UI slices: generates the new screens as a micro-frontend served behind the backend-for-frontend, reusing the target component library."
   }
  ],
  "alsoInvoked": []
 },
 "L0-construction-unit-test-generator": {
  "description": "Generates unit test suites for both the API and UI code just produced, so generated implementation code never ships without generated test coverage alongside it.",
  "humanGate": "",
  "was": "",
  "inputs": "API source code; UI source code; change set",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of api-code-generator, ui-code-generator; `change-set.json` from change-set-generator — whether to create, update or retire unit tests"
   }
  ],
  "outputs": "Unit test suites",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "Unit tests for the new code. It may add tests; it may not touch a pin."
   }
  ],
  "alsoInvoked": []
 },
 "L0-construction-code-reviewer": {
  "description": "Reviews the generated API and UI code with its unit tests for standards compliance, vulnerabilities, and refactor opportunities — an automated review pass before human reviewers see the PR, producing a written report and inline comments.",
  "humanGate": "",
  "was": "",
  "inputs": "API + UI source code; unit tests",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of api-code-generator, ui-code-generator, unit-test-generator"
   }
  ],
  "outputs": "`review-report.md`; inline PR comments",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-security",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-secret-scanner",
   "gr-L0-license-compliance-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "Reviews the generated code — plus two modernisation checks: no legacy anti-pattern carried across (shared-table access, session state, chatty remote calls), and no hidden coupling back into the legacy database outside the ACL."
   }
  ],
  "alsoInvoked": []
 },
 "L0-construction-doc-generator": {
  "description": "Generates API/code documentation and a changelog from the generated source code and API spec, so the documentation a developer reads is derived from what was actually built, not a separately-authored description that can drift.",
  "humanGate": "",
  "was": "",
  "inputs": "API + UI source code; API spec",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of api-code-generator, ui-code-generator, design-api-spec"
   }
  ],
  "outputs": "README, changelog, API docs",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-arch-baseline-generator": {
  "description": "**Code only, no LLM.** Generates `/generated/application-baseline.json` from **main** — step 2 of `L0-WF-arch-merge-close`, each time the orchestrator starts it after the final PR of a piece of work merges, and first when the solution-architecture PR merges at the close of Cycle 0 (greenfield) or the end of onboarding (Step 0). The baseline never contains the HLDs and contracts — it **indexes and pins them to commits**; every line is derived, not authored, so if the baseline is wrong the generator is fixed and the output is never hand-edited. Each component entry carries its status (`DECLARED` / `STUB` / `BUILT` / `DEPLOYED` / `NOT-ONBOARDED`), pinned docs, owner, CMDB id, deployed version, entities, endpoints, consumers, events and open drift; the file also lists the capabilities actually provisioned (against `PLT-6`) and the ADRs in force. Every brownfield impact assessment reads it directly — never a knowledge-base snapshot — and `gr-L0-baseline-freshness` fails an assessment that read a baseline older than main. At first production deployment the repository is tagged `v1.0-production`, `application-baseline.json` becomes the CMDB entry, and the scenario flag flips to brownfield.",
  "humanGate": "",
  "was": "",
  "inputs": "Main only: both architecture files; component HLDs and contracts; ADR log; live schema and deployed estate; published consumer pacts; backlog items labelled `drift`",
  "sources": [
   {
    "kind": "agent",
    "text": "canonical documents on main after merge"
   },
   {
    "kind": "ext",
    "text": "CMDB / service catalog, deployment records, live DB schema, published consumer pacts, Jira `drift` items"
   }
  ],
  "outputs": "`/generated/application-baseline.json` — generated, never hand-edited",
  "tools": [
   "tool-L0-github-reader",
   "tool-L0-db-schema-diff"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "(code only)",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": true,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 12",
    "title": "Decommission",
    "mode": "+ LEGACY / COEXISTING / DECOMMISSIONED",
    "text": "Code only, step 2 of `L0-WF-arch-merge-close`. Amended to carry three more component statuses: `LEGACY`, `COEXISTING` and `DECOMMISSIONED`, alongside DECLARED, STUB, BUILT, DEPLOYED and NOT-ONBOARDED — so the baseline shows, at every merge, how much of the estate each side serves."
   }
  ],
  "alsoInvoked": []
 },
 "L0-arch-conformance-reviewer": {
  "description": "Judges the `CON-*` and `INV-*` rules that **no script can check**, citing section IDs. Step 5 of `L0-WF-arch-merge-close`: it runs once the final PR of a piece of work has merged to main, after `gr-L0-architecture-conformance` has run the mechanical checks (DB grants, dependency rules and architecture tests where a rule is mechanical; `APP-2` against the stub registry and deployed estate; `REQ-*` with no `satisfies` link reported NOT-YET-BUILT; `PLT-6` against what is provisioned; consumer pacts against registered contracts). Everything deterministic stays a script; this agent exists only for the judgement calls. A departure from the target is a **drift defect** and becomes a backlog item labelled `drift` with the section ID, an owner and a target cycle — never an ADR, because an ADR would make the shortcut the new standard.",
  "humanGate": "",
  "was": "",
  "inputs": "`CON-*` and `INV-*` rules; merged code and estate; mechanical conformance results; application baseline",
  "sources": [
   {
    "kind": "agent",
    "text": "`target-architecture.md` (`CON-*`, `APP-3` `INV-*`) on main; mechanical results from `gr-L0-architecture-conformance`; `application-baseline.json` from baseline-generator"
   },
   {
    "kind": "ext",
    "text": "the merged codebase on main"
   }
  ],
  "outputs": "Per-section verdicts (CONFORMANT / DRIFTED) with section-ID citations, feeding `conformance-report.md` and new `drift` backlog items",
  "tools": [
   "tool-L0-github-reader"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 12",
    "title": "Decommission",
    "mode": "",
    "text": "Judges the CON-* and INV-* rules no script can check — after `gr-L0-architecture-conformance` (amended to check TRN-* rows mechanically: routing matches TRN-2, sync matches TRN-3, no dual write) has run. New drift goes to the backlog."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-integration-orchestrator": {
  "description": "**Band boundary.** Assembles every feature banded at or before the current band and runs cross-feature end-to-end journeys, sourced from `user-journeys.md` — an artifact previously produced in design and then never tested against. Scoped by the dependency graph: only journeys touching newly landed features re-run, so integration cost stays proportional to **change**, not to system size.",
  "humanGate": "",
  "was": "",
  "inputs": "User journeys; landed features; dependency graph; env manifest; contract reports",
  "sources": [
   {
    "kind": "agent",
    "text": "`user-journeys.md` from user-journey-mapper; `roadmap.md` (features with band ≤ current); `dependency-graph.json` from dependency-mapper; `env-manifest.yaml` from env-provisioner; `contract-verification-report.json` from contract-verifier"
   }
  ],
  "outputs": "`integration-report.json`; cross-cell contract reconciliation record",
  "tools": [
   "tool-L0-ci-run-suite",
   "tool-L0-env-apply-manifest"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Cadence",
    "title": "Wave boundary",
    "mode": "",
    "text": "Cross-slice journeys that run partly on legacy and partly on the target, in the current transition state; scoped by the dependency graph to journeys touching newly moved slices."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-risk-selector": {
  "description": "**Every 2 cycles.** Chooses which subset of the pack runs on the fortnightly beat, weighting by blast radius, dependency fan-in, historical defect density, regulatory criticality and time since last execution. **Guarantees every case runs at least once per `staleness_ceiling_cycles`, so selection never becomes silent deletion.** Compliance-tagged `risk:high` cases are never excluded. Also runs on the bugfix track, where it selects everything touching `scope`, everything downstream of it, and every `risk:high` case regardless of scope.",
  "humanGate": "",
  "was": "",
  "inputs": "Regression pack; impact assessment; dependency graph; change set; change diff since last run",
  "sources": [
   {
    "kind": "agent",
    "text": "`regression-pack.json` from regression-pack-curator; `impact-assessment.md` from impact-assessor; `dependency-graph.json` from dependency-mapper; `change-set.json` from change-set-generator (`affected_consumers` as regression scope, per change and on the bugfix track)"
   },
   {
    "kind": "ext",
    "text": "commit diff since last regression run"
   }
  ],
  "outputs": "`selection-manifest.json` — selected `case_id`s + the risk rationale per inclusion/exclusion (auditable)",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(staleness ceiling honoured)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Cadence",
    "title": "Every 2 cycles",
    "mode": "",
    "text": "Selects the regression slice; every legacy pin over a COEXISTING component is always selected until that component is DECOMMISSIONED."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-nfr-suite-generator": {
  "description": "**Cadence + release.** Generates and maintains performance, security and accessibility suites directly from the NFR classifications. Closes a visible hole: the pipeline had a dedicated `nfr-classifier` producing classified NFRs and boundary conditions, and nothing anywhere that tested against them — every generated test was functional. Runs in **hold-the-line mode** in brownfield, where every existing SLA must have a guarding test.",
  "humanGate": "",
  "was": "",
  "inputs": "NFR spec; API spec; test strategy; HLD (load paths & trust boundaries)",
  "sources": [
   {
    "kind": "agent",
    "text": "`nfr_classifications` from nfr-classifier; `openapi.yaml` from design-api-spec; `test-strategy.md` from strategy-architect; `hld.md` from design-hld"
   }
  ],
  "outputs": "Perf suites (k6 / Gatling) with SLO assertions; security suites (DAST/SAST profiles); accessibility suites (axe) — each tagged `tier:nfr`",
  "tools": [
   "tool-L0-ci-run-load",
   "tool-L0-dast-run-scan"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-security",
   "kb-L0-testing-standards",
   "kb-L0-nfr-classification-taxonomy"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-secret-scanner"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 7",
    "title": "Equivalence foundation",
    "mode": "legacy-floor capture",
    "text": "Legacy-floor capture. Records the performance, security and accessibility baselines of the legacy system as executable suites, so every slice is measured against the incumbent’s actual numbers rather than a target nobody has measured."
   },
   {
    "phase": "Cadence",
    "title": "Cadence · release",
    "mode": "",
    "text": "Two pass lines: the legacy floor for every slice, the target uplift once a capability is fully on the target."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-coverage-reporter": {
  "description": "Produces the **requirement → scenario → case → Work Unit → code** traceability matrix and flags coverage drift (requirements with no case, cases with no requirement, Work Units whose `verification_ref` has been retired). The audit artifact regulated domains need. **Runs in gap-analysis mode in brownfield**, where it computes which behaviours inside the blast radius no case currently asserts — the input to characterisation pinning, and only as trustworthy as the application baseline it is computed against.",
  "humanGate": "",
  "was": "",
  "inputs": "PRD; scenarios; cases; tasks; execution reports; pack · gap mode: impact assessment + baseline",
  "sources": [
   {
    "kind": "agent",
    "text": "`prd.md`; `test-scenarios.md`; `case-index.json`; `tasks.json`; `test-execution-report.json`; `regression-pack.json`; `impact-assessment.md` (gap mode)"
   }
  ],
  "outputs": "`traceability-matrix.md`; `coverage-drift.json`; **`coverage-gap.json`** (gap mode)",
  "tools": [
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 3",
    "title": "Deep discovery · Step 0",
    "mode": "gap mode — rule level",
    "text": "rule level — Gap-analysis mode, at rule level. Intersects the `BR-*` register with whatever automated suite the legacy system has — often close to nothing. The size of the gap sizes the characterisation effort, and is fed back to the disposition: a large gap with no subject-matter expert available can turn a Refactor into a Replatform-now, Refactor-later path."
   },
   {
    "phase": "Cadence",
    "title": "Wave boundary",
    "mode": "",
    "text": "Traceability BR-* → pin → Work Unit → code; coverage drift for rules marked not-carried-forward without an owner decision."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-release-orchestrator": {
  "description": "**The release gate.** Sequences full-pack execution, NFR suites, the integration run and fixture refresh, then evaluates results against the exit criteria in `test-strategy.md` and issues a **go / no-go with named blockers**. Escalates to the human release gate rather than deciding alone — agents assemble the evidence and state residual risk; the ship decision stays human, and waivers are recorded and carried into the next cadence run as explicit debt.",
  "humanGate": "",
  "was": "",
  "inputs": "Full pack results; NFR results; integration report; traceability matrix; exit criteria",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of testing-executor, nfr-suite-generator, integration-orchestrator, coverage-reporter; `test-strategy.md` from strategy-architect"
   },
   {
    "kind": "human",
    "text": "QA Expert / Release Manager decision at the gate"
   }
  ],
  "outputs": "`release-readiness-report.md` — go/no-go, blockers, residual risk, waivers",
  "tools": [
   "tool-L0-jira-update-issue",
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 11",
    "title": "Cutover",
    "mode": "cutover mode",
    "text": "Cutover mode: assembles the go/no-go evidence for each step — pins, parallel-run, reconciliation, legacy-floor NFR results, rollback rehearsal — and issues a recommendation with named blockers. It never moves traffic and never decides."
   },
   {
    "phase": "Cadence",
    "title": "Release",
    "mode": "",
    "text": "Release go/no-go for anything user-visible a wave ships beyond cutovers."
   }
  ],
  "alsoInvoked": []
 },
 "L0-jira-orchestrator": {
  "description": "Takes the epics and features from PI planning and the stories and Work Units from inception, and creates them as linked issues in Jira — an actual, navigable hierarchy (Epic > Story[feature] > Story[slice] > Sub-task). A Utility agent: it materializes what the generator agents decided, it does not author planning content itself.",
  "humanGate": "",
  "was": "",
  "inputs": "Epics; features; stories; tasks (all as JSON)",
  "sources": [
   {
    "kind": "agent",
    "text": "`epics.json`/`features.json` from epic-creator/feature-decomposer; outputs of story-generator, task-generator"
   }
  ],
  "outputs": "Jira issue keys (epics/features/stories/tasks)",
  "tools": [
   "tool-L0-jira-create-issue",
   "tool-L0-jira-fetch-issue",
   "tool-L0-jira-update-issue"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 5",
    "title": "Wave planning",
    "mode": "",
    "text": "Writes the hierarchy into Jira: Programme initiative › Epic per MU › Story[slice] › Sub-tasks, with the disposition, wave and pattern as labels so agents can pick work up by lane."
   }
  ],
  "alsoInvoked": []
 },
 "L0-github-orchestrator": {
  "description": "The only agent that writes to GitHub, acting as the GitHub App. Per Jira key it creates one of **six activity branches, all cut from main**: `aava/{KEY}-foundation`, `aava/{KEY}-solution-architecture` and `aava/{KEY}-test-foundation` (out of cycle), and `aava/{KEY}-design`, `aava/{KEY}-test` and `aava/{KEY}-code` (in cycle; the code branch is cut once the design PR is approved) — plus short-lived `aava/{BUG-KEY}-fix`, `aava/{KEY}-rework-{case_id}` and `aava/{merge-sha}-generated`. It commits each agent's output in turn, then opens **one PR per branch into main** (the rework PR targets the test branch, the only exception), marks it ready, sets labels and requests reviewers. On approval in GitHub it records `approved_ref` in Jira and moves the Jira gate. Branches 1–3 merge as soon as they are approved. The design, test and code PRs form a group (`group:{KEY}`): the design and test PRs are held by the required check `group-ready` until the code PR is approved and green, then all three merge through the merge queue in order — **design, then test, then code**; if a later one fails after an earlier one merged, it opens revert PRs. After the final PR of a piece of work merges, it starts `L0-WF-arch-merge-close`. It materializes upstream decisions, it does not generate content.",
  "humanGate": "",
  "was": "",
  "inputs": "Design/construction outputs; Jira issue keys; XRay test keys",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of design & construction agents; issue keys from jira-orchestrator; test keys from xray-orchestrator"
   }
  ],
  "outputs": "GitHub branches named by the Jira key: `aava/{KEY}-foundation`, `-solution-architecture`, `-test-foundation`, `-design`, `-test`, `-code`, plus `-fix`, `-rework-{case_id}` and `aava/{merge-sha}-generated` (GitHub Workflow §1, §2); Confluence pages; one Pull Request per branch titled `[{KEY}][{purpose}] {summary}`; `group-ready` status; revert PRs when a group fails partway; `approved_ref` in Jira",
  "tools": [
   "tool-L0-github-upload-file",
   "tool-L0-github-create-branch",
   "tool-L0-github-create-pr",
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "",
    "text": "Commits on the design, test and code branches, runs the group’s three PRs, records `approved_ref`, and once the code PR is approved and green merges design → test → code, then starts `L0-WF-arch-merge-close`. The slice is now in production in shadow; cutover is a separate change."
   }
  ],
  "alsoInvoked": []
 },
 "L0-testing-xray-orchestrator": {
  "description": "Creates test cases in XRay and links the executable automation scripts to them — mirroring the Jira orchestrator's role for the testing phase, materializing what the case writer and script generator produced into XRay's tracked structure, linked back to the originating stories.",
  "humanGate": "",
  "was": "",
  "inputs": "Test cases; automation scripts",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of case-writer, script-generator"
   }
  ],
  "outputs": "XRay test entries linked to stories",
  "tools": [
   "tool-L0-xray-create-test"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [
   {
    "phase": "Phase 8",
    "title": "Refactor slice I",
    "mode": "",
    "text": "Registers pins and cases in XRay, linked to Work Units; pins keep their `legacy-pin` tag so a failure is read as “the new system diverged”, not “a new feature is broken”."
   }
  ],
  "alsoInvoked": []
 },
 "L0-quality-verifier": {
  "description": "Provides independent, rubric-based scoring at every one of the 18 quality gates across the lifecycle, taking the draft output of whichever agent just ran together with that gate's rubric, and returning a quality score, a pass/fail verdict, and a rationale. It never re-fetches its own inputs, and it is the mechanism by which a blocking gate can actually stop a workflow.",
  "humanGate": "",
  "was": "",
  "inputs": "Draft output of the agent being scored, plus the rubric for that gate",
  "sources": [
   {
    "kind": "agent",
    "text": "the draft artifact from whichever agent just ran (workflow context, not re-fetched)"
   }
  ],
  "outputs": "Quality score (0–10) + pass/fail + rationale",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "(rubric definitions)",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-plsql-documenter": {
  "description": "Analyzes the input PL/SQL code and generates comprehensive technical documentation — procedure/function definitions, package structures, variables, control flow, and database interactions — and identifies dependencies between tables, views, and other objects for a clear picture of the existing system before migration.",
  "humanGate": "",
  "was": "L0 dms plsql documentation",
  "inputs": "PL/SQL Source Code (.sql)",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`PLSQL_Documentation.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [
   "gr-L0-citation-verifier",
   "gr-L0-output-schema-validator"
  ],
  "modernisation": [
   {
    "phase": "Phase 3",
    "title": "Deep discovery · Step 0",
    "mode": "governed — guardrails added",
    "text": "guardrails added — From the Data catalogue (DMS). Documents PL/SQL packages, procedures, control flow and object dependencies for every unit whose logic lives in the database. Used unchanged except that, inside this governed track, it gains the citation and schema guardrails the catalogue entry does not yet carry."
   }
  ],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-analyzer": {
  "description": "Performs in-depth analysis of PL/SQL code to determine complexity and conversion readiness — cursors, joins, nested queries, exception handling, procedural logic — highlighting challenges and categorizing objects by complexity for better planning.",
  "humanGate": "",
  "was": "L0 dms plsql to python analyzer",
  "inputs": "PL/SQL Source Code (.sql)",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`Analyzer_Summary.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-converter": {
  "description": "Converts PL/SQL into standard Python — procedures, functions, SQL queries, and control flow into equivalent Python constructs — with proper handling of variables, loops, and exceptions, producing clean, structured, executable code.",
  "humanGate": "",
  "was": "L0 dms plsql to python converter",
  "inputs": "PL/SQL Source Code (.sql)",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "Converted Python Code (`.py`)",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [
   "gr-L0-secret-scanner",
   "gr-L0-test-immutability"
  ],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "governed — guardrails added",
    "text": "guardrails added — From the Data catalogue (DMS). Used when database-resident logic moves into the new service tier: converts the slice’s PL/SQL into Python. Inside this track it is bound by the pins and gains the test-immutability and secret guardrails."
   }
  ],
  "alsoInvoked": []
 },
 "L0-dms-python-functional-tester": {
  "description": "Generates functional test scenarios to validate that the converted Python preserves the original business logic, defining cases based on expected input-output behavior and transformation rules.",
  "humanGate": "",
  "was": "L0 dms python functional tester",
  "inputs": "Converted Python Code (.py)",
  "sources": [
   {
    "kind": "agent",
    "text": "output of `L0-dms-plsql-to-python-converter`"
   }
  ],
  "outputs": "`Functional_Test_Cases.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-unit-tester": {
  "description": "Creates unit test scripts for the converted Python using pytest, validating individual functions and components, covering edge cases, and ensuring each unit works correctly in isolation.",
  "humanGate": "",
  "was": "L0 dms plsql to python unit tester",
  "inputs": "Converted Python Code (.py) + functional tester output",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of `L0-dms-plsql-to-python-converter`, `L0-dms-python-functional-tester`"
   }
  ],
  "outputs": "`Unit_Test_Scripts.py`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-recon-tester": {
  "description": "Performs data reconciliation between source PL/SQL and target Python — comparing row counts, aggregates, and detailed records to identify mismatches — ensuring data consistency and integrity after migration.",
  "humanGate": "",
  "was": "L0 dms plsql to python recon tester",
  "inputs": "PL/SQL (.sql) + Converted Python (.py)",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded PL/SQL source file"
   },
   {
    "kind": "agent",
    "text": "output of `L0-dms-plsql-to-python-converter`"
   }
  ],
  "outputs": "`Recon_Report.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-conversion-tester": {
  "description": "Validates the converted Python logic by comparing outputs from the original PL/SQL and the transformed Python, ensuring transformation accuracy and highlighting discrepancies for correction.",
  "humanGate": "",
  "was": "L0 dms plsql to python conversion tester",
  "inputs": "PL/SQL (.sql) + Python (.py) + analyzer output",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded PL/SQL source file"
   },
   {
    "kind": "agent",
    "text": "outputs of converter, analyzer"
   }
  ],
  "outputs": "`Conversion_Test_Report.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [
   "gr-L0-output-schema-validator",
   "gr-L0-pii-detection"
  ],
  "modernisation": [
   {
    "phase": "Phase 9",
    "title": "Refactor slice II",
    "mode": "governed — guardrails added",
    "text": "guardrails added — From the Data catalogue (DMS). PL/SQL path only: runs the original PL/SQL and the converted Python on the same inputs and compares the outputs — an equivalence test at function level that complements the pins at the façade. Inside this track it also gains the PII and schema guardrails."
   }
  ],
  "alsoInvoked": []
 },
 "L0-dms-plsql-to-python-conversion-reviewer": {
  "description": "Reviews the converted Python for correctness and completeness — verifying alignment with source logic, identifying missing or incorrect transformations, and providing actionable feedback.",
  "humanGate": "",
  "was": "L0 dms plsql to python conversion reviewer",
  "inputs": "Converted Python Code (.py)",
  "sources": [
   {
    "kind": "agent",
    "text": "output of `L0-dms-plsql-to-python-converter`"
   }
  ],
  "outputs": "`Conversion_Review_Report.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dms-python-code-standard-reviewer": {
  "description": "Evaluates the Python code against coding standards and best practices — readability, naming conventions, modular design, performance optimization, and error handling — to ensure production-ready quality.",
  "humanGate": "",
  "was": "L0 dms python code standard review",
  "inputs": "Converted Python Code (.py)",
  "sources": [
   {
    "kind": "agent",
    "text": "output of `L0-dms-plsql-to-python-converter`"
   }
  ],
  "outputs": "`Code_Standard_Review_Report.md`",
  "tools": [
   "tool-L0-datetime-get-current-date"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-asset-rationalizer": {
  "description": "Parses package definitions and configuration files to catalog every pipeline, data flow, source, and target, then maps their dependencies. Flags duplicate/overlapping logic, unused components, and bottlenecked designs, and closes with consolidation, optimization, and modularization recommendations.",
  "humanGate": "",
  "was": "L0 dlas plsql asset rationalizer",
  "inputs": "Stored procedure.sql",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`asset rationalizer.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-program-mapper": {
  "description": "Reads raw ETL program content and breaks it into its core building blocks — orchestration units, sessions, and transformation steps — mapping each to its equivalent construct on the target platform, and estimates size, complexity, and conversion automation potential.",
  "humanGate": "",
  "was": "L0 dlas plsql program mapper",
  "inputs": "Stored procedure.sql",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`program mapper.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-design-pattern-detector": {
  "description": "Reviews SQL scripts and stored procedures and tags each piece of logic — sources, transformations, DML, platform-specific features — with a standardized pattern code, documenting for each how that behavior should be implemented on the target platform.",
  "humanGate": "",
  "was": "L0 dlas plsql design pattern",
  "inputs": "Stored procedure.sql",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`design pattern.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-documenter": {
  "description": "Analyzes stored procedures line by line to extract technical structure, business purpose, and data lineage. Scores complexity, flags optimization opportunities and technical debt, and produces a structured record for governance and knowledge transfer.",
  "humanGate": "",
  "was": "L0 dlas plsql documentation",
  "inputs": "Stored procedure.sql",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source file"
   }
  ],
  "outputs": "`documentation.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-architecture-mapper": {
  "description": "Infers the layered data architecture implied by previously detected design patterns, assigning each object to a layer — landing, staging, curated, or reporting — and reconstructs the data flow as connected nodes, each backed by reasoning tied to specific patterns.",
  "humanGate": "",
  "was": "L0 dlas plsql architecture",
  "inputs": "Design pattern.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of `L0-dlas-plsql-design-pattern-detector`"
   }
  ],
  "outputs": "`Source architecture.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-architecture-designer": {
  "description": "Takes an existing source-system architecture and produces two alternative target designs — one mirroring the original, one modernized for the target platform's native capabilities — documenting the reasoning per layer and summarizing key differences.",
  "humanGate": "",
  "was": "L0 dlas plsql to python architecture",
  "inputs": "design pattern.md; source architecture.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of design-pattern-detector and architecture-mapper"
   }
  ],
  "outputs": "`target architecture.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-analyzer": {
  "description": "Evaluates each ETL object for migration difficulty — scoring automated conversion feasibility, transformation complexity, and testing effort — and recommends migrate-as-is vs rebuild, every sizing decision backed by specific evidence.",
  "humanGate": "",
  "was": "L0 dlas plsql to python analyzer",
  "inputs": "stored procedure.sql; domain mapper.xlsx",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source files"
   }
  ],
  "outputs": "`analyzer.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-summarizer": {
  "description": "Consolidates detailed findings from many analyzed objects into a single aggregate summary, grouping and counting objects by business domain, type, and assigned sizing — a compact reference table rather than a repeat of each object's detail.",
  "humanGate": "",
  "was": "L0 dlas plsql to python summarizer",
  "inputs": "analyzer.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of `L0-dlas-plsql-to-python-analyzer`"
   }
  ],
  "outputs": "`summarizer.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-planner": {
  "description": "Turns a summarized inventory, a risk/timeline narrative, and a database inventory into a full migration plan — sequenced waves by business domain, effort/timeline per wave, a delivery team structure, and key risks and change-management considerations.",
  "humanGate": "",
  "was": "L0 dlas plsql to python planner",
  "inputs": "summarizer.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of `L0-dlas-plsql-to-python-summarizer`"
   }
  ],
  "outputs": "`planner.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-glossary-generator": {
  "description": "Reads a full inventory of source tables and attributes with business context per domain, then generates a plain-English business glossary with a short description for every table and attribute, organized by domain.",
  "humanGate": "",
  "was": "L0 dlas plsql to python glossary",
  "inputs": "Source data scoping.xlsx; Domain mapping.xlsx",
  "sources": [
   {
    "kind": "agent",
    "text": "Partial output from asset-rationalizer and plsql-to-python-analyzer"
   }
  ],
  "outputs": "`glossary.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-orchestration-mapper": {
  "description": "Reconstructs the full execution order of a workflow by chaining every session and task from the true start to the true end, rather than leaving related steps as disconnected fragments — classifying each step by processing type and linking success/failure handling.",
  "humanGate": "",
  "was": "L0 dlas plsql to python orchestration",
  "inputs": "asset rationalizer.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of `L0-dlas-plsql-asset-rationalizer`"
   }
  ],
  "outputs": "`orchestration.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-rules-classifier": {
  "description": "Extracts every distinct business and data-quality rule embedded in source code — validations, transformations, joins, deduplication, reference-data lookups — and classifies each by category and by the processing layer where it should be enforced, with a plain-language description and a confidence level.",
  "humanGate": "",
  "was": "L0 dlas plsql to python rules classification",
  "inputs": "stored procedure.sql; domain mapping.xlsx",
  "sources": [
   {
    "kind": "human",
    "text": "uploaded source files"
   }
  ],
  "outputs": "`rules classification.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "modernisation": [
   {
    "phase": "Phase 3",
    "title": "Deep discovery · Step 0",
    "mode": "governed — guardrails added",
    "text": "guardrails added — From the Data catalogue (DLAS). Extracts every business and data-quality rule embedded in PL/SQL — validations, transformations, joins, deduplication, reference lookups — with a confidence level. Its output is consumed by the business-rule extractor (`discovery-business-rule-extractor`) rather than re-extracted, so PL/SQL rules enter the same `BR-*` register as rules found in application code."
   }
  ],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-business-requirement-generator": {
  "description": "Synthesizes program documentation, the business glossary, data-quality rules, and cross-domain dependencies into a full business requirements document for non-technical stakeholders — the domains involved, how they interact, the governing rules, and inferred governance considerations, in plain business language.",
  "humanGate": "",
  "was": "L0 plsql to python business requirement",
  "inputs": "documentation.xlsx; glossary.xlsx; dependency.xlsx; rules.xlsx",
  "sources": [
   {
    "kind": "agent",
    "text": "Partial outputs from glossary-generator, documenter, asset-rationalizer, rules-classifier"
   }
  ],
  "outputs": "`business requirement.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-streaming-classifier": {
  "description": "Reviews every business rule identified in a program and determines whether it could run as-is under real-time streaming, would need windowed processing, or would require a redesign before it could stream at all.",
  "humanGate": "",
  "was": "L0 dlas plsql to python Streaming Classifier",
  "inputs": "rules.xlsx; documentation.xlsx",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of documenter, rules-classifier"
   }
  ],
  "outputs": "`streaming.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-pipeline-dependency-analyzer": {
  "description": "Builds the full execution order of a set of procedures based on their dependencies — identifying which can run independently, which must wait on others, and which act as blocking points across the pipeline.",
  "humanGate": "",
  "was": "L0 dlas plsql to python Pipeline Dependency Analyzer",
  "inputs": "documentation.xlsx; dependency.xlsx",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of documenter, partial output of asset-rationalizer"
   }
  ],
  "outputs": "`pipeline dependency.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-streaming-readiness-scorer": {
  "description": "Scores each remaining procedure across five readiness dimensions for a streaming migration, then assigns it to a migration wave. Low-value or duplicate procedures from earlier stages are eliminated from the carried-forward list.",
  "humanGate": "",
  "was": "L0 dlas plsql to python Streaming Readiness Scorer",
  "inputs": "streaming.md; pipeline dependency.md",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of streaming-classifier, pipeline-dependency-analyzer"
   }
  ],
  "outputs": "`streaming readiness score.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-dlas-plsql-to-python-real-time-architecture-recommender": {
  "description": "Draws on every prior stage plus a stated target-platform requirement to produce a complete real-time architecture recommendation — a layer-by-layer design, a migration roadmap, and a risk register — so the team can make an informed platform decision.",
  "humanGate": "",
  "was": "L0 dlas plsql to python Real-Time Architecture Recommender",
  "inputs": "streaming.md; pipeline dependency.md; streaming readiness score.md; target requirement.txt",
  "sources": [
   {
    "kind": "agent",
    "text": "Output of streaming-classifier, pipeline-dependency-analyzer, streaming-readiness-scorer"
   },
   {
    "kind": "human",
    "text": "target platform and cloud name"
   }
  ],
  "outputs": "`real time.md`",
  "tools": [],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "",
  "guardrails": [],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-portfolio-inventory-builder": {
  "description": "Builds the inventory of every in-scope asset — applications, components, servers and VMs, databases, user interfaces, batch suites, interfaces and third-party products — with owner, versions, environment, host, licence and support status. It reconciles CMDB records against discovered infrastructure and marks each asset `matched`, `cmdb-only` or `discovered-only`; it never resolves a mismatch by picking one.",
  "humanGate": "",
  "was": "",
  "inputs": "Charter estate boundary; CMDB export; Infrastructure discovery export; Licence register",
  "sources": [
   {
    "kind": "agent",
    "text": "modernisation-charter.md from `requirements-prd-composer`"
   },
   {
    "kind": "ext",
    "text": "CMDB / service catalogue (e.g. ServiceNow, Backstage)"
   },
   {
    "kind": "ext",
    "text": "agent-based or agentless infrastructure discovery export; hypervisor inventory"
   },
   {
    "kind": "ext",
    "text": "software asset / licence register"
   }
  ],
  "outputs": "discovery/portfolio-inventory.json — asset_id, type, owner, host, versions, env, licence, cmdb_match",
  "tools": [
   "tool-L0-cmdb-fetch-items",
   "tool-L0-discovery-fetch-servers"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-technology-lifecycle"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-traffic-dependency-analyzer": {
  "description": "Derives the observed runtime dependency graph from network flows and APM traces, over an observation window that must span a full business cycle (month-end, renewals, year-end where relevant) so that a dependency exercised once a month is not missed. Each edge carries protocol, volume, last-seen and whether it is documented; undocumented edges are listed separately, because they are the ones that break a cutover.",
  "humanGate": "",
  "was": "",
  "inputs": "portfolio-inventory.json; Flow logs; Distributed traces; Observation window",
  "sources": [
   {
    "kind": "agent",
    "text": "inventory from `discovery-portfolio-inventory-builder`"
   },
   {
    "kind": "ext",
    "text": "VPC flow logs / NetFlow; APM traces (OpenTelemetry, commercial APM)"
   }
  ],
  "outputs": "discovery/runtime-dependency-graph.json; undocumented_edges list",
  "tools": [
   "tool-L0-netflow-fetch-connections",
   "tool-L0-apm-fetch-traces"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "(observation window ≥ configured minimum)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-technical-health-scorer": {
  "description": "Scores the technical health of each asset with evidence per dimension: end-of-support dates for OS, runtime, framework and database; known vulnerabilities from software composition analysis; unsupported vendor versions; whether the build is reproducible; automated test coverage where any exists; and observed deploy frequency. A score without a cited source is not emitted.",
  "humanGate": "",
  "was": "",
  "inputs": "portfolio-inventory.json; Repositories; SCA results",
  "sources": [
   {
    "kind": "agent",
    "text": "inventory from `discovery-portfolio-inventory-builder`"
   },
   {
    "kind": "ext",
    "text": "source repositories (GitHub)"
   },
   {
    "kind": "ext",
    "text": "SCA scan results"
   },
   {
    "kind": "kb",
    "text": "kb-L0-technology-lifecycle (EOL / support matrix)"
   }
  ],
  "outputs": "discovery/technical-health.json — per-dimension score + evidence",
  "tools": [
   "tool-L0-sca-run-scan",
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-technology-lifecycle",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-business-fit-assessor": {
  "description": "Assesses business fit per application: criticality, user population, change demand (change requests per year, backlog age), the processes and revenue that depend on it, and the owner’s stated intent — invest, maintain or sunset. Owner intent is taken from the questionnaire and never inferred: a missing answer is recorded as `INSUFFICIENT_CONTEXT`, which blocks a disposition for that unit rather than guessing one.",
  "humanGate": "",
  "was": "",
  "inputs": "Application-owner questionnaire; Usage analytics; Change history",
  "sources": [
   {
    "kind": "human",
    "text": "Application owner questionnaire (Confluence form)"
   },
   {
    "kind": "ext",
    "text": "Jira change history per application"
   },
   {
    "kind": "ext",
    "text": "usage analytics / access logs"
   }
  ],
  "outputs": "discovery/business-fit.json",
  "tools": [
   "tool-L0-confluence-fetch-page",
   "tool-L0-jira-fetch-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L2-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-hallucination-check",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-data-estate-analyzer": {
  "description": "Inventories the data estate: databases, schemas, tables, volumes and growth; which application or module reads or writes each table; tables written by more than one application (the shared-database knots that decide move groups); stored-procedure counts; engine-specific features in use that block an engine change; and candidate classifications for personal data. Metadata only — it exports no row values.",
  "humanGate": "",
  "was": "",
  "inputs": "portfolio-inventory.json; Database catalogues; Database access statistics",
  "sources": [
   {
    "kind": "agent",
    "text": "inventory from `discovery-portfolio-inventory-builder`"
   },
   {
    "kind": "ext",
    "text": "live database catalogues and access statistics (read-only)"
   }
  ],
  "outputs": "discovery/data-estate.json — per table: owner app, writers, readers, volume, engine features, classification candidate",
  "tools": [
   "tool-L0-db-schema-diff",
   "tool-L0-db-run-readonly-query"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-enterprise-security",
   "kb-L0-technology-lifecycle"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-pii-detection",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(metadata only — no sample values)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-ui-estate-analyzer": {
  "description": "Inventories the user interfaces: technology (JSF, Struts, Web Forms, Swing, terminal screens), a screen catalogue, the navigation graph, usage per screen from access logs, accessibility debt from an automated scan, and business logic embedded in the UI layer. Unused screens are the cheapest Retire candidates in any estate; UI-embedded logic is the most commonly lost rule in a UI rewrite.",
  "humanGate": "",
  "was": "",
  "inputs": "portfolio-inventory.json; UI source; Access logs",
  "sources": [
   {
    "kind": "agent",
    "text": "inventory from `discovery-portfolio-inventory-builder`"
   },
   {
    "kind": "ext",
    "text": "UI source repositories; web access logs"
   }
  ],
  "outputs": "discovery/ui-estate.json — screens, navigation, usage, accessibility findings, embedded-logic flags",
  "tools": [
   "tool-L0-github-fetch-file",
   "tool-L0-dast-run-scan"
  ],
  "toolsNote": "(accessibility profile)",
  "kbs": [
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-output-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "discovery-completeness ≥ 7 — every asset has an owner, health, fit and dependency evidence; CMDB mismatches listed",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-modernisation-unit-scoper": {
  "description": "Groups inventory assets into modernisation units (`MU-*`) — the granularity at which a 6R decision is made: an application, one component of a monolith, a database, a UI, a batch suite or an interface. One application can hold several units with different dispositions. It also identifies **move groups**: units so tightly coupled (cyclic runtime edges, shared transactions, tables written by both) that they must move in the same wave.",
  "humanGate": "",
  "was": "",
  "inputs": "Inventory; Runtime dependency graph; Data estate; UI estate",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of `discovery-portfolio-inventory-builder`, `discovery-traffic-dependency-analyzer`, `discovery-data-estate-analyzer`, `discovery-ui-estate-analyzer`"
   }
  ],
  "outputs": "planning/modernisation-units.json — MU id, type, assets, move_group_id, coupling evidence",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(every asset in exactly one MU)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-cloud-readiness-scorer": {
  "description": "Scores each unit’s readiness for the target platform: containerisability (state on local disk, OS coupling, session affinity), twelve-factor gaps, licensing on the target (bring-your-own-licence limits), a managed-service equivalent for each middleware and database, and latency coupling to assets that will stay behind. Readiness is what separates a Rehost from a Replatform.",
  "humanGate": "",
  "was": "",
  "inputs": "modernisation-units.json; Technical health; Data estate; Binding principles",
  "sources": [
   {
    "kind": "agent",
    "text": "MUs from `planning-modernisation-unit-scoper`, health from `discovery-technical-health-scorer`, data estate from `discovery-data-estate-analyzer`, principles from `design-architecture-principles-resolver`"
   },
   {
    "kind": "kb",
    "text": "kb-L0-target-platform-catalog"
   }
  ],
  "outputs": "planning/readiness-scores.json — per MU, per dimension, with evidence",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-target-platform-catalog",
   "kb-L0-technology-lifecycle"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-migration-effort-estimator": {
  "description": "Indicative invocation. Estimates, for every unit and each disposition still in contention, the effort and elapsed time the migration would take: the number of slices or move groups, team-weeks of effort and calendar weeks, as a range (P50 and P80), never a single number. Every estimate is built from evidence already gathered — code size and complexity, number of business rules, data volume and sharing, readiness gaps, the coverage gap where known — multiplied by the effort norms for that kind of move in `kb-L0-migration-estimation-baselines`. At this point there are no seams or patterns yet, so the ranges are wide and the agent says so. It feeds the migration-cost line of the TCO model and the duration ranges in the indicative strategy document.",
  "humanGate": "",
  "was": "",
  "inputs": "MUs; Technical health; Data estate; Readiness scores; Candidate dispositions",
  "sources": [
   {
    "kind": "agent",
    "text": "MUs from `planning-modernisation-unit-scoper`, health from `discovery-technical-health-scorer`, data estate from `discovery-data-estate-analyzer`, readiness from `planning-cloud-readiness-scorer`"
   },
   {
    "kind": "kb",
    "text": "kb-L0-migration-estimation-baselines (effort norms per disposition and pattern, calibration history)"
   }
  ],
  "outputs": "planning/effort-estimate.json — per MU × candidate R: slices, effort P50/P80, duration P50/P80, drivers, confidence (edition: indicative)",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-migration-estimation-baselines",
   "kb-L0-modernisation-patterns"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(every driver cites a discovery fact), (P80 ≥ P50; ranges widen with missing evidence)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 5 · Wave planning",
    "mode": "committed — chosen disposition + pattern",
    "text": "chosen disposition + pattern — Committed invocation. Re-estimates each unit for its chosen disposition and pattern, now with the seam candidates, the business-rule register and the coverage gap available: slices or move groups, effort and duration as P50 / P80 ranges, the critical-path units, and the capacity the plan assumes. Ranges narrow where Phase 3 evidence exists and stay wide where it does not. After the pilot wave it is re-run with actuals to recalibrate the norms (cadence)."
   }
  ]
 },
 "L0-planning-tco-modeller": {
  "description": "Models current run cost and, for each disposition still in contention per unit, target run cost, one-off migration cost and payback period. Every figure is tied to a priced line item (host, licence, subscription, managed service, and the effort range from the estimator priced at blended rates); assumptions are listed so Finance can challenge them at the gate rather than discover them later.",
  "humanGate": "",
  "was": "",
  "inputs": "Inventory (hosts, licences); Readiness scores; Market analysis; Effort estimate; Finance cost allocation",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of `discovery-portfolio-inventory-builder`, `planning-cloud-readiness-scorer`, `vision-market-analyzer`, `planning-migration-effort-estimator`"
   },
   {
    "kind": "human",
    "text": "Finance cost allocation and blended rates"
   },
   {
    "kind": "ext",
    "text": "cloud pricing API"
   }
  ],
  "outputs": "planning/tco-model.json — per MU × candidate R: run cost, migration cost, payback, assumptions",
  "tools": [
   "tool-L0-cloud-pricing-fetch-rates"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-target-platform-catalog"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-6r-disposition-recommender": {
  "description": "Applies the 6R decision framework (Appendix A) to every unit. First the knock-out rules — zero observed use over the window makes Retire the default; a regulatory or contractual blocker makes Retain the default with a revisit trigger — or Rehost, with the same trigger, when the charter requires the unit’s host to be vacated; an unsupported OS on the target removes Rehost. Then the weighted rubric across business value, change demand, technical health, readiness, decomposability, data gravity, regulatory constraint, cost and deadline. It emits one disposition, the runner-up with its score delta, a confidence, and a two-step path where the deadline forces one (Rehost now → Replatform later). A narrow margin or low confidence is flagged for the board, never resolved by the agent.",
  "humanGate": "",
  "was": "",
  "inputs": "MUs; Health · fit · readiness · TCO; Market analysis; Regulatory feasibility; Binding principles; Charter",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of `planning-modernisation-unit-scoper`–`planning-tco-modeller`, `discovery-technical-health-scorer`, `discovery-business-fit-assessor`, `vision-regulatory-feasibility-checker`, `design-architecture-principles-resolver`, `requirements-prd-composer`"
   },
   {
    "kind": "kb",
    "text": "kb-L0-6r-decision-framework (rubric, weights, knock-outs)"
   }
  ],
  "outputs": "planning/disposition-register.json (Appendix B); planning/disposition-rationale.md",
  "tools": [
   "tool-L0-github-upload-file"
  ],
  "toolsNote": "(via L0-github-orchestrator, programme repository, on aava/{KEY}-foundation; decision.* written from the board decision record)",
  "kbs": [
   "kb-L0-6r-decision-framework",
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-disposition-knockout",
   "gr-L0-disposition-evidence",
   "gr-L0-consistency-check",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "(blocking), (blocking)",
  "qualityGate": "disposition-evidence 100% (boolean) · disposition-quality ≥ 8",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-modernisation-strategy-composer": {
  "description": "Indicative edition (v0). Composes `modernisation-strategy.md`, the one document a sponsor or board reads to decide: scope and drivers, the estate at a glance, the recommended disposition for every unit with its rationale and runner-up, indicative duration and effort ranges, cost and payback, key risks and assumptions, and the decisions the board is being asked to make (Appendix K). Like the PRD composer it decides nothing: every statement and figure cites the artifact and section it came from, and nothing in the source artifacts is dropped or softened — a low-confidence row stays low-confidence.",
  "humanGate": "",
  "was": "",
  "inputs": "Charter; Discovery pack (summary); Disposition register + rationale; Effort estimate; TCO model; Regulatory feasibility",
  "sources": [
   {
    "kind": "agent",
    "text": "`requirements-prd-composer`, `discovery-portfolio-inventory-builder`–`discovery-ui-estate-analyzer`, `planning-6r-disposition-recommender`, `planning-migration-effort-estimator`, `planning-tco-modeller`, `vision-regulatory-feasibility-checker`"
   }
  ],
  "outputs": "modernisation-strategy v0 (indicative) — a Confluence page version, its front matter a page-properties table (Appendix K); the page is the only home",
  "tools": [
   "tool-L0-confluence-create-page",
   "tool-L0-confluence-update-page"
  ],
  "toolsNote": "(workflow-level publication); later editions",
  "kbs": [],
  "kbsNote": "structure embedded in the instruction (per S4)",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(every figure cites its source), (zero units, risks or low-confidence flags dropped)",
  "qualityGate": "strategy-quality ≥ 8",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 5 · Wave planning",
    "mode": "committed edition (v1)",
    "text": "Committed edition (v1). Re-composes `modernisation-strategy.md` with everything Phases 3–5 added: the target state and its bounded contexts, the migration pattern per unit, the dated wave plan as a timeline, duration and effort at P50 and P80 with the critical path, the team and capacity the plan assumes, and the risks and open decisions. It is the single document the Sponsor and Enterprise Architect approve to commit the programme; afterwards it is revised at each wave boundary from the scorecard’s actuals (cadence)."
   }
  ]
 },
 "L0-discovery-code-structure-analyzer": {
  "description": "Reads the static structure of the legacy codebase: module and package graph, call graph, coupling and cohesion metrics, which code reads or writes which table, dead code (unreachable, or zero executions in the APM window), complexity hotspots, and framework lock-in points (EJB, JSF managed beans, vendor APIs). **Code only, no LLM**: it runs the static-analysis engine and normalises its output into one schema, because every one of these facts is computable and an LLM would only add the risk of inventing an edge. It produces facts for the seam detector and proposes no boundaries.",
  "humanGate": "",
  "was": "",
  "inputs": "Legacy repository; Static-analysis results; APM execution counts",
  "sources": [
   {
    "kind": "ext",
    "text": "legacy repository (GitHub)"
   },
   {
    "kind": "ext",
    "text": "static-analysis scan"
   },
   {
    "kind": "agent",
    "text": "runtime-dependency-graph.json from `discovery-traffic-dependency-analyzer`"
   }
  ],
  "outputs": "discovery/{MU}/code-structure.json",
  "tools": [
   "tool-L0-codeanalysis-run-scan",
   "tool-L0-github-reader"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "none (code only)",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-business-rule-extractor": {
  "description": "Extracts the business rules embedded in application code — Java, .NET, COBOL, UI validation — into one register: `BR-*` id, source location (file and line), a plain-language statement, inputs and outputs, and confidence. It merges in the PL/SQL rules from `dlas-plsql-to-python-rules-classifier`. The register is the spine of modernisation testing: every rule in a slice is either pinned by a characterisation test or explicitly marked `not-carried-forward` with the owner’s agreement.",
  "humanGate": "",
  "was": "",
  "inputs": "Legacy source; PL/SQL rules; UI estate (embedded logic)",
  "sources": [
   {
    "kind": "ext",
    "text": "legacy repository"
   },
   {
    "kind": "agent",
    "text": "rules classification.md from `dlas-plsql-to-python-rules-classifier`; ui-estate.json from `discovery-ui-estate-analyzer`"
   },
   {
    "kind": "kb",
    "text": "kb-L2-domain"
   }
  ],
  "outputs": "discovery/{MU}/business-rules.json — BR-* register",
  "tools": [
   "tool-L0-github-reader"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L2-domain",
   "kb-L0-sdlc-templates"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "(every rule cites file:line)",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-domain-seam-detector": {
  "description": "Proposes candidate bounded contexts and extraction seams for a monolith by combining code coupling, table-write affinity, runtime call clusters and the business-capability map. Scores each candidate on cohesion, coupling, data entanglement and extraction difficulty, and recommends an extraction order — edge-first: low inbound coupling and high business value go first, the shared-kernel knot goes last. The target architect chooses; this agent only proposes.",
  "humanGate": "",
  "was": "",
  "inputs": "Code structure; Data estate; Runtime graph; Business rules; Capability map",
  "sources": [
   {
    "kind": "agent",
    "text": "outputs of `discovery-code-structure-analyzer`, `discovery-data-estate-analyzer`, `discovery-traffic-dependency-analyzer`, `discovery-business-rule-extractor`"
   },
   {
    "kind": "kb",
    "text": "kb-L2-domain (capability map); kb-L0-modernisation-patterns"
   }
  ],
  "outputs": "discovery/{MU}/seam-candidates.json — candidates, scores, extraction order",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture",
   "kb-L2-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "seam-quality ≥ 7",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-discovery-functional-spec-composer": {
  "description": "Composes `functional-spec.md`, the **as-is functional specification** of a unit — the readable document a legacy system without documentation never had. Organised by business capability (from the domain capability map), each capability lists its user journeys and screens, its business rules in plain language with inputs, outputs and parameters, the data it reads and writes and the integrations it uses. It decides nothing and adds nothing: every statement cites a `BR-*` id, a screen, a contract or an as-built section, and every rule lands in exactly one capability or in Unassigned. Low-confidence and suspected-defect rules, rules no test asserts today, behaviour driven by configuration data, UI logic not matched to a rule and conflicts between sources become the **SME review list**. In `apply_review` mode it turns the application owner’s and SMEs’ verdicts into register updates: confirmed, corrected (statement replaced, code citation unchanged), disputed (`suspect: true` — still pinned, tagged `characterization:suspect`) or unconfirmed.",
  "humanGate": "",
  "was": "",
  "inputs": "business-rules.json; UI estate; As-built documents and contracts; coverage-gap.json; Capability map; SME verdicts (apply_review)",
  "sources": [
   {
    "kind": "agent",
    "text": "register from `discovery-business-rule-extractor`; ui-estate.json from `discovery-ui-estate-analyzer`; as-built from `design-baseline-onboarder`; coverage-gap.json from `testing-coverage-reporter`"
   },
   {
    "kind": "kb",
    "text": "kb-L2-domain (capability map)"
   },
   {
    "kind": "human",
    "text": "application owner and business SMEs record a verdict per rule on the solution-architecture PR"
   }
  ],
  "outputs": "discovery/{MU}/functional-spec.md — draft, then signed v1.0; SME review list; register updates (applied by `github-orchestrator`)",
  "tools": [
   "tool-L0-github-reader",
   "tool-L0-azure-blob-writer"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L2-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-consistency-check",
   "gr-L0-hallucination-check",
   "gr-L0-pii-detection",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(every BR-* exactly once; nothing softened)",
  "qualityGate": "functional-spec-quality ≥ 7",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-migration-saas-fit-gap-analyzer": {
  "description": "Repurchase units only. Compares the unit’s rules register and capability list with the shortlisted product’s documented capabilities and classifies each rule: fits out of the box, configure, extend, process change, or not supported. A fit below the framework threshold raises a `disposition_revision`; it does not quietly become an extension project.",
  "humanGate": "",
  "was": "",
  "inputs": "business-rules.json; Product documentation; Market analysis",
  "sources": [
   {
    "kind": "agent",
    "text": "register from `discovery-business-rule-extractor`; market_analysis from `vision-market-analyzer`"
   },
   {
    "kind": "ext",
    "text": "vendor documentation"
   }
  ],
  "outputs": "discovery/{MU}/saas-fit-gap.json",
  "tools": [
   "tool-L0-confluence-fetch-page",
   "tool-L0-web-search-competitor-scan"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L2-domain"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-citation-verifier",
   "gr-L0-hallucination-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "business-rule-coverage — every BR-* in a Refactor/Replatform unit is classified (pin / not-carried-forward)",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-design-migration-pattern-selector": {
  "description": "Selects the implementation pattern each unit’s lane will follow from the pattern catalogue — strangler fig (by route, capability or event), branch by abstraction, parallel run, change-data-capture coexistence, database decomposition, UI composition through a backend-for-frontend, lift-and-shift replication, containerise-and-swap — and records why the alternatives were rejected, the pattern’s preconditions and its rollback mechanism. Big-bang cutover is permitted only with a recorded justification, and is always Tier 3.",
  "humanGate": "",
  "was": "",
  "inputs": "Disposition register; Seam candidates; Dependency graph; Target",
  "sources": [
   {
    "kind": "agent",
    "text": "`planning-6r-disposition-recommender`, `discovery-domain-seam-detector`, `planning-dependency-mapper`, `design-target-architect`"
   },
   {
    "kind": "kb",
    "text": "kb-L0-modernisation-patterns"
   }
  ],
  "outputs": "planning/pattern-decisions.json — per MU: pattern, rationale, preconditions, rollback",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-rollback-defined",
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-design-transition-architect": {
  "description": "Writes the transition sections (`TRN-*`) of `solution-architecture.md`: TRN-1 the sequence of transition states T0…Tn and which component serves each capability in each; TRN-2 the façade routing rules per state; TRN-3 data synchronisation per state — direction, mechanism, system of record and lag budget, with dual writes forbidden; TRN-4 the anti-corruption layers and the legacy contracts they preserve; TRN-5 the decommission ledger. TRN sections are temporary by design: they shrink as waves complete and are empty when the programme closes.",
  "humanGate": "",
  "was": "",
  "inputs": "Target; As-built; Pattern decisions; wave-plan.md",
  "sources": [
   {
    "kind": "agent",
    "text": "`design-target-architect`, `design-baseline-onboarder`, `design-migration-pattern-selector`, `planning-roadmap-creator`"
   }
  ],
  "outputs": "solution-architecture.md TRN-1..TRN-5",
  "tools": [],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-no-dual-write",
   "gr-L0-rollback-defined",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "transition-architecture-quality ≥ 8",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 8 · Refactor slice I",
    "mode": "",
    "text": "Slice invocation. Edits TRN-1..5 in place on the design branch for the state this slice moves the system into: the new route, the new sync direction, the decommission-ledger entry for the legacy code path that will be removed once the slice is cut over."
   }
  ]
 },
 "L0-construction-strangler-facade-configurator": {
  "description": "First invocation: pass-through. Generates the routing configuration that places the façade (API gateway, reverse proxy or backend-for-frontend) in front of the legacy system with every route going to legacy, plus the mirror rule that lets the parallel-run comparator see the traffic. Later invocations shift routes slice by slice (Phases 9 and 11); every routing change carries its revert.",
  "humanGate": "",
  "was": "",
  "inputs": "TRN-2 routing rules; Legacy contracts; Gateway configuration",
  "sources": [
   {
    "kind": "agent",
    "text": "`design-transition-architect`; legacy contracts from `design-baseline-onboarder`"
   },
   {
    "kind": "ext",
    "text": "current gateway configuration"
   }
  ],
  "outputs": "routing configuration (code branch); mirror rule; revert definition",
  "tools": [
   "tool-L0-gateway-validate-routes"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-rollback-defined",
   "gr-L0-secret-scanner",
   "gr-L0-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 9 · Refactor slice II",
    "mode": "",
    "text": "Shadow invocation: adds the slice’s route in shadow — legacy still answers every request, the new service receives a mirrored copy whose responses are discarded after comparison."
   },
   {
    "phase": "",
    "title": "Phase 11 · Cutover",
    "mode": "",
    "text": "Route-shift invocation: one routing PR per step (canary percentage, then full, then legacy route removed). Each carries the `routing_shift` signal, so each is at least Tier 2, and each has its revert PR prepared before it merges."
   }
  ]
 },
 "L0-testing-parallel-run-comparator": {
  "description": "Pass-through verification. Replays anonymised production traffic through the façade and directly to legacy and compares the responses, proving that inserting the façade changed nothing. The same agent later compares legacy against the new implementation in shadow and canary (Phases 9 and 11).",
  "humanGate": "",
  "was": "",
  "inputs": "Mirrored traffic; Tolerance rules; Intended-divergence register",
  "sources": [
   {
    "kind": "ext",
    "text": "mirrored or recorded traffic (anonymised)"
   },
   {
    "kind": "agent",
    "text": "test-strategy tolerances, once Phase 7 exists; empty register at Cycle 0"
   }
  ],
  "outputs": "parallel-run-report.json — matched, divergent, per-field diff",
  "tools": [
   "tool-L0-traffic-replay-run"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-pii-detection",
   "gr-L0-divergence-approved",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(critical)",
  "qualityGate": "coexistence-foundation (boolean)",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 9 · Refactor slice II",
    "mode": "",
    "text": "Shadow invocation: compares legacy and new responses on mirrored production traffic over the configured window, applying the tolerance policy and the intended-divergence register; every remaining divergence is listed with the request that produced it (anonymised)."
   },
   {
    "phase": "",
    "title": "Phase 11 · Cutover",
    "mode": "",
    "text": "Canary invocation: compares live responses of the canary population with legacy for the same requests, and feeds the rollback trigger."
   }
  ]
 },
 "L0-migration-data-migration-designer": {
  "description": "Specifies the data move for the slice: legacy-to-target mapping per attribute (DAT-1), transformation rules, the strategy (bulk backfill then CDC, or CDC only), the system-of-record switch point, the reverse-sync needed to make rollback possible after ownership transfers, and the reconciliation queries that will prove it. Written before any pipeline code exists.",
  "humanGate": "",
  "was": "",
  "inputs": "Data estate; DAT-1 (target); TRN-3; BR-* (data rules)",
  "sources": [
   {
    "kind": "agent",
    "text": "`discovery-data-estate-analyzer`, `design-solution-architect`, `design-transition-architect`, `discovery-business-rule-extractor`"
   }
  ],
  "outputs": "migration/{KEY}/data-migration-spec.md; mapping.json; reconciliation-queries.sql",
  "tools": [
   "tool-L0-db-schema-diff"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-enterprise-architecture"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-no-dual-write",
   "gr-L0-pii-detection",
   "gr-L0-rollback-defined"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-construction-legacy-code-translator": {
  "description": "Used when the pattern is translate-then-refactor. Translates one bounded legacy module into the target language and framework preserving behaviour — guided by the `BR-*` register and judged by the pins — and emits a mapping of legacy symbol to new symbol for the reviewer. It does not redesign: structure follows the HLD, and anything it cannot translate faithfully is listed, not approximated.",
  "humanGate": "",
  "was": "",
  "inputs": "Legacy module source; BR-* register; HLD (design branch); Pins (read-only)",
  "sources": [
   {
    "kind": "ext",
    "text": "legacy repository"
   },
   {
    "kind": "agent",
    "text": "`discovery-business-rule-extractor`, `design-hld`, `testing-characterization-writer`"
   }
  ],
  "outputs": "Translated source; legacy→new symbol map; untranslatable list",
  "tools": [
   "tool-L0-github-fetch-file"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-enterprise-architecture",
   "kb-L0-modernisation-patterns"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-test-immutability",
   "gr-L0-secret-scanner",
   "gr-L0-license-compliance-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-construction-data-pipeline-generator": {
  "description": "Generates the data-movement code from the data-migration spec: the backfill job, the CDC connector configuration from legacy to target, the reverse-sync that makes rollback possible after ownership transfers, and the scheduled reconciliation job. Writes no application code and never implements a dual write.",
  "humanGate": "",
  "was": "",
  "inputs": "data-migration-spec.md; mapping.json; TRN-3",
  "sources": [
   {
    "kind": "agent",
    "text": "`migration-data-migration-designer`, `design-transition-architect`"
   }
  ],
  "outputs": "Backfill job; CDC connector config; reverse-sync config; reconciliation job",
  "tools": [
   "tool-L0-github-fetch-file",
   "tool-L0-replication-fetch-status"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-no-dual-write",
   "gr-L0-secret-scanner",
   "gr-L0-pii-detection"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-testing-data-reconciliation-verifier": {
  "description": "Proves the migrated data: row counts, checksums per partition, aggregates (premium totals, balances) and a sampled record-level diff between legacy and target stores, plus CDC lag against the TRN-3 budget. Read-only on both sides. Not the DMS recon-tester, which compares outputs of converted code; this one compares data stores across a migration.",
  "humanGate": "",
  "was": "",
  "inputs": "reconciliation-queries.sql; Both data stores; CDC status",
  "sources": [
   {
    "kind": "agent",
    "text": "`migration-data-migration-designer`"
   },
   {
    "kind": "ext",
    "text": "legacy and target databases (read-only); CDC status"
   }
  ],
  "outputs": "reconciliation-report.json",
  "tools": [
   "tool-L0-db-run-readonly-query",
   "tool-L0-replication-fetch-status"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-testing-standards"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-pii-detection",
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "(counts and hashes only)",
  "qualityGate": "data-reconciliation 100% (blocking)",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 11 · Cutover",
    "mode": "",
    "text": "Final-sync invocation before ownership transfer: full reconciliation with zero unexplained differences and CDC lag at zero."
   }
  ]
 },
 "L0-construction-containerization-generator": {
  "description": "**Replatform.** Produces the container definition for a workload: base image from the platform catalogue, build stages, configuration externalised to environment and secrets (closing the twelve-factor gaps the readiness scorer listed), health and readiness endpoints, and graceful shutdown. Changes as little application code as the gaps allow.",
  "humanGate": "",
  "was": "",
  "inputs": "Readiness gaps; Workload source; Platform catalogue",
  "sources": [
   {
    "kind": "agent",
    "text": "`planning-cloud-readiness-scorer`"
   },
   {
    "kind": "ext",
    "text": "workload repository"
   },
   {
    "kind": "kb",
    "text": "kb-L0-target-platform-catalog"
   }
  ],
  "outputs": "Dockerfile; externalised-config changes; probe endpoints",
  "tools": [
   "tool-L0-github-fetch-file",
   "tool-L0-registry-scan-image"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-target-platform-catalog",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-secret-scanner",
   "gr-L0-license-compliance-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-construction-schema-converter": {
  "description": "**Replatform (database).** Converts schema objects for a database engine change — types, sequences, constraints, indexes, partitioning — and lists every engine-specific feature it cannot convert one-for-one with the decision needed. Stored logic that must leave the database is routed to the DMS converter, not rewritten here.",
  "humanGate": "",
  "was": "",
  "inputs": "Source schema; data-estate.json (engine features); Target engine",
  "sources": [
   {
    "kind": "ext",
    "text": "live schema (read)"
   },
   {
    "kind": "agent",
    "text": "`discovery-data-estate-analyzer`, `design-solution-architect`"
   }
  ],
  "outputs": "Target DDL; conversion-exceptions.md",
  "tools": [
   "tool-L0-db-schema-diff"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-target-platform-catalog",
   "kb-L0-technology-lifecycle"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-schema-validator",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-construction-iac-generator": {
  "description": "**Replatform · Rehost.** Generates the per-unit infrastructure code — Terraform for networks, managed databases and VMs, Helm or manifests for workloads, and for a Rehost the replication-service configuration for the move group — on the landing zone Cycle 0 built, validated by a plan, never applied by the agent. Cycle 0’s landing-zone IaC stays with the solution architect; this agent produces the per-unit IaC at factory scale.",
  "humanGate": "",
  "was": "",
  "inputs": "solution-architecture.md (PLT-*); Container definition; Move group (rehost)",
  "sources": [
   {
    "kind": "agent",
    "text": "`design-solution-architect`, `construction-containerization-generator`, `planning-modernisation-unit-scoper`"
   }
  ],
  "outputs": "Terraform / Helm; plan output",
  "tools": [
   "tool-L0-iac-run-plan"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-target-platform-catalog",
   "kb-L0-enterprise-security"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-secret-scanner",
   "gr-L0-schema-validator",
   "gr-L0-data-residency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-migration-decommission-planner": {
  "description": "**Retire** — and the endgame of every other lane. Plans the switch-off: evidence of zero use over the window, every dependant cut over, data archived or deleted per the DAT-3 retention policy and the regulatory obligations from `vision-regulatory-feasibility-checker`, licences terminated, infrastructure torn down, CMDB updated, and the legacy routes and TRN-5 ledger entries removed.",
  "humanGate": "",
  "was": "",
  "inputs": "Runtime graph; Data estate; DAT-3 retention; Regulatory feasibility; TRN-5",
  "sources": [
   {
    "kind": "agent",
    "text": "`discovery-traffic-dependency-analyzer`, `discovery-data-estate-analyzer`, `design-solution-architect`, `vision-regulatory-feasibility-checker`, `design-transition-architect`"
   }
  ],
  "outputs": "migration/{MU}/decommission-plan.md; archive manifest",
  "tools": [
   "tool-L0-jira-create-issue"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-technology-lifecycle",
   "kb-L2-domain-regulatory"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-consistency-check",
   "gr-L0-citation-verifier"
  ],
  "guardrailsNote": "",
  "qualityGate": "decommission-safety (boolean) — zero traffic for the window, dependants cut over, archive reconciled",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": [
   {
    "phase": "",
    "title": "Phase 12 · Decommission",
    "mode": "",
    "text": "Strangler-endgame invocation: plans the removal of the slice’s legacy code path, screens, legacy route and tables (archived per DAT-3), and the TRN-5 entry it closes."
   }
  ]
 },
 "L0-migration-cutover-planner": {
  "description": "Writes the cutover runbook: the progression steps and their entry criteria; rollback triggers per step (error rate, latency against the legacy floor, divergence rate, CDC lag); the rollback procedure per step; freeze window; communications; and hypercare length. Every step names who decides and what evidence they will see. It writes one runbook per cutover whatever the disposition, choosing the profile that fits (Appendix E.4): the full progressive profile for a Refactor slice that transfers data ownership, a short one for a stateless slice, and a single-switch profile for a Rehost or Replatform move (test-cutover rehearsal, final sync, DNS or load-balancer switch, smoke tests, source retained warm for the rollback window). A Rehost that turns out to need code changes is a Replatform and raises a disposition revision.",
  "humanGate": "",
  "was": "",
  "inputs": "test-strategy.md (exit criteria); TRN-*; Data-migration spec; Pattern rollback; Move group + runtime edges (rehost)",
  "sources": [
   {
    "kind": "agent",
    "text": "`testing-strategy-architect`, `design-transition-architect`, `migration-data-migration-designer`, `design-migration-pattern-selector`; `planning-modernisation-unit-scoper`, `discovery-traffic-dependency-analyzer` for a move group"
   }
  ],
  "outputs": "migration/{KEY}/cutover-runbook.md (profile: progressive | short | single-switch), on `aava/{KEY}-cutover` — approved by the Release Manager and application owner (+ CAB, data owner for C3 or a single switch)",
  "tools": [
   "tool-L0-replication-fetch-status"
  ],
  "toolsNote": "",
  "kbs": [
   "kb-L0-modernisation-patterns",
   "kb-L0-testing-standards",
   "kb-L0-target-platform-catalog"
  ],
  "kbsNote": "",
  "guardrails": [
   "gr-L0-rollback-defined",
   "gr-L0-consistency-check"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 },
 "L0-planning-wave-scorecard-reporter": {
  "description": "At each wave close: share of capabilities and traffic served by the target, legacy assets decommissioned, run cost against the TCO model, change lead time and deploy frequency against the charter, drift opened and closed, and Retain revisit triggers that fired. **Code only, no LLM**: every number is a query over the baseline, the TCO model, billing and CI metrics, and a report that is computed cannot misstate progress. It is what the sponsor reads and an input to the next wave’s disposition re-evaluation.",
  "humanGate": "",
  "was": "",
  "inputs": "Baseline; TCO model; Charter metrics; Billing; Delivery metrics",
  "sources": [
   {
    "kind": "agent",
    "text": "`arch-baseline-generator`, `planning-tco-modeller`, `requirements-prd-composer`"
   },
   {
    "kind": "ext",
    "text": "cloud billing; CI/CD metrics"
   }
  ],
  "outputs": "modernisation-scorecard.md",
  "tools": [
   "tool-L0-cloud-billing-fetch-costs",
   "tool-L0-confluence-create-page"
  ],
  "toolsNote": "",
  "kbs": [],
  "kbsNote": "none (code only)",
  "guardrails": [
   "gr-L0-output-schema-validator"
  ],
  "guardrailsNote": "",
  "qualityGate": "",
  "proposedAmendment": false,
  "guardrailsAdded": [],
  "modernisation": [],
  "alsoInvoked": []
 }
};

export const AGENT_TRACK_INFO: AgentTrackInfo[] = [
 {
  "id": "pe",
  "title": "Platform Engineering",
  "description": "**Platform Engineering** — the product/platform build agents that carry an idea from vision through requirements, PI planning, inception, design, test strategy, and construction. These are the content-generating agents of the greenfield SDLC.",
  "callout": "",
  "tables": [
   {
    "title": "Tools",
    "head": [
     "Tool",
     "What It Does",
     "Used By",
     "What It Needs"
    ],
    "rows": [
     [
      "`tool-L0-confluence-fetch-page`",
      "Reads a Confluence page — idea brief, approved vision, or architecture-registry entry.",
      "Idea Intake, Requirements Elicitor",
      "Confluence API token scoped to the space"
     ],
     [
      "`tool-L0-confluence-create-page`",
      "Publishes a new Confluence page — the vision statement or a design document.",
      "Vision Statement Generator, GitHub Orchestrator",
      "Confluence API token scoped to the space"
     ],
     [
      "`tool-L0-web-search-competitor-scan`",
      "Runs a live web search for competitors/comparables for the five-dimension market analysis.",
      "Market Analyzer",
      "Web search API or licensed market-intel provider"
     ],
     [
      "`tool-L0-regulatory-db-lookup`",
      "Looks up licensing/compliance-regime data for a geography and product category.",
      "Regulatory Feasibility Checker",
      "Regulatory content provider or internal compliance KB API"
     ],
     [
      "`tool-L0-figma-create-frame`",
      "Pushes generated wireframes into a Figma file as frames.",
      "UX Wireframe Agent (optional)",
      "Figma API token"
     ],
     [
      "`tool-L0-db-schema-diff`",
      "Diffs a proposed schema against a live target-environment database.",
      "Solution Architect, Baseline Onboarder, Baseline Generator (optional)",
      "Read access to the target DB (brownfield-adjacent)"
     ],
     [
      "`tool-L0-github-fetch-file`",
      "Reads files from a GitHub repo — the base scaffold, or existing source for review.",
      "API/UI Code Generators, Code Reviewer",
      "GitHub API token/App scoped to the repo"
     ],
     [
      "`tool-L0-jira-fetch-issue`",
      "Fetches Jira issues — an adjacent backlog, epics/features to decompose, or an issue with its full nested child hierarchy — as fixed-schema JSON.",
      "Backlog Prioritizer, Epic Creator, Jira Orchestrator",
      "Jira base URL, user email, API token/OAuth scoped to the project"
     ],
     [
      "`tool-L0-jira-create-issue`",
      "Creates new Jira issues — cycle allocations, epics/features/stories/tasks from JSON — auto-linking cross-references in the same batch.",
      "Feature Cycle Planner, Jira Orchestrator",
      "Jira token/OAuth with issue-create permission"
     ],
     [
      "`tool-L0-jira-update-issue`",
      "Updates existing Jira issues — roadmap-band/cycle fields, status changes.",
      "Roadmap Creator, Feature Cycle Planner, Jira Orchestrator",
      "Jira token/OAuth with issue-edit permission"
     ],
     [
      "`tool-L0-github-upload-file`",
      "Commits generated files to a GitHub branch.",
      "GitHub Orchestrator",
      "GitHub API token/App with write access"
     ],
     [
      "`tool-L0-github-create-branch`",
      "Creates a new branch from main (e.g. `aava/{KEY}-code`) before committing generated files.",
      "GitHub Orchestrator",
      "GitHub token/App with branch-create permission"
     ],
     [
      "`tool-L0-github-create-pr`",
      "Opens a draft pull request into main (into the test branch for a rework PR) with title, body and labels.",
      "GitHub Orchestrator",
      "GitHub token/App with PR-create permission"
     ],
     [
      "`tool-L0-xray-create-test`",
      "Creates test entries in XRay and links them back to their originating stories.",
      "XRay Orchestrator",
      "XRay/Jira API token scoped to the project"
     ],
     [
      "`tool-L0-confluence-reader`",
      "Reads a Confluence page's title and full body via REST (storage-format XHTML).",
      "Any read-permitted orchestrator agent",
      "Confluence API key + user email (Basic Auth)"
     ],
     [
      "`tool-L0-confluence-page-writer`",
      "Creates or appends to a Confluence page via a read-modify-write cycle; version bumping mandatory.",
      "Any write-permitted orchestrator agent",
      "Confluence API key + user email"
     ],
     [
      "`tool-L0-github-reader`",
      "Recursively reads and decodes every file under a folder in a repo branch.",
      "Any read-permitted orchestrator agent",
      "GitHub PAT (5,000 req/hr)"
     ],
     [
      "`tool-L0-github-writer`",
      "Creates a branch and commits files atomically; idempotent on branch name.",
      "Any write-permitted orchestrator agent",
      "GitHub token + repo owner"
     ],
     [
      "`tool-L0-jira-upload-epics`",
      "Creates Jira Epics and child Stories from an ordered payload, resolving logical parent IDs; supports dry-run.",
      "Jira payload converter, write-permitted agents",
      "Jira base URL, user email, API token"
     ],
     [
      "`tool-L0-azure-blob-reader`",
      "Reads the decoded text of every file under a blob prefix in one formatted string.",
      "Any read-permitted orchestrator agent",
      "Azure Blob connection string + container"
     ],
     [
      "`tool-L0-azure-blob-writer`",
      "Creates a blob prefix and uploads a file (path-traversal sanitized, 10 MB cap).",
      "Any write-permitted orchestrator agent",
      "Azure Blob connection string, container, URL"
     ],
     [
      "`tool-L0-ci-run-suite`",
      "Invokes a functional test pack in CI and normalises results across runners (unit, component, contract, e2e). Renamed from `tool-L0-test-runner`.",
      "Testing Executor, Contract Verifier, Integration Orchestrator",
      "CI runner API (GitHub Actions / Jenkins)"
     ],
     [
      "`tool-L0-xray-update-execution`",
      "Writes execution status and results back to XRay test entries.",
      "Testing Executor, Regression Pack Curator",
      "XRay/Jira API token with execution-write permission"
     ],
     [
      "`tool-L0-pact-publish-results`",
      "Publishes a provider's verification results for one pact to the broker. **Split from the former `tool-L0-pact-broker`**, which performed two API calls in one tool.",
      "Contract Verifier",
      "Pact Broker URL + credentials"
     ],
     [
      "`tool-L0-pact-fetch-pacts`",
      "Fetches the pacts published by a provider's consumers. **The provider-mode half** — it enumerates from the consumers' files rather than from the contract register, which is what surfaces a contract nobody registered.",
      "Contract Verifier (brownfield provider mode)",
      "Pact Broker URL + credentials"
     ],
     [
      "`tool-L0-ci-run-load`",
      "Executes performance suites (k6 / Gatling) on the same CI platform and asserts against SLO thresholds. Renamed from `tool-L0-perf-runner`.",
      "NFR Suite Generator, Testing Executor (release)",
      "Load-generation environment sized to target load"
     ],
     [
      "`tool-L0-dast-run-scan`",
      "Runs one dynamic application security scan against a deployed environment. Renamed from `tool-L0-dast-scan`.",
      "NFR Suite Generator",
      "DAST tool licence + authenticated staging target"
     ],
     [
      "`tool-L0-env-apply-manifest`",
      "Applies `env-manifest.yaml` to provision test environments and stub/mock services. Renamed from `tool-L0-env-provision` — the name now states the operation, not the intent.",
      "Env Provisioner, Integration Orchestrator",
      "Platform/IaC credentials (post Cycle 0)"
     ],
     [
      "`AWS Secret Reader (Pod Identity)`",
      "Reads a named secret from AWS Secrets Manager and returns its key-value pairs.",
      "Any agent needing a runtime credential lookup",
      "AWS IAM Pod Identity bound to the service"
     ]
    ]
   }
  ]
 },
 {
  "id": "data",
  "title": "Data",
  "description": "**Data** — the data-migration and data-lineage agents (DMS PL/SQL→Python conversion, and DLAS ETL/lineage analysis). Names conformed to the agent naming standard.",
  "callout": "",
  "tables": [
   {
    "title": "Tools",
    "head": [
     "Tool",
     "What It Does",
     "Used By",
     "What It Needs"
    ],
    "rows": [
     [
      "`tool-L0-datetime-get-current-date`",
      "Supplies the current system date/timestamp at runtime, so generated documentation, reports, and code artifacts can be accurately dated.",
      "All 9 DMS agents in this catalog",
      "Runtime clock access (was: L0 Current Date Provider)"
     ]
    ]
   }
  ]
 },
 {
  "id": "mod",
  "title": "Legacy Modernisation",
  "description": "**Legacy Modernisation** — the net-new agents for `work_type: modernisation`: monolith to microservices, on-premises to cloud-native, servers to containers, UI and database modernisation. A modernisation programme first discovers the estate and gives every modernisation unit one of the **6 Rs** (Retire, Retain, Rehost, Replatform, Repurchase, Refactor), then delivers it in lanes by disposition, with the running legacy system as the test oracle. Only agents with no ADLC equivalent are listed here; the 52 reused agents keep their cards in the Platform Engineering and Data tabs, each with a Modernisation note describing how it is used on this track.",
  "callout": "**Status: draft.** Two new phase segments in agent names (`discovery`, `migration`) and several changes to shared regime components — baseline statuses `LEGACY / COEXISTING / DECOMMISSIONED`, change-set signals `routing_shift / data_ownership_transfer / legacy_removal`, `TRN-*` sections in `solution-architecture.md`, three new triage verdicts — are **proposed, not approved**. See Modernisation BOM, Appendix J.",
  "tables": [
   {
    "title": "Where the new agents sit in the modernisation lifecycle",
    "head": [
     "Phase",
     "Title",
     "Cadence",
     "New agents in this phase"
    ],
    "rows": [
     [
      "**Phase 0**",
      "Mandate → Modernisation Charter",
      "ONCE PER PROGRAMME",
      "—"
     ],
     [
      "**Phase 1**",
      "Estate Discovery — wide and shallow",
      "ONCE PER PROGRAMME · REFRESHED PER WAVE",
      "`discovery-portfolio-inventory-builder`, `discovery-traffic-dependency-analyzer`, `discovery-technical-health-scorer`, `discovery-business-fit-assessor`, `discovery-data-estate-analyzer`, `discovery-ui-estate-analyzer`"
     ],
     [
      "**Phase 2**",
      "6R Disposition — the modernisation strategy per unit",
      "ONCE PER PROGRAMME · RE-EVALUATED EACH WAVE",
      "`planning-modernisation-unit-scoper`, `planning-cloud-readiness-scorer`, `planning-migration-effort-estimator`, `planning-tco-modeller`, `planning-6r-disposition-recommender`, `planning-modernisation-strategy-composer`"
     ],
     [
      "**Phase 3**",
      "Deep Discovery & Onboarding (Step 0)",
      "PER MU DISPOSITIONED REFACTOR · REPLATFORM · REPURCHASE",
      "`discovery-code-structure-analyzer`, `discovery-business-rule-extractor`, `discovery-domain-seam-detector`, `discovery-functional-spec-composer`, `migration-saas-fit-gap-analyzer`"
     ],
     [
      "**Phase 4**",
      "Target Architecture & Migration Patterns",
      "ONCE PER PROGRAMME · TARGET MOVES ONLY BY ADR",
      "`design-migration-pattern-selector`"
     ],
     [
      "**Phase 5**",
      "Wave Planning",
      "ONCE PER PROGRAMME · ROLLED FORWARD PER PI",
      "—"
     ],
     [
      "**Phase 6**",
      "Landing Zone & Coexistence Foundation — Cycle 0",
      "RUNS ONCE PER PROGRAMME",
      "`design-transition-architect`, `construction-strangler-facade-configurator`, `testing-parallel-run-comparator`"
     ],
     [
      "**Phase 7**",
      "Equivalence Test Foundation",
      "ONCE PER PROGRAMME · REGISTERS REFRESHED AT MERGE-CLOSE",
      "—"
     ],
     [
      "**Phase 8**",
      "Refactor Slice I — Characterise, Design, Build the Oracle",
      "EVERY FEATURE CYCLE · DAYS 1–2",
      "`migration-data-migration-designer`"
     ],
     [
      "**Phase 9**",
      "Refactor Slice II — Construct & Prove in Shadow",
      "EVERY FEATURE CYCLE · DAYS 2–5",
      "`construction-legacy-code-translator`, `construction-data-pipeline-generator`, `testing-data-reconciliation-verifier`"
     ],
     [
      "**Phase 10**",
      "Lanes for the Other Rs — Replatform · Rehost · Repurchase · Retire",
      "PER MU · PER WAVE",
      "`construction-containerization-generator`, `construction-schema-converter`, `construction-iac-generator`, `migration-decommission-planner`"
     ],
     [
      "**Phase 11**",
      "Cutover & Coexistence",
      "PER SLICE OR MOVE GROUP · PROGRESSIVE",
      "`migration-cutover-planner`"
     ],
     [
      "**Phase 12**",
      "Decommission & Regenerate",
      "AFTER HYPERCARE · ONCE PER SLICE · SCORECARD PER WAVE",
      "`planning-wave-scorecard-reporter`"
     ]
    ]
   },
   {
    "title": "Tools",
    "head": [
     "Tool",
     "What It Needs",
     "Used By"
    ],
    "rows": [
     [
      "`tool-L0-cmdb-fetch-items`",
      "Read access to the CMDB / service catalogue (e.g. ServiceNow, Backstage)",
      "Portfolio inventory builder"
     ],
     [
      "`tool-L0-discovery-fetch-servers`",
      "Export from agent-based or agentless infrastructure discovery tooling or hypervisor inventory",
      "Portfolio inventory builder"
     ],
     [
      "`tool-L0-netflow-fetch-connections`",
      "Read access to VPC flow logs / NetFlow aggregates; security review (Appendix J #7)",
      "Traffic dependency analyzer"
     ],
     [
      "`tool-L0-apm-fetch-traces`",
      "APM / OpenTelemetry trace and SLO query API",
      "Traffic dependency analyzer, NFR classifier"
     ],
     [
      "`tool-L0-sca-run-scan`",
      "Software composition analysis engine (CVE and licence data)",
      "Technical health scorer"
     ],
     [
      "`tool-L0-codeanalysis-run-scan`",
      "Static-analysis engine producing module graph, coupling and table-access facts",
      "Code structure analyzer"
     ],
     [
      "`tool-L0-db-run-readonly-query`",
      "Read-only database role; queries return counts, hashes and metadata only",
      "Data estate analyzer, reconciliation verifier"
     ],
     [
      "`tool-L0-cloud-pricing-fetch-rates`",
      "Cloud provider pricing API",
      "TCO modeller"
     ],
     [
      "`tool-L0-cloud-billing-fetch-costs`",
      "Read access to cloud billing / cost-allocation exports",
      "Wave scorecard reporter"
     ],
     [
      "`tool-L0-iac-run-plan`",
      "IaC plan / validate in a sandboxed runner; never apply",
      "IaC generator"
     ],
     [
      "`tool-L0-registry-scan-image`",
      "Container image scanner against the registry",
      "Containerization generator"
     ],
     [
      "`tool-L0-gateway-validate-routes`",
      "Gateway / proxy configuration dry-run API",
      "Strangler façade configurator"
     ],
     [
      "`tool-L0-traffic-replay-run`",
      "Traffic mirroring or replay with an anonymisation step inside the production trust boundary",
      "Parallel-run comparator"
     ],
     [
      "`tool-L0-replication-fetch-status`",
      "Status API of the CDC or replication service (lag, errors)",
      "Data pipeline generator, reconciliation verifier, cutover planner"
     ]
    ]
   },
   {
    "title": "Knowledge Bases",
    "head": [
     "Knowledge base",
     "Content"
    ],
    "rows": [
     [
      "`kb-L0-migration-estimation-baselines`",
      "Effort norms per disposition and pattern (per slice, per deployable, per move group), the drivers that scale them, and the calibration history from completed waves. Versioned; seeded wide, narrowed by actuals."
     ],
     [
      "`kb-L0-6r-decision-framework`",
      "Definitions, knock-outs, rubric weights, thresholds, two-step paths (Appendix A). Versioned; the register records the version."
     ],
     [
      "`kb-L0-modernisation-patterns`",
      "Strangler fig variants, branch by abstraction, ACL, parallel run, CDC coexistence, database decomposition, UI composition, rehost / relocate runbook templates, rollback mechanisms."
     ],
     [
      "`kb-L0-target-platform-catalog`",
      "Approved target services and their legacy equivalents, base images, landing-zone standards, licensing-on-target rules."
     ],
     [
      "`kb-L0-technology-lifecycle`",
      "End-of-support dates and support matrices for OS, runtimes, frameworks, databases and middleware."
     ]
    ]
   },
   {
    "title": "Guardrails",
    "head": [
     "Guardrail",
     "Status",
     "Bound to",
     "What it checks"
    ],
    "rows": [
     [
      "`gr-L0-disposition-knockout`",
      "New",
      "6R recommender",
      "Applies K1–K6 deterministically before scoring; blocks a recommendation that ignores one."
     ],
     [
      "`gr-L0-disposition-evidence`",
      "New",
      "6R recommender",
      "Blocks any dimension score without a cited discovery fact, any Retain without a trigger, any two-step path without a due wave."
     ],
     [
      "`gr-L0-rollback-defined`",
      "New",
      "Pattern selector, transition architect, façade configurator, runbook and cutover planners, data-migration designer",
      "Blocks any pattern, routing change, runbook or cutover step with no rollback mechanism."
     ],
     [
      "`gr-L0-no-dual-write`",
      "New",
      "Transition architect, data-migration designer, data-pipeline and API code generators",
      "Blocks designs or code that write to legacy and target stores from the application; coexistence sync is CDC or outbox only. Implementable as an architecture test on the code PR."
     ],
     [
      "`gr-L0-divergence-approved`",
      "New",
      "Parallel-run comparator, defect triager",
      "Blocks cutover on any legacy-vs-new divergence not covered by an approved intended-divergence entry."
     ],
     [
      "`gr-L0-data-residency-check`",
      "New",
      "Regulatory checker, solution architect, IaC generator",
      "Blocks a region, service or store outside the allowed list from M3."
     ],
     [
      "`gr-L0-risk-tier`",
      "**Proposed amendment** (Appendix J)",
      "All Phase 8–12 changes",
      "Reads the three new change-set signals; each is Tier 2 minimum."
     ],
     [
      "`gr-L0-architecture-conformance`",
      "**Proposed amendment** (Appendix J)",
      "L0-WF-arch-merge-close",
      "Adds TRN-* rows: routing matches TRN-2, sync matches TRN-3, no dual write, decommission ledger matches the baseline."
     ],
     [
      "`gr-L0-test-immutability`",
      "**Proposed amendment** (Appendix J)",
      "Construction agents, characterization writer",
      "Extends to legacy pins: only an approved intended divergence supersedes a pin."
     ]
    ]
   },
   {
    "title": "Quality gates",
    "head": [
     "Gate",
     "Fires",
     "Threshold",
     "What it proves"
    ],
    "rows": [
     [
      "`QG: strategy-quality`",
      "End of Phase 2 (v0) and Phase 5 (v1)",
      "≥8",
      "Every statement and figure in modernisation-strategy.md cites its source artifact; no unit, risk or low-confidence flag is dropped; dates match wave-plan.md and costs match tco-model.json; the deadline verdict is stated at P50 and P80."
     ],
     [
      "`QG: discovery-completeness`",
      "End of Phase 1",
      "≥7",
      "Every in-scope asset has an owner, a health score, a fit score and dependency evidence over a window that includes a month-end; CMDB mismatches are listed, not resolved silently."
     ],
     [
      "`QG: disposition-evidence`",
      "After the recommender",
      "100% (blocking)",
      "Every dimension score cites a discovery fact and every knock-out was applied. Not scored — an unevidenced disposition is not a weak one, it is an unfounded one."
     ],
     [
      "`QG: disposition-quality`",
      "End of Phase 2",
      "≥8",
      "Runner-up and margin stated; low-confidence rows flagged; every Retain has a trigger; every two-step path has a due wave."
     ],
     [
      "`QG: seam-quality`",
      "Phase 3, per monolith",
      "≥7",
      "Candidates scored on cohesion, coupling, data entanglement and difficulty; extraction order justified; each candidate cites the code and data facts it rests on."
     ],
     [
      "`QG: business-rule-coverage`",
      "Phase 3; Stage 3 of every slice",
      "100% per slice (blocking)",
      "Every BR-* in scope is pinned or explicitly marked not-carried-forward by its owner. Runs before construction."
     ],
     [
      "`QG: transition-architecture-quality`",
      "End of Phase 6",
      "≥8",
      "Every transition state names a server for every capability, a system of record for every entity, a sync direction and lag budget, and a rollback; no dual write."
     ],
     [
      "`QG: wave-plan-integrity`",
      "End of Phase 5",
      "Boolean",
      "Move groups intact; no unit before its pattern’s preconditions; pilot wave first; no cutover window inside a freeze."
     ],
     [
      "`QG: coexistence-foundation`",
      "End of Phase 6 (Cycle 0)",
      "Boolean",
      "Trivial service on target, observed; façade at 100% legacy with zero divergence; CDC within lag budget on one table; a route revert proven."
     ],
     [
      "`QG: behavioural-equivalence`",
      "Stage 9; every cutover step",
      "Zero unapproved divergence (blocking)",
      "Every divergence in the parallel run is covered by an approved intended-divergence entry or fixed."
     ],
     [
      "`QG: data-reconciliation`",
      "Stage 9; C3; decommission archive",
      "100% (blocking)",
      "Counts, checksums, aggregates and sampled records agree; CDC lag within budget (zero at C3)."
     ],
     [
      "`QG: cutover-readiness`",
      "Before each cutover step",
      "≥8",
      "Go evidence complete against the strategy’s exit criteria; rollback rehearsed; residual risk named."
     ],
     [
      "`QG: decommission-safety`",
      "Before any legacy removal",
      "Boolean",
      "Zero legacy traffic for the window; every dependant cut over; archive reconciled and signed. The one step with no rollback."
     ]
    ]
   }
  ]
 },
 {
  "id": "ops",
  "title": "Operations",
  "description": "**Operations** — reserved for live-service and run-time operations agents (monitoring, incident response, deployment, SRE). No agents populated yet.",
  "callout": "",
  "tables": []
 }
];
