let currentLang = "ru";
let currentInterest = "all";
let appData = { is_test_data: false, paths: [] };

const formatMoney = (num) => num.toLocaleString("ru-RU") + " ₸";

function cleanPhone(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = "7" + digits.slice(1);
  }
  return digits;
}

function buildWaText(prof) {
  if (currentLang === "kk") {
    return `Сәлеметсіз бе! Менің атым [Аты], Қарағандыда [сынып]-сыныпта оқимын. Қазір «${prof}» бағытын қарастырып жүрмін, әзірге ақпарат жинап жатырмын. Жұмысыңыз туралы екі-үш сұрақ қоюға қашан ыңғайлы болады?`;
  }
  return `Здравствуйте! Меня зовут [Имя], я учусь в [класс] классе в Караганде. Сейчас присматриваюсь к вашей сфере и будущей профессии («${prof}»), но пока только собираю информацию. Подскажите, пожалуйста, когда можно задать вам пару вопросов о вашей работе?`;
}

async function init() {
  try {
    const res = await fetch("data.json");
    appData = await res.json();
  } catch (e) {
    console.error("Ошибка загрузки data.json:", e);
  }
  bindEvents();
  applyLanguage();
  renderCards();
}

function bindEvents() {
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentLang = btn.dataset.lang;
      document.documentElement.lang = currentLang;
      applyLanguage();
      renderCards();
    });
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      currentInterest = chip.dataset.interest;
      renderCards();
    });
  });
}

function applyLanguage() {
  const dict = TRANSLATIONS[currentLang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  const badge = document.getElementById("data-badge");
  if (badge) {
    badge.style.display = "none";
  }
}

function renderCards() {
  const grid = document.getElementById("paths-grid");
  const dict = TRANSLATIONS[currentLang];
  grid.innerHTML = "";

  const filtered = currentInterest === "all"
    ? appData.paths
    : appData.paths.filter((item) => item.interest === currentInterest);

  filtered.slice(0, 3).forEach((item) => {
    const prof = currentLang === "kk" ? item.profession_kk : item.profession_ru;
    const salary = currentLang === "kk" ? item.salary_range_kk : item.salary_range_ru;
    const pathText = currentLang === "kk" ? item.path_kk : item.path_ru;

    const waUrl = new URL("https://wa.me");
waUrl.pathname = "/" + phone;
waUrl.searchParams.set("text", buildWaText(prof));
const slash = String.fromCharCode(47);
const waLink = "https:" + slash + slash + "wa.me" + slash + phone + "?text=" + waMessage;

    const isItemTest = item.is_test !== undefined ? item.is_test : appData.is_test_data;
    const cardBadge = isItemTest
      ? `<span class="badge" style="display:inline-block;margin-bottom:8px;">${dict.test_data_badge}</span>`
      : "";

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      ${cardBadge}
      <div class="card-top">
        <div class="card-title">${prof}</div>
        <div class="salary-tag">${salary}</div>
      </div>
      <p class="card-path">${pathText}</p>
      <div class="card-meta">
        <div><strong>${dict.specialist_label}:</strong> ${item.specialist_name}</div>
        <div><strong>${dict.source_label}:</strong> ${item.source} (${item.date})</div>
      </div>
      <div class="card-actions">
        <button class="btn btn-calc" onclick="showCalculator(${item.id})">${dict.btn_compare}</button>
        <a class="btn btn-wa" href="${waLink}" target="_blank" rel="noopener noreferrer">${dict.btn_whatsapp}</a>
      </div>
    `;
    grid.appendChild(card);
  });
}

function showCalculator(id) {
  const item = appData.paths.find((p) => p.id === id);
  if (!item) return;

  const dict = TRANSLATIONS[currentLang];
  const section = document.getElementById("calculator-section");
  const profName = document.getElementById("calc-prof-name");
  const bars = document.getElementById("calc-bars");

  profName.textContent = currentLang === "kk" ? item.profession_kk : item.profession_ru;

  const cities = [
    { name: dict.city_krg, sal: item.salary_krg, rent: item.rent_krg, living: 85000 },
    { name: dict.city_ast, sal: item.salary_ast, rent: item.rent_ast, living: 115000 },
    { name: dict.city_ala, sal: item.salary_ala, rent: item.rent_ala, living: 120000 }
  ];

  const nets = cities.map((c) => Math.max(0, c.sal - c.rent));
  const maxNet = Math.max(...nets, 1);
  const bestLabel = currentLang === "kk" ? "Жалдаудан кейінгі қалдық жоғарырақ" : "Выше остаток после аренды";
  const livingLabel = currentLang === "kk" ? "Көлік және тамақ (шамамен)" : "Транспорт и питание (ориентир)";
  const copyBtnText = currentLang === "kk" ? "Ата-анамен талқылау (көшіру)" : "Обсудить с родителями (скопировать)";
  const copiedText = currentLang === "kk" ? "Көшірілді!" : "Скопировано!";

  bars.innerHTML =
    cities
      .map((c) => {
        const net = Math.max(0, c.sal - c.rent);
        const percent = Math.round((net / maxNet) * 100);
        const isBest = net === maxNet;

        return `
          <div class="city-row ${isBest ? "best-city" : ""}">
            <div class="city-head">
              <span>${c.name}${isBest ? `<span class="best-badge">${bestLabel}</span>` : ""}</span>
              <span>${dict.net_label}: ${formatMoney(net)}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${percent}%"></div>
            </div>
            <div class="city-detail">
              ${dict.salary_label}: ${formatMoney(c.sal)} − ${dict.rent_label}: ${formatMoney(c.rent)} · ${livingLabel}: ~${formatMoney(c.living)}
            </div>
          </div>
        `;
      })
      .join("") +
    `<div style="margin-top:12px;"><button type="button" class="btn btn-calc" id="copy-parents-btn">${copyBtnText}</button></div>`;

  const copyBtn = document.getElementById("copy-parents-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const title = currentLang === "kk" ? item.profession_kk : item.profession_ru;
      const summary = `${title}: ${dict.city_krg} (${formatMoney(item.salary_krg)} − ${formatMoney(item.rent_krg)}), ${dict.city_ast} (${formatMoney(item.salary_ast)} − ${formatMoney(item.rent_ast)}), ${dict.city_ala} (${formatMoney(item.salary_ala)} − ${formatMoney(item.rent_ala)}).`;
      await navigator.clipboard.writeText(summary);
      copyBtn.textContent = copiedText;
    });
  }

  section.classList.remove("hidden");
  section.scrollIntoView({ behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", init);
