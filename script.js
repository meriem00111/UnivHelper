/*
   1) أدوات بسيطة (قراءة وحفظ البيانات)
   2) الشريط الجانبي والوضع الليلي
   3) أدوات التعديل
   4) صفحة Home
   5) صفحة Courses (مع ملفات كل مادة)
   6) صفحة Notes
   7) صفحة Exams
   8) الضغط على الأزرار
   9) تشغيل الصفحة المناسبة
*/
/* 1) أدوات بسيطة  */

// اسم الصفحة الحالية، مكتوب في وسم body داخل ملف HTML:  <body data-page="home">
const page = document.body.dataset.page;

// قراءة بيانات من المتصفح (localStorage). إذا لم نجد شيئاً نرجع القيمة الافتراضية
function getData(key, defaultValue) {
  const text = localStorage.getItem(key);   // النص المحفوظ
  if (text === null) {                      // لا يوجد شيء محفوظ
    return defaultValue;
  }
  try {
    return JSON.parse(text);                // نحوّل النص إلى بيانات (قائمة أو نص ...)
  } catch (error) {
    return defaultValue;                    // النص تالف، نرجع القيمة الافتراضية
  }
}

// حفظ بيانات في المتصفح (localStorage). نحوّلها إلى نص بـ JSON.stringify
function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// صنع معرّف فريد لكل عنصر (مادة أو ملاحظة أو امتحان أو ملف)
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// حماية: نحوّل الرموز الخاصة في HTML إلى نص عادي حتى لا يُنفَّذ ما يكتبه المستخدم كأنه كود
function safe(text) {
  text = String(text);
  text = text.replace(/&/g, "&amp;");
  text = text.replace(/</g, "&lt;");
  text = text.replace(/>/g, "&gt;");
  text = text.replace(/"/g, "&quot;");
  text = text.replace(/'/g, "&#39;");
  return text;
}

// البحث عن عنصر (مادة أو ملاحظة أو امتحان) داخل قائمة محفوظة بواسطة المعرّف
function findItem(key, id) {
  const items = getData(key, []);
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === id) {
      return items[i];
    }
  }
  return null;
}


/* 2) الشريط الجانبي والوضع الليلي  */

// صفحات الموقع: اسم الملف، الأيقونة، الاسم الظاهر، ومعرّف الصفحة
const pagesList = [
  { file: "index.html",   icon: "🏠", name: "Home",    id: "home" },
  { file: "courses.html", icon: "📚", name: "Courses", id: "courses" },
  { file: "notes.html",   icon: "📝", name: "Notes",   id: "notes" },
  { file: "exams.html",   icon: "⏳", name: "Exams",   id: "exams" },
  { file: "about.html",   icon: "ℹ️", name: "About",   id: "about" },
  { file: "help.html",    icon: "❓", name: "Help",    id: "help" }
];

// تطبيق الوضع: "light" (فاتح) أو "dark" (ليلي)
function setMode(mode) {
  document.documentElement.dataset.mode = mode;   // نكتبه على وسم html فيغيّر CSS الألوان
  saveData("mode", mode);                         // نحفظه ليبقى بعد إعادة فتح الموقع
  const button = document.getElementById("modeBtn");
  if (mode === "dark") {
    button.textContent = "☀️ Light mode";
  } else {
    button.textContent = "🌙 Night mode";
  }
}

// زر الوضع الليلي: إذا كان الوضع ليلياً نرجع للفاتح، وإلا نذهب إلى الليلي
function toggleMode() {
  if (document.documentElement.dataset.mode === "dark") {
    setMode("light");
  } else {
    setMode("dark");
  }
}

// بناء الشريط الجانبي: الشعار ثم روابط الصفحات ثم زر الوضع الليلي
function buildSidebar() {
  let links = "";
  for (let i = 0; i < pagesList.length; i++) {
    const p = pagesList[i];
    let className = "";
    if (p.id === page) {
      className = "on";                           // الصفحة الحالية تأخذ الصنف on (لون التدرج)
    }
    links += `<a href="${p.file}" class="${className}"><span>${p.icon}</span>${p.name}</a>`;
  }

  const sidebar = document.getElementById("side");
  sidebar.innerHTML =
    `<a class="brand" href="index.html"><img src="logo.svg" alt=""><div>Univ<span class="h">H</span>elper</div></a>` +
    `<nav>${links}</nav>` +
    `<button class="btn sm ghost" id="modeBtn" data-act="mode"></button>`;
}

buildSidebar();

// الوضع تم وضعه على html من الكود الصغير داخل head. هنا نطبّقه على نص الزر ونحفظه
let startMode = document.documentElement.dataset.mode;
if (!startMode) {
  startMode = "light";
}
setMode(startMode);


