# Clausura

Aplicação web voltada à leitura e organização de documentos longos — como editais, contratos, termos e materiais de estudo — transformando o texto em alertas visuais, cronograma, matérias identificadas, indicações de estudo e um assistente de perguntas no navegador.

## Funcionalidades

* **Upload com Drag & Drop e seleção de arquivo:** Suporte a arquivos `.pdf` e `.txt` com validação de extensão e feedback de erro.
* **Extração de texto no navegador:** Integração com **PDF.js** para ler páginas de PDFs diretamente no front-end.
* **Painel de leitura organizada:**
  * **Alertas e Cláusulas Críticas:** Destaques de atenção, volume processado e pontos de revisão.
  * **Resumo Técnico Simplificado:** Síntese rápida do documento analisado.
  * **Cronograma e Marcos:** Registro da leitura e orientação sobre datas e prazos.
  * **Matérias e Conteúdo de Estudo:** Detecção de eixos temáticos (como Tecnologia & Programação, Língua Portuguesa, Raciocínio Lógico, Legislação e Cláusulas/Prazos).
  * **Cursos Pagos e Canais do YouTube:** Sugestões de plataformas e canais alinhados aos temas encontrados no texto.
* **Chat interativo com atalhos:** Perguntas rápidas por chips ou campo livre, com indicador de processamento.
* **Persistência local:** Armazena o último documento analisado no `localStorage` e permite resetar o estado com o botão *Analisar Novo Documento*.

## Tecnologias Utilizadas

* **HTML5**
* **CSS3** (variáveis CSS, Grid, Flexbox e responsividade)
* **JavaScript (ES6+)**
* **PDF.js** (via CDN) para extração de texto de PDFs
* **Font Awesome** (via CDN) para ícones da interface

## Estrutura do Projeto

```text
clausura/
├── index.html
├── style.css
└── script.js
```

## Como Executar Localmente

1. Clone o repositório ou baixe os arquivos do projeto:
   ```bash
   git clone [https://github.com/seu-usuario/clausura.git](https://github.com/seu-usuario/clausura.git)
   ```
2. Abra a pasta `clausura` e execute o arquivo `index.html` no navegador (ou utilize a extensão *Live Server* no VS Code).

## Próximos Passos Planejados

* Integrar análise via API de LLM com retorno estruturado em JSON para resumos e respostas ainda mais precisas sobre o texto completo.
* Expandir o mapeamento de matérias, cursos e canais conforme o conteúdo do documento.
* Adicionar opção de exportar o resumo e o plano de estudos.
