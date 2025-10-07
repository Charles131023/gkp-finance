/* ===========================
   SI Keuangan GKP - Frontend
   Penyimpanan: localStorage
   =========================== */

// ---------- Util ----------
const fmtIDR = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
const q = (sel) => document.querySelector(sel);
const qa = (sel) => Array.from(document.querySelectorAll(sel));
const toInt = (v) => parseInt(v ?? 0, 10) || 0;
const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// ---------- Storage ----------
const STORE_KEY = "gkp_finance_v1";
const defaultData = () => ({
  users: [
    { username: "admin", password: "admin123", role: "admin" },
    { username: "bendahara", password: "12345", role: "bendahara" },
    { username: "validator", password: "12345", role: "validator" },
  ],
  session: { user: null },

  // Master
  departments: [
    { id: uid(), kode: "PP", nama: "Peribadahan & Pembinaan" },
    { id: uid(), kode: "KK", nama: "Keesaan & Kesaksian" },
    { id: uid(), kode: "LITBANG", nama: "Penelitian & Pengembangan" },
    { id: uid(), kode: "SARDAN", nama: "Sarana & Dana" },
    { id: uid(), kode: "PR", nama: "Pemuda Remaja" },
    { id: uid(), kode: "SMA", nama: "Sekolah Minggu" },
    { id: uid(), kode: "P", nama: "Perempuan" },
    { id: uid(), kode: "K", nama: "Pria" },
    { id: uid(), kode: "RT", nama: "Rumah Tangga" },
    { id: uid(), kode: "UM", nama: "Umum" },
  ],
  accounts: [
    // Pendapatan
    { id: uid(), kode: "4101", nama: "Persembahan Kantong 1-3", jenis: "IN" },
    { id: uid(), kode: "4102", nama: "Persembahan Kotak Khusus", jenis: "IN" },
    { id: uid(), kode: "4103", nama: "Persembahan Tetap Bulanan", jenis: "IN" },
    { id: uid(), kode: "4104", nama: "Persembahan Dana Tetap", jenis: "IN" },
    { id: uid(), kode: "4105", nama: "Persembahan Syukur", jenis: "IN" },
    // Beban/Pengeluaran
    { id: uid(), kode: "5101", nama: "Operasional Gereja", jenis: "OUT" },
    { id: uid(), kode: "5102", nama: "Program Pelayanan", jenis: "OUT" },
    { id: uid(), kode: "5103", nama: "Diakonia", jenis: "OUT" },
    { id: uid(), kode: "5104", nama: "Sarana & Pemeliharaan", jenis: "OUT" },
  ],

  // Data
  transactions: [
    {
      id: uid(),
      date: dayjs().startOf("month").add(1, "day").format("YYYY-MM-DD"),
      type: "IN",
      deptId: null,
      accountId: null,
      amount: 2500000,
      ref: "KUM-001",
      note: "Persembahan minggu I",
      status: "draft",
    },
    {
      id: uid(),
      date: dayjs().startOf("month").add(2, "day").format("YYYY-MM-DD"),
      type: "OUT",
      deptId: null,
      accountId: null,
      amount: 750000,
      ref: "OP-001",
      note: "Listrik & Air",
      status: "validated",
    },
  ],
  budgets: [
    // akan diisi seed saat init()
  ],

  // Kehadiran per departemen
  attendance: [
    // contoh seed
    {
      id: uid(),
      date: dayjs().format("YYYY-MM-DD"),
      deptId: null,
      male: 10,
      female: 12,
      child: 6,
      note: "Contoh data",
    },
  ],

  settings: {
    reportDueDay: 10, // reminder: tanggal 10 tiap bulan
  },
});

let DB = load();
function load() {
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) {
    const init = defaultData();
    // kaitkan seed transaksi ke dept/akun pertama
    const anyDept = init.departments[0]?.id || null;
    const firstIN = init.accounts.find((a) => a.jenis === "IN")?.id || null;
    const firstOUT = init.accounts.find((a) => a.jenis === "OUT")?.id || null;
    init.transactions[0].deptId = anyDept;
    init.transactions[0].accountId = firstIN;
    init.transactions[1].deptId = anyDept;
    init.transactions[1].accountId = firstOUT;

    // seed anggaran (tahun berjalan)
    init.budgets.push({
      id: uid(),
      tahun: dayjs().year(),
      deptId: anyDept,
      accountId: firstOUT,
      amount: 20000000,
    });

    // kaitkan seed kehadiran
    init.attendance[0].deptId = anyDept;

    localStorage.setItem(STORE_KEY, JSON.stringify(init));
    return structuredClone(init);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = defaultData();
  }
  // migrasi field baru agar backward compatible
  if (!parsed.attendance) parsed.attendance = [];
  if (!parsed.budgets) parsed.budgets = [];
  if (!parsed.settings) parsed.settings = { reportDueDay: 10 };
  if (!parsed.users) parsed.users = defaultData().users;
  localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
  return parsed;
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(DB));
}

