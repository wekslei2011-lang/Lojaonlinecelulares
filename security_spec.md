# Security Specification — VoltHub Eletrônicos (Firestore)

## Data Invariants
1. Somente a conta Google verificada `wekslei8@gmail.com` (`request.auth.token.email == 'wekslei8@gmail.com' && request.auth.token.email_verified == true`) possui permissão administrativa (`isAdmin()`).
2. Visitantes da vitrine só podem ler documentos públicos (`is_published == true` em `products`, `is_active == true` em `categories`/`banners`, `status == 'approved'` em `reviews`, e apenas `published_visual`, `whatsapp`, `general` em `store_settings`).
3. Rascunhos visuais (`draft_visual`), histórico de versões (`visual_history`), eventos brutos de analytics (`analytics_events`) e logs de auditoria (`admin_audit_logs`) são restritos ao administrador.
4. Avaliações públicas (`reviews`) só podem ser criadas com `status == 'pending'`, `admin_reply == ''`, `rating` entre 1 e 5 e vínculo a um produto existente em `/products/{productId}`.
5. Todos os documentos exigem `isValidId`, validação de chaves (`hasAll` + `hasOnly`), validação de tipo e limites de tamanho de strings e listas, além de `request.time` em `created_at` e `updated_at`.

## Dirty Dozen Payloads (Devem Retornar PERMISSION_DENIED)
1. Usuário anônimo tentando criar produto em `/products/p1` -> NEGADO (`isAdmin()` falso).
2. Outro Gmail autenticado (`outro@gmail.com`) tentando atualizar `/store_settings/whatsapp` -> NEGADO (`email != 'wekslei8@gmail.com'`).
3. Conta com `email == 'wekslei8@gmail.com'` mas `email_verified == false` tentando acessar `/admin_audit_logs` -> NEGADO.
4. Visitante tentando listar `/products` sem filtro `is_published == true` -> NEGADO pelo Query Enforcer.
5. Visitante tentando ler `/store_settings/draft_visual` -> NEGADO.
6. Visitante criando avaliação em `/reviews/r1` já com `status: 'approved'` -> NEGADO (`status` deve ser `'pending'`).
7. Visitante criando avaliação em `/reviews/r1` com `admin_reply: 'Falsa resposta'` -> NEGADO.
8. Visitante criando avaliação para `product_id` inexistente -> NEGADO (`exists(...)` falha).
9. Visitante criando avaliação com `rating: 10` ou `comment` com > 1000 chars -> NEGADO.
10. ID de documento malicioso (> 128 chars ou caracteres inválidos `../`) -> NEGADO por `isValidId()`.
11. Criação de evento em `/analytics_events/e1` com campo fantasma `isAdmin: true` -> NEGADO por `keys().hasOnly()`.
12. Tentativa de alterar ou apagar registro em `/admin_audit_logs/{logId}` -> NEGADO (`allow update, delete: if false`).
