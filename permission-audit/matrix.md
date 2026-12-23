# SST permission checks

| Evidence | Checks | Pass | Fail | Not run |
| --- | --- | --- | --- | --- |
| Android API | 272 | 249 | 23 | 0 |
| Chrome UI | 76 | 66 | 10 | 0 |
| Runtime only | 348 | 315 | 33 | 0 |
| Static design checks | 15 | 4 | 11 | 0 |
| Unexecuted groups | 15 | 0 | 0 | 15 |
| Total | 378 | 319 | 44 | 15 |

Each row is one assertion. A Chrome pass establishes UI behavior only. All role configurations are test fixtures. HTTP 200 on an out-of-scope detail is a status failure even when the response contains no records.

| Role | Module | Action | Expected result | Actual result | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Anonymous | farms | Read without session | 401 | HTTP 401 | PASS | Android API |
| Invalid | me | Invalid session | 401 | HTTP 401 | PASS | Android API |
| Anonymous | finance | Financial view without session | 401 | HTTP 401 | PASS | Android API |
| Anonymous | activities | Post without session | 401 | HTTP 401 | PASS | Android API |
| SST Admin | branches | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | roles | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | users | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | categories | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | farms | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | activities | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | visits | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | suppliers | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | items | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | orders | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | lots | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | requests | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | vehicles | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | drivers | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | trips | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | expenses | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | payments | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | mappings | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | exports | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | ledger | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | history | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | settings | Read register | 200 | HTTP 200 | PASS | Android API |
| SST Admin | users | All temporary accounts | 13 | 13 | PASS | Android API |
| SST Admin | farms | All four farm assignments | 4 | 4 | PASS | Android API |
| SST Admin | finance | Both branch vouchers | 2 | 2 | PASS | Android API |
| SST Admin | settings | Configure setting | 200 | HTTP 200 | PASS | Android API |
| SST Admin | roles | Define scoped role | 200 | HTTP 200 | PASS | Android API |
| SST Admin | users | Manage PRO contact | 200 | HTTP 200 | PASS | Android API |
| SST Admin | users | Manage regional contact | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | finance | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | vehicles | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | drivers | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | trips | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | orders | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | items | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | lots | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | ledger | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | requests | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | expenses | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | exports | Read register | 200 | HTTP 200 | PASS | Android API |
| PRO Manager | farms | Restricted full register | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | roles | Restricted full register | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | users | Restricted full register | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | settings | Restricted full register | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | history | Restricted full register | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | branches | Create a branch | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | users | Manage regional contact | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | users | Manage supervisor | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | branches | Assigned branch only | D | D | PASS | Android API |
| Regional Commercial Manager | dashboard | Branch summary count | 1 | 1 | PASS | Android API |
| Regional Commercial Manager | branches | Update assigned contact | 200 | HTTP 200 | PASS | Android API |
| Regional Commercial Manager | branches | Update unassigned contact | 403 or 404 | HTTP 404 | PASS | Android API |
| Regional Commercial Manager | users | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | items | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | trips | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | farms | Edit a farm | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | branches | Own branch only | D | D | PASS | Android API |
| Dharapuram Manager | users | List own supervisors only | 2 | HTTP 403 | FAIL | Android API |
| Dharapuram Manager | users | Edit own supervisor contact | 200 | HTTP 403 | FAIL | Android API |
| Dharapuram Manager | users | Other branch supervisor contact | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | farms | Direct farm edits | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | users | Manage PRO | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | branches | Own branch only | M | M | PASS | Android API |
| Madathukulam Manager | users | List own supervisors only | 2 | HTTP 403 | FAIL | Android API |
| Madathukulam Manager | users | Edit own supervisor contact | 200 | HTTP 403 | FAIL | Android API |
| Madathukulam Manager | users | Other branch supervisor contact | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | farms | Direct farm edits | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | users | Manage PRO | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Manager | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | users | Create staff account | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | Exact assigned farm | D1 Orchard | D1 Orchard | PASS | Android API |
| Dharapuram Supervisor 1 | farms | Search excludes peer farm | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | Other branch filter | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | Peer supervisor filter | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | dashboard | Scoped farm count | 1 | 1 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | No peer object returned | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | No other branch object returned | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | Out-of-scope detail HTTP contract | 403 or 404 | HTTP 200 | FAIL | Android API |
| Dharapuram Supervisor 1 | activities | Log assigned visit activity | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 1 | activities | Finalize activity | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 1 | activities | Peer farm activity | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | Request Feed | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | Request Medicine | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | Only own farm requests | 2 | 2 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | No unrelated requests | 2 | 2 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | Approve own request | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | lots | Direct stock update | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | branches | Edit own branch | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | users | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | Exact assigned farm | D2 Orchard | D2 Orchard | PASS | Android API |
| Dharapuram Supervisor 2 | farms | Search excludes peer farm | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | Other branch filter | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | Peer supervisor filter | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 2 | dashboard | Scoped farm count | 1 | 1 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | No peer object returned | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | No other branch object returned | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 2 | farms | Out-of-scope detail HTTP contract | 403 or 404 | HTTP 200 | FAIL | Android API |
| Dharapuram Supervisor 2 | activities | Log assigned visit activity | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | activities | Finalize activity | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | activities | Peer farm activity | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | Request Feed | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | Request Medicine | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | Only own farm requests | 2 | 2 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | No unrelated requests | 2 | 2 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | Approve own request | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | lots | Direct stock update | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | branches | Edit own branch | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | users | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 2 | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | Exact assigned farm | M1 Orchard | M1 Orchard | PASS | Android API |
| Madathukulam Supervisor 1 | farms | Search excludes peer farm | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | Other branch filter | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | Peer supervisor filter | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 1 | dashboard | Scoped farm count | 1 | 1 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | No peer object returned | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | No other branch object returned | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 1 | farms | Out-of-scope detail HTTP contract | 403 or 404 | HTTP 200 | FAIL | Android API |
| Madathukulam Supervisor 1 | activities | Log assigned visit activity | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 1 | activities | Finalize activity | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 1 | activities | Peer farm activity | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | Request Feed | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | Request Medicine | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | Only own farm requests | 2 | 2 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | No unrelated requests | 2 | 2 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | Approve own request | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | lots | Direct stock update | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | branches | Edit own branch | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | users | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | Exact assigned farm | M2 Orchard | M2 Orchard | PASS | Android API |
| Madathukulam Supervisor 2 | farms | Search excludes peer farm | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | Other branch filter | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | Peer supervisor filter | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 2 | dashboard | Scoped farm count | 1 | 1 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | No peer object returned | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | No other branch object returned | 0 | 0 | PASS | Android API |
| Madathukulam Supervisor 2 | farms | Out-of-scope detail HTTP contract | 403 or 404 | HTTP 200 | FAIL | Android API |
| Madathukulam Supervisor 2 | activities | Log assigned visit activity | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 2 | activities | Finalize activity | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 2 | activities | Peer farm activity | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | Request Feed | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | Request Medicine | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | Only own farm requests | 2 | 2 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | No unrelated requests | 2 | 2 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | Approve own request | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | lots | Direct stock update | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | branches | Edit own branch | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | finance | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | roles | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | users | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 2 | settings | Restricted register | 403 or 404 | HTTP 403 | PASS | Android API |
| Feed User | items | Own department entries | 1 | 1 | PASS | Android API |
| Feed User | items | Exclude other department | 0 unrelated | 1 unrelated | FAIL | Android API |
| Feed User | lots | Own department entries | 2 | 2 | PASS | Android API |
| Feed User | lots | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Feed User | orders | Own department entries | 2 | 2 | PASS | Android API |
| Feed User | orders | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Feed User | requests | Own department entries | 4 | 4 | PASS | Android API |
| Feed User | requests | Exclude other department | 0 unrelated | 4 unrelated | FAIL | Android API |
| Feed User | ledger | Own department entries | 2 | 2 | PASS | Android API |
| Feed User | ledger | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Feed User | dashboard | Department batch count | 2 | 4 | FAIL | Android API |
| Feed User | finance | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Feed User | vehicles | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Feed User | roles | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Feed User | users | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Medicine User | items | Own department entries | 1 | 1 | PASS | Android API |
| Medicine User | items | Exclude other department | 0 unrelated | 1 unrelated | FAIL | Android API |
| Medicine User | lots | Own department entries | 2 | 2 | PASS | Android API |
| Medicine User | lots | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Medicine User | orders | Own department entries | 2 | 2 | PASS | Android API |
| Medicine User | orders | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Medicine User | requests | Own department entries | 4 | 4 | PASS | Android API |
| Medicine User | requests | Exclude other department | 0 unrelated | 4 unrelated | FAIL | Android API |
| Medicine User | ledger | Own department entries | 2 | 2 | PASS | Android API |
| Medicine User | ledger | Exclude other department | 0 unrelated | 2 unrelated | FAIL | Android API |
| Medicine User | dashboard | Department batch count | 2 | 4 | FAIL | Android API |
| Medicine User | finance | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Medicine User | vehicles | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Medicine User | roles | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Medicine User | users | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Feed User | requests | approve D1 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | prepare D1 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | dispatch D1 Feed | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 1 | requests | Confirm assigned delivery | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | approve D2 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | prepare D2 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | dispatch D2 Feed | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | requests | Confirm assigned delivery | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | approve M1 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | prepare M1 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | dispatch M1 Feed | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 1 | requests | Confirm assigned delivery | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | approve M2 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | prepare M2 Feed | 200 | HTTP 200 | PASS | Android API |
| Feed User | requests | dispatch M2 Feed | 200 | HTTP 200 | PASS | Android API |
| Madathukulam Supervisor 2 | requests | Confirm assigned delivery | 200 | HTTP 200 | PASS | Android API |
| Medicine User | requests | Approve Medicine | 200 | HTTP 200 | PASS | Android API |
| Regional Commercial Manager | branches | Unassigned name search | 0 | 0 | PASS | Android API |
| Dharapuram Supervisor 1 | visits | Page 1 exact count and assignment | 100 | 100 | PASS | Android API |
| Dharapuram Supervisor 1 | visits | Page 2 exact count and assignment | 3 | 3 | PASS | Android API |
| Dharapuram Supervisor 1 | dashboard | Visit count across both pages | 103 | 103 | PASS | Android API |
| Madathukulam Supervisor 1 | visits | Page 1 exact count and assignment | 100 | 100 | PASS | Android API |
| Madathukulam Supervisor 1 | visits | Page 2 exact count and assignment | 3 | 3 | PASS | Android API |
| Madathukulam Supervisor 1 | dashboard | Visit count across both pages | 103 | 103 | PASS | Android API |
| Dharapuram Supervisor 1 | finance | No finance file permission | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | finance | No finance export permission | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Manager | finance | No financial transaction permission | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | users | Manage assigned supervisor directly | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | users | Delete assigned supervisor | 403 or 404 | HTTP 403 | PASS | Android API |
| Regional Commercial Manager | requests | Department approval | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | settings | Configure organization | 403 or 404 | HTTP 403 | PASS | Android API |
| PRO Manager | roles | Configure role | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | vehicles | Read register | 200 | HTTP 200 | PASS | Android API |
| Transport User | drivers | Read register | 200 | HTTP 200 | PASS | Android API |
| Transport User | trips | Read register | 200 | HTTP 200 | PASS | Android API |
| Transport User | vehicles | Register vehicle | 200 | HTTP 200 | PASS | Android API |
| Transport User | finance | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | users | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | items | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | lots | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | expenses | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Transport User | farms | Other department or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | finance | Only assigned vouchers | D | D | PASS | Android API |
| Accounts User | finance | Scoped farm options | 2 | 2 | PASS | Android API |
| Accounts User | finance | Scoped operational expense sources | 1 | 1 | PASS | Android API |
| Accounts User | finance?branch=b75473e5-7baa-4a71-8387-dfd2204a6b5a | Other branch financial filter | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | finance | Read authorized voucher file | 200 | HTTP 200 | PASS | Android API |
| Accounts User | finance | Other branch voucher file | 403 or 404 | HTTP 404 | PASS | Android API |
| Accounts User | finance | Other branch voucher export | 403 or 404 | HTTP 404 | PASS | Android API |
| Accounts User | finance | Global financial setup | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | finance | Create draft for assigned branch | 200 | HTTP 200 | PASS | Android API |
| Accounts User | finance | Create outside branch | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | vehicles | Unrelated or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | items | Unrelated or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | roles | Unrelated or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Accounts User | users | Unrelated or admin register | 403 or 404 | HTTP 403 | PASS | Android API |
| Dharapuram Supervisor 1 | farms | PUT unsupported method status | 403 or 404 or 405 | HTTP 422 | FAIL | Android API |
| Dharapuram Supervisor 1 | farms | PATCH unsupported method status | 403 or 404 or 405 | HTTP 422 | FAIL | Android API |
| Dharapuram Supervisor 1 | farms | DELETE unsupported method status | 403 or 404 or 405 | HTTP 422 | FAIL | Android API |
| Regional Commercial Manager | branches | Changed branch reflected in active session | M | M | PASS | Android API |
| Regional Commercial Manager | branches | Permission removed on role change | 403 or 404 | HTTP 403 | PASS | Android API |
| Madathukulam Supervisor 1 | me | Inactive account | 401 | HTTP 401 | PASS | Android API |
| Madathukulam Supervisor 2 | me | Expired session | 401 | HTTP 401 | PASS | Android API |
| Dharapuram Supervisor 2 | auth | Sign out | 200 | HTTP 200 | PASS | Android API |
| Dharapuram Supervisor 2 | me | Session after logout | 401 | HTTP 401 | PASS | Android API |
| SST Admin | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| SST Admin | Requests | approve buttons on eligible pending requests | 8 | 8 | PASS | Chrome UI only |
| SST Admin | Requests | reject buttons on eligible pending requests | 8 | 8 | PASS | Chrome UI only |
| SST Admin | Navigation | Sidebar vs configured views | home, finance, branches, roles, users, categories, farms, activities, visits, suppliers, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, mappings, exports, ledger, history, settings | home, finance, branches, roles, users, categories, farms, activities, visits, suppliers, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, mappings, exports, ledger, history, settings | PASS | Chrome UI only |
| SST Admin | Overview | Cards vs configured generic views | branches, roles, users, categories, farms, activities, visits, suppliers, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, mappings, exports, ledger, history, settings | branches, roles, users, categories, farms, activities, visits, suppliers, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, mappings, exports, ledger, history, settings | PASS | Chrome UI only |
| SST Admin | Branches | Add record | Visible | Visible | PASS | Chrome UI only |
| SST Admin | Branches | Management menu | edit,delete,archive | edit,delete,archive | PASS | Chrome UI only |
| PRO Manager | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| PRO Manager | Requests | approve buttons on eligible pending requests | 8 | 8 | PASS | Chrome UI only |
| PRO Manager | Requests | reject buttons on eligible pending requests | 8 | 8 | PASS | Chrome UI only |
| PRO Manager | Navigation | Sidebar vs configured views | home, finance, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, exports, ledger | home, finance, items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, exports, ledger | PASS | Chrome UI only |
| PRO Manager | Overview | Cards vs configured generic views | items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, exports, ledger | items, orders, lots, requests, vehicles, drivers, trips, expenses, payments, exports, ledger | PASS | Chrome UI only |
| PRO Manager | Finance | Report buttons | Excel and PDF | Excel and PDF | PASS | Chrome UI only |
| PRO Manager | Finance | Export approved Day Book | XLSX download | Day Book.xlsx | PASS | Chrome UI only |
| Regional Commercial Manager | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Regional Commercial Manager | Navigation | Sidebar vs configured views | home, branches | home, branches | PASS | Chrome UI only |
| Regional Commercial Manager | Overview | Cards vs configured generic views | branches | branches | PASS | Chrome UI only |
| Regional Commercial Manager | Branches | Add record | Hidden | Hidden | PASS | Chrome UI only |
| Regional Commercial Manager | Branches | Management menu | edit | edit | PASS | Chrome UI only |
| Dharapuram Manager | Overview | Dashboard data loading | No error | Permission denied | FAIL | Chrome UI only |
| Dharapuram Manager | Navigation | Sidebar vs configured views | home, branches, users | home, branches, users | PASS | Chrome UI only |
| Dharapuram Manager | Overview | Cards vs configured generic views | branches, users | branches, users | PASS | Chrome UI only |
| Dharapuram Manager | Supervisors | Open supervisor list | 2 own supervisors | 0 rows | FAIL | Chrome UI only |
| Madathukulam Manager | Overview | Dashboard data loading | No error | Permission denied | FAIL | Chrome UI only |
| Madathukulam Manager | Navigation | Sidebar vs configured views | home, branches, users | home, branches, users | PASS | Chrome UI only |
| Madathukulam Manager | Overview | Cards vs configured generic views | branches, users | branches, users | PASS | Chrome UI only |
| Madathukulam Manager | Supervisors | Open supervisor list | 2 own supervisors | 0 rows | FAIL | Chrome UI only |
| Dharapuram Supervisor 1 | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Requests | approve buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Requests | reject buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Navigation | Sidebar vs configured views | home, categories, farms, activities, visits, items, requests | home, categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Overview | Cards vs configured generic views | categories, farms, activities, visits, items, requests | categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Requests | Farm choices | D1 Orchard | D1 Orchard | PASS | Chrome UI only |
| Dharapuram Supervisor 1 | Farms | Master controls | Hidden | 0 visible | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Requests | approve buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Requests | reject buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Navigation | Sidebar vs configured views | home, categories, farms, activities, visits, items, requests | home, categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Overview | Cards vs configured generic views | categories, farms, activities, visits, items, requests | categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Requests | Farm choices | D2 Orchard | D2 Orchard | PASS | Chrome UI only |
| Dharapuram Supervisor 2 | Farms | Master controls | Hidden | 0 visible | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Requests | approve buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Requests | reject buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Navigation | Sidebar vs configured views | home, categories, farms, activities, visits, items, requests | home, categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Overview | Cards vs configured generic views | categories, farms, activities, visits, items, requests | categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Requests | Farm choices | M1 Orchard | M1 Orchard | PASS | Chrome UI only |
| Madathukulam Supervisor 1 | Farms | Master controls | Hidden | 0 visible | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Requests | approve buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Requests | reject buttons on eligible pending requests | 0 | 0 | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Navigation | Sidebar vs configured views | home, categories, farms, activities, visits, items, requests | home, categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Overview | Cards vs configured generic views | categories, farms, activities, visits, items, requests | categories, farms, activities, visits, items, requests | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Requests | Farm choices | M2 Orchard | M2 Orchard | PASS | Chrome UI only |
| Madathukulam Supervisor 2 | Farms | Master controls | Hidden | 0 visible | PASS | Chrome UI only |
| Accounts User | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Accounts User | Navigation | Sidebar vs configured views | home, finance, expenses, payments, exports | home, finance, expenses, payments, exports | PASS | Chrome UI only |
| Accounts User | Overview | Cards vs configured generic views | expenses, payments, exports | expenses, payments, exports | PASS | Chrome UI only |
| Accounts User | Finance | Report buttons | Excel and PDF | Excel and PDF | PASS | Chrome UI only |
| Accounts User | Finance | Export approved Day Book | XLSX download | Day Book.xlsx | PASS | Chrome UI only |
| Transport User | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Transport User | Navigation | Sidebar vs configured views | home, vehicles, drivers, trips | home, vehicles, drivers, trips | PASS | Chrome UI only |
| Transport User | Overview | Cards vs configured generic views | vehicles, drivers, trips | vehicles, drivers, trips | PASS | Chrome UI only |
| Transport User | Vehicles | Create button | Visible | 1 visible | PASS | Chrome UI only |
| Feed User | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Feed User | Requests | approve buttons on eligible pending requests | 4 | 8 | FAIL | Chrome UI only |
| Feed User | Requests | reject buttons on eligible pending requests | 4 | 8 | FAIL | Chrome UI only |
| Feed User | Navigation | Sidebar vs configured views | home, items, orders, lots, requests, ledger | home, items, orders, lots, requests, ledger | PASS | Chrome UI only |
| Feed User | Overview | Cards vs configured generic views | items, orders, lots, requests, ledger | items, orders, lots, requests, ledger | PASS | Chrome UI only |
| Feed User | Items | Department-specific catalogue | 1 own kind | 2 items | FAIL | Chrome UI only |
| Medicine User | Overview | Dashboard data loading | No error | No error | PASS | Chrome UI only |
| Medicine User | Requests | approve buttons on eligible pending requests | 4 | 8 | FAIL | Chrome UI only |
| Medicine User | Requests | reject buttons on eligible pending requests | 4 | 8 | FAIL | Chrome UI only |
| Medicine User | Navigation | Sidebar vs configured views | home, items, orders, lots, requests, ledger | home, items, orders, lots, requests, ledger | PASS | Chrome UI only |
| Medicine User | Overview | Cards vs configured generic views | items, orders, lots, requests, ledger | items, orders, lots, requests, ledger | PASS | Chrome UI only |
| Medicine User | Items | Department-specific catalogue | 1 own kind | 2 items | FAIL | Chrome UI only |
| SST Admin | Administration | Exclusivity of full permissions | One designated admin role | Wildcard grant is not bound to a unique protected role | FAIL | Source review |
| SST Admin | Role assignments | Manage existing permission sets | Change grants on existing role | Only role name is editable | FAIL | Source review |
| SST Admin | Assignments | Reassign existing staff and farms | Manage links with history | User edit only phone, farm edit excludes assignment fields | FAIL | Source review |
| PRO Manager | Departments | Represent assigned department membership | Database assignments | No department membership relation | FAIL | Source review |
| Regional Commercial Manager | Branches | Represent a subset of multiple branches | One manager to many branches | One branch or global scope only | FAIL | Source review |
| Regional Commercial Manager | Dashboard | Branch performance without farm CRUD | Branch-level monitoring | Branch view alone supplies a branch count, no dedicated performance summary | FAIL | Source review |
| Branch Manager | Supervisor delegation | Target own supervisors by role and branch | Scoped staff management | No delegated supervisor capability | FAIL | Source review |
| Supervisor | Farm assignments | Validate branch and supervisor role at assignment | Consistent role and branch | Farm foreign key points to a user, no same-branch supervisor constraint | FAIL | Source review |
| Supervisor | Material requests | Ensure maker and approver differ | Independent of combined grants | No maker check in material state transition | FAIL | Source review |
| Accounts User | Vouchers | Independent approval | Different maker and checker | Stage, maker and checker conditions in finance.ts and migration 002 | PASS | Source review |
| All users | Authentication | Recheck current role and account | Server DB lookup | Protected session query joins user and role on each request | PASS | Source review |
| All users | Record forms | Allowlist create and edit fields | Server-side allowlists | Generic create and edit iterate declared keys only | PASS | Source review |
| All users | Schema | Configured sample branch names do not drive scope | Database IDs | Scope compares account and branch IDs | PASS | Source review |
| All users | Reports | Server permission for generating financial report files | Separate export control | Excel and print generated locally from visible data, no server export decision | FAIL | Source review |
| All users | API documentation | Document session requirement for /me | Protected operation | Contract lists no security, implementation requires session | FAIL | Source review |
| All roles | Deployment | Actual configured grants and membership | Verify | No production accounts or data accessed | NOT RUN | Scope |
| All roles | PostgreSQL | Standalone production service grants and RLS behavior | Verify | Embedded PostgreSQL used | NOT RUN | Scope |
| All roles | Android | Native application navigation and device storage | Verify | No Android client in this workspace | NOT RUN | Scope |
| All roles | Notifications | Notification and read-state scopes | Verify | No notification workflow exposed | NOT RUN | Scope |
| All roles | Profile | Profile settings and self-service authorization | Verify | No dedicated profile page | NOT RUN | Scope |
| All roles | Navigation | Per-page direct URL guards | Verify | Pages use internal tab state, no distinct page URLs | NOT RUN | Scope |
| Regional Commercial Manager | Branches | Multiple assigned branches with another excluded | Verify | Assignment model lacks a branch set | NOT RUN | Scope |
| PRO Manager | Departments | Reduce to fewer than four departments dynamically | Verify | No department assignment model | NOT RUN | Scope |
| All roles | Input integrity | Active role ID, permission and hidden-field tampering tests | Verify | Field allowlists reviewed only | NOT RUN | Scope |
| All roles | Security testing | Adversarial privilege escalation and bypass attempts | Verify | Excluded from functional conformance review | NOT RUN | Scope |
| Accounts User | Tally | Live workstation and company boundary | Verify | External Tally disabled | NOT RUN | Scope |
| All roles | API | All operation by role combinations and concurrent permission changes | Verify | Sampled role checks and static route inventory only | NOT RUN | Scope |
| All roles | Attachments | Non-voucher attachment isolation | Verify | No general attachment route | NOT RUN | Scope |
| All roles | Reports | Unauthorized local spreadsheet and print generation | Verify | No server report-download endpoint | NOT RUN | Scope |
| All roles | Sessions | Full refresh, recovery, MFA and device-revocation matrix | Verify | Login, active session, expiry and logout sampled only | NOT RUN | Scope |