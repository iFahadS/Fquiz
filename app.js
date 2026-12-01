const ADMIN_UPLOAD_ONLY = true;

const subjects = [
  {id:"therapeutics", name:"Therapeutics", icon:"💊", desc:"العلاج الدوائي والحالات السريرية"},
  {id:"genomics", name:"Genomics", icon:"🧬", desc:"الجينومكس والوراثة والطب الدقيق"},
  {id:"pharmacology", name:"Pharmacology", icon:"🧪", desc:"الحركية والديناميكية الدوائية"},
  {id:"pathology", name:"Pathology", icon:"🔬", desc:"أمراض وآفات وأنسجة"},
  {id:"microbiology", name:"Microbiology", icon:"🦠", desc:"ميكروبيولوجيا ومضادات حيوية"}
];

let student = "";
let currentSubject = "";
let currentExam = [];
let answers = {};
let currentIndex = 0;
let examSubmitted = false;

function getData(){
  return JSON.parse(localStorage.getItem("quizhub_data") || "{}");
}
function saveData(data){
  localStorage.setItem("quizhub_data", JSON.stringify(data));
}
function getSubjectData(id){
  const data = getData();
  data[id] = data[id] || {lectures:[], references:[], bank:[], results:{}};
  return data[id];
}
function saveSubjectData(id, subjectData){
  const data = getData();
  data[id] = subjectData;
  saveData(data);
}

function login(){
  student = document.getElementById("studentName").value.trim();
  if(!student){ alert("أدخل اسمك أولًا"); return; }
  localStorage.setItem("quizhub_student", student);
  showSubjects();
}

function showSubjects(){
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("subjectScreen").classList.add("hidden");
  document.getElementById("subjectsScreen").classList.remove("hidden");
  document.getElementById("userBox").innerHTML = `مرحبًا، <b>${student}</b>`;
  document.getElementById("subjectsGrid").innerHTML = subjects.map(s => `
    <div class="subject" onclick="openSubject('${s.id}')">
      <h3>${s.icon} ${s.name}</h3>
      <p>${s.desc}</p>
    </div>
  `).join("");
}

function goHome(){ showSubjects(); }

function openSubject(id){
  currentSubject = id;
  const subject = subjects.find(s => s.id === id);
  document.getElementById("subjectTitle").innerHTML = `${subject.icon} ${subject.name}`;
  document.getElementById("subjectsScreen").classList.add("hidden");
  document.getElementById("subjectScreen").classList.remove("hidden");
  openTab("lectures");
  renderSubjectContent();
}

function openTab(tab){
  document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
  event.target.classList.add("active");
  document.querySelectorAll(".tabContent").forEach(x => x.classList.add("hidden"));
  document.getElementById(tab).classList.remove("hidden");
}

function renderSubjectContent(){
  const data = getSubjectData(currentSubject);

  document.getElementById("lectureList").innerHTML = data.lectures.length
    ? data.lectures.map((l,i) => `
      <div class="item">
        <b>${l.title}</b>
        <div class="row">
          <span class="badge">${l.questions.length} سؤال</span>
          <span class="badge">${l.difficulty}</span>
        </div>
        <button class="ghost" onclick="viewContent('lecture',${i})">عرض الملخص والاختصارات</button>
      </div>`).join("")
    : "<p class='note'>لا توجد محاضرات بعد. يرفعها المشرف من لوحة المشرف.</p>";

  document.getElementById("referenceList").innerHTML = data.references.length
    ? data.references.map((r,i) => `
      <div class="item">
        <b>${r.title}</b>
        <div class="row">
          <span class="badge">${r.questions.length} سؤال</span>
          <span class="badge">${r.difficulty}</span>
        </div>
        <button class="ghost" onclick="viewContent('reference',${i})">عرض الملخص والاختصارات</button>
      </div>`).join("")
    : "<p class='note'>لا توجد مراجع بعد.</p>";

  const sources = document.getElementById("bankSource");
  sources.innerHTML = `<option value="all">كل المصادر</option>`;
  [...data.lectures, ...data.references].forEach(item => {
    sources.innerHTML += `<option value="${item.id}">${item.title}</option>`;
  });

  const examSources = document.getElementById("examSource");
  examSources.innerHTML = `<option value="all">كل المحاضرات والمراجع</option>`;
  [...data.lectures, ...data.references].forEach(item => {
    examSources.innerHTML += `<option value="${item.id}">${item.title}</option>`;
  });

  renderBank();
  renderResults();
}

