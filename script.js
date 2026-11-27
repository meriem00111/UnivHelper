/* ===================== الأدوات المشتركة ===================== */
const $ = (s, r = document) => r.querySelector(s);                       // اختصار لاختيار عنصر
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }; // قراءة بيانات من المتصفح
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));       // حفظ بيانات في المتصفح
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // معرّف فريد
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); // حماية من إدخال أكواد
const page = document.body.dataset.page;                                 // معرّف الصفحة الحالية
const actions = {};                                                      // الأزرار: اسم الإجراء ← دالة
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) actions[b.dataset.act]?.(b.dataset.id); }); // مستمع واحد لكل الأزرار
const onSubmit = (id, fn) => $("#" + id)?.addEventListener("submit", e => { e.preventDefault(); fn(e.target); }); // ربط نموذج بدالة

/* ===================== الشريط الجانبي والوضع الليلي ===================== */
const pages = [["index.html", "🏠", "Home", "home"], ["courses.html", "📚", "Courses", "courses"], ["notes.html", "📝", "Notes", "notes"], ["exams.html", "⏳", "Exams", "exams"], ["about.html", "ℹ️", "About", "about"], ["help.html", "❓", "Help", "help"]]; // صفحات الموقع
const applyMode = m => {                                                 // تطبيق الوضع فاتح/ليلي
  document.documentElement.dataset.mode = m;                             // وضعه على وسم html
  localStorage.setItem("mode", JSON.stringify(m));                       // حفظه
  $("#modeBtn").textContent = m === "dark" ? "☀️ Light mode" : "🌙 Night mode"; // نص الزر
};
actions.mode = () => applyMode(document.documentElement.dataset.mode === "dark" ? "light" : "dark"); // تبديل الوضع
$("#side").innerHTML = `<a class="brand" href="index.html"><img src="logo.svg" alt=""><div>Univ<span class="h">H</span>elper</div></a>` + // الشعار والاسم
  `<nav>${pages.map(p => `<a href="${p[0]}" class="${p[3] === page ? "on" : ""}"><span>${p[1]}</span>${p[2]}</a>`).join("")}</nav>` + // الروابط
  `<button class="btn sm ghost" id="modeBtn" data-act="mode"></button>`; // زر الوضع الليلي
applyMode(document.documentElement.dataset.mode || "light");             // تطبيق الوضع المحفوظ

/* ===================== أدوات التعديل (نفس النموذج للإضافة والتعديل) ===================== */
let editing = null;                                                      // العنصر قيد التعديل (null = إضافة)
const startEdit = (id, fill) => {                                        // بدء التعديل وتعبئة النموذج
  editing = id; fill();                                                  // حفظ المعرّف وتعبئة الحقول
  $("#submitBtn").textContent = "Save changes"; $("#cancel").hidden = false; // تغيير الزر وإظهار الإلغاء
  $("#form").scrollIntoView({ behavior: "smooth", block: "center" });    // الانتقال للنموذج
};
const endEdit = () => {                                                  // العودة لوضع الإضافة
  editing = null; $("#submitBtn").textContent = $("#submitBtn").dataset.label; $("#cancel").hidden = true; $("#form").reset(); // إعادة الحالة الأولى
};
actions.cancelEdit = endEdit;                                            // زر Cancel
const saveItem = (key, d) => save(key, editing ? load(key, []).map(i => i.id === editing ? { ...i, ...d } : i) : [...load(key, []), { id: uid(), ...d }]); // حفظ عنصر جديد أو معدّل
const remove = (key, id) => { if (editing === id) endEdit(); save(key, load(key, []).filter(i => i.id !== id)); }; // حذف عنصر

/* ===================== Home: الاسم والترحيب ===================== */
if (page === "home") {
  const draw = () => {                                                   // رسم الصفحة حسب وجود الاسم
    const name = load("name", "");                                       // الاسم المحفوظ
    $("#hero").hidden = !name; $("#ask").hidden = !!name; $("#home").hidden = !name; // إظهار الترحيب أو سؤال الاسم
    if (name) {                                                          // إن وُجد الاسم
      const h = new Date().getHours();                                   // الساعة الحالية
      $("#hello").textContent = `${h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"}, ${name}`; // تحية حسب الوقت
      $("#date").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); // تاريخ اليوم
      $("#nCourses").textContent = load("courses", []).length;           // عدد المواد
      $("#nNotes").textContent = load("notes", []).filter(n => !n.done).length; // عدد الملاحظات غير المنجزة
    }
  };
  actions.changeName = () => { save("name", ""); draw(); $("#nameInput").focus(); }; // تغيير الاسم
  onSubmit("nameForm", f => { save("name", f.name.value.trim()); draw(); }); // حفظ الاسم
  draw();                                                                // أول رسم
}

