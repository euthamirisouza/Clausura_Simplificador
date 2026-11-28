// Configuração do PDF.js Worker
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

document.addEventListener('DOMContentLoaded', () => {
  // Referências dos Elementos
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const btnSelectFile = document.getElementById('btnSelectFile');
  const uploadSection = document.getElementById('uploadSection');
  const loadingState = document.getElementById('loadingState');
  const dashboard = document.getElementById('dashboard');
  const errorBanner = document.getElementById('errorBanner');
  const errorMessage = document.getElementById('errorMessage');
  const btnNewDoc = document.getElementById('btnNewDoc');

  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const chatBox = document.getElementById('chatBox');
  const chipButtons = document.querySelectorAll('.chip-btn');

  let extractedDocumentText = '';

  // Event Listeners dos Botões
  btnSelectFile.addEventListener('click', () => fileInput.click());
  btnNewDoc.addEventListener('click', resetApplicationState);

  // Carrega estado anterior salvo no navegador
  loadSavedState();

  // Eventos de Drag & Drop
  ['dragenter', 'dragover'].forEach(evt => {
    dropZone.addEventListener(evt, e => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropZone.addEventListener(evt, e => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    });
  });

  dropZone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length) processSelectedFile(files[0]);
  });

  fileInput.addEventListener('change', e => {
    if (e.target.files.length) processSelectedFile(e.target.files[0]);
  });

  // Processamento de Arquivos (.pdf e .txt)
  async function processSelectedFile(file) {
    hideError();

    const fileExtension = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'txt'].includes(fileExtension)) {
      showError('Formato inválido. Selecione apenas arquivos em PDF ou TXT.');
      return;
    }

    uploadSection.classList.add('hidden');
    loadingState.classList.remove('hidden');

    try {
      if (fileExtension === 'pdf') {
        extractedDocumentText = await extractTextFromPDF(file);
      } else {
        extractedDocumentText = await file.text();
      }

      if (!extractedDocumentText.trim()) {
        throw new Error('Não foi possível extrair texto legível deste documento.');
      }

      renderAnalysisDashboard(file.name, extractedDocumentText);
    } catch (err) {
      loadingState.classList.add('hidden');
      uploadSection.classList.remove('hidden');
      showError(err.message || 'Erro ao processar o arquivo.');
    }
  }

  // Extração Real de Texto de PDF usando PDF.js
  async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += `\n--- Página ${i} ---\n` + pageText;
    }

    return fullText;
  }

  // Divide o texto em frases para busca de trechos reais
  function getCleanSentences(text) {
    return text
      .replace(/---\s*Página\s*\d+\s*---/gi, ' ')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?;])\s+/)
      .map(s => s.trim())
      .filter(s => s.length >= 25 && s.length <= 260);
  }

  // Busca frases reais contendo palavras-chave
  function findMatchingExcerpts(sentences, keywords, limit = 3) {
    const matches = [];
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      if (keywords.some(k => lower.includes(k))) {
        matches.push(sentence);
      }
      if (matches.length >= limit) break;
    }
    return matches;
  }

  // Renderização Completa do Dashboard
  function renderAnalysisDashboard(fileName, text) {
    loadingState.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('docFileName').textContent = fileName;

    const sentences = getCleanSentences(text);
    const wordCount = text.trim().split(/\s+/).length;

    // Resumo baseado nas primeiras frases do PDF
    const introExcerpts = sentences.slice(0, 2).join(' ');
    document.getElementById('summaryText').textContent = introExcerpts
      ? `Arquivo "${fileName}" (${wordCount} palavras): ${introExcerpts}`
      : `Arquivo "${fileName}" analisado (${wordCount} palavras).`;

    // Alertas extraídos do texto
    const alertExcerpts = findMatchingExcerpts(sentences, [
      'eliminat',
      'proibid',
      'obrigatóri',
      'requisit',
      'multa',
      'rescis',
      'taxa',
      'isenç',
      'idade',
      'altura',
      'cnh',
      'prazo',
      'inscriç'
    ]);

    const alertListEl = document.getElementById('alertList');
    if (alertExcerpts.length > 0) {
      alertListEl.innerHTML = alertExcerpts
        .map(item => `<li><strong>Trecho do documento:</strong> ${escapeHTML(item)}</li>`)
        .join('');
    } else {
      alertListEl.innerHTML = `
        <li><strong>Leitura concluída:</strong> ${wordCount} palavras extraídas de "${escapeHTML(fileName)}".</li>
        <li><strong>Atenção:</strong> Use o chat abaixo para buscar termos específicos do texto.</li>
      `;
    }

    // Cronograma e Prazos extraídos do texto
    const dateExcerpts = findMatchingExcerpts(sentences, [
      'data',
      'prazo',
      'até o dia',
      'período',
      'inscrição',
      'prova',
      'resultado',
      'vigência',
      'vencimento',
      '2026',
      '2027'
    ]);

    const timelineListEl = document.getElementById('timelineList');
    if (dateExcerpts.length > 0) {
      timelineListEl.innerHTML = dateExcerpts
        .map(item => `<li>${escapeHTML(item)}</li>`)
        .join('');
    } else {
      timelineListEl.innerHTML = `
        <li><strong>Processado às:</strong> ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</li>
        <li><strong>Datas no texto:</strong> Use o chat para pesquisar datas específicas.</li>
      `;
    }

    // Matérias e Cursos
    document.getElementById('studyList').innerHTML = detectStudyTopics(text, sentences);
    renderStudyRecommendations(text);

    try {
      localStorage.setItem('clausura_last_file', fileName);
      localStorage.setItem('clausura_last_text', text.slice(0, 15000));
    } catch (storageErr) {
      console.warn('Não foi possível salvar no localStorage:', storageErr);
    }
  }

  // Mapeamento automático de matérias no texto lido
  function detectStudyTopics(text, sentences = []) {
    const lower = text.toLowerCase();
    const topics = [];

    const rules = [
      {
        keys: ['língua portuguesa', 'português', 'redação', 'interpretação de texto', 'gramática'],
        html: '<li><strong>Língua Portuguesa:</strong> Interpretação de texto, gramática aplicada e redação.</li>'
      },
      {
        keys: ['raciocínio lógico', 'matemática', 'estatística', 'probabilidade', 'porcentagem'],
        html: '<li><strong>Matemática e Raciocínio Lógico:</strong> Resolução de problemas, lógica proposicional e matemática básica.</li>'
      },
      {
        keys: ['direito penal', 'direito constitucional', 'direito administrativo', 'legislação', 'estatuto', 'lei '],
        html: '<li><strong>Legislação e Direito:</strong> Normas, artigos, direitos e legislação específica.</li>'
      },
      {
        keys: ['direitos humanos', 'criminologia', 'segurança pública', 'polícia', 'pm'],
        html: '<li><strong>Segurança Pública e Direitos Humanos:</strong> Atuação institucional e normas fundamentais.</li>'
      },
      {
        keys: ['informática', 'algoritmo', 'banco de dados', 'rede', 'software', 'programação', 'python', 'javascript'],
        html: '<li><strong>Tecnologia / Informática:</strong> Sistemas, dados, redes ou fundamentos de computação.</li>'
      },
      {
        keys: ['cláusula', 'rescisão', 'vigência', 'contrato', 'obrigação', 'pagamento'],
        html: '<li><strong>Cláusulas Contratuais:</strong> Vigência, pagamentos, garantias e prazos de aviso.</li>'
      }
    ];

    for (const rule of rules) {
      if (rule.keys.some(k => lower.includes(k))) {
        topics.push(rule.html);
      }
    }

    const syllabusExcerpts = findMatchingExcerpts(sentences, [
      'conteúdo programático',
      'disciplinas',
      'conhecimentos básicos',
      'conhecimentos específicos',
      'anexo'
    ], 2);

    syllabusExcerpts.forEach(excerpt => {
      topics.push(`<li><strong>Trecho do edital:</strong> ${escapeHTML(excerpt)}</li>`);
    });

    if (topics.length === 0) {
      topics.push('<li><strong>Temas identificados:</strong> Revise os tópicos centrais diretamente pelo assistente do chat.</li>');
    }

    return topics.join('');
  }

  // Sugestões de Cursos Pagos e Canais do YouTube
  function renderStudyRecommendations(text) {
    const paidCoursesEl = document.getElementById('paidCoursesList');
    const youtubeEl = document.getElementById('youtubeChannelsList');

    if (!paidCoursesEl || !youtubeEl) return;

    const lower = text.toLowerCase();
    const courses = [];
    const channels = [];

    const isPoliceOrConcurso =
      lower.includes('edital') ||
      lower.includes('concurso') ||
      lower.includes('pm') ||
      lower.includes('polícia') ||
      lower.includes('direito') ||
      lower.includes('legislação') ||
      lower.includes('prova');

    const isTech =
      lower.includes('algoritmo') ||
      lower.includes('banco de dados') ||
      lower.includes('rede') ||
      lower.includes('software') ||
      lower.includes('programação') ||
      lower.includes('python') ||
      lower.includes('javascript') ||
      lower.includes('informática');

    if (isPoliceOrConcurso) {
      courses.push(
        {
          name: 'Estratégia Concursos',
          url: 'https://www.estrategiaconcursos.com.br/',
          meta: 'Curso pago • PDFs completos, videoaulas e foco em editais e carreiras policiais'
        },
        {
          name: 'Gran Cursos Online',
          url: 'https://www.grancursosonline.com.br/',
          meta: 'Curso pago • Aulas por disciplina, cronogramas e simulados'
        },
        {
          name: 'QConcursos',
          url: 'https://www.qconcursos.com/',
          meta: 'Plataforma paga • Questões comentadas por banca e assunto'
        }
      );

      channels.push(
        {
          name: 'Estratégia Concursos (YouTube)',
          url: 'https://www.youtube.com/@estrategiaconcursos',
          meta: 'YouTube • Análise de editais, revisão de matérias e resolução de questões'
        },
        {
          name: 'Professor Noslen',
          url: 'https://www.youtube.com/@ProfessorNoslen',
          meta: 'YouTube • Língua Portuguesa, gramática e interpretação de texto'
        },
        {
          name: 'Matemática Rio com Prof. Rafael Procopio',
          url: 'https://www.youtube.com/@MatematicaRio',
          meta: 'YouTube • Matemática e raciocínio lógico passo a passo'
        }
      );
    }

    if (isTech) {
      courses.push(
        {
          name: 'Alura',
          url: 'https://www.alura.com.br/',
          meta: 'Curso pago • Formações em tecnologia, dados e programação'
        },
        {
          name: 'Udemy',
          url: 'https://www.udemy.com/',
          meta: 'Curso pago • Cursos práticos sob demanda'
        }
      );

      channels.push(
        {
          name: 'Curso em Vídeo',
          url: 'https://www.youtube.com/@cursoemvideo',
          meta: 'YouTube • Algoritmos, lógica, programação, redes e informática'
        }
      );
    }

    if (courses.length === 0) {
      courses.push(
        {
          name: 'Coursera',
          url: 'https://www.coursera.org/',
          meta: 'Curso pago • Trilhas estruturadas e certificados'
        },
        {
          name: 'Udemy',
          url: 'https://www.udemy.com/',
          meta: 'Curso pago • Cursos direcionados por tema'
        }
      );
    }

    if (channels.length === 0) {
      channels.push(
        {
          name: 'Curso em Vídeo',
          url: 'https://www.youtube.com/@cursoemvideo',
          meta: 'YouTube • Aulas didáticas e fundamentos'
        },
        {
          name: 'Professor Noslen',
          url: 'https://www.youtube.com/@ProfessorNoslen',
          meta: 'YouTube • Leitura, interpretação e escrita'
        }
      );
    }

    paidCoursesEl.innerHTML = courses
      .map(
        item => `
        <li>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer">${item.name}</a>
          <span class="resource-tag">${item.meta}</span>
        </li>
      `
      )
      .join('');

    youtubeEl.innerHTML = channels
      .map(
        item => `
        <li>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer">${item.name}</a>
          <span class="resource-tag">${item.meta}</span>
        </li>
      `
      )
      .join('');
  }

  // Interatividade do Chat
  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    const query = chatInput.value.trim();
    if (!query) return;

    handleUserQuestion(query);
  });

  chipButtons.forEach(button => {
    button.addEventListener('click', () => {
      const questionText = button.getAttribute('data-question');
      if (questionText) handleUserQuestion(questionText);
    });
  });

  function handleUserQuestion(question) {
    appendMessage(question, 'user-message');
    chatInput.value = '';

    const typingMessage = appendMessage(
      'Buscando no documento...',
      'system-message typing-indicator'
    );

    setTimeout(() => {
      typingMessage.remove();
      const response = generateDocumentAnswer(question, extractedDocumentText);
      appendMessage(response, 'system-message');
    }, 700);
  }

  function appendMessage(text, className) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${className}`;
    msgDiv.textContent = text;
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msgDiv;
  }

  // Pesquisa trechos reais no texto do PDF baseando-se na pergunta
  function generateDocumentAnswer(question, docText = '') {
    if (!docText.trim()) {
      return 'Envie um PDF ou TXT primeiro para que eu possa buscar informações nele.';
    }

    const sentences = getCleanSentences(docText);
    const stopWords = ['qual', 'quais', 'como', 'onde', 'quando', 'sobre', 'para', 'com', 'que', 'uma', 'uns', 'umas', 'dos', 'das', 'tem', 'existe', 'são'];
    const terms = question
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(word => word.length >= 3 && !stopWords.includes(word));

    if (terms.length > 0) {
      const scored = sentences
        .map(sentence => {
          const lower = sentence.toLowerCase();
          const score = terms.reduce((acc, term) => acc + (lower.includes(term) ? 1 : 0), 0);
          return { sentence, score };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 2);

      if (scored.length > 0) {
        return scored.map(item => `• ${item.sentence}`).join('\n\n');
      }
    }

    return `Não encontrei uma frase exata com os termos de "${question}" no texto lido. Tente buscar por palavras-chave diretas como "inscrição", "requisito", "prova" ou "prazo".`;
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showError(msg) {
    errorMessage.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  function hideError() {
    errorBanner.classList.add('hidden');
  }

  function resetApplicationState() {
    extractedDocumentText = '';
    localStorage.removeItem('clausura_last_file');
    localStorage.removeItem('clausura_last_text');
    dashboard.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    fileInput.value = '';
    hideError();
  }

  function loadSavedState() {
    const savedFile = localStorage.getItem('clausura_last_file');
    const savedText = localStorage.getItem('clausura_last_text');
    if (savedFile && savedText) {
      extractedDocumentText = savedText;
      renderAnalysisDashboard(savedFile, savedText);
    }
  }
});
