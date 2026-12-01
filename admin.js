const ADMIN_PASSWORD = "CHANGE_THIS_PASSWORD";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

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

const subjects = [
  {id:"therapeutics", name:"Therapeutics"},
  {id:"genomics", name:"Genomics"},
  {id:"pharmacology", name:"Pharmacology"},
  {id:"pathology", name:"Pathology"},
  {id:"microbiology", name:"Microbiology"}
];

document.getElementById("fileSubject").innerHTML = subjects
  .map(s => `<option value="${s.id}">${s.name}</option>`).join("");

function adminLogin(){
  const pass = document.getElementById("adminPass").value;
  if(pass !== ADMIN_PASSWORD){
    alert("كلمة المرور غير صحيحة");
    return;
  }
  document.getElementById("adminPanel").classList.remove("hidden");
  renderAdminContent();
}

async function uploadContent(){
  const subjectId = document.getElementById("fileSubject").value;
  const type = document.getElementById("fileType").value;
  const title = document.getElementById("fileTitle").value.trim();
  const difficulty = document.getElementById("fileDifficulty").value;
  const file = document.getElementById("fileInput").files[0];
  let text = document.getElementById("fileText").value.trim();

  if(!title){ alert("أدخل عنوان الملف"); return; }
  if(file && file.name.endsWith(".pdf")){
    text = await extractPdfText(file);
  }
  if(!file && text.length < 100){
    alert("أضف ملفًا أو الصق نصًا كافيًا");
    return;
  }

  const questions = generateQuestions(text, title, difficulty);
  const content = {
    id: Date.now().toString(),
    title,
    type,
    difficulty,
    text,
    summary: makeSummary(text, title),
    shortcuts: makeShortcuts(text),
    questions
  };

  const subjectData = getSubjectData(subjectId);
  if(type === "lecture") subjectData.lectures.push(content);
  else subjectData.references.push(content);

  subjectData.bank.push(...questions);
  saveSubjectData(subjectId, subjectData);

  document.getElementById("fileTitle").value = "";
  document.getElementById("fileText").value = "";
  document.getElementById("fileInput").value = "";
  renderAdminContent();
  alert(`تم رفع المحتوى وتوليد ${questions.length} سؤال.`);
}

async function extractPdfText(file){
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
  let text = "";

  for(let i = 1; i <= pdf.numPages; i++){
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(" ") + "\n";
  }
  return text;
}

function sentences(text){
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.؟!])\s+/)
    .filter(s => s.length > 40)
    .slice(0, 60);
}

function makeSummary(text, title){
  const sents = sentences(text);
  return `ملخص ${title}\n\n` +
    sents.slice(0, 8).map((s,i) => `${i+1}. ${s}`).join("\n");
}

function makeShortcuts(text){
  return sentences(text).slice(0, 8).map(s => `• ${s.slice(0, 110)}...`);
}

function generateQuestions(text, title, difficulty){
  const sents = sentences(text);
  const questions = [];

  sents.slice(0, 15).forEach((sentence, i) => {
    const words = sentence.split(" ").filter(w => w.length > 4);
    if(words.length < 4) return;

    const correct = words[Math.floor(words.length / 2)];
    const distractors = ["مفهوم غير مرتبط", "معلومة خاطئة", "لا ينطبق", "مصطلح آخر"];
    const options = shuffle([correct, ...distractors.slice(0,3)]);

    questions.push({
      id: `${title}-${i}`,
      sourceTitle: title,
      sourceId: title,
      type: "mcq",
      question: `أي مصطلح يرتبط مباشرة بهذه العبارة؟\n\n“${sentence.slice(0, 180)}…”`,
      options,
      answer: options.indexOf(correct),
      explanation: `الإجابة الصحيحة مرتبطة بالعبارة التالية من ${title}: ${sentence}`,
      topic: correct,
      difficulty
    });
  });

  return questions;
}

function renderAdminContent(){
  const data = getData();
  let html = "";

  subjects.forEach(subject => {
    const subjectData = getSubjectData(subject.id);
    const total = subjectData.lectures.length + subjectData.references.length;
    if(!total) return;

    html += `
      <div class="item">
        <b>${subject.name}</b>
        <div class="row">
          <span class="badge">${subjectData.lectures.length} محاضرة</span>
          <span class="badge">${subjectData.references.length} مرجع</span>
          <span class="badge">${subjectData.bank.length} سؤال</span>
        </div>
      </div>`;
  });

  document.getElementById("adminContentList").innerHTML =
    html || "<p class='note'>لم يتم رفع أي محتوى بعد.</p>";
}

function shuffle(array){
  return [...array].sort(() => Math.random() - 0.5);
}