// Session helpers
const currentUser = () => DB.session.user; // {username, role} | null
const login = (u, p) => {
  const f = DB.users.find((x) => x.username === u && x.password === p);
  if (!f) return false;
  DB.session.user = { username: f.username, role: f.role };
  save();
  return true;
};
const logout = () => {
  DB.session.user = null;
  save();
};

// ---------- UI State ----------
const sections = {
  dashboard: q("#section-dashboard"),
  transaksi: q("#section-transaksi"),
  kehadiran: q("#section-kehadiran"),
  anggaran: q("#section-anggaran"),
  "master-akun": q("#section-master-akun"),
  "master-dept": q("#section-master-dept"),
  laporan: q("#section-laporan"),
  backup: q("#section-backup"),
};

function showSection(key) {
  Object.entries(sections).forEach(([k, el]) => {
    el.classList.toggle("d-none", k !== key);
    qa(`#navMenu [data-section]`).forEach((a) => {
      if (a.dataset.section === key) a.classList.add("active");
      else a.classList.remove("active");
    });
  });
  if (key === "dashboard") renderDashboard();
  if (key === "transaksi") renderTransaksi();
  if (key === "kehadiran") renderKehadiran();
  if (key === "anggaran") renderBudgetTable();
  if (key === "master-akun") renderAkun();
  if (key === "master-dept") renderDept();
  if (key === "laporan") {
    /* run when button clicked */
  }
}

// Role-based gating
function applyRoleUI() {
  const user = currentUser();
  q("#btnLogin").classList.toggle("d-none", !!user);
  q("#btnLogout").classList.toggle("d-none", !user);
  const roleBadge = q("#bannerRole");
  if (user) {
    roleBadge.textContent = `Login: ${user.username} (${user.role})`;
    roleBadge.classList.remove("d-none");
  } else {
    roleBadge.classList.add("d-none");
  }
  qa(".role-bendahara-only").forEach((el) =>
    el.classList.toggle(
      "d-none",
      !user || (user.role !== "bendahara" && user.role !== "admin")
    )
  );
  qa(".role-admin-only").forEach((el) =>
    el.classList.toggle("d-none", !user || user.role !== "admin")
  );
}

// ---------- Dashboard ----------
let trendChart;
function renderDashboard() {
  const monthStart = dayjs().startOf("month");
  const monthEnd = dayjs().endOf("month");
  const list = DB.transactions.filter(
    (t) =>
      dayjs(t.date).isAfter(monthStart.subtract(1, "day")) &&
      dayjs(t.date).isBefore(monthEnd.add(1, "day"))
  );

  const sumIn = list
    .filter((t) => t.type === "IN")
    .reduce((a, b) => a + (b.amount || 0), 0);
  const sumOut = list
    .filter((t) => t.type === "OUT")
    .reduce((a, b) => a + (b.amount || 0), 0);

  q("#cardIncome").textContent = fmtIDR(sumIn);
  q("#cardExpense").textContent = fmtIDR(sumOut);
  q("#cardNet").textContent = fmtIDR(sumIn - sumOut);

  // Trend chart
  const startVal =
    q("#trendStart").value || dayjs().subtract(11, "month").format("YYYY-MM");
  q("#trendStart").value = startVal;
  const start = dayjs(startVal + "-01").startOf("month");
  const labels = [];
  const dataIn = [];
  const dataOut = [];
  for (let i = 0; i < 12; i++) {
    const m = start.add(i, "month");
    labels.push(m.format("MMM YY"));
    const inSum = DB.transactions
      .filter((t) => t.type === "IN" && dayjs(t.date).isSame(m, "month"))
      .reduce((a, b) => a + (b.amount || 0), 0);
    const outSum = DB.transactions
      .filter((t) => t.type === "OUT" && dayjs(t.date).isSame(m, "month"))
      .reduce((a, b) => a + (b.amount || 0), 0);
    dataIn.push(inSum);
    dataOut.push(outSum);
  }

  if (trendChart) {
    trendChart.destroy();
  }
  const ctx = q("#trendChart").getContext("2d");
  trendChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Pemasukan", data: dataIn, tension: 0.2 },
        { label: "Pengeluaran", data: dataOut, tension: 0.2 },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      scales: { y: { ticks: { callback: (v) => fmtIDR(v) } } },
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${fmtIDR(ctx.parsed.y)}`,
          },
        },
        legend: { position: "bottom" },
      },
    },
  });

  renderReminder();
}

function renderReminder() {
  const dueDay = DB.settings.reportDueDay || 10;
  const prevMonth = dayjs().subtract(1, "month");
  const hasUnvalidated = DB.transactions.some(
    (t) => dayjs(t.date).isSame(prevMonth, "month") && t.status !== "validated"
  );
  const afterDue = dayjs().date() > dueDay;
  const show = hasUnvalidated && afterDue;
  q("#reminderBar").classList.toggle("d-none", !show);
  q("#reminderMonth").textContent = prevMonth.format("MMMM YYYY");
}

// ---------- Master Data ----------
function renderAkun() {
  const tbody = q("#akunTbody");
  tbody.innerHTML = "";
  DB.accounts
    .sort((a, b) => a.kode.localeCompare(b.kode))
    .forEach((a) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
      <td><code>${a.kode}</code></td>
      <td>${a.nama}</td>
      <td>${a.jenis === "IN" ? "Pendapatan" : "Beban"}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary role-admin-only" data-edit="${
          a.id
        }"><i class="bi bi-pencil"></i></button>
      </td>
    `;
      tbody.appendChild(tr);
    });
  tbody
    .querySelectorAll("[data-edit]")
    .forEach((btn) =>
      btn.addEventListener("click", () => openAkunModal(btn.dataset.edit))
    );
}

