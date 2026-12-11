  
// =====================================
// جست‌وجوی سایت
// =====================================

const searchForm = document.getElementById("siteSearchForm");
const searchInput = document.getElementById("siteSearch");
const searchMessage = document.getElementById("searchMessage");

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let searchResults = document.getElementById("searchResults");

if (!searchResults && searchForm) {
  searchResults = document.createElement("div");
  searchResults.id = "searchResults";
  searchResults.style.cssText =
    "width:100%;margin-top:12px;display:flex;flex-direction:column;gap:10px;";

  if (searchMessage) {
    searchMessage.insertAdjacentElement("afterend", searchResults);
  } else {
    searchForm.insertAdjacentElement("afterend", searchResults);
  }
}

if (!document.getElementById("search-results-style")) {
  const style = document.createElement("style");
  style.id = "search-results-style";
  style.textContent = `
    #searchResults .search-result-item {
      display:block;width:100%;padding:14px;
      border:1px solid #d8c39a;border-radius:10px;
      background:#fff;color:#202b3c;text-align:right;
      cursor:pointer;font-family:inherit;line-height:1.9;
    }
    #searchResults .search-result-item:hover {
      background:#f8f2e8;border-color:#b18a45;
    }
    #searchResults .search-result-title {
      display:block;font-weight:bold;color:#a47c37;margin-bottom:5px;
    }
    #searchResults .search-result-text {
      display:block;font-size:13px;color:#555;
    }
  `;
  document.head.appendChild(style);
}

function performSearch() {
  if (!searchInput || !searchResults) return;

  const query = normalizeText(searchInput.value);
  searchResults.replaceChildren();

  if (searchMessage) searchMessage.textContent = "";
  if (!query) return;

  const sections = Array.from(
    document.querySelectorAll("main section[id]")
  ).filter(section => section.id !== "search-section");

  const matches = sections.filter(section =>
    normalizeText(section.innerText).includes(query)
  );

  if (!matches.length) {
    if (searchMessage) {
      searchMessage.textContent = "مطلبی با این عبارت پیدا نشد.";
    }
    return;
  }

  matches.forEach(section => {
    const heading = section.querySelector("h1, h2, h3, h4");
    const title = heading ? heading.innerText.trim() : "مطالب سایت";

    const paragraphs = Array.from(
      section.querySelectorAll("p, li, h3, h4")
    );

    const matched = paragraphs.find(paragraph =>
      normalizeText(paragraph.innerText).includes(query)
    );

    const excerpt = matched
      ? matched.innerText.trim()
      : section.innerText.trim();

    const result = document.createElement("button");
    result.type = "button";
    result.className = "search-result-item";

    const titleElement = document.createElement("span");
    titleElement.className = "search-result-title";
    titleElement.textContent = title;

    const textElement = document.createElement("span");
    textElement.className = "search-result-text";
    textElement.textContent =
      excerpt.length > 220 ? excerpt.substring(0, 220) + "..." : excerpt;

    result.append(titleElement, textElement);

    result.addEventListener("click", () => {
      section.scrollIntoView({ behavior: "smooth", block: "start" });

      const nav = document.getElementById("mainNav");
      const toggle = document.getElementById("menuToggle");

      if (nav && toggle) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "☰";
      }
    });

    searchResults.appendChild(result);
  });

  if (searchMessage) {
    searchMessage.textContent =
      matches.length +
      " بخش مرتبط پیدا شد. برای خواندن مطلب کامل کلیک کنید.";
  }
}

if (searchForm && searchInput) {
  searchForm.addEventListener("submit", event => {
    event.preventDefault();
    performSearch();
  });

  searchInput.addEventListener("input", performSearch);
}

// =====================================
// مدیریت دیدگاه‌ها با Supabase
// =====================================

