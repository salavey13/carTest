# 1C Lab 001 — The Warehouse That Lied

> A self-contained training scenario for learning to inspect, reproduce, debug and repair a 1C configuration.
>
> This scenario is fictional. Use a disposable local infobase only. Never import this deliberately broken posting logic into a real customer's configuration.

## Incident brief

ООО «Склад Онлайн» has two warehouses and a shared product catalogue.

| Product | Warehouse A | Warehouse B | Total |
|---|---:|---:|---:|
| Тормозной диск Surge (SRG-BR-001) | 3 | 10 | 13 |

A customer orders 5 units. The order is accepted, but the operator cannot explain which warehouse will fulfil it. A test posting can leave Warehouse A at **-2** while Warehouse B still has **10**.

The bug is not necessarily “1C chose the wrong warehouse”. The first discovery task is to establish the business rule. Three plausible policies exist:

1. **Single selected warehouse:** the operator selected A; if A cannot fulfil the whole line, reject it. Do not silently switch to B.
2. **Split allocation:** use A first, then fulfil the remainder from B.
3. **Preferred with fallback:** automatically try A; if it cannot fulfil the entire line, use B for the entire line.

The lab uses **split allocation, A-first** as its final acceptance policy. The learner must still identify that this is a business decision, not something a developer should silently assume.

## Learning outcomes

By the end, the learner should be able to:

- distinguish the 1C platform, infobase, configuration and runtime session;
- navigate metadata objects in Configurator;
- model stock by product and warehouse using an accumulation register;
- understand document posting and register movements;
- trace a value from a form default through BSL to a register balance;
- reproduce a defect before changing code;
- implement and test a deterministic allocation policy;
- expose read-only balances through OData / HTTP services;
- export a configuration for Git-based, AI-assisted investigation.

## Automation-first route: what should be imported vs done by hand

The intended workflow is to automate setup and repetition, while keeping business decisions and the few important platform checks in your hands.

| Mission | Automate / import | Strictly manual or human-approved |
|---|---|---|
| 00 Requirements discovery | AI can turn interview notes into a decision table, acceptance criteria and edge-case list. | The owner/operator chooses the fulfilment rule, warehouse priority, reservation semantics and customer promise. |
| 01 Navigate metadata | Import a prepared configuration XML / 1C:EDT project; AI can inventory catalogs, documents, registers and references from the export. | Open the configuration tree once and verify the important objects on the installed platform. This is orientation, not repetitive setup. |
| 02 Build data model | Import the starter configuration; a BSL fixture loader or controlled CSV import seeds the product, warehouses and receipts. | Review dimensions/resources and confirm the 3 / 10 balances inside 1C. |
| 03 Reproduce defect | Import the deliberately broken configuration variant; reset stock using a repeatable fixture script; assert the resulting balances. | Post the first order manually to understand the document lifecycle and inspect its movements. |
| 04 Debug execution | AI can statically map XML metadata and BSL references, locate posting procedures and trace query/movement paths. | Use the 1C debugger when runtime state, call order or platform behaviour must be observed directly. |
| 05 Implement repair | Generate a BSL patch or updated EDT/XML project; import it into the disposable infobase; run regression tests. | Approve the business rule, review the diff and verify version-specific transaction/locking behaviour. |
| 06 Test edge cases | A BSL test runner should reset fixtures, execute the acceptance matrix and assert register balances automatically. | Review failures and perform a real two-session concurrency check on the target platform. |
| 07 Expose OData | Service metadata can be part of the imported configuration; a Node/TypeScript smoke test verifies the endpoint contract. | Publish the local infobase and validate authentication/access in the actual environment. |
| 08 AI-assisted debugging | Export XML/EDT, commit the export to Git, generate a metadata map, ask AI to trace the path and draft a patch/tests. | A human reviews evidence and changes, imports into a disposable base and signs off before any production deployment. |

### What is automated today, and what is still a follow-up

This first lab iteration includes the interactive browser simulator and this implementation guide. It does **not** yet include a version-tested XML/EDT starter package, a fixture-import processor, or an automated BSL test runner. Those are the next artefacts to generate together.

We should create those against the actual installed 1C platform version and compatibility mode. A configuration export can be imported far faster than hand-creating every metadata object, but a blindly generated XML package is not a safe substitute for checking compatibility. Likewise, CSV/BSL fixture loading can eliminate manual data entry without making the platform's own posting and locking behaviour magically tested.

**Target experience:** one-time import of the configuration → one command or processor to seed the demo data → one click/script to reproduce the defect → AI-assisted source investigation → import the repair → automated regression run. Keep manual work for business choices, runtime observations that static analysis cannot prove, and final review.

## 0. Safety and starting point

