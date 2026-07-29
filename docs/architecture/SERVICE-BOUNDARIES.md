# Service boundaries

The allowed runtime graph is:

```text
Web client -> API -> CMS -> PostgreSQL
Web server ----------> CMS
apps/* -> contracts
CMS/contracts -> schema
```

Only CMS initializes Payload, imports generated Payload documents, or accesses PostgreSQL. API owns public sessions and providers. Web owns rendering, URL state, interaction, and cache policy. Contracts contain validation and transport definitions only. Schema contains canonical entity field definitions only.

Public server reads may call CMS. Personalized reads and every browser command go through API. CMS recalculates authorization, prices, stock, discounts, and allowed state transitions.
