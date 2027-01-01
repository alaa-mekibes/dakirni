class DarkLightMode {
    constructor() {
        this.root = document.documentElement;
        this.switcherBtn = document.querySelector(".header__darkModeScitcher");
        this.btnIcon = document.querySelector(".header__darkModeScitcher i");
    }

    verifyLastMode() {
        if(localStorage.getItem("darkMode") === "isDark") {
            this.btnIcon.classList.remove("fa-moon");
            this.btnIcon.classList.add("fa-sun");
            this.btnIcon.title = "الوضع الفاتح";
            this.btnIcon.ariaLabel = "تبديل الوضع الى الفاتح";
            this.root.classList.add("dark-mode");
        } 
    }
    switchTo() {
        this.switcherBtn.addEventListener("click", _ => this.switcher());
    }
    switcher() {
        this.root.classList.toggle("dark-mode");
        if(this.root.classList.contains("dark-mode")) {
            this.btnIcon.classList.remove("fa-moon");
            this.btnIcon.classList.add("fa-sun");
            this.btnIcon.title = "الوضع الفاتح";
            this.btnIcon.ariaLabel = "تبديل الوضع الى الفاتح";
            localStorage.setItem("darkMode", "isDark");
        }
        else {
            this.btnIcon.classList.remove("fa-sun");
            this.btnIcon.classList.add("fa-moon");
            this.btnIcon.title = "الوضع الداكن";
            this.btnIcon.ariaLabel = "تبديل الوضع الى الداكن";
            localStorage.setItem("darkMode", "isNotDark");
        } 
    }
}

class UserTime {
    constructor() {
        this.currentTime = "";
        this.dikrCategorie = "none";
        this.usedFallback = false;
        this.getUserTime();
    }

    getUserTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    this.currentTime = `${hours}:${minutes}`;
    }

    chooseCategorie(fajr, dhuhr, maghrib) {
        if(this.currentTime >= fajr && this.currentTime < dhuhr) return "morning";
        if(this.currentTime >= dhuhr && this.currentTime < maghrib) return "afternoon";
        return "night";
    }

    async getSalattime() {
        try {
            if(!navigator.geolocation) throw new Error("Geolocation unavailable");
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
            });
            const { latitude, longitude } = position.coords;
            const url = `https://api.aladhan.com/v1/timings?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&method=2`;
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);
            let response;
            try {
                response = await fetch(url, { signal: controller.signal });
            } finally {
                clearTimeout(timeout);
            }
            if(!response.ok) throw new Error("Prayer times request failed");
            const data = await response.json();
            const timings = data?.data?.timings;
            if(data.code !== 200 || !timings ||
                ![timings.Fajr, timings.Dhuhr, timings.Maghrib].every(time =>
                    typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d/.test(time))) {
                throw new Error("Invalid prayer times response");
            }
            this.dikrCategorie = this.chooseCategorie(
                timings.Fajr.slice(0, 5), timings.Dhuhr.slice(0, 5), timings.Maghrib.slice(0, 5)
            );
        } catch(error) {
            this.usedFallback = true;
            this.dikrCategorie = this.chooseCategorie("05:00", "12:00", "18:00");
        }
        return this.dikrCategorie;
    }

}

class SlideShow {
    constructor(categorie) {
        this.categorie = categorie;
        this.currentSlide = 0;
        this.fetchData();
        this.slides;
        this.dikrText = document.querySelector(".box__dikr-text");
        this.dikrSrc = document.querySelector(".box__dikr-src");
    }

    async fetchData() {
        try {
            const rep = await fetch('assets/js/data.json');
            if(!rep.ok) throw new Error("Remembrance data request failed");
            const data = await rep.json();
            this.slides = data.categories.find(cat => cat.title === this.categorie).slides;
            this.defaultDikr();
        } catch(error) {
            document.querySelector(".box__dikr-text").textContent = "تعذّر تحميل الأذكار. يُرجى تحديث الصفحة والمحاولة مجددًا.";
            document.querySelector(".dots").hidden = true;
            document.querySelectorAll(".arrow").forEach(arrow => arrow.hidden = true);
        }
    }