/*  3) أدوات التعديل  */
/* نفس النموذج يُستعمل للإضافة وللتعديل. المتغير editingId يقول أي عنصر نعدّله (null = إضافة) */

let editingId = null;

// بدء التعديل: نحفظ المعرّف ونغيّر نص الزر ونظهر زر Cancel
function startEditing(id) {
  editingId = id;
  document.getElementById("submitBtn").textContent = "Save changes";
  document.getElementById("cancel").hidden = false;
  document.getElementById("form").scrollIntoView({ behavior: "smooth", block: "center" });
}

// إنهاء التعديل: نرجع إلى وضع الإضافة ونفرّغ النموذج
function stopEditing() {
  editingId = null;
  const submitButton = document.getElementById("submitBtn");
  submitButton.textContent = submitButton.dataset.label;   // النص الأصلي مخزّن في data-label
  document.getElementById("cancel").hidden = true;
  document.getElementById("form").reset();
}

// حفظ عنصر: إذا كنا نعدّل نحدّث العنصر القديم، وإلا نضيف عنصراً جديداً
function saveItem(key, data) {
  const items = getData(key, []);

  if (editingId !== null) {
    for (let i = 0; i < items.length; i++) {
      if (items[i].id === editingId) {
        Object.assign(items[i], data);        // نبدّل الحقول الجديدة ونبقي الباقي
      }
    }
  } else {
    data.id = makeId();                       // عنصر جديد يأخذ معرّفاً
    items.push(data);
  }

  saveData(key, items);
}

// حذف عنصر من قائمة محفوظة
function removeItem(key, id) {
  if (editingId === id) {
    stopEditing();                            // إن كنا نعدّله نلغي التعديل أولاً
  }
  const items = getData(key, []);
  const remaining = [];
  for (let i = 0; i < items.length; i++) {
    if (items[i].id !== id) {
      remaining.push(items[i]);
    }
  }
  saveData(key, remaining);
}


/*  4) صفحة Home */

function drawHome() {
  const name = getData("name", "");
  const hasName = name !== "";

  // إن وُجد الاسم نظهر الترحيب، وإلا نظهر سؤال الاسم
  document.getElementById("hero").hidden = !hasName;
  document.getElementById("ask").hidden = hasName;
  document.getElementById("home").hidden = !hasName;

  if (hasName) {
    // التحية حسب ساعة اليوم
    const hour = new Date().getHours();
    let greeting = "Good evening";
    if (hour < 12) {
      greeting = "Good morning";
    } else if (hour < 18) {
      greeting = "Good afternoon";
    }
    document.getElementById("hello").textContent = greeting + ", " + name;

    // تاريخ اليوم
    document.getElementById("date").textContent = new Date().toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    // عدد المواد
    document.getElementById("nCourses").textContent = getData("courses", []).length;

    // عدد الملاحظات غير المنجزة
    const notes = getData("notes", []);
    let openNotes = 0;
    for (let i = 0; i < notes.length; i++) {
      if (!notes[i].done) {
        openNotes = openNotes + 1;
      }
    }
    document.getElementById("nNotes").textContent = openNotes;
  }
}

// زر Change name: نمسح الاسم المحفوظ فيظهر السؤال من جديد
function changeName() {
  saveData("name", "");
  drawHome();
  document.getElementById("nameInput").focus();
}

function startHomePage() {
  // عند إرسال نموذج الاسم نحفظه ونعيد الرسم
  document.getElementById("nameForm").addEventListener("submit", function (event) {
    event.preventDefault();                   // نمنع إعادة تحميل الصفحة
    saveData("name", document.getElementById("nameInput").value.trim());
    drawHome();
  });
  drawHome();
}


/*  5) صفحة Courses  */
/* ملفات كل مادة تُحفظ في IndexedDB لأن localStorage صغير (حوالي 5MB) ولا يتسع للملفات */

let database = null;      // الاتصال بقاعدة بيانات الملفات
let openedLinks = [];     // روابط فتح الملفات المؤقتة (نحرّرها عند كل رسم جديد)

// فتح (أو إنشاء) قاعدة البيانات "univhelper" التي فيها جدول "files"
function openDatabase(whenReady) {
  const request = indexedDB.open("univhelper", 1);

  // تُنفَّذ أول مرة فقط: ننشئ جدول الملفات، ومفتاحه الحقل id
  request.onupgradeneeded = function () {
    request.result.createObjectStore("files", { keyPath: "id" });
  };
  request.onsuccess = function () {
    database = request.result;
    whenReady();
  };
  request.onerror = function () {
    database = null;
    whenReady();
  };
}

