# PEP+ Assiduidade e MRR Tickets — alterações frontend

**Ficheiro:** `docs/PEP_ASSIDUIDADE_FRONTEND_MOBILE.md`  
**Repositório PEP+:** [openimis-fe_js](https://github.com/stssocialst-stp/openimis-fe_js)  
**Módulos PEP+ locais:** `PrlModule` (`./prl`) e `ParamsModule` (`./params`), definidos em [`openimis.json`](../openimis.json)  
**Repositório MRR:** [openimis-fe-grievance_social_protection_js](https://github.com/stssocialst-stp/openimis-fe-grievance_social_protection_js)  
**Estado:** PEP+ até ao commit `4d5366b`; MRR até ao commit `6231180`. O frontend mobile não foi alterado.

## Resumo

O registo de assiduidade agora guarda faltas por disciplina e trimestre. As classes podem definir um limite próprio por disciplina, e o registo mostra o limite efetivo sem impedir que sejam introduzidas faltas acima dele. A pesquisa de alunos e de registos usa o argumento GraphQL `search`.

## Páginas e rotas

| Módulo | Página | Rota da aplicação | O que mudou |
|---|---|---|---|
| `PrlModule` | `src/prl/pages/EducationalModulePage.js` | `/front/prl/educationalModule` | Pesquisa de registos por `search`; lista a soma das faltas das disciplinas em vez da antiga faixa de faltas; controla as ações de criar, editar e apagar conforme os direitos. |
| `PrlModule` | `src/prl/pages/EducationalModuleFormPage.js` | `/front/prl/educationalModule/form` | Seleção de disciplina, número de faltas e trimestre (1–3); apresenta o limite efetivo da disciplina/classe; permite registar valores acima do limite. |
| `PrlModule` | `src/prl/pages/AlunoPage.js` | `/front/prl/alunos` | Pesquisa por `search`; deixa de consultar `Aluno.escolaActual`; limita a criação, edição e eliminação conforme os direitos. |
| `PrlModule` | `src/prl/pages/AlunoFormPage.js` | `/front/prl/alunos/form` | O perfil de assiduidade pode consultar o aluno, mas não criar nem editar. A query e a mutation não enviam nem pedem `Aluno.escolaActual`. |
| `ParamsModule` | `src/params/pages/ClasseFormPage.js` | `/front/params/classe/form` | Envia a lista `disciplinas` com limite opcional específico da classe. Campo vazio herda o limite da disciplina. |
| `ParamsModule` | `src/params/pages/ClassePage.js` | `/front/params/classe` | Apresenta o limite efetivo de cada disciplina associada à classe. |

O detalhe de um registo usa a rota da página de formulário com `?id=<RelayID>`; a edição usa também `&edit=true`.

## Contrato GraphQL para o mobile

### Registo de faltas

`createModuloEducacional` e `updateModuloEducacional` recebem as listas:

```graphql
disciplinasBasicas: [
  { disciplinaId: ID!, numeroDeFaltas: Int, trimestre: Int }
]
disciplinasAvancadas: [
  { disciplinaId: ID!, numeroDeFaltas: Int, trimestre: Int }
]
```

Exemplo de conteúdo:

```json
{
  "disciplinasBasicas": [
    { "disciplinaId": "<RelayID>", "numeroDeFaltas": 2, "trimestre": 1 },
    { "disciplinaId": "<RelayID>", "numeroDeFaltas": 0, "trimestre": 2 }
  ],
  "disciplinasAvancadas": []
}
```

Regras a refletir no mobile:

- Cada disciplina pode ter no máximo um registo por trimestre; o trimestre tem de ser `1`, `2` ou `3`.
- `numeroDeFaltas` tem de ser um inteiro não negativo. Não o limitar ao valor do limite configurado.
- Uma disciplina básica deve ir em `disciplinasBasicas`; uma avançada, em `disciplinasAvancadas`.
- A disciplina deve pertencer à classe do aluno. O backend usa `classeQueFrequentaId` e, se estiver vazio, `classeId`. Se a classe não tiver disciplinas parametrizadas, esta validação de pertença não se aplica.
- No update, cada lista enviada substitui as disciplinas desse tipo; se enviar apenas uma lista, a outra mantém-se.
- No update, `nome` continua obrigatório.
- Enviar Relay Global IDs para os campos de ID.

As mutations solicitam `errors { message }`; apresentar esses erros e não tratar uma resposta com erros como sucesso.

### Limites por classe

`createClasse` e `updateClasse` recebem `disciplinas`, que substitui a lista de associações da classe:

```graphql
disciplinas: [
  { disciplinaId: ID!, quantidadeFaltasAceitaveis: Int }
]
```

`quantidadeFaltasAceitaveis` é opcional: quando não é enviado, a classe herda o limite definido na disciplina. O campo `limiteFaltas` devolve o limite efetivo da associação (limite da classe ou, na sua ausência, o da disciplina). Não enviar `disciplinasIds` juntamente com `disciplinas`.

### Pesquisa

Usar `search` em `alunos` e `modulosEducacionais`, por exemplo:

```graphql
query ($search: String, $first: Int) {
  modulosEducacionais(search: $search, first: $first) {
    edges {
      node {
        id
        nome
        disciplinas {
          trimestre
          numeroDeFaltas
          disciplina { id nome nivel }
        }
      }
    }
  }
}
```

O backend documenta pesquisa sem distinção entre maiúsculas/minúsculas, por várias palavras e por código da criança; a pesquisa sem acentos depende da extensão `unaccent`.

## Campos antigos removidos

- **`Aluno`:** não pedir nem enviar `escolaActual` / `escolaActualId` nas queries e mutations de aluno. O `escolaActual` que aparece na página do módulo é um campo do próprio `ModuloEducacional`; não o confundir com o campo removido do `Aluno`.
- **`ModuloEducacional`:** não pedir nem enviar `aproveitamentoPrimeiroTrimestre` nem `faixaDeFaltas` nas queries e mutations de assiduidade. A lista web calcula o total de faltas somando `numeroDeFaltas` nas disciplinas.

## Direitos de acesso

- `159001`: consultar assiduidade e alunos.
- `159063`: criar e editar assiduidade. O perfil com este direito não pode gerir alunos, apagar registos nem aceder à parametrização.
- `159061`: mantém as permissões anteriores de gestão de alunos e assiduidade.
- `159062`: direito de eliminação de alunos; não é concedido pelo perfil de registo de faltas.

O frontend oculta ações e bloqueia as rotas abrangidas, mas as permissões e validações também têm de ser aplicadas pelo backend.

## MRR — tickets/reclamações

As alterações MRR estão no repositório separado [openimis-fe-grievance_social_protection_js](https://github.com/stssocialst-stp/openimis-fe-grievance_social_protection_js), no módulo `grievanceSocialProtection`. Rotas web: lista `/front/ticket/tickets`, detalhe `/front/ticket/ticket/<ticket_uuid>` e criação `/front/ticket/newTicket`.

### O que mudou

- **Tipo de reclamante:** o campo nulo/“Anónimo/Externo” deixou de aparecer como opção vazia no formulário. Os tipos válidos, incluindo “Anónimo”, continuam disponíveis. Commit `3f4162c`.
- **Detalhe do ticket:** as queries pedem agora `id` e `username` para `admittedBy` e `resolvedBy`, evitando o erro GraphQL que exigia uma sub-seleção para esses objetos. Commit `4376627`.
- **Visualização:** a lista tem uma ação explícita de visualizar; o detalhe fica somente de leitura para utilizadores sem o direito de edição, e para tickets fechados, rejeitados ou históricos.
- **Exclusão:** a ação aparece para quem tem `127003` e fica disponível apenas para tickets no estado `RECEIVED` que não sejam históricos. Esta limitação por estado é aplicada na interface; não foi acrescentada ao backend.
- **Acompanhamento MRR:** o painel do ticket liga as ações de admitir, rejeitar e registar resolução às mutations de workflow. Os comentários e a ação existente de reabrir continuam disponíveis conforme os direitos.
- Textos novos e atualizados foram incluídos em português e inglês.

Estas últimas alterações estão no commit `6231180` do repositório MRR.

### Fluxo e campos

| Estado/ação | Quem pode executar | Dados pedidos pela interface | Resultado |
|---|---|---|---|
| `RECEIVED` → Admitir | `127007` | Prioridade e área funcional; indicar se envolve crianças. Se envolver crianças, a prioridade tem de ser Alta. | O workflow admite o ticket para tratamento (`OPEN`). |
| `RECEIVED` → Rejeitar | `127007` | Motivo da rejeição, obrigatório. | `REJECTED`. |
| `OPEN` ou `IN_PROGRESS` → Registar resolução | `127006` | Acordos da resolução e pelo menos um envolvido; data da resolução opcional. | `RESOLVED`. |
| Reabrir ticket | `127002` | Mantém a ação de reabertura existente. | Reabre para `OPEN`. |

Direitos associados: `127000` consultar/pesquisar; `127001` criar; `127002` editar/reabrir; `127003` apagar; `127004` consultar comentários; `127005` adicionar comentários; `127006` resolver; `127007` admitir/rejeitar.

**Nota para o mobile:** o frontend web só restringe a apresentação/ativação do botão de apagar a tickets `RECEIVED`. Não assumir que esta regra de estado é imposta pela API; o backend deve validar as permissões e as transições do workflow. As ações MRR devem usar as mutations específicas de workflow, não uma alteração genérica do estado.

### Ficheiros MRR de referência

- `src/pages/AddTicketPage.js` — opções de tipo de reclamante.
- `src/actions.js` — queries de detalhe e mutations de apagar/admitir/rejeitar/resolver.
- `src/components/TicketSearcher.js` — ações de visualizar, editar e apagar na lista.
- `src/pages/TicketPage.js` e `src/components/TicketForm.js` — detalhe somente de leitura e painéis do ticket.
- `src/components/TicketWorkflowPanel.js` — formulários e regras para as ações MRR.
- `src/constants.js` — estados e direitos.
- `src/translations/pt.json` e `src/translations/en.json` — textos das ações e formulários.

## Ficheiros de referência

- `src/prl/constants.js` — IDs dos direitos e rotas.
- `src/prl/menus/EducationalModuleMenu.js` e `src/params/menus/ParametrizacoesMenu.js` — visibilidade dos menus.
- `src/params/index.js` — controlo de acesso às rotas de parametrização.
- `src/prl/translations/pt.json`, `src/prl/translations/en.json`, `src/params/translations/pt.json` e `src/params/translations/en.json` — textos das interfaces.

## Validação

O build de produção do frontend web passou com `NODE_OPTIONS=--openssl-legacy-provider` (necessário ao webpack 4 neste ambiente). As traduções JSON também foram validadas. Não foram executados testes contra o backend nem testes do frontend mobile.