function openAkunModal(id = null) {
  const m = new bootstrap.Modal("#akunModal");
  if (id) {
    const a = DB.accounts.find((x) => x.id === id);
    q("#akunId").value = a.id;
    q("#akunKode").value = a.kode;
    q("#akunNama").value = a.nama;
    q("#akunJenis").value = a.jenis;
    q("#btnDelAkun").classList.remove("d-none");
  } else {
    q("#akunId").value = "";
    q("#akunKode").value = "";
    q("#akunNama").value = "";
    q("#akunJenis").value = "IN";
    q("#btnDelAkun").classList.add("d-none");
  }
  m.show();
}

q("#btnAddAkun")?.addEventListener("click", () => openAkunModal());
q("#formAkun")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = q("#akunId").value || uid();
  const obj = {
    id,
    kode: q("#akunKode").value.trim(),
    nama: q("#akunNama").value.trim(),
    jenis: q("#akunJenis").value,
  };
  const idx = DB.accounts.findIndex((x) => x.id === id);
  if (idx >= 0) DB.accounts[idx] = obj;
  else DB.accounts.push(obj);
  save();
  renderAkun();
  bootstrap.Modal.getInstance("#akunModal").hide();
});
q("#btnDelAkun")?.addEventListener("click", () => {
  const id = q("#akunId").value;
  DB.accounts = DB.accounts.filter((x) => x.id !== id);
  save();
  renderAkun();
  bootstrap.Modal.getInstance("#akunModal").hide();
});