/* ===================== Courses ===================== */
if (page === "courses") {
  /* --- تخزين الملفات في IndexedDB لأن localStorage صغير ولا يتسع للملفات --- */
  const db = new Promise((ok, no) => {                                   // فتح قاعدة بيانات الملفات
    const r = indexedDB.open("univhelper", 1);                           // اسم القاعدة ونسختها
    r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }); // جدول الملفات
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);     // نجاح أو فشل الفتح
  });
  const tx = (mode, fn) => db.then(d => new Promise((ok, no) => {        // تنفيذ عملية على جدول الملفات
    const t = d.transaction("files", mode), out = fn(t.objectStore("files")); // بدء العملية
    t.oncomplete = () => ok(out && out.result); t.onerror = () => no(t.error); // انتهاء العملية
  }));
  const size = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB"; // حجم مقروء
  let urls = [];                                                         // روابط الفتح المؤقتة لتحريرها عند إعادة الرسم
  const draw = async () => {                                             // رسم المواد مع ملفات كل مادة
    const cs = load("courses", []);                                      // قراءة المواد
    const fs = await tx("readonly", s => s.getAll()).catch(() => []);    // قراءة كل الملفات المحفوظة
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];                // تحرير الروابط القديمة
    const files = c => (fs || []).filter(f => f.course === c.id).map(f => { // ملفات مادة واحدة
      const u = URL.createObjectURL(f.blob); urls.push(u);               // رابط لفتح الملف
      return `<div class="file"><span class="grow">📄 ${esc(f.name)}</span><span class="chip">${size(f.size)}</span>
        <a class="btn sm ghost" href="${u}" target="_blank" rel="noopener">Open</a>
        <a class="btn sm ghost" href="${u}" download="${esc(f.name)}">Download</a>
        <button class="btn sm danger" data-act="delFile" data-id="${f.id}">Delete</button></div>`;
    }).join("") || `<p class="none">No files yet.</p>`;                  // سطر لكل ملف أو رسالة فارغة
    $("#list").innerHTML = cs.length ? cs.map(c => `
      <div class="card row"><div class="grow"><b>${esc(c.name)}</b></div><span class="chip">Coef ${c.coef}</span>
      <button class="btn sm ghost" data-act="edit" data-id="${c.id}">Edit</button>
      <button class="btn sm danger" data-act="del" data-id="${c.id}">Delete</button>
      <div class="files"><button class="btn sm" data-act="pick" data-id="${c.id}">📎 Add files</button><input type="file" multiple hidden data-course="${c.id}">${files(c)}</div></div>`).join("") : `<p class="empty">No courses yet. Add your first course above.</p>`; // بطاقة لكل مادة وتحتها زر الملفات
  };
  actions.pick = id => $(`input[data-course="${id}"]`).click();           // زر Add files يفتح اختيار الملفات
  document.addEventListener("change", async e => {                       // عند اختيار ملفات
    const i = e.target.closest("input[data-course]"); if (!i || !i.files.length) return; // التأكد من الحقل
    const list = [...i.files];                                           // الملفات المختارة
    try { await tx("readwrite", s => { list.forEach(f => s.put({ id: uid(), course: i.dataset.course, name: f.name, size: f.size, blob: f })); }); } // حفظها مع معرّف المادة
    catch { alert("The files could not be saved in this browser."); }    // رسالة عند الفشل
    draw();                                                              // تحديث القائمة
  });
  actions.delFile = async id => { await tx("readwrite", s => { s.delete(id); }).catch(() => {}); draw(); }; // حذف ملف واحد
  actions.edit = id => { const c = load("courses", []).find(x => x.id === id); startEdit(id, () => { $("#form").name.value = c.name; $("#form").coef.value = c.coef; }); }; // تعديل مادة
  actions.del = id => {                                                  // حذف مادة مع كل ملفاتها
    remove("courses", id); draw();                                       // حذف المادة
    tx("readwrite", s => { const r = s.getAll(); r.onsuccess = () => r.result.filter(f => f.course === id).forEach(f => s.delete(f.id)); return r; }).catch(() => {}); // حذف ملفاتها
  };
  onSubmit("form", f => { saveItem("courses", { name: f.name.value.trim(), coef: +f.coef.value }); endEdit(); draw(); }); // حفظ مادة
  draw();                                                                // أول رسم
}