(function () {
  const SUPABASE_URL =
    "https://ecwrkmjxlkoxpbarxnev.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_PllZ5xkb7ez_ihE0_mVtAA_ydyXKZ7y";

  const commentForm = document.getElementById("commentForm");
  const commentList = document.getElementById("commentList");
  const commentMessage = document.getElementById("commentMessage");

  const nameInput = document.getElementById("commentName");
  const emailInput = document.getElementById("commentEmail");
  const textInput = document.getElementById("commentText");
  const passwordInput = document.getElementById("commentPassword");

  if (!commentForm || !commentList || !nameInput ||
      !textInput || !passwordInput) {
    console.error("بخش دیدگاه‌ها یا فیلد رمز پیدا نشد.");
    return;
  }

  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json"
  };

  function showMessage(message, isError) {
    if (!commentMessage) return;
    commentMessage.textContent = message;
    commentMessage.style.color = isError ? "#c0392b" : "#287a45";
  }

  async function callFunction(name, body) {
    const response = await fetch(
      SUPABASE_URL + "/rest/v1/rpc/" + name,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "خطا در ارتباط با سرور");
    }

    return response.json();
  }

  function makeButton(text, color, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.style.cssText =
      "border:0;border-radius:7px;padding:8px 15px;" +
      "margin:8px 5px 0 0;cursor:pointer;color:white;" +
      "background:" + color + ";font-family:inherit;";
    button.addEventListener("click", callback);
    return button;
  }

  function displayComments(comments) {
    commentList.replaceChildren();

    if (!comments.length) {
      commentList.textContent = "هنوز دیدگاهی ثبت نشده است.";
      return;
    }

    comments.forEach(item => {
      const card = document.createElement("div");
      card.style.cssText =
        "padding:15px;margin:12px 0;border:1px solid #d8c39a;" +
        "border-radius:10px;background:#fff;";

      const name = document.createElement("strong");
      name.textContent = item.name || "کاربر";
      name.style.cssText = "display:block;color:#a47c37;";

      const message = document.createElement("p");
      message.textContent = item.comment || "";
      message.style.cssText =
        "margin:8px 0;line-height:2;color:#333;";

      const date = document.createElement("small");
      date.textContent = item.created_at
        ? new Date(item.created_at).toLocaleDateString("fa-IR")
        : "";

      const actions = document.createElement("div");

      const editButton = makeButton("ویرایش", "#a47c37", async () => {
        const password = prompt("رمز اختصاصی این دیدگاه را وارد کنید:");
        if (password === null) return;

        const newComment = prompt(
          "متن جدید دیدگاه را وارد کنید:",
          item.comment
        );

        if (newComment === null) return;

        if (!newComment.trim()) {
          alert("متن دیدگاه نمی‌تواند خالی باشد.");
          return;
        }

        try {
          const success = await callFunction("edit_comment", {
            p_id: item.id,
            p_password: password,
            p_new_comment: newComment.trim()
          });

          if (success) {
            alert("دیدگاه با موفقیت ویرایش شد.");
            await loadComments();
          } else {
            alert("رمز اشتباه است یا دیدگاه قابل ویرایش نیست.");
          }
        } catch (error) {
          console.error(error);
          alert("ویرایش دیدگاه انجام نشد.");
        }
      });

      const deleteButton = makeButton("حذف", "#b63b3b", async () => {
        const password = prompt("رمز اختصاصی این دیدگاه را وارد کنید:");
        if (password === null) return;

        if (!confirm("آیا مطمئن هستید که می‌خواهید این دیدگاه حذف شود؟")) {
          return;
        }

        try {
          const success = await callFunction("delete_comment", {
            p_id: item.id,
            p_password: password
          });

          if (success) {
            alert("دیدگاه حذف شد.");
            await loadComments();
          } else {
            alert("رمز اشتباه است یا دیدگاه قابل حذف نیست.");
          }
        } catch (error) {
          console.error(error);
          alert("حذف دیدگاه انجام نشد.");
        }
      });

      actions.append(editButton, deleteButton);
      card.append(name, message, date, actions);
      commentList.appendChild(card);
    });
  }

  async function loadComments() {
    commentList.textContent = "در حال دریافت دیدگاه‌ها...";

    try {
      const response = await fetch(
        SUPABASE_URL +
          "/rest/v1/comments?select=id,name,comment,created_at&approved=eq.true&order=created_at.desc",
        {
          method: "GET",
          headers,
          cache: "no-store"
        }
      );

      if (!response.ok) {
        throw new Error("خطای دریافت دیدگاه‌ها: " + response.status);
      }

      const comments = await response.json();
      displayComments(comments);
    } catch (error) {
      console.error("خطای دریافت دیدگاه‌ها:", error);
      commentList.textContent =
        "دریافت دیدگاه‌ها با مشکل روبه‌رو شد. لطفاً کمی بعد دوباره تلاش کنید.";
    }
  }

  commentForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput ? emailInput.value.trim() : "";
    const comment = textInput.value.trim();
    const password = passwordInput.value;

    if (!name || !comment || password.length < 8) {
      showMessage(
        "نام، متن دیدگاه و رمز حداقل ۸ کاراکتری را وارد کنید.",
        true
      );
      return;
    }

    const submitButton = commentForm.querySelector(
      'button[type="submit"], button:not([type])'
    );

    if (submitButton) submitButton.disabled = true;

    showMessage("در حال ثبت دیدگاه...", false);

    try {
      await callFunction("create_comment", {
        p_name: name,
        p_email: email,
        p_comment: comment,
        p_password: password
      });

      commentForm.reset();
      showMessage("دیدگاه شما با موفقیت ثبت شد.", false);
      await loadComments();
    } catch (error) {
      console.error("خطای ثبت دیدگاه:", error);
      showMessage(
        "ثبت دیدگاه انجام نشد. لطفاً دوباره تلاش کنید.",
        true
      );
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  loadComments();
})();

// =====================================
// باز و بسته کردن منوی موبایل
// =====================================

(function () {
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (!menuToggle || !mainNav) return;

  menuToggle.addEventListener("click", function () {
    const isOpen = mainNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.textContent = isOpen ? "×" : "☰";
  });

  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", function () {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "☰";
    });
  });
})();