// قراءة كل الملفات المحفوظة
function getAllFiles(callback) {
  if (database === null) {
    callback([]);
    return;
  }
  const request = database.transaction("files", "readonly").objectStore("files").getAll();
  request.onsuccess = function () {
    callback(request.result);
  };
  request.onerror = function () {
    callback([]);
  };
}

// حفظ ملفات جديدة لمادة معيّنة
function addFiles(courseId, fileList, callback) {
  if (database === null) {
    alert("The files could not be saved in this browser.");
    callback();
    return;
  }
  const transaction = database.transaction("files", "readwrite");
  const store = transaction.objectStore("files");
  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    // added = وقت الإضافة، و position = ترتيب الملف في الاختيار. بهما نعرض الملفات بترتيب إضافتها
    store.put({ id: makeId(), course: courseId, name: file.name, size: file.size, blob: file, added: Date.now(), position: i });
  }
  transaction.oncomplete = function () {
    callback();
  };
  transaction.onerror = function () {
    alert("The files could not be saved in this browser.");
    callback();
  };
}

// حذف ملف واحد
function deleteFile(fileId, callback) {
  if (database === null) {
    callback();
    return;
  }
  const transaction = database.transaction("files", "readwrite");
  transaction.objectStore("files").delete(fileId);
  transaction.oncomplete = function () {
    callback();
  };
  transaction.onerror = function () {
    callback();
  };
}

// حذف كل ملفات مادة (عند حذف المادة)
function deleteFilesOfCourse(courseId) {
  if (database === null) {
    return;
  }
  const transaction = database.transaction("files", "readwrite");
  const store = transaction.objectStore("files");
  const request = store.getAll();
  request.onsuccess = function () {
    for (let i = 0; i < request.result.length; i++) {
      if (request.result[i].course === courseId) {
        store.delete(request.result[i].id);
      }
    }
  };
}

// تحويل حجم الملف إلى نص مقروء (KB أو MB)
function formatSize(bytes) {
  if (bytes < 1048576) {
    let kb = Math.round(bytes / 1024);
    if (kb < 1) {
      kb = 1;
    }
    return kb + " KB";
  }
  return (bytes / 1048576).toFixed(1) + " MB";
}

// بناء HTML لملفات مادة واحدة
function buildFilesHtml(course, allFiles) {
  let html = "";
  for (let i = 0; i < allFiles.length; i++) {
    const file = allFiles[i];
    if (file.course !== course.id) {
      continue;                                       // ملف مادة أخرى، نتجاهله
    }
    const link = URL.createObjectURL(file.blob);      // رابط مؤقت لفتح الملف
    openedLinks.push(link);
    html += `<div class="file"><span class="grow">📄 ${safe(file.name)}</span><span class="chip">${formatSize(file.size)}</span>
      <a class="btn sm ghost" href="${link}" target="_blank" rel="noopener">Open</a>
      <a class="btn sm ghost" href="${link}" download="${safe(file.name)}">Download</a>
      <button class="btn sm danger" data-act="delFile" data-id="${file.id}">Delete</button></div>`;
  }
  if (html === "") {
    html = `<p class="none">No files yet.</p>`;
  }
  return html;
}

// رسم قائمة المواد وتحت كل مادة زر الملفات
function drawCourses() {
  const courses = getData("courses", []);

  getAllFiles(function (allFiles) {
    // نرتّب الملفات: الأقدم إضافةً أولاً، وفي نفس الدفعة حسب ترتيب الاختيار
    allFiles.sort(function (a, b) {
      if ((a.added || 0) !== (b.added || 0)) {
        return (a.added || 0) - (b.added || 0);
      }
      return (a.position || 0) - (b.position || 0);
    });

    // نحرّر الروابط القديمة قبل صنع روابط جديدة
    for (let i = 0; i < openedLinks.length; i++) {
      URL.revokeObjectURL(openedLinks[i]);
    }
    openedLinks = [];

    const list = document.getElementById("list");

    if (courses.length === 0) {
      list.innerHTML = `<p class="empty">No courses yet. Add your first course above.</p>`;
      return;
    }

    let html = "";
    for (let i = 0; i < courses.length; i++) {
      const course = courses[i];
      html += `
      <div class="card row"><div class="grow"><b>${safe(course.name)}</b></div><span class="chip">Coef ${course.coef}</span>
      <button class="btn sm ghost" data-act="edit" data-id="${course.id}">Edit</button>
      <button class="btn sm danger" data-act="del" data-id="${course.id}">Delete</button>
      <div class="files"><button class="btn sm" data-act="pick" data-id="${course.id}">📎 Add files</button><input type="file" multiple hidden data-course="${course.id}">${buildFilesHtml(course, allFiles)}</div></div>`;
    }
    list.innerHTML = html;
  });
}

