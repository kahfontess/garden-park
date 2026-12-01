# Garden Park — gestão de estacionamento

Demonstração web de controle de estacionamento: registro de entrada e saída, vagas disponíveis, estimativa de permanência e histórico, com dados salvos no navegador. A revisão 2.0 transforma um protótipo acadêmico de 2021 em uma aplicação executável com Vue 3.

## Origem acadêmica

O projeto original está em [ProjetoIntII/gerenciador](https://github.com/ProjetoIntII/gerenciador), referência `bca3994f2e1cff6d7aa651bb30d901875f318789`, de 2 de dezembro de 2021. A apresentação original descreve um trabalho de estudantes de Engenharia de Software da **PUC-Campinas**, no segundo semestre, relacionando estacionamento e sustentabilidade.

Carlos selecionou o projeto de sua trajetória acadêmica para revisão. O repositório original é de equipe; esta manutenção tem histórico próprio na conta de Carlos e não transforma o trabalho coletivo em autoria individual. O código disponível não traz a lista completa dos integrantes, então ela não foi inventada a partir de outros trabalhos da mesma organização. O clone e o histórico originais foram preservados separadamente.

## O que faz

- Registra veículo, placa brasileira no padrão antigo ou Mercosul e tipo carro/moto.
- Normaliza a placa e impede duas entradas simultâneas do mesmo veículo.
- Mostra ocupação e vagas livres; bloqueia novas entradas quando a capacidade é atingida.
- Estima o valor com tarifa por hora iniciada e tolerância configurável.
- Solicita confirmação antes de encerrar a permanência e guarda o histórico.
- Mantém a tarifa de cada entrada, mesmo que a configuração mude depois.
- Filtra registros por placa ou modelo.
- Exporta e restaura backup JSON, validando o arquivo inteiro antes de substituir os dados.
- Exibe erro de leitura/armazenamento e oferece recuperação, sem apagar silenciosamente um arquivo inválido.

**Não há cobrança real, Google Pay, cartão, PIX, emissão fiscal ou autenticação nesta demonstração.** O botão de pagamento do protótipo usava um exemplo sem estabelecimento real configurado; não é apresentado como serviço ativo. O foco executável é o controle local do pátio.

## Tecnologias

| Parte | Escolha | Uso |
| --- | --- | --- |
| Interface | Vue 3, Composition API | Formulários, filtros, painéis e confirmação de saída |
| Build | Vite 8, Node.js 24 | Desenvolvimento, empacotamento e prévia |
| Regras | JavaScript em módulo independente | Placas, lotação, permanência, tarifa e validação de backups |
| Persistência | `localStorage` | Registros do navegador atual, sem servidor |
| Testes | `node:test` e `node:assert` | Regras e falhas de persistência |
| Publicação | GitHub Actions + GitHub Pages | Verificação e hospedagem estática |

Não há dependência de imagens externas, Google Maps ou serviços de pagamento. A identidade verde e o nome Garden Park retomam a proposta original. Sustentabilidade é a ideia acadêmica de origem; o sistema não estima emissões nem afirma resultados ambientais medidos.

## Executar no VS Code

Requisitos: **Node.js 24 LTS** (ou 22.12+) e npm.

```sh
npm ci
npm run dev
```

Abra **http://127.0.0.1:5180**. As tarefas **Garden Park: executar**, **testar** e **compilar** estão disponíveis em Terminal → Executar Tarefa. No computador de Carlos, o lançador pode aproveitar o Node 24 já fornecido pelo Codex quando o Node padrão for antigo; em outra máquina, instale a versão indicada. Não altera o Node global.

```sh
npm test
npm run build
npm run preview
```

O build produz `dist/`. A prévia do build usa a porta **4180**. O site começa vazio: use placas e veículos fictícios para experimentar.

## Como o cálculo funciona

A configuração inicial é de 40 vagas, R$ 8,00 por hora iniciada e tolerância de 10 minutos. Carros e motos usam a mesma capacidade e tarifa nesta versão.

| Permanência com a configuração inicial | Valor calculado |
| --- | --- |
| Até 10 minutos, inclusive | R$ 0,00 |
| Mais de 10 minutos até 60 minutos | R$ 8,00 |
| Mais de 60 minutos até 120 minutos | R$ 16,00 |

Após a tolerância, o cálculo considera o período inteiro, e não apenas o excedente. O horário efetivo é o momento da confirmação da saída. Os valores são guardados como inteiros em centavos para evitar arredondamentos acumulados. Não existe cobrança diária máxima nesta regra didática.

A configuração nova vale para entradas futuras; os veículos já no pátio guardam a tarifa anterior. Reduzir a capacidade abaixo da ocupação atual é recusado. Uma saída já concluída não pode ser registrada novamente.

## Dados e limites

Os registros ficam na chave `garden-park-v2` do navegador e não são enviados a uma API. O sistema registra modelo, placa, tipo e horários, sem pedir nome, documento ou telefone do proprietário. Use **Exportar backup** antes de limpar o navegador, trocar de computador ou restaurar outro arquivo. Backups também contêm os dados registrados; guarde-os de forma adequada.

A restauração substitui os registros do navegador após confirmação. Um backup incompatível, com placas ativas repetidas, horários inválidos, valores inconsistentes ou mais de 5.000 registros é recusado. O limite do arquivo é de 2 MB de texto. Se o arquivo local estiver corrompido, há exportação da cópia bruta para recuperação.

O armazenamento é voltado a **um operador e um navegador**. A interface acompanha alterações de outras abas e detecta versões desatualizadas antes de gravar, mas `localStorage` não oferece transação entre dispositivos nem garantia para gravações exatamente simultâneas de várias abas. O relógio do dispositivo determina a permanência. Não use este MVP como caixa, sistema fiscal ou controle de um estacionamento em operação.

## O que mudou na revisão

O protótipo usava Vue 2/Vue CLI, componentes `b-card` sem a biblioteca correspondente, importações de validação não declaradas e o código de entrada/saída comentado. Havia ainda links de imagens de demonstração e um botão de pagamento com configuração de exemplo.

A revisão atualiza a base para Vue 3/Vite, separa as regras da interface, implementa entrada/saída persistentes, tarifa com histórico, validação de capacidade e placa, recuperação de erros e backup. O protótipo anterior continua preservado em seu repositório; os recursos desta manutenção não são atribuídos à entrega original de 2021.

## Verificação e publicação

Os 15 testes verificam placas, duplicidade, lotação, validação de dados, tolerância, horas iniciadas, preservação de tarifa, saída única, capacidade, leitura/gravação, versão desatualizada, erro de quota e importação/exportação. Incluem o estado reativo real do Vue, para verificar a passagem entre a interface e as regras. Os testes usam armazenamento em memória e veículos fictícios.

O workflow compila e testa antes da publicação. No GitHub, configure Settings → Pages → Source como **GitHub Actions**. O workflow de pull request apenas verifica; a publicação acontece na branch `main` ou quando acionada manualmente. O endereço só deve ser anunciado como ativo depois de o deploy terminar e a página ser conferida.

Não foi encontrada uma licença explícita no código original. Esta revisão não adiciona uma concessão de licença sobre contribuições da equipe. Vue, Vite e as demais dependências mantêm suas próprias licenças.