1. Use the local developer/community 1C environment described in [docs/1c-demo-setup.md](./1c-demo-setup.md).
2. Create a **separate** infobase named `warehouse_lab`. Do not experiment in the earlier `demo1c` base if it contains work you want to keep.
3. Make a backup before every structural change.
4. Keep the lab local. Do not publish it to the public internet.
5. Do not use real customer names, products, credentials, prices or data.

## 1. Target metadata model

Create these objects in Configurator. Exact internal names are English-friendly; synonyms can be Russian.

### Catalogs / Справочники

**Products / Номенклатура**

| Attribute | Type | Notes |
|---|---|---|
| SKU | String(50) | Unique business article, e.g. SRG-BR-001 |
| Unit | String(10) | шт |
| IsActive | Boolean | Optional |

**Warehouses / Склады**

| Attribute | Type | Notes |
|---|---|---|
| Code | String(20) | A, B |
| IsActive | Boolean | Optional |

Create two warehouses: `A — Основной склад` and `B — Резервный склад`.

### Accumulation register / Регистр накопления

Create `StockBalances` / `ОстаткиТоваров` with register type **Остатки**.

- Dimensions: `Product` (СправочникСсылка.Номенклатура), `Warehouse` (СправочникСсылка.Склады).
- Resource: `Quantity` (Число, precision 3 if fractional units are needed; otherwise 0).

The important design choice is that **Warehouse is a dimension**. A single product therefore has separate balances per warehouse. A single `Stock` attribute on the product catalogue is not sufficient to represent this scenario.

### Documents / Документы

Create two documents:

- `GoodsReceipt` / `ПоступлениеТоваров`: header Warehouse; tabular section Items with Product, Quantity. Posting creates **приход** movements in StockBalances.
- `CustomerOrder` / `ЗаказКлиента`: header Warehouse (used by the intentionally broken version); tabular section Items with Product, Quantity. Posting creates **расход** movements.

For the final split-allocation version, add an allocation tabular section such as `Allocations` with Product, Warehouse, Quantity. It records the actual fulfilment decision, rather than pretending one header warehouse describes a split order.

## 2. Seed the test data

Create one product:

- Name: Тормозной диск передний Surge
- SKU: SRG-BR-001
- Unit: шт

Create and post two receipts:

| Receipt | Warehouse | Product | Quantity |
|---|---|---|---:|
| GR-001 | A | SRG-BR-001 | 3 |
| GR-002 | B | SRG-BR-001 | 10 |

Before testing the order, inspect the register balances. The expected result is:

| Product | Warehouse | Quantity balance |
|---|---|---:|
| SRG-BR-001 | A | 3 |
| SRG-BR-001 | B | 10 |

If the register shows only one aggregate 13, inspect its dimensions and the query you are using. The point of this lab is to retain the warehouse dimension all the way through the posting decision.

## 3. Introduce the deliberate defect

Make the CustomerOrder form default its header Warehouse to A.

In the document object's posting handler, implement the intentionally naive behaviour:

- loop over order lines;
- create one expense movement per line;
- copy the document header Warehouse into the movement;
- use the full line quantity;
- do not check available stock per warehouse.

In BSL terms, the movement must set:

- `ВидДвижения = ВидДвиженияНакопления.Расход`;
- `Номенклатура / Product` from the order line;
- `Склад / Warehouse` from the order header;
- `Количество / Quantity` from the order line.

Do not add a negative-stock guard yet. The purpose is to reproduce the defect.

Create and post an order for 5 units of SRG-BR-001 with Warehouse A selected.

**Expected broken result:**

| Warehouse | Before | Order movement | After |
|---|---:|---:|---:|
| A | 3 | -5 | -2 |
| B | 10 | 0 | 10 |

The total balance is still 8, but the system has created a negative balance in A and left B untouched. The order was not meaningfully allocated; it was merely posted against a default.

## 4. Debug from symptom to root cause

Do not start by editing the register or manually correcting the balance. Trace the data path:

1. **Form:** where is the header Warehouse populated? Is it a hard-coded default, user preference, or business rule?
2. **Document object:** locate the posting handler (`ОбработкаПроведения`).
3. **Query:** if the code checks stock, does it query balances by both Product and Warehouse? Is it accidentally summing all warehouses?
4. **Movement:** inspect the actual register record set. Which Warehouse reference was written?
5. **Balance:** compare the register's virtual table balances before and after posting.
6. **Identity:** verify that the product reference on the order line is the same product reference used in receipt movements; matching display names are not proof.

Your root-cause note should contain:

- exact metadata object and module;
- exact procedure/event;
- relevant query and parameters;
- observed movement values;
- expected movement values;
- why the current code made the decision it made.

