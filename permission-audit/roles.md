# Temporary role definitions

D means Dharapuram. M means Madathukulam. Supervisor and admin grants mirror the seed. All remaining grants are explicit test assumptions. The wildcard and all-scope combination was assigned only to the fixture admin.

| Account | Scope | Branch | Grant string |
| --- | --- | --- | --- |
| SST Admin | all | None | Wildcard |
| PRO Manager | all | None | finance.view finance.create finance.export expenses.view payments.view exports.view finance.manage vehicles.view vehicles.create drivers.view trips.view trips.create trips.depart trips.confirm items.view lots.view orders.view requests.view ledger.view requests.approve requests.reject requests.prepare requests.dispatch lots.inward |
| Regional Commercial Manager | branch | D | branches.view branches.edit |
| Dharapuram Manager | branch | D | branches.view users.view users.edit |
| Madathukulam Manager | branch | M | branches.view users.view users.edit |
| Dharapuram Supervisor 1 | assigned | D | farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume |
| Dharapuram Supervisor 2 | assigned | D | farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume |
| Madathukulam Supervisor 1 | assigned | M | farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume |
| Madathukulam Supervisor 2 | assigned | M | farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume |
| Accounts User | branch | D | finance.view finance.create finance.export expenses.view payments.view exports.view |
| Transport User | all | None | vehicles.view vehicles.create drivers.view trips.view trips.create trips.depart trips.confirm |
| Feed User | all | None | items.view lots.view orders.view requests.view ledger.view requests.approve requests.reject requests.prepare requests.dispatch lots.inward |
| Medicine User | all | None | items.view lots.view orders.view requests.view ledger.view requests.approve requests.reject requests.prepare requests.dispatch lots.inward |