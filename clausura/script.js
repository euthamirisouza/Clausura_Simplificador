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

  // Drag & Drop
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

  // Renderização Completa do Dashboard
  function renderAnalysisDashboard(fileName, text) {
    loadingState.classList.add('hidden');
    dashboard.classList.remove('hidden');
    document.getElementById('docFileName').textContent = fileName;

    const wordCount = text.trim().split(/\s+/).length;

    document.getElementById('summaryText').textContent =
      `O Clausura analisou "${fileName}" (${wordCount} palavras). O conteúdo reúne diretrizes, cláusulas ou requisitos de estudo que pedem atenção aos prazos, alertas e matérias principais.`;

    document.getElementById('alertList').innerHTML = `
      <li><strong>Volume Lido:</strong> ${text.length} caracteres processados com sucesso.</li>
      <li><strong>Prazos e Multas:</strong> Consulte o assistente do Clausura para detalhes sobre prazos, avisos ou penalidades.</li>
      <li><strong>Revisão Obrigatória:</strong> Confira as cláusulas ou exigências finais diretamente no documento original.</li>
    `;

    document.getElementById('timelineList').innerHTML = `
      <li><strong>Leitura Concluída:</strong> ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</li>
      <li><strong>Prazos e Datas:</strong> Verifique inscrições, entregas, vigência ou notificações previstas no texto.</li>
    `;

    document.getElementById('studyList').innerHTML = detectStudyTopics(text);
    renderStudyRecommendations(text);

    try {
      localStorage.setItem('clausura_last_file', fileName);
      localStorage.setItem('clausura_last_text', text.slice(0, 5000));
    } catch (storageErr) {
      console.warn('Não foi possível salvar no localStorage:', storageErr);
    }
  }

  // Mapeamento automático de matérias no texto lido
  function detectStudyTopics(text) {
    const lower = text.toLowerCase();
    const topics = [];

    if (
      lower.includes('algoritmo') ||
      lower.includes('banco de dados') ||
      lower.includes('rede') ||
      lower.includes('software') ||
      lower.includes('sistema') ||
      lower.includes('c++') ||
      lower.includes('python') ||
      lower.includes('javascript') ||
      lower.includes('programação')
    ) {
      topics.push(
        '<li><strong>Tecnologia & Programação:</strong> Lógica de programação, estruturas de dados, banco de dados, redes e engenharia de software.</li>'
      );
    }

    if (
      lower.includes('português') ||
      lower.includes('redação') ||
      lower.includes('interpretação') ||
      lower.includes('língua')
    ) {
      topics.push(
        '<li><strong>Língua Portuguesa:</strong> Interpretação de texto, gramática aplicada, coesão e clareza na escrita.</li>'
      );
    }

    if (
      lower.includes('lógica') ||
      lower.includes('matemática') ||
      lower.includes('estatística') ||
      lower.includes('cálculo')
    ) {
      topics.push(
        '<li><strong>Raciocínio Lógico & Matemática:</strong> Resolução de problemas, proporções, análise combinatória e lógica.</li>'
      );
    }

    if (
      lower.includes('direito') ||
      lower.includes('legislação') ||
      lower.includes('artigo') ||
      lower.includes('lei') ||
      lower.includes('edital')
    ) {
      topics.push(
        '<li><strong>Legislação & Normas:</strong> Regras do edital, artigos aplicáveis, prazos legais e exigências documentais.</li>'
      );
    }

    if (
      lower.includes('cláusula') ||
      lower.includes('rescisão') ||
      lower.includes('vigência') ||
      lower.includes('contrato')
    ) {
      topics.push(
        '<li><strong>Cláusulas, Prazos e Obrigações:</strong> Atenção a vigência, multas, aviso prévio e responsabilidades das partes.</li>'
      );
    }

    if (topics.length === 0) {
      topics.push(
        '<li><strong>Revisão de Conteúdo Específico:</strong> Identifique os tópicos centrais mencionados com maior frequência no arquivo.</li>',
        '<li><strong>Plano de Leitura:</strong> Divida os pontos principais em blocos curtos até o prazo final.</li>'
      );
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

    const hasTech =
      lower.includes('algoritmo') ||
      lower.includes('banco de dados') ||
      lower.includes('rede') ||
      lower.includes('software') ||
      lower.includes('sistema') ||
      lower.includes('python') ||
      lower.includes('javascript') ||
      lower.includes('c++') ||
      lower.includes('programação');

    const hasEditalOrStudy =
      lower.includes('edital') ||
      lower.includes('português') ||
      lower.includes('lógica') ||
      lower.includes('matemática') ||
      lower.includes('legislação') ||
      lower.includes('prova');

    if (hasTech) {
      courses.push(
        {
          name: 'Alura — Formações em Tecnologia, Dados e Desenvolvimento',
          url: 'https://www.alura.com.br/',
          meta: 'Curso pago • Trilhas guiadas, projetos práticos e certificados'
        },
        {
          name: 'Udemy — Cursos de Programação, Git, Web e Banco de Dados',
          url: 'https://www.udemy.com/',
          meta: 'Curso pago • Aulas práticas sob demanda por tecnologia'
        }
      );

      channels.push(
        {
          name: 'Curso em Vídeo',
          url: 'https://www.youtube.com/@cursoemvideo',
          meta: 'YouTube • Algoritmos, Python, HTML/CSS, JavaScript, Git e redes'
        },
        {
          name: 'Filipe Deschamps',
          url: 'https://www.youtube.com/@FilipeDeschamps',
          meta: 'YouTube • Engenharia de software, arquitetura e boas práticas'
        }
      );
    }

    if (hasEditalOrStudy) {
      courses.push(
        {
          name: 'Estratégia Concursos / Gran Cursos Online',
          url: 'https://www.estrategiaconcursos.com.br/',
          meta: 'Curso pago • Materiais em PDF, videoaulas e foco em editais'
        },
        {
          name: 'QConcursos',
          url: 'https://www.qconcursos.com/',
          meta: 'Plataforma paga • Questões comentadas por banca e assunto'
        }
      );

      channels.push(
        {
          name: 'Professor Noslen',
          url: 'https://www.youtube.com/@ProfessorNoslen',
          meta: 'YouTube • Língua Portuguesa, gramática e interpretação de texto'
        },
        {
          name: 'Matemática Rio com Prof. Rafael Procopio',
          url: 'https://www.youtube.com/@MatematicaRio',
          meta: 'YouTube • Matemática básica, raciocínio lógico e resolução de questões'
        }
      );
    }

    if (courses.length === 0) {
      courses.push(
        {
          name: 'Alura — Fundamentos e Tecnologia',
          url: 'https://www.alura.com.br/',
          meta: 'Curso pago • Formações estruturadas com certificado'
        },
        {
          name: 'Coursera — Especializações e Certificações',
          url: 'https://www.coursera.org/',
          meta: 'Curso pago • Trilhas teóricas e práticas organizadas'
        }
      );
    }

    if (channels.length === 0) {
      channels.push(
        {
          name: 'Curso em Vídeo',
          url: 'https://www.youtube.com/@cursoemvideo',
          meta: 'YouTube • Aulas didáticas de fundamentos e tecnologia'
        },
        {
          name: 'Professor Noslen',
          url: 'https://www.youtube.com/@ProfessorNoslen',
          meta: 'YouTube • Leitura, interpretação e domínio da língua'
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
      'Analisando documento no Clausura...',
      'system-message typing-indicator'
    );

    setTimeout(() => {
      typingMessage.remove();
      const response = generateDocumentAnswer(question, extractedDocumentText);
      appendMessage(response, 'system-message');
    }, 900);
  }

  function appendMessage(text, className) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${className}`;
    msgDiv.textContent = text;
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msgDiv;
  }

  function generateDocumentAnswer(question, docText = '') {
    const q = question.toLowerCase();
    const docLower = docText.toLowerCase();

    if (
      q.includes('curso') ||
      q.includes('canal') ||
      q.includes('youtube') ||
      q.includes('aula')
    ) {
      return 'No bloco "Cursos Pagos e Canais do YouTube", o Clausura reúne opções de cursos pagos e canais gratuitos no YouTube (como o Curso em Vídeo) alinhados aos temas encontrados no arquivo.';
    }

    if (
      q.includes('matéria') ||
      q.includes('estudo') ||
      q.includes('tópicos')
    ) {
      return 'As matérias identificadas aparecem em "Matérias e Conteúdo de Estudo". Comece pelos tópicos que têm maior peso ou recorrência no documento.';
    }

    if (q.includes('multa') || q.includes('cancelamento') || q.includes('rescisão')) {
      if (docLower.includes('multa') || docLower.includes('rescisão')) {
        return 'Encontrei menções a rescisão/multa no documento. Confira as condições de aviso prévio, carência e cálculo proporcional diretamente na cláusula correspondente.';
      }
      return 'Não localizei a palavra "multa" ou "rescisão" com destaque no trecho lido, mas vale revisar as disposições gerais do documento antes de assinar ou aderir.';
    }

    if (q.includes('prazo') || q.includes('obrigações') || q.includes('data')) {
      return 'Os prazos costumam contar a partir da publicação, assinatura ou confirmação formal. Confira as datas e prazos listados no cronograma e no texto integral.';
    }

    if (q.includes('renovação') || q.includes('automática')) {
      return 'Se houver renovação automática prevista, costuma exigir aviso prévio antes do encerramento do prazo vigente. Verifique a cláusula de vigência e renovação.';
    }

    return `Sobre "${question}", recomendo buscar o termo exato no documento para conferir o contexto completo da cláusula ou seção correspondente.`;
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