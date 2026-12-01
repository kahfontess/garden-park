# Verificação — 1 de dezembro de 2026

- **15 testes locais passaram**, incluindo entrada/saída com o estado reativo real do Vue.
- Build Vue/Vite passou com Node 24.22.1 e Vite 8.4.0.
- A auditoria npm não relatou vulnerabilidades após a atualização.
- [Build, testes e publicação passaram no GitHub](https://github.com/kahfontess/garden-park/actions/runs/46582135456), commit `96b44eda3c19a357ef164fa9adc15d9fcbfca221`.
- [Página publicada](https://kahfontess.github.io/garden-park/) conferida no navegador: entrada de veículo fictício, recusa de placa duplicada, redução de capacidade até a ocupação e bloqueio de nova entrada, confirmação de saída, manutenção da tarifa antiga e aplicação da nova tarifa na próxima entrada.
- Histórico de duas saídas permaneceu após recarregar a página; total calculado de demonstração conferido.
- Nenhum erro de console relatado na conferência da versão corrigida.
- Largura do documento de 1.265 px em janela de 1.280 px, sem transbordamento horizontal nessa dimensão. Breakpoints menores não foram conferidos visualmente nesta rodada.

Os dados do percurso são fictícios e ficam somente no navegador usado no teste. Nenhuma cobrança, contato externo ou operação de um estacionamento real foi realizada. As configurações foram devolvidas ao padrão de 40 vagas, R$ 8 por hora e 10 minutos de tolerância ao final.