A good diagnosis is evidence-backed and reproducible. “1C is buggy” is not a diagnosis.

## 5. Repair policy: split A-first

For this lab, the explicit rule is:

> Fulfil from A first. If A does not have enough, take the remainder from B. Reject the whole posting if total available stock is insufficient.

For an order of 5 with A = 3 and B = 10:

| Allocation | Quantity |
|---|---:|
| A | 3 |
| B | 2 |
| Total | 5 |

The repair should:

1. Aggregate repeated order lines by Product before checking availability, so two lines for the same product cannot each spend the same starting balance.
2. Read current balances for each requested Product across eligible warehouses.
3. Apply a deterministic priority (A before B).
4. Build allocation rows; do not infer fulfilment from a single order-header warehouse.
5. Check the total available quantity before writing any movements.
6. If stock is insufficient, reject the posting with a useful message and write **no partial movements**.
7. Write one expense movement per allocation row.
8. Persist the allocation rows on the document so an operator can explain the decision later.
9. Ensure reposting replaces/rebuilds movements instead of consuming stock twice.
10. Ensure unposting reverses the movements exactly once.

### Important production-grade concerns

A simple “read balance, then write expense” sequence can still oversell if two users post orders concurrently. The final implementation must use the platform's appropriate transaction/locking strategy for the register and re-check balances inside the protected posting operation. Research the exact 1C locking pattern for the platform version used in the lab; do not copy a guessed lock snippet into production.

Also decide how reservations differ from actual shipment. This starter lab models immediate stock consumption at order posting for simplicity. A real workflow may need separate reserved and shipped quantities, order states, warehouse picking and shipment documents.

## 6. Acceptance matrix

Run each test from a clean, known starting state. Verify both document movements and register balances.

| Test | Starting stock A/B | Order | Expected |
|---|---:|---:|---|
| Split happy path | 3 / 10 | 5 | A:3 + B:2 |
| Exact total | 3 / 10 | 13 | A:3 + B:10 |
| Insufficient total | 3 / 10 | 14 | Reject; no movements |
| Only B has stock | 0 / 10 | 5 | B:5 |
| Only A has stock | 5 / 0 | 5 | A:5 |
| Empty stock | 0 / 0 | 1 | Reject |
| Zero quantity | 3 / 10 | 0 | Reject validation |
| Negative quantity | 3 / 10 | -1 | Reject validation |
| Repost same order | 3 / 10 | 5 | No duplicate consumption |
| Unpost then repost | 3 / 10 | 5 | Restore, then consume once |
| Two concurrent orders | 3 / 10 | 8 + 8 | Combined committed quantity never exceeds 13 |

Also test multiple products, repeated product lines, inactive warehouses, fractional units if enabled, and changing warehouse priority.

## 7. Expose the repaired stock safely

Only after the internal 1C workflow is correct:

1. Publish the local infobase using the existing [demo setup](./1c-demo-setup.md).
2. Expose read-only stock balances via OData or a narrow HTTP service.
3. Return stable product and warehouse references, SKU, display names and quantities.
4. Query the balance per product and warehouse; do not flatten the warehouse dimension.
5. Add a TypeScript smoke test using the existing `lib/connectors/onec/client.ts`.
6. Keep credentials on the server. Never ship Basic-auth credentials to browser code.

The existing connector currently has a generic OData reader and a demo parts catalogue contract. The warehouse lab will require a new entity mapping / endpoint contract; do not assume the current `Catalog_Запчасти` response already exposes the accumulation register's balances.

## 8. AI-assisted configuration debugging

When the scenario works, export the configuration from a development infobase to XML (or use 1C:EDT project export). Keep the export in a separate Git branch.

Give an AI agent:

- configuration XML / metadata;
- relevant BSL modules;
- the incident brief and explicit split A-first rule;
- the seed data and acceptance matrix;
- reproduction steps and observed balances.

Ask it to map references and trace the posting path. Require exact object/module/procedure names and evidence. Have it propose a minimal patch and tests. Review the diff and import it into a **disposable test infobase** before running the acceptance matrix.

Never provide credentials, real customer records or production database dumps. Never let an agent apply a configuration patch directly to a live customer's infobase.

## Definition of done

- [ ] The broken setup reliably produces A = -2 and B = 10 for an order of 5.
- [ ] The root cause is documented with exact object/module/query/movement evidence.
- [ ] The repaired split A-first policy produces A = 0 and B = 8.
- [ ] Insufficient stock rejects the entire posting without partial movements.
- [ ] Reposting and unposting do not duplicate or lose stock.
- [ ] Concurrency testing cannot oversell the available balance.
- [ ] Read-only integration returns product + warehouse + quantity.
- [ ] An exported configuration can be inspected and reviewed in Git without secrets or customer data.