function viewContent(type, index){
  const data = getSubjectData(currentSubject);
  const item = type === "lecture" ? data.lectures[index] : data.references[index];
  alert(`الملخص:\n\n${item.summary}\n\nالاختصارات:\n\n${item.shortcuts.join("\n")}`);
}

function renderBank(){
  const data = getSubjectData(currentSubject);
  const source = document.getElementById("bankSource").value;
  const difficulty = document.getElementById("bankDifficulty").value;

  let questions = data.bank;
  if(source !== "all") questions = questions.filter(q => q.sourceId === source);
  if(difficulty !== "all") questions = questions.filter(q => q.difficulty === difficulty);

  document.getElementById("bankList").innerHTML = questions.length
    ? questions.map((q,i) => `
      <div class="item">
        <b>س${i+1}:</b> ${q.question}
        <div class="row">
          <span class="badge ${q.difficulty}">${q.difficulty}</span>
          <span class="badge">${q.topic}</span>
        </div>
        <button class="ghost" onclick="showBankAnswer(${data.bank.indexOf(q)})">عرض الإجابة والشرح</button>
      </div>`).join("")
    : "<p class='note'>لا توجد أسئلة مطابقة.</p>";
}

function showBankAnswer(index){
  const q = getSubjectData(currentSubject).bank[index];
  alert(`الإجابة: ${q.options[q.answer]}\n\nالشرح:\n${q.explanation}`);
}

function startExam(){
  const data = getSubjectData(currentSubject);
  const count = parseInt(document.getElementById("examCount").value);
  const source = document.getElementById("examSource").value;

  let pool = data.bank;
  if(source !== "all") pool = pool.filter(q => q.sourceId === source);

  if(pool.length < count){
    alert(`المصدر يحتوي ${pool.length} سؤال فقط. اختر عددًا أقل أو أضف ملفات أكثر.`);
    return;
  }

  currentExam = shuffle(pool).slice(0, count);
  answers = {};
  currentIndex = 0;
  examSubmitted = false;

  document.getElementById("examSetup").classList.add("hidden");
  document.getElementById("examResult").classList.add("hidden");
  document.getElementById("examArea").classList.remove("hidden");
  renderQuestion();
}

function shuffle(array){
  return [...array].sort(() => Math.random() - 0.5);
}

function renderQuestion(){
  const q = currentExam[currentIndex];
  answers[currentIndex] ??= -1;

  document.getElementById("progressBar").style.width =
    `${((currentIndex + 1) / currentExam.length) * 100}%`;

  document.getElementById("questionBox").innerHTML = `
    <div class="item">
      <b>س${currentIndex + 1} من ${currentExam.length}</b>
      <p>${q.question}</p>
      ${q.options.map((option, i) => `
        <div class="option ${answers[currentIndex] === i ? "selected" : ""}"
             onclick="chooseAnswer(${i})">
          ${option}
        </div>`).join("")}
    </div>`;
}

function chooseAnswer(optionIndex){
  answers[currentIndex] = optionIndex;
  renderQuestion();
}

function moveQuestion(step){
  const next = currentIndex + step;
  if(next < 0 || next >= currentExam.length) return;
  currentIndex = next;
  renderQuestion();
}