// زر Add files: نفتح نافذة اختيار الملفات الخاصة بهذه المادة
function pickFiles(courseId) {
  document.querySelector('input[data-course="' + courseId + '"]').click();
}

// زر Edit: نملأ النموذج ببيانات المادة
function editCourse(id) {
  const course = findItem("courses", id);
  startEditing(id);
  const form = document.getElementById("form");
  form.elements["name"].value = course.name;
  form.elements["coef"].value = course.coef;
}

// زر Delete: نحذف المادة وكل ملفاتها
function deleteCourse(id) {
  removeItem("courses", id);
  drawCourses();
  deleteFilesOfCourse(id);
}

function startCoursesPage() {
  const form = document.getElementById("form");

  // إرسال النموذج: نحفظ المادة (جديدة أو معدّلة)
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    saveItem("courses", {
      name: form.elements["name"].value.trim(),
      coef: Number(form.elements["coef"].value)
    });
    stopEditing();
    drawCourses();
  });

  // عند اختيار ملفات من أي مادة: نحفظها ثم نعيد الرسم
  document.getElementById("list").addEventListener("change", function (event) {
    const input = event.target;
    if (input.dataset.course === undefined || input.files.length === 0) {
      return;
    }
    addFiles(input.dataset.course, input.files, drawCourses);
  });

  openDatabase(drawCourses);   // نفتح القاعدة ثم نرسم المواد
}


/*6) صفحة Notes */

// بناء عمود: done = false لعمود To do ، و done = true لعمود Completed
function buildNotesColumn(notes, done) {
  let html = "";

  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    if (Boolean(note.done) !== done) {
      continue;                                     // ملاحظة تنتمي للعمود الآخر
    }

    let itemClass = "item";
    let toggleClass = "btn sm";
    let toggleText = "Mark done";
    if (done) {
      itemClass = "item done";
      toggleClass = "btn sm ghost";
      toggleText = "Restore";
    }

    let details = "";
    if (note.text) {
      details = "<p>" + safe(note.text).replace(/\n/g, "<br>") + "</p>";   // سطر جديد يصبح <br>
    }

    html += `
      <div class="${itemClass}"><div class="grow"><b>${safe(note.title)}</b>${details}</div>
      <div class="acts"><button class="${toggleClass}" data-act="toggle" data-id="${note.id}">${toggleText}</button>
      <button class="btn sm ghost" data-act="edit" data-id="${note.id}">Edit</button>
      <button class="btn sm danger" data-act="del" data-id="${note.id}">Delete</button></div></div>`;
  }

  if (html === "") {
    if (done) {
      html = `<p class="empty">Nothing completed yet.</p>`;
    } else {
      html = `<p class="empty">All clear. Add a note above.</p>`;
    }
  }
  return html;
}

function drawNotes() {
  const notes = getData("notes", []);

  document.getElementById("todo").innerHTML = buildNotesColumn(notes, false);
  document.getElementById("done").innerHTML = buildNotesColumn(notes, true);

  // العدادان بجانب عنواني العمودين
  let todoCount = 0;
  let doneCount = 0;
  for (let i = 0; i < notes.length; i++) {
    if (notes[i].done) {
      doneCount = doneCount + 1;
    } else {
      todoCount = todoCount + 1;
    }
  }
  document.getElementById("nTodo").textContent = todoCount;
  document.getElementById("nDone").textContent = doneCount;
}

// زر Mark done / Restore: ننقل الملاحظة بين العمودين
function toggleNote(id) {
  const notes = getData("notes", []);
  for (let i = 0; i < notes.length; i++) {
    if (notes[i].id === id) {
      notes[i].done = !notes[i].done;
    }
  }
  saveData("notes", notes);
  drawNotes();
}

// زر Edit: نملأ النموذج ببيانات الملاحظة
function editNote(id) {
  const note = findItem("notes", id);
  startEditing(id);
  const form = document.getElementById("form");
  form.elements["title"].value = note.title;
  form.elements["text"].value = note.text || "";
}

function deleteNote(id) {
  removeItem("notes", id);
  drawNotes();
}

function startNotesPage() {
  const form = document.getElementById("form");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = {
      title: form.elements["title"].value.trim(),
      text: form.elements["text"].value.trim()
    };
    if (editingId === null) {
      data.done = false;                          // الملاحظة الجديدة تبدأ غير منجزة
    }
    saveItem("notes", data);
    stopEditing();
    drawNotes();
  });

  drawNotes();
}