/* ===================== Notes ===================== */
if (page === "notes") {
  const draw = () => {                                                   // رسم الملاحظات
    const items = load("notes", []);                                     // قراءة الملاحظات
    const col = done => items.filter(i => !!i.done === done).map(i => `
      <div class="item ${done ? "done" : ""}"><div class="grow"><b>${esc(i.title)}</b>${i.text ? `<p>${esc(i.text).replace(/\n/g, "<br>")}</p>` : ""}</div>
      <div class="acts"><button class="btn sm ${done ? "ghost" : ""}" data-act="toggle" data-id="${i.id}">${done ? "Restore" : "Mark done"}</button>
      <button class="btn sm ghost" data-act="edit" data-id="${i.id}">Edit</button>
      <button class="btn sm danger" data-act="del" data-id="${i.id}">Delete</button></div></div>`).join("") || `<p class="empty">${done ? "Nothing completed yet." : "All clear. Add a note above."}</p>`; // عمود
    $("#todo").innerHTML = col(false); $("#done").innerHTML = col(true); // تعبئة العمودين
    $("#nTodo").textContent = items.filter(i => !i.done).length; $("#nDone").textContent = items.filter(i => i.done).length; // العدادات
  };
  actions.toggle = id => { save("notes", load("notes", []).map(i => i.id === id ? { ...i, done: !i.done } : i)); draw(); }; // نقل بين القائمتين
  actions.edit = id => { const n = load("notes", []).find(x => x.id === id); startEdit(id, () => { $("#form").title.value = n.title; $("#form").text.value = n.text || ""; }); }; // تعديل ملاحظة
  actions.del = id => { remove("notes", id); draw(); };                  // حذف قبل أو بعد الإنجاز
  onSubmit("form", f => { saveItem("notes", editing ? { title: f.title.value.trim(), text: f.text.value.trim() } : { title: f.title.value.trim(), text: f.text.value.trim(), done: false }); endEdit(); draw(); }); // حفظ ملاحظة
  draw();                                                                // أول رسم
}

/* ===================== Exams: التاريخ والوقت والمكان فقط ===================== */
if (page === "exams") {
  document.querySelectorAll(".pick input").forEach(i => i.addEventListener("click", () => { try { i.showPicker(); } catch {} })); // الضغط على التاريخ/الوقت يفتح المنتقي
  const draw = () => {                                                   // رسم الامتحانات
    const ex = [...load("exams", [])].sort((a, b) => new Date(a.dt) - new Date(b.dt)); // مرتبة بالتاريخ
    $("#list").innerHTML = ex.length ? ex.map(e => `
      <div class="card row"><div class="grow"><b>${esc(e.course)}</b>
        <div class="chips"><span class="chip">📅 ${new Date(e.dt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span><span class="chip">🕒 ${e.dt.slice(11, 16)}</span>${e.place ? `<span class="chip">📍 ${esc(e.place)}</span>` : ""}</div></div>
      <button class="btn sm ghost" data-act="edit" data-id="${e.id}">Edit</button><button class="btn sm danger" data-act="del" data-id="${e.id}">Delete</button></div>`).join("") : `<p class="empty">No exams yet. Choose the date, the time and the place above, then press Done.</p>`; // بطاقة لكل امتحان
  };
  actions.edit = id => { const e = load("exams", []).find(x => x.id === id); startEdit(id, () => { const f = $("#form"); f.course.value = e.course; f.date.value = e.dt.slice(0, 10); f.hour.value = e.dt.slice(11, 13); f.min.value = e.dt.slice(14, 16); f.place.value = e.place || ""; }); }; // تعديل امتحان
  actions.del = id => { remove("exams", id); draw(); };                  // حذف امتحان
  onSubmit("form", f => { saveItem("exams", { course: f.course.value.trim(), dt: `${f.date.value}T${f.hour.value}:${f.min.value}`, place: f.place.value.trim() }); endEdit(); draw(); }); // زر Done يحفظ الامتحان
  draw();                                                                // أول رسم
}