    defaultDikr() {
        let cat;
        switch(this.categorie) {
            case "morning": cat = "أذكار الصباح"; break; 
            case "afternoon": cat = "أذكار المساء"; break; 
            case "night": cat = "أذكار النوم"; break; 
            default: cat = "حدث خطأ";
        }
        document.querySelector(".box__adkar-type").textContent = cat;
        this.dikrText.textContent = this.slides[this.currentSlide].text;
        this.dikrSrc.textContent = this.slides[this.currentSlide].src;
    }

    clickArrow() {
        document.querySelector(".arrow--left").addEventListener("click", _ => this.switchSlidesLeft());
        document.querySelector(".arrow--right").addEventListener("click", _ => this.switchSlidesRight());
        document.querySelectorAll(".dots__dot").forEach(dot => {
            dot.addEventListener("click", e => { 
                if(e.currentTarget.classList.contains("dots__dot--active")) return;
                document.querySelectorAll(".dots__dot").forEach(dot => dot.classList.remove("dots__dot--active"));
                this.switchSlide(e)});
        });
    }

    switchSlidesLeft() {
        if(!this.slides) return;
        if(this.currentSlide >= 2) return;
        this.currentSlide++;
        document.querySelectorAll(".dots__dot").forEach(dot => dot.classList.remove("dots__dot--active"));
        document.querySelectorAll(".dots__dot")[this.currentSlide].classList.add("dots__dot--active");
        this.dikrText.textContent = this.slides[this.currentSlide].text;
        this.dikrSrc.textContent = this.slides[this.currentSlide].src;
    }
    switchSlidesRight() {
        if(!this.slides) return;
        if(this.currentSlide <= 0) return;
        this.currentSlide--;
        document.querySelectorAll(".dots__dot").forEach(dot => dot.classList.remove("dots__dot--active"));
        document.querySelectorAll(".dots__dot")[this.currentSlide].classList.add("dots__dot--active");
        this.dikrText.textContent = this.slides[this.currentSlide].text;
        this.dikrSrc.textContent = this.slides[this.currentSlide].src;
    }
    switchSlide(e) {
        if(!this.slides) return;
        e.currentTarget.classList.add("dots__dot--active");
        this.dikrText.textContent = this.slides[e.currentTarget.getAttribute("attr")].text;
        this.dikrSrc.textContent = this.slides[e.currentTarget.getAttribute("attr")].src;
        this.currentSlide = e.currentTarget.getAttribute("attr");
    }
}

function setupSources() {
    const trigger = document.querySelector(".footer__sources-toggle");
    const card = document.querySelector(".sources-card");
    const close = document.querySelector(".sources-card__close");

    function hideSources(restoreFocus = true) {
        card.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        if(restoreFocus) trigger.focus();
    }

    trigger.addEventListener("click", () => {
        if(!card.hidden) {
            hideSources();
            return;
        }
        card.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        close.focus();
    });
    close.addEventListener("click", () => hideSources());
    document.addEventListener("keydown", event => {
        if(event.key === "Escape" && !card.hidden) hideSources();
    });
    document.addEventListener("click", event => {
        if(!card.hidden && !card.contains(event.target) && !trigger.contains(event.target)) {
            hideSources(false);
        }
    });
}

// main

(async () => {
    const mode = new DarkLightMode();
    mode.verifyLastMode();
    mode.switchTo();
    setupSources();

    const salatTime = new UserTime();
    await salatTime.getSalattime();
    if(salatTime.usedFallback) {
        const notice = document.querySelector(".box__status");
        notice.textContent = "تعذّر تحديد الموقع أو جلب مواقيت الصلاة. تُعرض الأذكار حسب ساعات ثابتة.";
        notice.hidden = false;
        setTimeout(() => notice.hidden = true, 6000);
    }

    const slider = new SlideShow(salatTime.dikrCategorie);
    slider.clickArrow();
})();