/*  7) صفحة Exams */

function drawExams() {
  // ننسخ القائمة ثم نرتّبها حسب التاريخ (الأقرب أولاً)
  const exams = getData("exams", []);
  exams.sort(function (a, b) {
    return new Date(a.dt) - new Date(b.dt);
  });

  const list = document.getElementById("list");

  if (exams.length === 0) {
    list.innerHTML = `<p class="empty">No exams yet. Choose the date, the time and the place above, then press Done.</p>`;
    return;
  }

  let html = "";
  for (let i = 0; i < exams.length; i++) {
    const exam = exams[i];

    // التاريخ مكتوب بالكامل مثل: Wednesday, 20 January 2027
    const dateText = new Date(exam.dt).toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const timeText = exam.dt.slice(11, 16);          // الوقت فقط، مثل 14:30

    let placeChip = "";
    if (exam.place) {
      placeChip = `<span class="chip">📍 ${safe(exam.place)}</span>`;
    }

    html += `
      <div class="card row"><div class="grow"><b>${safe(exam.course)}</b>
        <div class="chips"><span class="chip">📅 ${dateText}</span><span class="chip">🕒 ${timeText}</span>${placeChip}</div></div>
      <button class="btn sm ghost" data-act="edit" data-id="${exam.id}">Edit</button><button class="btn sm danger" data-act="del" data-id="${exam.id}">Delete</button></div>`;
  }
  list.innerHTML = html;
}

// زر Edit: نملأ النموذج ببيانات الامتحان
function editExam(id) {
  const exam = findItem("exams", id);
  startEditing(id);
  const form = document.getElementById("form");
  form.elements["course"].value = exam.course;
  form.elements["date"].value = exam.dt.slice(0, 10);     // 2027-01-20
  form.elements["hour"].value = exam.dt.slice(11, 13);    // 14
  form.elements["min"].value = exam.dt.slice(14, 16);     // 30
  form.elements["place"].value = exam.place || "";
}

function deleteExam(id) {
  removeItem("exams", id);
  drawExams();
}

function startExamsPage() {
  const form = document.getElementById("form");

  // الضغط على خانة التاريخ يفتح التقويم مباشرة
  const dateInputs = document.querySelectorAll(".pick input");
  for (let i = 0; i < dateInputs.length; i++) {
    dateInputs[i].addEventListener("click", function (event) {
      try {
        event.currentTarget.showPicker();
      } catch (error) {
        // بعض المتصفحات لا تدعم showPicker، لا مشكلة
      }
    });
  }

  // زر Done: نحفظ الامتحان. التاريخ والوقت يُحفظان معاً في الحقل dt مثل 2027-01-20T14:30
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    saveItem("exams", {
      course: form.elements["course"].value.trim(),
      dt: form.elements["date"].value + "T" + form.elements["hour"].value + ":" + form.elements["min"].value,
      place: form.elements["place"].value.trim()
    });
    stopEditing();
    drawExams();
  });

  drawExams();
}


/* 8) الضغط على الأزرار  */
/* الأزرار التي نصنعها بالجافاسكريبت تُنشأ من جديد عند كل رسم، لذلك نضع مستمعاً واحداً على الصفحة كلها.
   كل زر عنده data-act (اسم العمل) و data-id (معرّف العنصر). */

document.addEventListener("click", function (event) {
  const button = event.target.closest("[data-act]");   // أقرب زر له data-act
  if (button === null) {
    return;                                            // الضغطة ليست على زر
  }

  const action = button.dataset.act;
  const id = button.dataset.id;

  if (action === "mode") {
    toggleMode();
  } else if (action === "cancelEdit") {
    stopEditing();
  } else if (action === "changeName") {
    changeName();
  } else if (action === "edit") {
    if (page === "courses") {
      editCourse(id);
    } else if (page === "notes") {
      editNote(id);
    } else if (page === "exams") {
      editExam(id);
    }
  } else if (action === "del") {
    if (page === "courses") {
      deleteCourse(id);
    } else if (page === "notes") {
      deleteNote(id);
    } else if (page === "exams") {
      deleteExam(id);
    }
  } else if (action === "toggle") {
    toggleNote(id);
  } else if (action === "pick") {
    pickFiles(id);
  } else if (action === "delFile") {
    deleteFile(id, drawCourses);
  }
});


/* 9) تشغيل الصفحة المناسبة  */

if (page === "home") {
  startHomePage();
} else if (page === "courses") {
  startCoursesPage();
} else if (page === "notes") {
  startNotesPage();
} else if (page === "exams") {
  startExamsPage();
}