function submitExam(){
  if(Object.values(answers).some(v => v === -1)){
    alert("أجب على جميع الأسئلة قبل التسليم.");
    return;
  }
  if(examSubmitted){
    alert("تم تسليم هذا الاختبار بالفعل.");
    return;
  }

  examSubmitted = true;
  const correctQuestions = currentExam.filter((q,i) => answers[i] === q.answer);
  const wrongQuestions = currentExam.filter((q,i) => answers[i] !== q.answer);
  const percent = Math.round(correctQuestions.length / currentExam.length * 100);

  const result = {
    date: new Date().toLocaleString("ar-SA"),
    percent,
    correct: correctQuestions.length,
    total: currentExam.length,
    strengths: [...new Set(correctQuestions.map(q => q.topic))],
    weaknesses: [...new Set(wrongQuestions.map(q => q.topic))],
    wrongQuestions
  };

  const data = getSubjectData(currentSubject);
  data.results[student] = data.results[student] || [];
  data.results[student].push(result);
  saveSubjectData(currentSubject, data);

  document.getElementById("examArea").classList.add("hidden");
  document.getElementById("examResult").classList.remove("hidden");
  document.getElementById("examResult").innerHTML = `
    <h3>تحليل الاختبار</h3>
    <div class="grid">
      <div class="stat"><b>${percent}%</b>النسبة</div>
      <div class="stat"><b>${result.correct}/${result.total}</b>إجابات صحيحة</div>
      <div class="stat"><b>${wrongQuestions.length}</b>أسئلة تحتاج مراجعة</div>
    </div>

    <h3>نقاط القوة</h3>
    <div>${result.strengths.map(t => `<span class="badge">${t}</span>`).join("") || "لا توجد بعد"}</div>

    <h3>نقاط الضعف</h3>
    <div>${result.weaknesses.map(t => `<span class="badge">${t}</span>`).join("") || "أداء ممتاز"}</div>

    <h3>خطة المراجعة</h3>
    <div class="answer">${
      wrongQuestions.length
      ? wrongQuestions.map(q => `• راجع: ${q.topic}\n${q.explanation}`).join("\n\n")
      : "أداء ممتاز. راجع الأخطاء الشائعة وحل أسئلة إضافية."
    }</div>

    <button class="ghost" onclick="renderSubjectContent()">العودة للمادة</button>`;
}

function renderResults(){
  const data = getSubjectData(currentSubject);
  const results = data.results[student] || [];

  document.getElementById("resultsList").innerHTML = results.length
    ? results.map((r,i) => `
      <div class="item">
        <b>اختبار ${i + 1}</b> — ${r.date}
        <div class="row">
          <span class="badge">${r.percent}%</span>
          <span class="badge">${r.correct}/${r.total}</span>
        </div>
        <p><b>نقاط الضعف:</b> ${r.weaknesses.join("، ") || "لا يوجد"}</p>
      </div>`).join("")
    : "<p class='note'>لم تُسلّم أي اختبار في هذه المادة بعد.</p>";
}

function askAI(){
  const question = document.getElementById("chatInput").value.trim();
  if(!question){ alert("اكتب الجزئية التي تريد شرحها"); return; }

  const data = getSubjectData(currentSubject);
  const allText = [...data.lectures, ...data.references]
    .map(x => x.text)
    .join(" ")
    .toLowerCase();

  const keywords = question.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const matches = keywords.filter(word => allText.includes(word));

  const answer = matches.length
    ? `وجدت علاقة بين سؤالك والمصادر المرفوعة.\n\nالكلمات المرتبطة: ${matches.join("، ")}\n\nالشرح المبسط:\n• راجع التعريف الأساسي للمصطلح.\n• اربطه بالآلية أو الحالة السريرية.\n• احفظ الفرق بينه وبين المفاهيم المشابهة.\n• راجع الأسئلة المرتبطة به في بنك الأسئلة.\n\nملاحظة: هذه النسخة تعمل ببحث محلي. عند ربط نموذج ذكاء اصطناعي عبر Backend سيتم توليد شرح مخصص من محتوى ملفاتك.`
    : "لم أجد كلمات كافية في المحاضرات أو المراجع المرفوعة. جرّب كتابة المصطلح بشكل أوضح أو تأكد من رفع الملف المناسب.";

  document.getElementById("chatAnswer").textContent = answer;
}

const savedStudent = localStorage.getItem("quizhub_student");
if(savedStudent){
  student = savedStudent;
  document.getElementById("studentName").value = student;
  login();
}

