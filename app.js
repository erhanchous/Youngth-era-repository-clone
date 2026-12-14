const state = {
  lang: "ru",
  selectedId: "journalism",
  liveWithParents: true,
  data: null
};

const fmt = (num) => `${Math.round(num).toLocaleString("ru-RU")} ₸`;

function currentProfession() {
  return state.data.professions.find((p) => p.id === state.selectedId) || state.data.professions[0];
}

function render() {
  const t = window.I18N[state.lang];
  const prof = currentProfession();

  document.documentElement.lang = state.lang;
  document.getElementById("brandText").textContent = t.brand;
  document.getElementById("heroTitle").textContent = t.heroTitle;
  document.getElementById("heroSubtitle").textContent = t.heroSubtitle;
  document.getElementById("updatedBadge").textContent = `${t.updatedPrefix} ${state.data.updatedAt}`;
  document.getElementById("stepDirectionLabel").textContent = t.stepDirection;
  document.getElementById("cityCompareTitle").textContent = t.cityCompareTitle;
  document.getElementById("cityCompareSub").textContent = t.cityCompareSub;
  document.getElementById("liveWithParentsLabel").textContent = t.liveWithParents;
  document.getElementById("contactTitle").textContent = t.contactTitle;
  document.getElementById("copyParentsBtn").textContent = t.copyForParents;

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === state.lang);
  });

  const tabsEl = document.getElementById("professionTabs");
  tabsEl.innerHTML = "";
  state.data.professions.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab-btn${p.id === prof.id ? " active" : ""}`;
    btn.textContent = p.title[state.lang];
    btn.onclick = () => {
      state.selectedId = p.id;
      document.getElementById("copyStatus").textContent = "";
      render();
    };
    tabsEl.appendChild(btn);
  });

  document.getElementById("profTitle").textContent = `${prof.title[state.lang]} (${prof.cityLabel[state.lang]})`;
  const badge = document.getElementById("profBadge");
  badge.textContent = prof.isTestData ? t.testBadge : t.realBadge;
  badge.className = `badge${prof.isTestData ? " test" : ""}`;

  document.getElementById("startSalaryLabel").textContent = t.startSalary;
  document.getElementById("startSalaryVal").textContent = fmt(prof.salaryStart);
  document.getElementById("fiveYearsSalaryLabel").textContent = t.fiveYearsSalary;
  document.getElementById("fiveYearsSalaryVal").textContent = fmt(prof.salary5Years);
  document.getElementById("profSalaryNote").textContent = prof.salaryNote[state.lang];
  document.getElementById("dayTitle").textContent = t.dayTitle;
  document.getElementById("dayText").textContent = prof.dayAndPath[state.lang];

  const cityGrid = document.getElementById("cityGrid");
  cityGrid.innerHTML = "";
  Object.entries(state.data.cities).forEach(([key, city]) => {
    const salary = Math.round((prof.salaryStart * city.salaryFactor) / 5000) * 5000;
    const rent = key === "karaganda" && state.liveWithParents ? 0 : city.rent1Room;
    const leftover = salary - rent - city.livingCosts;

    const card = document.createElement("div");
    card.className = "card city-card";
    card.innerHTML = `
      <h3>${city.name[state.lang]}</h3>
      <p class="note">${city.context[state.lang]}</p>
      <div class="city-row"><span>${t.estSalary}</span><span>${fmt(salary)}</span></div>
      <div class="city-row"><span>${t.rentRow}</span><span>${fmt(rent)}</span></div>
      <div class="city-row"><span>${t.livingRow}</span><span>${fmt(city.livingCosts)}</span></div>
      <div class="city-row total"><span>${t.leftoverRow}</span><span>${fmt(leftover)}</span></div>
      <p class="note">${city.rentNote[state.lang]}</p>
    `;
    cityGrid.appendChild(card);
  });

  const contactBox = document.getElementById("contactBox");
  if (prof.contact) {
    const name = prof.contact.name[state.lang];
    const msg = t.waTemplate(name);
    const waUrl = `https://wa.me{prof.contact.whatsapp}?text=${encodeURIComponent(msg)}`;
    contactBox.innerHTML = `
      <strong>${name}</strong>
      <p class="note">${prof.contact.limitNote[state.lang]}</p>
      <div class="wa-preview">${msg}</div>
      <a class="btn" href="${waUrl}" target="_blank" rel="noopener noreferrer">${t.writeWhatsapp}</a>
    `;
  } else {
    contactBox.innerHTML = `<p class="note">${t.noContact}</p>`;
  }

  document.getElementById("parentQuoteText").textContent = state.data.parentQuote[state.lang];
  document.getElementById("parentQuoteAuthor").textContent = state.data.parentQuote.author[state.lang];
}

document.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch("data.json");
  state.data = await res.json();

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      render();
    });
  });

  document.getElementById("parentsHousingToggle").addEventListener("change", (e) => {
    state.liveWithParents = e.target.checked;
    render();
  });

  document.getElementById("copyParentsBtn").addEventListener("click", async () => {
    const t = window.I18N[state.lang];
    const prof = currentProfession();
    const krg = state.data.cities.karaganda;
    const rent = state.liveWithParents ? 0 : krg.rent1Room;
    const left = prof.salaryStart - rent - krg.livingCosts;
    const summary = `${prof.title[state.lang]}: ${t.startSalary} ${fmt(prof.salaryStart)}, ${t.fiveYearsSalary} ${fmt(prof.salary5Years)}. ${krg.name[state.lang]} (${t.rentRow} ${fmt(rent)}, ${t.livingRow} ${fmt(krg.livingCosts)}) → ${t.leftoverRow}: ${fmt(left)}.`;
    await navigator.clipboard.writeText(summary);
    document.getElementById("copyStatus").textContent = t.copiedMsg;
  });

  render();
});