function renderDept() {
  const tbody = q("#deptTbody");
  tbody.innerHTML = "";
  DB.departments
    .sort((a, b) => a.kode.localeCompare(b.kode))
    .forEach((d) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
      <td><code>${d.kode}</code></td>
      <td>${d.nama}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary role-admin-only" data-edit="${d.id}"><i class="bi bi-pencil"></i></button>
      </td>
    `;
      tbody.appendChild(tr);
    });
  tbody
    .querySelectorAll("[data-edit]")
    .forEach((btn) =>
      btn.addEventListener("click", () => openDeptModal(btn.dataset.edit))
    );
}

function openDeptModal(id = null) {
  const m = new bootstrap.Modal("#deptModal");
  if (id) {
    const d = DB.departments.find((x) => x.id === id);
    q("#deptId").value = d.id;
    q("#deptKode").value = d.kode;
    q("#deptNama").value = d.nama;
    q("#btnDelDept").classList.remove("d-none");
  } else {
    q("#deptId").value = "";
    q("#deptKode").value = "";
    q("#deptNama").value = "";
    q("#btnDelDept").classList.add("d-none");
  }
  m.show();
}

q("#btnAddDept")?.addEventListener("click", () => openDeptModal());
q("#formDept")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = q("#deptId").value || uid();
  const obj = {
    id,
    kode: q("#deptKode").value.trim(),
    nama: q("#deptNama").value.trim(),
  };
  const idx = DB.departments.findIndex((x) => x.id === id);
  if (idx >= 0) DB.departments[idx] = obj;
  else DB.departments.push(obj);
  save();
  renderDept();
  bootstrap.Modal.getInstance("#deptModal").hide();
});
q("#btnDelDept")?.addEventListener("click", () => {
  const id = q("#deptId").value;
  DB.departments = DB.departments.filter((x) => x.id !== id);
  save();
  renderDept();
  bootstrap.Modal.getInstance("#deptModal").hide();
});

// ---------- Transaksi ----------
function renderTransaksi() {
  const selDept = q("#trxDept");
  selDept.innerHTML = DB.departments
    .map((d) => `<option value="${d.id}">${d.nama}</option>`)
    .join("");
  const selAkun = q("#trxAkun");
  selAkun.innerHTML = DB.accounts
    .map(
      (a) =>
        `<option value="${a.id}" data-jenis="${a.jenis}">[${
          a.jenis === "IN" ? "IN" : "OUT"
        }] ${a.nama}</option>`
    )
    .join("");

  const month = q("#filterMonth").value;
  const term = (q("#filterSearch").value || "").toLowerCase().trim();

  let list = [...DB.transactions].sort((a, b) => a.date.localeCompare(b.date));
  if (month)
    list = list.filter((t) =>
      dayjs(t.date).isSame(dayjs(month + "-01"), "month")
    );
  if (term)
    list = list.filter(
      (t) =>
        (t.note || "").toLowerCase().includes(term) ||
        (t.ref || "").toLowerCase().includes(term)
    );

  const tbody = q("#trxTbody");
  tbody.innerHTML = "";
  list.forEach((t) => {
    const akun = DB.accounts.find((a) => a.id === t.accountId);
    const dept = DB.departments.find((d) => d.id === t.deptId);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${dayjs(t.date).format("DD MMM YYYY")}</td>
      <td>${
        t.type === "IN"
          ? '<span class="badge text-bg-success">Pemasukan</span>'
          : '<span class="badge text-bg-danger">Pengeluaran</span>'
      }</td>
      <td>${dept?.nama || "-"}</td>
      <td>${akun ? akun.nama : "-"}</td>
      <td class="text-end">${fmtIDR(t.amount)}</td>
      <td>${t.ref || ""}</td>
      <td>${
        t.status === "validated"
          ? '<span class="badge text-bg-primary">Validated</span>'
          : '<span class="badge text-bg-secondary">Draft</span>'
      }</td>
      <td class="text-end">
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-primary" data-edit="${
            t.id
          }"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-outline-danger role-bendahara-only" data-del="${
            t.id
          }"><i class="bi bi-trash"></i></button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody
    .querySelectorAll("[data-edit]")
    .forEach((b) =>
      b.addEventListener("click", () => openTrxModal(b.dataset.edit))
    );
  tbody
    .querySelectorAll("[data-del]")
    .forEach((b) =>
      b.addEventListener("click", () => deleteTrx(b.dataset.del))
    );
}
q("#btnAddTrx")?.addEventListener("click", () => openTrxModal());
q("#btnClearFilter")?.addEventListener("click", () => {
  q("#filterMonth").value = "";
  q("#filterSearch").value = "";
  renderTransaksi();
});
q("#filterMonth")?.addEventListener("change", renderTransaksi);
q("#filterSearch")?.addEventListener("input", renderTransaksi);

function openTrxModal(id = null) {
  const user = currentUser();
  if (!user) return toast("Silakan login dahulu.", "warning");
  if (user.role !== "bendahara" && user.role !== "admin" && id === null)
    return toast(
      "Hanya Bendahara/Admin yang boleh menambah transaksi.",
      "warning"
    );

  const isEdit = !!id;
  const m = new bootstrap.Modal("#trxModal");
  if (isEdit) {
    const t = DB.transactions.find((x) => x.id === id);
    q("#trxId").value = t.id;
    q("#trxDate").value = t.date;
    q("#trxType").value = t.type;
    q("#trxDept").value = t.deptId || "";
    q("#trxAkun").value = t.accountId || "";
    q("#trxAmt").value = t.amount || 0;
    q("#trxRef").value = t.ref || "";
    q("#trxNote").value = t.note || "";
    q("#trxStatus").value = t.status || "draft";
    q("#btnDelTrx").classList.remove("d-none");
  } else {
    q("#trxId").value = "";
    q("#trxDate").value = dayjs().format("YYYY-MM-DD");
    q("#trxType").value = "IN";
    q("#trxDept").selectedIndex = 0;
    q("#trxAkun").selectedIndex = 0;
    q("#trxAmt").value = "";
    q("#trxRef").value = "";
    q("#trxNote").value = "";
    q("#trxStatus").value = "draft";
    q("#btnDelTrx").classList.add("d-none");
  }

  const canValidate = user.role === "validator" || user.role === "admin";
  q("#trxStatus").disabled = !canValidate;

  m.show();
}

q("#formTrx")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const user = currentUser();
  if (!user) return toast("Silakan login.", "warning");

  const id = q("#trxId").value || uid();
  const obj = {
    id,
    date: q("#trxDate").value,
    type: q("#trxType").value,
    deptId: q("#trxDept").value,
    accountId: q("#trxAkun").value,
    amount: toInt(q("#trxAmt").value),
    ref: q("#trxRef").value.trim(),
    note: q("#trxNote").value.trim(),
    status: q("#trxStatus").value,
  };

  if (
    obj.status === "validated" &&
    !(user.role === "validator" || user.role === "admin")
  ) {
    obj.status = "draft";
    toast(
      "Hanya Validator/Admin yang dapat memvalidasi. Disimpan sebagai draft.",
      "info"
    );
  }

  const idx = DB.transactions.findIndex((x) => x.id === id);
  if (idx >= 0) DB.transactions[idx] = obj;
  else DB.transactions.push(obj);
  save();
  renderTransaksi();
  renderDashboard();
  bootstrap.Modal.getInstance("#trxModal").hide();
});

q("#btnDelTrx")?.addEventListener("click", () => {
  const id = q("#trxId").value;
  DB.transactions = DB.transactions.filter((x) => x.id !== id);
  save();
  renderTransaksi();
  renderDashboard();
  bootstrap.Modal.getInstance("#trxModal").hide();
});

function deleteTrx(id) {
  const user = currentUser();
  if (!user || (user.role !== "bendahara" && user.role !== "admin"))
    return toast("Tidak berwenang menghapus.", "warning");
  DB.transactions = DB.transactions.filter((x) => x.id !== id);
  save();
  renderTransaksi();
  renderDashboard();
}

// ---------- Kehadiran ----------
function renderKehadiran() {
  q("#attDept").innerHTML = DB.departments
    .map((d) => `<option value="${d.id}">${d.nama}</option>`)
    .join("");

  const month = q("#attFilterMonth").value;
  let list = [...DB.attendance].sort((a, b) => a.date.localeCompare(b.date));
  if (month)
    list = list.filter((t) =>
      dayjs(t.date).isSame(dayjs(month + "-01"), "month")
    );

  const tbody = q("#attTbody");
  tbody.innerHTML = "";
  list.forEach((a) => {
    const dept = DB.departments.find((d) => d.id === a.deptId);
    const total = toInt(a.male) + toInt(a.female) + toInt(a.child);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${dayjs(a.date).format("DD MMM YYYY")}</td>
      <td>${dept?.nama || "-"}</td>
      <td class="text-end">${a.male}</td>
      <td class="text-end">${a.female}</td>
      <td class="text-end">${a.child}</td>
      <td class="text-end">${total}</td>
      <td>${a.note || ""}</td>
      <td class="text-end">
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-primary" data-edit="${
            a.id
          }"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-outline-danger role-bendahara-only" data-del="${
            a.id
          }"><i class="bi bi-trash"></i></button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody
    .querySelectorAll("[data-edit]")
    .forEach((b) =>
      b.addEventListener("click", () => openAttModal(b.dataset.edit))
    );
  tbody
    .querySelectorAll("[data-del]")
    .forEach((b) =>
      b.addEventListener("click", () => deleteAtt(b.dataset.del))
    );
}

q("#btnAddAtt")?.addEventListener("click", () => openAttModal());
q("#btnAttClear")?.addEventListener("click", () => {
  q("#attFilterMonth").value = "";
  renderKehadiran();
});
q("#attFilterMonth")?.addEventListener("change", renderKehadiran);

function openAttModal(id = null) {
  const user = currentUser();
  if (!user) return toast("Silakan login dahulu.", "warning");
  if (user.role !== "bendahara" && user.role !== "admin" && id === null)
    return toast("Hanya Bendahara/Admin yang boleh menambah data.", "warning");

  const m = new bootstrap.Modal("#attModal");
  if (id) {
    const a = DB.attendance.find((x) => x.id === id);
    q("#attId").value = a.id;
    q("#attDate").value = a.date;
    q("#attDept").value = a.deptId || "";
    q("#attM").value = a.male || 0;
    q("#attF").value = a.female || 0;
    q("#attC").value = a.child || 0;
    q("#attNote").value = a.note || "";
    q("#btnDelAtt").classList.remove("d-none");
  } else {
    q("#attId").value = "";
    q("#attDate").value = dayjs().format("YYYY-MM-DD");
    q("#attDept").selectedIndex = 0;
    q("#attM").value = 0;
    q("#attF").value = 0;
    q("#attC").value = 0;
    q("#attNote").value = "";
    q("#btnDelAtt").classList.add("d-none");
  }
  m.show();
}

q("#formAtt")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = q("#attId").value || uid();
  const obj = {
    id,
    date: q("#attDate").value,
    deptId: q("#attDept").value,
    male: toInt(q("#attM").value),
    female: toInt(q("#attF").value),
    child: toInt(q("#attC").value),
    note: q("#attNote").value.trim(),
  };
  const idx = DB.attendance.findIndex((x) => x.id === id);
  if (idx >= 0) DB.attendance[idx] = obj;
  else DB.attendance.push(obj);
  save();
  renderKehadiran();
  bootstrap.Modal.getInstance("#attModal").hide();
});

q("#btnDelAtt")?.addEventListener("click", () => {
  const id = q("#attId").value;
  DB.attendance = DB.attendance.filter((x) => x.id !== id);
  save();
  renderKehadiran();
  bootstrap.Modal.getInstance("#attModal").hide();
});

function deleteAtt(id) {
  const user = currentUser();
  if (!user || (user.role !== "bendahara" && user.role !== "admin"))
    return toast("Tidak berwenang menghapus.", "warning");
  DB.attendance = DB.attendance.filter((x) => x.id !== id);
  save();
  renderKehadiran();
}

// ---------- Anggaran ----------
function renderBudgetTable() {
  const year = toInt(q("#budgetYear").value) || dayjs().year();
  const tbody = q("#budgetTbody");
  tbody.innerHTML = "";

  const budgets = DB.budgets.filter((b) => b.tahun === year);
  budgets.forEach((b) => {
    const dept = DB.departments.find((d) => d.id === b.deptId);
    const akun = DB.accounts.find((a) => a.id === b.accountId);
    const real = sumRealization(year, b.deptId, b.accountId);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${dept?.nama || "-"}</td>
      <td>${akun?.nama || "-"}</td>
      <td class="text-end">${fmtIDR(b.amount)}</td>
      <td class="text-end">${fmtIDR(real)}</td>
      <td class="text-end">${fmtIDR((b.amount || 0) - real)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary role-admin-only" data-edit="${
          b.id
        }"><i class="bi bi-pencil"></i></button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody
    .querySelectorAll("[data-edit]")
    .forEach((btn) =>
      btn.addEventListener("click", () => openBudgetModal(btn.dataset.edit))
    );
}
q("#btnLoadBudget")?.addEventListener("click", renderBudgetTable);
q("#btnAddBudget")?.addEventListener("click", () => openBudgetModal());

function sumRealization(year, deptId, accountId) {
  return DB.transactions
    .filter(
      (t) =>
        t.status === "validated" &&
        t.type === "OUT" &&
        dayjs(t.date).year() === year &&
        t.deptId === deptId &&
        t.accountId === accountId
    )
    .reduce((a, b) => a + (b.amount || 0), 0);
}

function openBudgetModal(id = null) {
  const user = currentUser();
  if (!user || user.role !== "admin") return toast("Hanya Admin.", "warning");

  const m = new bootstrap.Modal("#budgetModal");
  q("#budgetDept").innerHTML = DB.departments
    .map((d) => `<option value="${d.id}">${d.nama}</option>`)
    .join("");
  q("#budgetAkun").innerHTML = DB.accounts
    .filter((a) => a.jenis === "OUT")
    .map((a) => `<option value="${a.id}">${a.nama}</option>`)
    .join("");

  if (id) {
    const b = DB.budgets.find((x) => x.id === id);
    q("#budgetId").value = b.id;
    q("#budgetTahun").value = b.tahun;
    q("#budgetDept").value = b.deptId;
    q("#budgetAkun").value = b.accountId;
    q("#budgetAmt").value = b.amount;
    q("#btnDelBudget").classList.remove("d-none");
  } else {
    q("#budgetId").value = "";
    q("#budgetTahun").value = q("#budgetYear").value || dayjs().year();
    q("#budgetDept").selectedIndex = 0;
    q("#budgetAkun").selectedIndex = 0;
    q("#budgetAmt").value = "";
    q("#btnDelBudget").classList.add("d-none");
  }

  m.show();
}

q("#formBudget")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = q("#budgetId").value || uid();
  const obj = {
    id,
    tahun: toInt(q("#budgetTahun").value),
    deptId: q("#budgetDept").value,
    accountId: q("#budgetAkun").value,
    amount: toInt(q("#budgetAmt").value),
  };
  const idx = DB.budgets.findIndex((x) => x.id === id);
  if (idx >= 0) DB.budgets[idx] = obj;
  else DB.budgets.push(obj);
  save();
  renderBudgetTable();
  bootstrap.Modal.getInstance("#budgetModal").hide();
});

q("#btnDelBudget")?.addEventListener("click", () => {
  const id = q("#budgetId").value;
  DB.budgets = DB.budgets.filter((x) => x.id !== id);
  save();
  renderBudgetTable();
  bootstrap.Modal.getInstance("#budgetModal").hide();
});

// ---------- Laporan ----------
q("#btnRunReport")?.addEventListener("click", runReport);
q("#btnExportCSV")?.addEventListener("click", exportCSV);

function runReport() {
  const from = dayjs(
    q("#repFrom").value || dayjs().startOf("month").format("YYYY-MM-DD")
  );
  const to = dayjs(
    q("#repTo").value || dayjs().endOf("month").format("YYYY-MM-DD")
  );
  const onlyVal = q("#repValidatedOnly").checked;

  const list = DB.transactions.filter((t) => {
    const d = dayjs(t.date);
    const okDate =
      d.isAfter(from.subtract(1, "day")) && d.isBefore(to.add(1, "day"));
    const okVal = onlyVal ? t.status === "validated" : true;
    return okDate && okVal;
  });

  const sumIn = list
    .filter((t) => t.type === "IN")
    .reduce((a, b) => a + (b.amount || 0), 0);
  const sumOut = list
    .filter((t) => t.type === "OUT")
    .reduce((a, b) => a + (b.amount || 0), 0);
  q("#repIncome").textContent = fmtIDR(sumIn);
  q("#repExpense").textContent = fmtIDR(sumOut);
  q("#repNet").textContent = fmtIDR(sumIn - sumOut);

  // by akun
  const byAkunMap = {};
  list.forEach((t) => {
    const akun = DB.accounts.find((a) => a.id === t.accountId);
    const key = akun ? `${akun.jenis}|${akun.nama}` : "NA|Tidak Dikenal";
    byAkunMap[key] = (byAkunMap[key] || 0) + (t.amount || 0);
  });
  const akTbody = q("#repByAkun");
  akTbody.innerHTML = "";
  Object.entries(byAkunMap)
    .sort()
    .forEach(([key, val]) => {
      const [, nama] = key.split("|");
      akTbody.innerHTML += `<tr><td>${nama}</td><td class="text-end">${fmtIDR(
        val
      )}</td></tr>`;
    });

  // by dept
  const byDeptMap = {};
  list.forEach((t) => {
    const dept = DB.departments.find((d) => d.id === t.deptId);
    const key = dept ? dept.nama : "Tidak Dikenal";
    byDeptMap[key] = (byDeptMap[key] || 0) + (t.amount || 0);
  });
  const dpTbody = q("#repByDept");
  dpTbody.innerHTML = "";
  Object.entries(byDeptMap)
    .sort()
    .forEach(([key, val]) => {
      dpTbody.innerHTML += `<tr><td>${key}</td><td class="text-end">${fmtIDR(
        val
      )}</td></tr>`;
    });

  // budget vs realisasi (validated only, OUT)
  const rows = [];
  DB.budgets.forEach((b) => {
    const real = DB.transactions
      .filter(
        (t) =>
          t.status === "validated" &&
          t.type === "OUT" &&
          dayjs(t.date).year() === b.tahun &&
          t.deptId === b.deptId &&
          t.accountId === b.accountId &&
          dayjs(t.date).isAfter(from.subtract(1, "day")) &&
          dayjs(t.date).isBefore(to.add(1, "day"))
      )
      .reduce((a, b) => a + (b.amount || 0), 0);
    rows.push({
      tahun: b.tahun,
      dept: DB.departments.find((d) => d.id === b.deptId)?.nama || "-",
      akun: DB.accounts.find((a) => a.id === b.accountId)?.nama || "-",
      anggaran: b.amount,
      realisasi: real,
    });
  });
  const rb = q("#repBudget");
  rb.innerHTML = "";
  rows
    .sort(
      (a, b) =>
        a.tahun - b.tahun ||
        a.dept.localeCompare(b.dept) ||
        a.akun.localeCompare(b.akun)
    )
    .forEach((r) => {
      rb.innerHTML += `
        <tr>
          <td>${r.tahun}</td>
          <td>${r.dept}</td>
          <td>${r.akun}</td>
          <td class="text-end">${fmtIDR(r.anggaran)}</td>
          <td class="text-end">${fmtIDR(r.realisasi)}</td>
          <td class="text-end">${fmtIDR(r.anggaran - r.realisasi)}</td>
        </tr>
      `;
    });

  // Rekap Khusus Persembahan (by kode akun)
  const special = [
    { kode: "4102", label: "Persembahan Kotak Khusus" },
    { kode: "4101", label: "Persembahan Kantong 1–3" },
    { kode: "4103", label: "Persembahan Tetap Bulanan" },
    { kode: "4104", label: "Persembahan Dana Tetap" },
    { kode: "4105", label: "Persembahan Syukur" },
  ];
  const repSpecial = q("#repSpecial");
  repSpecial.innerHTML = "";
  special.forEach((sp) => {
    const acc = DB.accounts.find((a) => a.kode === sp.kode);
    const total = list
      .filter((t) => t.type === "IN" && t.accountId === acc?.id)
      .reduce((a, b) => a + (b.amount || 0), 0);
    repSpecial.innerHTML += `<tr><td>${
      sp.label
    }</td><td class="text-end">${fmtIDR(total)}</td></tr>`;
  });

  // Rekap Kehadiran per Departemen (periode from-to)
  const attList = DB.attendance.filter((a) => {
    const d = dayjs(a.date);
    return d.isAfter(from.subtract(1, "day")) && d.isBefore(to.add(1, "day"));
  });
  const mapAtt = {};
  attList.forEach((a) => {
    const key = a.deptId || "NA";
    if (!mapAtt[key]) mapAtt[key] = { male: 0, female: 0, child: 0 };
    mapAtt[key].male += toInt(a.male);
    mapAtt[key].female += toInt(a.female);
    mapAtt[key].child += toInt(a.child);
  });
  const repAtt = q("#repAttend");
  repAtt.innerHTML = "";
  Object.entries(mapAtt)
    .map(([deptId, v]) => {
      const deptName =
        DB.departments.find((d) => d.id === deptId)?.nama || "Tidak Dikenal";
      const total = v.male + v.female + v.child;
      return { deptName, ...v, total };
    })
    .sort((a, b) => a.deptName.localeCompare(b.deptName))
    .forEach((r) => {
      repAtt.innerHTML += `
      <tr>
        <td>${r.deptName}</td>
        <td class="text-end">${r.male}</td>
        <td class="text-end">${r.female}</td>
        <td class="text-end">${r.child}</td>
        <td class="text-end">${r.total}</td>
      </tr>
    `;
    });
}

function exportCSV() {
  const from =
    q("#repFrom").value || dayjs().startOf("month").format("YYYY-MM-DD");
  const to = q("#repTo").value || dayjs().endOf("month").format("YYYY-MM-DD");
  const onlyVal = q("#repValidatedOnly").checked;
  const list = DB.transactions.filter((t) => {
    const d = dayjs(t.date);
    const okDate =
      d.isAfter(dayjs(from).subtract(1, "day")) &&
      d.isBefore(dayjs(to).add(1, "day"));
    const okVal = onlyVal ? t.status === "validated" : true;
    return okDate && okVal;
  });

  const header = [
    "Tanggal",
    "Jenis",
    "Departemen",
    "Akun",
    "Jumlah",
    "Ref",
    "Status",
    "Keterangan",
  ];
  const rows = list.map((t) => {
    const dept = DB.departments.find((d) => d.id === t.deptId)?.nama || "";
    const akun = DB.accounts.find((a) => a.id === t.accountId)?.nama || "";
    return [
      t.date,
      t.type === "IN" ? "Pemasukan" : "Pengeluaran",
      dept,
      akun,
      t.amount,
      t.ref || "",
      t.status,
      (t.note || "").replace(/\n/g, " "),
    ];
  });
  const csv = [header, ...rows]
    .map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `laporan_${from}_sampai_${to}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- Backup ----------
q("#btnExportJSON")?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(DB, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `si_keuangan_gkp_backup_${dayjs().format("YYYYMMDD_HHmm")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
q("#importJSON")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  try {
    const parsed = JSON.parse(text);
    // pastikan field wajib ada
    if (!parsed.attendance) parsed.attendance = [];
    if (!parsed.budgets) parsed.budgets = [];
    if (!parsed.settings) parsed.settings = { reportDueDay: 10 };
    DB = parsed;
    save();
    applyRoleUI();
    renderDashboard();
    showSection("dashboard");
    toast("Import berhasil.", "success");
  } catch {
    toast("File JSON tidak valid.", "danger");
  } finally {
    e.target.value = "";
  }
});
q("#btnWipe")?.addEventListener("click", () => {
  if (!confirm("Hapus semua data? (hanya untuk pengujian)")) return;
  localStorage.removeItem(STORE_KEY);
  DB = load();
  applyRoleUI();
  renderDashboard();
  showSection("dashboard");
});

// ---------- Login ----------
const loginModal = new bootstrap.Modal("#loginModal");
q("#btnLogin")?.addEventListener("click", () => loginModal.show());
q("#btnLogout")?.addEventListener("click", () => {
  logout();
  applyRoleUI();
  toast("Anda logout.", "info");
});

q("#formLogin")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const ok = login(q("#loginUser").value.trim(), q("#loginPass").value);
  if (!ok) return toast("Username atau password salah.", "danger");
  loginModal.hide();
  applyRoleUI();
  toast("Login berhasil.", "success");
});

// ---------- Navigation ----------
qa("[data-section]").forEach((el) => {
  el.addEventListener("click", (ev) => {
    ev.preventDefault();
    const target = el.dataset.section;
    showSection(target);
  });
});

// ---------- Toast helper ----------
function toast(msg, color = "primary") {
  const el = document.createElement("div");
  el.className = `toast align-items-center text-bg-${color} border-0 show position-fixed bottom-0 end-0 m-3`;
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${msg}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  document.body.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3000);
}

// ---------- Init ----------
(function init() {
  q("#repFrom").value = dayjs().startOf("month").format("YYYY-MM-DD");
  q("#repTo").value = dayjs().endOf("month").format("YYYY-MM-DD");

  applyRoleUI();
  showSection("dashboard");

  q("#btnReloadTrend")?.addEventListener("click", renderDashboard);
})();
