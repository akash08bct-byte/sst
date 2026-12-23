# Route review

Paths relative to /api/v1. Static gate mapping for 170 operations. 49 were called by the dedicated API suite. Status counts include setup calls. They exclude browser traffic and baseline regression. Gate labels describe implemented checks, not proof of complete isolation. Every generic permission admits the wildcard. Scope is not uniformly applied to referenced objects.

| Operation | Gate | In contract | API suite HTTP counts |
| --- | --- | --- | --- |
| GET /branches | branches.view / row scope | Yes | 200 x 6, 403 x 1 |
| POST /branches | branches.create / create validation | Yes | 403 x 1 |
| GET /branches/{id} | branches.view / row scope | Yes | Source only |
| POST /branches/{id}/edit | branches.edit / row scope | Yes | 200 x 1, 403 x 4, 404 x 1 |
| POST /branches/{id}/delete | branches.delete / row scope | Yes | Source only |
| POST /branches/{id}/archive | branches.archive / row scope | Yes | Source only |
| GET /roles | Wildcard only / row scope | Yes | 200 x 1, 403 x 11 |
| POST /roles | Wildcard only / create validation | Yes | 200 x 1, 403 x 1 |
| GET /roles/{id} | Wildcard only / row scope | Yes | Source only |
| POST /roles/{id}/edit | Wildcard only / row scope | Yes | Source only |
| POST /roles/{id}/delete | Wildcard only / row scope | Yes | Source only |
| POST /roles/{id}/archive | Wildcard only / row scope | Yes | Source only |
| GET /users | Wildcard only / row scope | Yes | 200 x 2, 403 x 12 |
| POST /users | Wildcard only / create validation | Yes | 403 x 8 |
| GET /users/{id} | Wildcard only / row scope | Yes | Source only |
| POST /users/{id}/edit | Wildcard only / row scope | Yes | 200 x 2, 403 x 9 |
| POST /users/{id}/delete | Wildcard only / row scope | Yes | 403 x 1 |
| POST /users/{id}/archive | Wildcard only / row scope | Yes | Source only |
| POST /users/{id}/disable | Wildcard only / row scope | Yes | Source only |
| POST /users/{id}/enable | Wildcard only / row scope | Yes | Source only |
| POST /users/{id}/reset | Wildcard only / row scope | Yes | Source only |
| GET /categories | categories.view / row scope | Yes | 200 x 1 |
| POST /categories | categories.create / create validation | Yes | Source only |
| GET /categories/{id} | categories.view / row scope | Yes | Source only |
| POST /categories/{id}/edit | categories.edit / row scope | Yes | Source only |
| POST /categories/{id}/delete | categories.delete / row scope | Yes | Source only |
| POST /categories/{id}/archive | categories.archive / row scope | Yes | Source only |
| GET /farms | farms.view / row scope | Yes | 200 x 18, 401 x 1, 403 x 2 |
| POST /farms | farms.create / create validation | Yes | Source only |
| GET /farms/{id} | farms.view / row scope | Yes | 200 x 12 |
| POST /farms/{id}/edit | farms.edit / row scope | Yes | 403 x 3 |
| POST /farms/{id}/delete | farms.delete / row scope | Yes | Source only |
| POST /farms/{id}/archive | farms.archive / row scope | Yes | Source only |
| GET /activities | activities.view / row scope | Yes | 200 x 1 |
| POST /activities | activities.create / create validation | Yes | 200 x 4, 401 x 1, 403 x 4 |
| GET /activities/{id} | activities.view / row scope | Yes | Source only |
| POST /activities/{id}/edit | activities.edit / row scope | Yes | Source only |
| POST /activities/{id}/delete | activities.delete / row scope | Yes | Source only |
| POST /activities/{id}/archive | activities.archive / row scope | Yes | Source only |
| POST /activities/{id}/submit | activities.submit / row scope | Yes | 200 x 4 |
| GET /visits | visits.view / row scope | Yes | 200 x 5 |
| POST /visits | visits.create / create validation | Yes | Source only |
| GET /visits/{id} | visits.view / row scope | Yes | Source only |
| POST /visits/{id}/edit | visits.edit / row scope | Yes | Source only |
| POST /visits/{id}/delete | visits.delete / row scope | Yes | Source only |
| POST /visits/{id}/archive | visits.archive / row scope | Yes | Source only |
| GET /suppliers | suppliers.view / row scope | Yes | 200 x 1 |
| POST /suppliers | suppliers.create / create validation | Yes | Source only |
| GET /suppliers/{id} | suppliers.view / row scope | Yes | Source only |
| POST /suppliers/{id}/edit | suppliers.edit / row scope | Yes | Source only |
| POST /suppliers/{id}/delete | suppliers.delete / row scope | Yes | Source only |
| POST /suppliers/{id}/archive | suppliers.archive / row scope | Yes | Source only |
| GET /items | items.view / row scope | Yes | 200 x 4, 403 x 3 |
| POST /items | items.create / create validation | Yes | Source only |
| GET /items/{id} | items.view / row scope | Yes | Source only |
| POST /items/{id}/edit | items.edit / row scope | Yes | Source only |
| POST /items/{id}/delete | items.delete / row scope | Yes | Source only |
| POST /items/{id}/archive | items.archive / row scope | Yes | Source only |
| GET /orders | orders.view / row scope | Yes | 200 x 4 |
| POST /orders | orders.create / create validation | Yes | Source only |
| GET /orders/{id} | orders.view / row scope | Yes | Source only |
| POST /orders/{id}/edit | orders.edit / row scope | Yes | Source only |
| POST /orders/{id}/delete | orders.delete / row scope | Yes | Source only |
| POST /orders/{id}/archive | orders.archive / row scope | Yes | Source only |
| POST /orders/{id}/receive | orders.receive / row scope | Yes | Source only |
| GET /lots | lots.view / row scope | Yes | 200 x 4, 403 x 1 |
| POST /lots | lots.create / create validation | Yes | Source only |
| GET /lots/{id} | lots.view / row scope | Yes | Source only |
| POST /lots/{id}/inward | lots.inward / row scope | Yes | 403 x 4 |
| POST /lots/{id}/damage | lots.damage / row scope | Yes | Source only |
| GET /requests | requests.view / row scope | Yes | 200 x 12 |
| POST /requests | requests.create / create validation | Yes | 200 x 8 |
| GET /requests/{id} | requests.view / row scope | Yes | Source only |
| POST /requests/{id}/edit | requests.edit / row scope | Yes | Source only |
| POST /requests/{id}/delete | requests.delete / row scope | Yes | Source only |
| POST /requests/{id}/archive | requests.archive / row scope | Yes | Source only |
| POST /requests/{id}/approve | requests.approve / row scope | Yes | 200 x 5, 403 x 5 |
| POST /requests/{id}/reject | requests.reject / row scope | Yes | Source only |
| POST /requests/{id}/cancel | requests.cancel / row scope | Yes | Source only |
| POST /requests/{id}/prepare | requests.prepare / row scope | Yes | 200 x 4 |
| POST /requests/{id}/dispatch | requests.dispatch / row scope | Yes | 200 x 4 |
| POST /requests/{id}/deliver | requests.deliver / row scope | Yes | 200 x 4 |
| POST /requests/{id}/return | requests.return / row scope | Yes | Source only |
| POST /requests/{id}/consume | requests.consume / row scope | Yes | Source only |
| GET /vehicles | vehicles.view / row scope | Yes | 200 x 3, 403 x 3 |
| POST /vehicles | vehicles.create / create validation | Yes | 200 x 1 |
| GET /vehicles/{id} | vehicles.view / row scope | Yes | Source only |
| POST /vehicles/{id}/edit | vehicles.edit / row scope | Yes | Source only |
| POST /vehicles/{id}/delete | vehicles.delete / row scope | Yes | Source only |
| POST /vehicles/{id}/archive | vehicles.archive / row scope | Yes | Source only |
| GET /drivers | drivers.view / row scope | Yes | 200 x 3 |
| POST /drivers | drivers.create / create validation | Yes | Source only |
| GET /drivers/{id} | drivers.view / row scope | Yes | Source only |
| POST /drivers/{id}/edit | drivers.edit / row scope | Yes | Source only |
| POST /drivers/{id}/delete | drivers.delete / row scope | Yes | Source only |
| POST /drivers/{id}/archive | drivers.archive / row scope | Yes | Source only |
| GET /trips | trips.view / row scope | Yes | 200 x 3, 403 x 1 |
| POST /trips | trips.create / create validation | Yes | Source only |
| GET /trips/{id} | trips.view / row scope | Yes | Source only |
| POST /trips/{id}/edit | trips.edit / row scope | Yes | Source only |
| POST /trips/{id}/delete | trips.delete / row scope | Yes | Source only |
| POST /trips/{id}/archive | trips.archive / row scope | Yes | Source only |
| POST /trips/{id}/depart | trips.depart / row scope | Yes | Source only |
| POST /trips/{id}/confirm | trips.confirm / row scope | Yes | Source only |
| GET /expenses | expenses.view / row scope | Yes | 200 x 2, 403 x 1 |
| POST /expenses | expenses.create / create validation | Yes | Source only |
| GET /expenses/{id} | expenses.view / row scope | Yes | Source only |
| POST /expenses/{id}/edit | expenses.edit / row scope | Yes | Source only |
| POST /expenses/{id}/delete | expenses.delete / row scope | Yes | Source only |
| POST /expenses/{id}/archive | expenses.archive / row scope | Yes | Source only |
| POST /expenses/{id}/approve | expenses.approve / row scope | Yes | Source only |
| POST /expenses/{id}/reject | expenses.reject / row scope | Yes | Source only |
| POST /expenses/{id}/reverse | expenses.reverse / row scope | Yes | Source only |
| POST /expenses/{id}/export | expenses.export / row scope | Yes | Source only |
| GET /payments | payments.view / row scope | Yes | 200 x 1 |
| POST /payments | payments.create / create validation | Yes | Source only |
| GET /payments/{id} | payments.view / row scope | Yes | Source only |
| GET /mappings | mappings.view / row scope | Yes | 200 x 1 |
| POST /mappings | mappings.create / create validation | Yes | Source only |
| GET /mappings/{id} | mappings.view / row scope | Yes | Source only |
| POST /mappings/{id}/edit | mappings.edit / row scope | Yes | Source only |
| POST /mappings/{id}/delete | mappings.delete / row scope | Yes | Source only |
| POST /mappings/{id}/archive | mappings.archive / row scope | Yes | Source only |
| GET /exports | exports.view / row scope | Yes | 200 x 2 |
| GET /exports/{id} | exports.view / row scope | Yes | Source only |
| POST /exports/{id}/reconcile | exports.reconcile / row scope | Yes | Source only |
| POST /exports/{id}/fail | exports.fail / row scope | Yes | Source only |
| POST /exports/{id}/retry | exports.retry / row scope | Yes | Source only |
| GET /ledger | ledger.view / row scope | Yes | 200 x 4 |
| GET /ledger/{id} | ledger.view / row scope | Yes | Source only |
| GET /history | Wildcard only / row scope | Yes | 200 x 1, 403 x 1 |
| GET /history/{id} | Wildcard only / row scope | Yes | Source only |
| GET /settings | Wildcard only / row scope | Yes | 200 x 1, 403 x 8 |
| POST /settings | Wildcard only / create validation | Yes | 200 x 1, 403 x 1 |
| GET /settings/{id} | Wildcard only / row scope | Yes | Source only |
| POST /settings/{id}/edit | Wildcard only / row scope | Yes | Source only |
| POST /settings/{id}/delete | Wildcard only / row scope | Yes | Source only |
| POST /settings/{id}/archive | Wildcard only / row scope | Yes | Source only |
| GET /finance | finance.view + global/branch scope, view | Yes | 200 x 5, 401 x 1, 403 x 11 |
| POST /finance/company | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/period | finance.view + global/branch scope, manage + global | Yes | 403 x 1 |
| POST /finance/lock | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/account | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/centre | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/map | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/create | finance.view + global/branch scope, create | Yes | 200 x 1, 403 x 2 |
| POST /finance/reverse | finance.view + global/branch scope, reverse | Yes | Source only |
| POST /finance/submit | finance.view + global/branch scope, create | Yes | Source only |
| POST /finance/approve | finance.view + global/branch scope, approve | Yes | Source only |
| POST /finance/reject | finance.view + global/branch scope, approve | Yes | Source only |
| POST /finance/clear | finance.view + global/branch scope, reconcile | Yes | Source only |
| POST /finance/confirm | finance.view + global/branch scope, reconcile | Yes | Source only |
| POST /finance/reconcile | finance.view + global/branch scope, reconcile | Yes | Source only |
| POST /finance/fail | finance.view + global/branch scope, reconcile | Yes | Source only |
| POST /finance/retry | finance.view + global/branch scope, export + reconcile | Yes | Source only |
| POST /finance/export | finance.view + global/branch scope, export | Yes | 403 x 1, 404 x 1 |
| POST /finance/queue | finance.view + global/branch scope, export | Yes | Source only |
| POST /finance/file | finance.view + global/branch scope, view | Yes | 200 x 1, 403 x 1, 404 x 1 |
| POST /finance/register | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/revoke | finance.view + global/branch scope, manage + global | Yes | Source only |
| POST /finance/masters | finance.view + global/branch scope, export + global | Yes | Source only |
| POST /tutorial | Current account | Yes | Source only |
| GET /me | Current account | Yes | 401 x 4 |
| POST /auth/login | Credentials, MFA if enabled | Yes | 200 x 14 |
| POST /auth/logout | Current session | Yes | 200 x 1 |
| POST /auth/refresh | Refresh credential | Yes | Source only |
| POST /auth/recover | Recovery token | Yes | Source only |
| GET /dashboard | Visible modules and record scope | No | 200 x 9 |
| POST /finance/connector | connector token + enable flag | No | Source only |
| GET /openapi.json | Public schema | No | Source only |