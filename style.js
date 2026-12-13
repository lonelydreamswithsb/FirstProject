(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const fmt = n => n.toLocaleString("ru-RU") + " ₽";

    const overlay = $("#overlay");
    const drawer = $("#cartDrawer");
    const modal = $("#modal");
    const toastEl = $("#toast");

    // ---------- Toast ----------
    let toastTimer;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2500);
    }

    // ---------- Overlay / drawer / modal ----------
    function closeAll() {
        drawer.classList.remove("open");
        modal.classList.remove("open");
        overlay.classList.remove("show");
        drawer.setAttribute("aria-hidden", "true");
        modal.setAttribute("aria-hidden", "true");
    }
    function open(el) {
        closeAll();
        el.classList.add("open");
        el.setAttribute("aria-hidden", "false");
        overlay.classList.add("show");
    }
    overlay.addEventListener("click", closeAll);
    $$("[data-close]").forEach(b => b.addEventListener("click", closeAll));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });

    function showModal(title, text) {
        $("#modalTitle").textContent = title;
        $("#modalText").textContent = text;
        open(modal);
    }

    // ---------- Mobile menu ----------
    const burger = $("#burger");
    const nav = $(".nav");
    burger.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("open");
        burger.setAttribute("aria-expanded", isOpen);
    });
    $$(".nav a").forEach(a => a.addEventListener("click", () => {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
    }));

    // ---------- Cart ----------
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem("cart")) || []; } catch { cart = []; }

    function saveCart() { localStorage.setItem("cart", JSON.stringify(cart)); }

    function renderCart() {
        const list = $("#cartList");
        list.replaceChildren();
        if (!cart.length) {
            const li = document.createElement("li");
            li.className = "cart-empty";
            li.textContent = "Корзина пуста";
            list.append(li);
        }
        cart.forEach((item, i) => {
            const li = document.createElement("li");
            li.className = "cart-item";

            const info = document.createElement("div");
            const name = document.createElement("strong");
            name.textContent = item.name;
            const sum = document.createElement("span");
            sum.textContent = fmt(item.price * item.qty);
            info.append(name, sum);

            const ctrl = document.createElement("div");
            ctrl.className = "qty";
            const mk = (txt, fn) => {
                const b = document.createElement("button");
                b.textContent = txt;
                b.addEventListener("click", fn);
                return b;
            };
            const q = document.createElement("span");
            q.textContent = item.qty;
            ctrl.append(
                mk("−", () => change(i, -1)),
                q,
                mk("+", () => change(i, 1))
            );
            li.append(info, ctrl);
            list.append(li);
        });

        const count = cart.reduce((s, x) => s + x.qty, 0);
        const total = cart.reduce((s, x) => s + x.qty * x.price, 0);
        const badge = $("#cartCount");
        badge.textContent = count;
        badge.classList.toggle("show", count > 0);
        $("#cartTotal").textContent = fmt(total);
    }

    function change(i, d) {
        cart[i].qty += d;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        saveCart();
        renderCart();
    }

    function addToCart(name, price) {
        const found = cart.find(x => x.name === name);
        if (found) found.qty++;
        else cart.push({ name, price, qty: 1 });
        saveCart();
        renderCart();
        toast(`«${name}» добавлено в корзину`);
        const badge = $("#cartCount");
        badge.classList.remove("bump");
        void badge.offsetWidth;
        badge.classList.add("bump");
    }

    $$(".card").forEach(card => {
        const name = $("h3", card).textContent.trim();
        const price = parseInt($(".price", card).firstChild.textContent.replace(/\D/g, ""), 10);
        $(".btn", card).addEventListener("click", e => {
            e.preventDefault();
            addToCart(name, price);
        });
    });

    $("#cartBtn").addEventListener("click", () => open(drawer));
    $("#checkoutBtn").addEventListener("click", () => {
        if (!cart.length) return toast("Сначала добавьте товары");
        const total = cart.reduce((s, x) => s + x.qty * x.price, 0);
        cart = [];
        saveCart();
        renderCart();
        showModal("Заказ оформлен!", `Сумма заказа: ${fmt(total)}. Мы позвоним вам для подтверждения.`);
    });
    renderCart();

    // ---------- Catalog filters ----------
    const products = $(".products");
    const cards = $$(".card", products);
    const typeOf = c => $(".card__meta", c).textContent.split("·")[0].trim();
    const types = ["Все", ...new Set(cards.map(typeOf))];

    const bar = document.createElement("div");
    bar.className = "filters";
    types.forEach((t, i) => {
        const b = document.createElement("button");
        b.className = "chip" + (i === 0 ? " active" : "");
        b.textContent = t;
        b.addEventListener("click", () => applyFilter(t));
        bar.append(b);
    });
    products.before(bar);

    function applyFilter(t) {
        $$(".chip", bar).forEach(c => c.classList.toggle("active", c.textContent === t));
        cards.forEach(c => c.classList.toggle("hidden", t !== "Все" && typeOf(c) !== t));
    }

    // Clicking a vehicle type filters the catalog
    $$(".type").forEach(el => el.addEventListener("click", () => {
        applyFilter($("h3", el).textContent.trim());
    }));

    // ---------- Callback form ----------
    const phoneInput = $(".form input");
    phoneInput.addEventListener("input", () => {
        let d = phoneInput.value.replace(/\D/g, "");
        if (d.startsWith("8")) d = "7" + d.slice(1);
        if (!d.startsWith("7")) d = "7" + d;
        d = d.slice(0, 11);
        const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
        let out = "+7";
        if (p[0]) out += " (" + p[0] + (p[0].length === 3 ? ")" : "");
        if (p[1]) out += " " + p[1];
        if (p[2]) out += "-" + p[2];
        if (p[3]) out += "-" + p[3];
        phoneInput.value = out;
    });
    $(".form").addEventListener("submit", () => {
        if (phoneInput.value.replace(/\D/g, "").length < 11) return toast("Введите номер полностью");
        showModal("Спасибо!", `Мы перезвоним на ${phoneInput.value} в течение 5 минут.`);
        phoneInput.value = "";
    });

    // ---------- Scroll effects ----------
    const toTop = $("#toTop");
    const header = $(".header");
    addEventListener("scroll", () => {
        toTop.classList.toggle("show", scrollY > 600);
        header.classList.toggle("scrolled", scrollY > 10);
    }, { passive: true });
    toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

    // Reveal on scroll
    const targets = $$(".type, .card, .feature, .section__title");
    targets.forEach(t => t.classList.add("reveal"));
    const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add("visible");
                io.unobserve(e.target);
            }
        });
    }, { threshold: 0.15 });
    targets.forEach(t => io.observe(t));

    // Counters in hero
    $$(".stats strong").forEach(el => {
        const end = parseInt(el.textContent, 10);
        const suffix = el.textContent.replace(/[\d\s]/g, "");
        let n = 0;
        const step = Math.max(1, Math.ceil(end / 40));
        const id = setInterval(() => {
            n = Math.min(end, n + step);
            el.textContent = n + (suffix.startsWith("+") || suffix.startsWith("%") ? suffix : " " + suffix);
            if (n >= end) clearInterval(id);
        }, 30);
    });
})();
